// Computer opponent. It sees opponents `reaction` frames late (20/12/6 by level) and its own fighter exactly,
// and plays from its character's profile: preferred distance, aggression, dodging and favorite moves.
// It only drives players offline (Practice vs CPU, the balance script); online it only plays out the final-KO look-ahead on a copy.
import { ROSTER } from '../sim/characters';
import { STAGES } from '../sim/stages';
import { touchesCrate } from '../sim/sim';
import { ST, PHASE, IN_LEFT, IN_RIGHT, IN_UP, IN_DOWN, IN_JUMP, IN_LIGHT, IN_HEAVY, IN_DODGE } from '../sim/constants';
import type { GameState, Fighter } from '../sim/types';

export const CPU_LEVELS = [
  { name: 'Easy', reaction: 20, skill: 0.35 },
  { name: 'Medium', reaction: 12, skill: 0.65 },
  { name: 'Hard', reaction: 6, skill: 1 },
] as const;

interface View {
  x: number;
  y: number;
  state: number;
  attacking: boolean; // in an attack's startup or active frames
  alive: boolean;
  percent: number;
}

const viewOf = (f: Fighter): View => {
  const mv = f.move >= 0 ? ROSTER[f.char].moveList[f.move] : null;
  return {
    x: f.x,
    y: f.y,
    state: f.state,
    attacking: !!mv && f.state === ST.ATTACK && mv.hitboxes.length > 0 && f.moveFrame <= mv.startup + mv.active,
    alive: f.state !== ST.DEAD && f.state !== ST.OUT,
    percent: f.percent,
  };
};

export class Cpu {
  private plan: number[] = [];
  private seen: View[][] = [];
  private rng: number;
  private readonly reaction: number;
  private readonly skill: number;
  private respawnWait = -1;
  private recoverDir = 0; // held through the recovery move (a teleport reads it a few frames in)

  constructor(public readonly slot: number, level: number, seed: number) {
    const l = CPU_LEVELS[Math.max(0, Math.min(2, level))];
    this.reaction = l.reaction;
    this.skill = l.skill;
    this.rng = seed >>> 0 || 1;
  }

  private rand() {
    this.rng = (this.rng + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.rng ^ (this.rng >>> 15), this.rng | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** An InputSource: call once per frame. */
  input = (s: GameState): number => {
    this.seen.push(s.fighters.map(viewOf));
    if (this.seen.length > this.reaction + 1) this.seen.shift();
    const late = this.seen[0];
    const me = s.fighters[this.slot];
    if (s.phase !== PHASE.PLAY || !me) return 0;
    const ch = ROSTER[me.char];
    const main = STAGES[s.stage].platforms[0];
    const left = main.x;
    const right = main.x + main.w;
    const center = main.x + main.w / 2;
    const toCenter = me.x < center ? IN_RIGHT : IN_LEFT;

    const p = ch.cpu;
    if (me.state === ST.DEAD || me.state === ST.OUT) {
      this.plan = [];
      return 0;
    }
    if (me.state === ST.RESPAWN) {
      if (this.respawnWait < 0) this.respawnWait = 15 + Math.floor(this.rand() * 40);
      if (this.respawnWait-- > 0) return 0;
      this.respawnWait = -1;
      return toCenter;
    }
    if (me.state === ST.HITSTUN) {
      this.plan = [];
      return toCenter;
    }

    // ----- recovery: get back above the main platform -----
    const offstage = me.x < left - 4 || me.x > right + 4 || (!me.grounded && me.y > main.y + 2);
    if (offstage) {
      this.plan = [];
      if (me.state === ST.ATTACK && me.recoveryUsed && this.recoverDir) return this.recoverDir;
      // About to pass below the stage's underside: stay clear of it, or the next jump hits the bottom instead of going up the side.
      const st = ch.stats;
      const out = me.x < center ? left - me.x : me.x - right; // how far outside the edge
      const low = me.y - st.height + Math.max(0, me.vy) * 6 > main.y + main.h - 10;
      if (low && out < st.width) return toCenter === IN_LEFT ? IN_RIGHT : IN_LEFT;
      const steer = low && out < st.width * 2 ? 0 : toCenter;
      if (me.state === ST.ATTACK || me.state === ST.DODGE) return steer;
      // Easy CPUs sometimes panic and forget to recover.
      if (this.rand() < (1 - this.skill) * 0.04) return 0;
      if (me.wallDir !== 0 && !me.wallJumpUsed) return toCenter | IN_JUMP;
      const hugging = Math.min(Math.abs(me.x - left), Math.abs(me.x - right)) < st.width;
      const falling = me.vy > -1;
      const below = me.y > main.y - 30;
      const far = Math.min(Math.abs(me.x - left), Math.abs(me.x - right)) > 90;
      // Far out but still high: a jump buys the most air time once the fall is at full speed.
      const spend = falling && (below || (far && me.vy > 8));
      if (me.jumpsLeft > 0 && spend) return me.prevInput & IN_JUMP ? steer : steer | IN_JUMP;
      if (!me.recoveryUsed && me.jumpsLeft === 0 && spend) {
        // A teleport from below the stage's top goes straight up: sideways it would end up under the stage.
        const side = ch.moves.auH?.teleport && (hugging || me.y > main.y - 40) ? 0 : toCenter; // it falls during startup
        this.recoverDir = side | IN_UP;
        if (me.prevInput & IN_HEAVY) return side | IN_UP;
        return side | IN_UP | IN_HEAVY;
      }
      return steer;
    }

    // Zip's mechanic: after a light lands, blink toward the target to keep the combo going.
    if (ch.moves.blink && me.state === ST.ATTACK && me.moveHit && me.move >= 0) {
      const mv = ch.moveList[me.move];
      if (!mv.heavy && ch.moveKeys[me.move] !== 'blink' && me.moveFrame > mv.startup + mv.active && this.rand() < 0.5 + 0.4 * this.skill) {
        let nx = me.x, nd = Infinity;
        for (const o of s.fighters) if (o !== me && Math.abs(o.x - me.x) < nd) { nd = Math.abs(o.x - me.x); nx = o.x; }
        this.plan = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        return IN_DODGE | (nx >= me.x ? IN_RIGHT : IN_LEFT);
      }
    }
    if (this.plan.length) return this.plan.shift()!;
    if (me.state === ST.ATTACK || me.state === ST.JUMPSQUAT || me.state === ST.DODGE) return 0;

    // ----- pick a target: the nearest opponent we can see -----
    let target = -1;
    let best = Infinity;
    for (let i = 0; i < late.length; i++) {
      if (i === this.slot || !late[i].alive) continue;
      const d = Math.abs(late[i].x - me.x) + Math.abs(late[i].y - me.y) * 0.5;
      if (d < best) {
        best = d;
        target = i;
      }
    }
    if (target < 0) return 0;
    const t = late[target];
    const dx = t.x - me.x;
    const dy = me.y - t.y; // positive: target is above
    const adx = Math.abs(dx);
    const toward = dx >= 0 ? IN_RIGHT : IN_LEFT;
    const away = dx >= 0 ? IN_LEFT : IN_RIGHT;
    const nearEdge = (dir: number) => (dir === IN_RIGHT ? right - me.x < 50 : me.x - left < 50);

    // ----- defense: dodge attacks and incoming projectiles -----
    const shot = s.projectiles.some((pr) => pr.owner !== this.slot && Math.abs(pr.y - (me.y - 30)) < 50 && Math.sign(me.x - pr.x) === Math.sign(pr.vx) && Math.abs(me.x - pr.x) < 110);
    // Zip's Dart passes through projectiles.
    if (shot && ch.moves.dash?.shotProof && me.state === ST.RUN && this.rand() < 0.5 * this.skill) return this.queue([toward | IN_LIGHT, 0]);
    if (shot && me.grounded && this.rand() < 0.25 + 0.35 * this.skill) return this.queue([IN_JUMP, IN_JUMP, IN_JUMP, IN_JUMP, toward, toward]);
    if (me.dodgeCd === 0 && ((t.attacking && adx < 95 && Math.abs(dy) < 90) || shot) && this.rand() < p.dodgeChance * this.skill) {
      return this.queue([me.grounded ? IN_DODGE : IN_DODGE | away, 0]);
    }

    // ----- offense -----
    const stunned = t.state === ST.HITSTUN;
    if (stunned && adx < 130 && this.rand() < 0.55 + 0.4 * this.skill) {
      // Follow up while they are still in hitstun.
      if (dy > 50 && adx < 60) return this.attack(me.grounded ? 'uL' : 'auL', toward, me.grounded);
      if (dy > 20 && me.grounded) return this.attack('auL', toward, true);
      if (adx > 60) return this.queue([toward, toward, toward]);
      return this.attack(this.rand() < 0.5 ? 'nL' : 'sL', toward, me.grounded);
    }

    if (!me.weapon && s.crates.some((c) => touchesCrate(me, c))) return this.queue([IN_LIGHT, 0]);
    // Throw a held weapon from mid range, facing the target first.
    if (me.weapon && adx > 110 && adx < 300 && Math.abs(dy) < 60 && this.rand() < 0.04 + 0.08 * this.skill) {
      const facing = (dx >= 0) === (me.facing > 0);
      return this.queue([...(facing ? [] : [toward, 0]), IN_LIGHT | IN_HEAVY, 0]);
    }

    if (p.shoots && adx > 170) {
      let mine = 0;
      for (const pr of s.projectiles) if (pr.owner === this.slot) mine++;
      if (mine < 2 && this.rand() < p.aggression * 0.35) {
        if (me.grounded) {
          const charge = this.rand() < 0.4 ? 10 + Math.floor(this.rand() * 40) : 0;
          return this.queue([(dx >= 0) === (me.facing > 0) ? IN_HEAVY : toward, ...(charge ? Array(charge).fill(IN_HEAVY) : [IN_HEAVY]), 0]);
        }
        return this.queue([IN_HEAVY, 0]);
      }
    }

    const zoner = ROSTER[s.fighters[target].char].cpu.shoots;
    const opts = p.favorites.filter((fv) => {
      if (fv.move === 'dH' && ch.moves.dH?.counter && zoner && adx > 60) return false; // a zoner just waits out a counter
      const air = fv.move.startsWith('a');
      if (air && me.grounded && dy < 30 && !fv.height) return adx <= fv.range + 20 && this.rand() < 0.3;
      if (fv.height) return adx <= fv.range + 10 && dy > fv.height - 45 && dy < fv.height + 35;
      return adx <= fv.range + 10 && Math.abs(dy) < 40;
    });
    if (opts.length && this.rand() < p.aggression * (0.4 + 0.6 * this.skill)) {
      // Once the target is at KO percent, smarter CPUs go for launchers.
      const launchers = opts.filter((fv) => fv.move.endsWith('H') && fv.move !== 'dH' && !(p.shoots && fv.move === 'nH'));
      const killing = t.percent > 95 && launchers.length && this.rand() < 0.75 * this.skill;
      const pool = killing ? launchers : opts;
      const fv = pool[Math.floor(this.rand() * pool.length)];
      return this.attack(fv.move, toward, me.grounded);
    }

    // ----- movement -----
    if (dy > 90 && me.grounded && this.rand() < 0.08) return this.queue([IN_JUMP, IN_JUMP, IN_JUMP, IN_JUMP, toward, toward]);
    if (dy < -60 && !me.grounded && me.vy > 0) return IN_DOWN; // drop toward them (fast fall)
    if (adx > p.preferredDist + 25) {
      if (me.grounded && !nearEdge(toward)) return this.queue(Array(4 + Math.floor(this.rand() * 6)).fill(toward));
      return toward;
    }
    if (adx < p.preferredDist - 40 && p.preferredDist > 100 && !nearEdge(away)) return this.queue(Array(5).fill(away));
    if (this.rand() < 0.05) return this.queue([IN_JUMP, IN_JUMP, toward, toward]);
    return this.rand() < 0.5 ? 0 : toward;
  };

  private queue(seq: number[]) {
    this.plan = seq.slice(1);
    return seq[0];
  }

  /** Inputs that perform a move by its slot key, jumping first for aerials. */
  private attack(key: string, toward: number, grounded: boolean): number {
    const air = key.startsWith('a');
    const slot = air ? key.slice(1) : key;
    const dirBit = slot[0] === 's' ? toward : slot[0] === 'u' ? IN_UP : slot[0] === 'd' ? IN_DOWN : 0;
    const btn = slot.endsWith('H') ? IN_HEAVY : IN_LIGHT;
    if (key === 'dash') return this.queue([toward, toward, toward, toward, toward, toward, toward | IN_LIGHT, 0]);
    if (air && grounded) {
      const hops = this.rand() < 0.5 ? [IN_JUMP, IN_JUMP, IN_JUMP, IN_JUMP, IN_JUMP] : [IN_JUMP, 0, 0, 0];
      return this.queue([...hops, toward, toward, 0, dirBit | btn, 0]);
    }
    // Ground heavies are sometimes charged.
    if (!air && btn === IN_HEAVY && slot !== 'dH' && this.rand() < 0.3) {
      const n = 6 + Math.floor(this.rand() * 24);
      return this.queue([dirBit | btn, ...Array(n).fill(btn), 0]);
    }
    // Jab strings: keep pressing light.
    if (slot === 'nL' && !air) return this.queue([IN_LIGHT, 0, 0, 0, IN_LIGHT, 0, 0, 0, IN_LIGHT, 0, 0, 0, IN_LIGHT, 0]);
    return this.queue([dirBit | btn, 0]);
  }
}
