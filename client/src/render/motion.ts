// Turns what a fighter is doing into a pose and a body angle, frame by frame: move animations, flips and tumbling.
// Visual only: it reads the simulation and never changes it.
import { ST, PHASE, GUN, BURST } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import { heldBy } from '../sim/sim';
import type { Fighter, GameState } from '../sim/types';
import { DASH } from './powers';
import { AIR, BRAKE, cheerAt, GUARD, idleAt, LAND, RUN, START } from './life';
import {
  animOf, DIVE, DIZZY, FLINCH, FLUNG_BACK, FLUNG_FRONT, HELD, KNEEL, KNOCKED, OPENED, ON_BACK, ON_FACE, ROAR, STANCE, SWAY, TUCK, TUMBLE,
  type Anim, type Bend, type Pose,
} from './poses';

/** From one pose into another. Not every pose says how high it is and where it looks; then that is 0. */
export const lerpPose = (a: Pose, b: Pose, t: number): Pose => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => { const v = a[i] ?? 0; return v + ((b[i] ?? 0) - v) * t; });
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** The same angle within half a turn of upright. */
const near = (deg: number) => deg - 360 * Math.round(deg / 360);

const FLUNG_SPEED = 8; // px/frame: launches slower than this only make the fighter flinch
const HARD = 14; // px/frame: a launch this fast folds the body, wherever it lands
const FLIP = 17; // degrees per frame of a double jump's somersault
const SETTLE = 9; // frames in which a landing or a stop runs out
const GET_UP = 14; // frames to get back on their feet after lying on the floor

/** Where an animation is at `at` (see Key), coming from and going back to `rest`. */
export function sample(a: Anim, at: number, rest: Pose): { pose: Pose; rot: number; turn: number } {
  const keys = a.keys;
  const end = keys[keys.length - 1];
  let i = 0;
  while (i < keys.length && keys[i][0] <= at) i++;
  const [t0, p0, r0 = 0, y0 = 0] = i > 0 ? keys[i - 1] : [0, rest];
  const [t1, p1, r1 = 0, y1 = 0] = i < keys.length ? keys[i] : [3, rest, end[2], end[3]];
  const k = clamp((at - t0) / (t1 - t0 || 1), 0, 1);
  // Strikes snap in at the last moment; everything else eases.
  return { pose: lerpPose(p0, p1, t1 === 1 ? k * k : k * k * (3 - 2 * k)), rot: mix(r0, r1, k), turn: mix(y0, y1, k) };
}

export type Mood = 'calm' | 'angry' | 'hurt' | 'dizzy' | 'happy';

const CARRIED = new Set<number>([ST.IDLE, ST.RUN, ST.AIR, ST.LAND, ST.JUMPSQUAT]);
/** The front arm belongs to what is in its hand: a sword is held ready and trails behind at a run, a hammer lies on the shoulder. */
function carry(pose: Pose, f: Fighter, run: number, time: number): Pose {
  const p = [...pose], going = f.state === ST.RUN, sway = going ? Math.sin(run * Math.PI * 4) : Math.sin(time * 0.05);
  const [a, b] = f.weapon === 1 ? (going ? [-58 + 9 * sway, 22] : f.state === ST.AIR ? [-26, 74] : [14 + 3 * sway, 104 - 5 * sway]) : f.weapon === 2 ? (going ? [44 + 6 * sway, 158] : [38 + 2 * sway, 166 + 2 * sway]) : [26 + 4 * sway, 58];
  p[3] = a; p[4] = b;
  return p as Pose;
}

export class Motion {
  pose: Pose = DASH; // a dash eases into its pose from the last one, so there has to be one
  rot = 0; // whole-body somersault in degrees, positive = forward
  turn = 0; // around the vertical axis
  limp = 0; // 0 holds the pose, 1 hangs loose
  mood: Mood = 'calm';
  /** The joint that is striking right now, or -1. */
  strike = -1;
  /** Just hit: the worst pose is there at once. */
  snap = false;
  /** Pixels the hips are knocked out of place, positive = toward where they look. */
  push = 0;
  /** Frames the move they are in has stood still in hit pauses. Whatever flashes at the blow goes on during them. */
  paused = 0;
  /** Where the move they are in is, as in Key, or -1 outside of one. */
  at = -1;
  /** Launched hard and not back in control yet. */
  flung = false;
  private spin = 0; // degrees per frame
  private carried = 0; // body angle left over from before the current move
  private lastFrame = 0;
  private launch = 0; // speed when launched
  private hits = 0;
  private hitAt = -1; // the frame of the last one
  private bend: Bend = 'head';
  private stun = 1; // how long this hit lasts
  private moved = 0; // the last frame of the move they are in
  private run = 0;
  private jumps = 0;
  private wallJumped = false;
  private getUp = 0;
  /** Frames they have been standing around, for what they do meanwhile (see life.ts). */
  stood = 0;
  /** A foot came down in this frame: 1 the front one, 2 the back one. */
  foot = 0;
  private settle: [from: Pose, left: number] = [STANCE.ace, 0];
  private before = -1; // the state they were in

  update(f: Fighter, s: GameState, time: number) {
    const ch = ROSTER[f.char];
    const rest = STANCE[ch.id];
    const fwd = (f.vx + f.lvx) * f.facing;
    const up = -(f.vy + f.lvy);
    const speed = Math.hypot(fwd, up);
    this.limp = this.push = 0;
    this.snap = false;
    this.turn = 0;
    this.strike = this.at = -1;
    if (f.state !== ST.ATTACK || f.moveFrame < this.moved) this.paused = 0;
    else if (f.hitstop > 0 && f.moveFrame === this.moved) this.paused++;
    this.moved = f.state === ST.ATTACK ? f.moveFrame : 0;
    this.mood = 'calm';
    this.foot = 0;
    this.stood = f.state === ST.IDLE || f.state === ST.RESPAWN ? this.stood + 1 : 0;
    if (f.state !== this.before) {
      if (this.before === ST.LAND) this.settle = [LAND[ch.id], SETTLE];
      else if (this.before === ST.RUN) this.settle = [BRAKE[ch.id], SETTLE];
      else if (f.state !== ST.IDLE) this.settle[1] = 0;
      if (f.state === ST.RUN) this.run = 0;
      this.before = f.state;
    }
    if (this.getUp > 0) this.getUp--;

    if (s.phase === PHASE.OVER && s.winner === f.slot) {
      // The game stands still now, but the winner celebrates.
      this.pose = cheerAt(ch.id, time);
      this.rot = near(this.rot) * 0.8;
      this.mood = 'happy';
      return;
    }

    if (f.state === ST.HITSTUN) {
      this.takeHit(f, s, fwd, up, speed, time);
      return;
    }
    this.launch = 0;
    if (f.state === ST.GRABBED) {
      const holder = s.fighters.find((h) => heldBy(s, h) === f);
      const done = holder?.state === ST.ATTACK && ROSTER[holder.char].moveList[holder.move].final; // there is nothing left to struggle with
      this.pose = done ? lerpPose(this.pose, OPENED.map((a, i) => a + Math.sin(time * 0.09 + i * 0.7) * 3), 0.4) : HELD.map((a, i) => a + Math.sin(time * 0.5 + i * 1.7) * 16);
      this.limp = 0.25;
      this.mood = 'hurt';
      // Held overhead they lie flat; swung around they lean with it.
      this.rot = mix(near(this.rot), holder ? -clamp((holder.y - f.y) * 1.4, 0, 90) : 0, 0.3);
      return;
    }

    if (f.state !== ST.ATTACK) this.lastFrame = Infinity;
    if (f.state !== ST.AIR && f.state !== ST.DODGE) {
      this.spin = 0;
      this.flung = false;
      if (f.state !== ST.ATTACK) this.rot = near(this.rot) * 0.55;
    }
    switch (f.state) {
      case ST.RUN: {
        const { stride, steps } = RUN[ch.id], was = this.run;
        this.run += Math.max(0, fwd) / stride; // as far as the feet have to go, so that none of them slides
        for (const [n, at] of [[1, 0], [2, 0.5]]) if (Math.floor(this.run - at) > Math.floor(was - at)) this.foot = n;
        const at = (this.run % 1) * steps.length, i = Math.floor(at), full = clamp(fwd / (ch.stats.runSpeed * 0.62), 0, 1);
        this.pose = lerpPose(steps[i], steps[(i + 1) % steps.length], at - i);
        // The first steps, and turning around: they throw themselves the other way before they get anywhere.
        if (full < 1) this.pose = lerpPose(START[ch.id], this.pose, fwd < 0 ? 0 : full * full);
        break;
      }
      case ST.JUMPSQUAT:
      case ST.LAND:
        this.pose = LAND[ch.id];
        break;
      case ST.AIR:
        this.air(f, up);
        break;
      case ST.DODGE:
        if (f.grounded) this.pose = f.stateFrame < 17 ? SWAY : rest;
        else {
          this.pose = TUCK;
          this.rot += fwd < 0 ? -16 : 16;
          this.spin = Math.sign(fwd || 1) * FLIP;
        }
        break;
      case ST.DASH:
        this.pose = lerpPose(this.pose, DASH, 0.6);
        break;
      case ST.BURST:
        this.pose = f.stateFrame < BURST.at ? TUCK : lerpPose(ROAR, rest, clamp((f.stateFrame - 20) / 14, 0, 1));
        this.mood = 'angry';
        break;
      case ST.BLOCK:
        this.pose = f.timer > 0 ? lerpPose(GUARD[ch.id], SWAY, 0.35) : GUARD[ch.id];
        break;
      case ST.BREAK:
        if (f.stance && ROSTER.some((r) => r.stance && f.stance >= r.stance.max)) this.pose = lerpPose(this.pose, OPENED.map((a, i) => a + Math.sin(time * 0.09 + i * 0.7) * 3), 0.3);
        else this.pose = DIZZY.map((a, i) => a + Math.sin(time * 0.11 + i * 0.9) * 12);
        this.limp = 0.3;
        this.mood = 'dizzy';
        break;
      case ST.ATTACK:
        this.attack(f, f.grounded ? rest : AIR[ch.id][1]);
        break;
      default: {
        // Standing, or waiting on the respawn platform.
        this.pose = idleAt(ch.id, this.stood);
        const [from, left] = this.settle;
        if (left > 0) this.settle[1]--;
        const slide = clamp(Math.abs(f.vx) / ch.stats.runSpeed, 0, 1); // still sliding: they lean against it
        const k = Math.max((left / SETTLE) ** 2, from === BRAKE[ch.id] ? slide : 0);
        if (k > 0 && f.grounded) this.pose = lerpPose(this.pose, from, Math.min(1, k * 1.15));
        if (this.getUp > 0) this.pose = lerpPose(this.pose, KNEEL, this.getUp / GET_UP);
      }
    }
    if (f.state !== ST.IDLE) this.getUp = 0;
    if (f.weapon && !this.flung && !this.spin && CARRIED.has(f.state)) this.pose = carry(this.pose, f, this.run, time);
    this.jumps = f.jumpsLeft;
    this.wallJumped = f.wallJumpUsed;
  }

  /** Which way the body gives, from where the blow is taking it and how high it landed. */
  private bendOf(f: Fighter, s: GameState): Bend {
    const fwd = f.lvx * f.facing, up = -f.lvy, by = s.fighters[f.lastHitBy], mv = by?.state === ST.ATTACK ? ROSTER[by.char].moveList[by.move] : undefined;
    if (up < -4) return 'down';
    if (up > 2 * Math.abs(fwd)) return 'lift';
    if (fwd > 0.5) return 'behind';
    if (Math.hypot(fwd, up) > HARD) return 'belly';
    const box = mv?.hitboxes.find((h) => by.moveFrame <= (h.end ?? mv.startup + mv.active)) ?? mv?.hitboxes[0];
    const high = box ? (f.y - by.y + box.y) / ROSTER[f.char].stats.height : 0.6;
    return high > 0.78 ? 'head' : high < 0.45 ? 'belly' : this.hits % 2 ? 'head' : 'belly'; // the chest gives either way: never the same twice in a row
  }

  /** The hips give way too, by `k` of the whole distance. */
  private knocked(k: number) { this.push = KNOCKED[this.bend] * (this.bend === 'behind' ? 1 : -1) * k; }

  /** Flinch, fly off hips first, turn over as the launch fades, and end up flat on the floor. */
  private takeHit(f: Fighter, s: GameState, fwd: number, up: number, speed: number, time: number) {
    this.mood = 'hurt';
    if (f.hitstop > 0) {
      if (this.hitAt !== f.lastHitFrame || this.launch >= 0) { // once per hit
        this.hits++;
        this.hitAt = f.lastHitFrame;
        this.bend = this.bendOf(f, s);
        this.stun = Math.max(1, f.hitstun);
      }
      this.launch = -1;
      this.pose = FLINCH[this.bend];
      this.snap = true;
      this.knocked(1);
      return;
    }
    if (this.launch <= 0) {
      this.launch = Math.max(speed, 0.01);
      this.flung = speed > FLUNG_SPEED && !f.grounded;
      this.spin = (fwd <= 0 ? -1 : 1) * clamp(5 + speed * 0.3, 7, 15);
    }
    if (f.grounded) {
      if (this.flung) {
        this.pose = this.spin < 0 ? ON_BACK : ON_FACE;
        this.getUp = GET_UP;
      } else { // sinks in, and straightens up again in the last third
        const left = clamp(f.hitstun / this.stun, 0, 1), k = left > 1 / 3 ? 0.7 + 0.45 * left : 0.85 * (3 * left) ** 0.7;
        this.pose = lerpPose(STANCE[ROSTER[f.char].id], FLINCH[this.bend], Math.min(1, k));
        this.knocked(Math.min(1, k));
      }
      this.rot = near(this.rot) * 0.4;
      this.limp = 0.2;
      return;
    }
    const back = this.spin < 0;
    if (this.flung && speed > Math.max(7, this.launch * 0.5)) {
      // Still fast: line the body up with the flight.
      this.pose = back ? FLUNG_BACK : FLUNG_FRONT;
      const aim = (Math.atan2(back ? up : -up, Math.abs(fwd)) * 180) / Math.PI;
      this.rot += near(aim - this.rot) * 0.3;
      this.limp = 0.35;
    } else if (this.flung) {
      this.pose = TUMBLE.map((a, i) => a + Math.sin(time * 0.35 + i * 1.3) * 18);
      this.rot += this.spin;
      this.limp = 0.35;
    } else {
      this.pose = FLINCH[this.bend];
      this.rot = mix(this.rot, near(this.rot) + clamp(this.spin * 3, -40, 40), 0.1);
      this.limp = 0.5;
    }
  }

  private air(f: Fighter, up: number) {
    if (f.jumpsLeft < this.jumps && up > 0) this.spin = (f.vx * f.facing < -1 ? -1 : 1) * FLIP;
    else if (f.wallJumpUsed && !this.wallJumped) this.spin = -FLIP;
    else if (this.spin && this.rot === 0) this.spin = 0; // the flip is complete
    const free = f.fastFall ? DIVE : lerpPose(AIR[ROSTER[f.char].id][1], AIR[ROSTER[f.char].id][0], clamp(0.5 + up / 12, 0, 1));
    // Finish the turn in the direction it was going, whether it is a flip or the end of a tumble.
    if (this.spin) {
      const step = Math.sign(this.spin) * FLIP;
      const goal = 360 * (step > 0 ? Math.floor(this.rot / 360 + 1) : Math.ceil(this.rot / 360 - 1));
      this.rot = Math.abs(goal - this.rot) <= FLIP ? 0 : this.rot + step;
      this.pose = lerpPose(free, TUCK, clamp(Math.abs(near(this.rot)) / 70, 0, 1));
    } else {
      this.rot = near(this.rot) * 0.7;
      this.pose = free;
    }
    if (this.rot === 0) this.flung = false;
  }

  private attack(f: Fighter, rest: Pose) {
    const ch = ROSTER[f.char];
    const mv = ch.moveList[f.move];
    const a = animOf(ch.id, ch.moveKeys[f.move], f.weapon);
    const df = f.moveFrame;
    const at = df <= mv.startup ? df / (mv.startup + 1)
      : df <= mv.startup + mv.active ? 1 + (df - mv.startup - 1) / mv.active
        : 2 + (df - mv.startup - mv.active) / Math.max(1, mv.recovery);
    const now = sample(a, at, rest);
    this.at = at;
    this.pose = now.pose;
    this.carried = df <= this.lastFrame && f.hitstop === 0 ? near(this.rot) : this.carried * 0.55;
    this.lastFrame = df;
    this.rot = this.carried + now.rot;
    this.turn = now.turn;
    this.mood = 'angry';
    if (at > 0.7 && at < 2.3) this.strike = a.limb;
  }
}
