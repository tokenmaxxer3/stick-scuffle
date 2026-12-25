// Computer opponent. It sees opponents `reaction` frames late (20/12/6 by level) and its own fighter exactly,
// and plays from its character's profile: preferred distance, aggression, dodging and favorite moves.
// It only drives players offline (Practice vs CPU, the balance script); online it only plays out the final-KO look-ahead on a copy.
import { ROSTER } from '../sim/characters';
import { STAGES } from '../sim/stages';
import { doomedBy, gunLoaded, linkOf, openTo, touchesCrate, touchesOrb } from '../sim/sim';
import { ST, PHASE, IN_LEFT, IN_RIGHT, IN_DOWN, IN_JUMP, IN_DODGE, IN_GRAB, IN_MOVES, IN_UP, IN_ATTACK, IN_BLOCK, IN_AIM, BASIC, UPTILT, LOW, POSTURE, BURST, BURST_AFTER, DELAY, SLIP_WINDOW, WINDUP } from '../sim/constants';
import { strung } from '../sim/combat';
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

/** Moves as the profiles number them: 0 basic attack, 1-5 the number keys, 6 up and 7 down with the basic attack. */
const press = (n: number) => (n === 0 ? IN_ATTACK : n === 6 ? IN_ATTACK | IN_UP : n === 7 ? IN_ATTACK | IN_DOWN : IN_MOVES[n - 1]);
const slotOf = (n: number) => (n === 0 ? BASIC : n === 6 ? UPTILT : n === 7 ? LOW : n - 1);

export class Cpu {
  private plan: number[] = [];
  private seen: View[][] = [];
  private rng: number;
  private readonly reaction: number;
  private readonly skill: number;
  private respawnWait = -1;
  private dash = false; // the next double tap is on purpose; others are left out
  private slipIn = -1; // frames until it dodges the finisher coming at it; -1 while none is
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
    const out = this.decide(s);
    const me = s.fighters[this.slot];
    const twice = (me.tap > 0 ? IN_RIGHT : me.tap < 0 ? IN_LEFT : 0) & out & ~me.prevInput;
    if (!twice) return out;
    const meant = this.dash;
    this.dash = false;
    return meant ? out : out & ~twice;
  };

  private decide(s: GameState): number {
    this.seen.push(s.fighters.map(viewOf));
    if (this.seen.length > this.reaction + 1) this.seen.shift();
    const late = this.seen[0];
    const me = s.fighters[this.slot];
    if (s.phase !== PHASE.PLAY) return 0;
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
    if (me.state === ST.HITSTUN || me.state === ST.GRABBED || me.state === ST.BREAK) {
      this.plan = [];
      return toCenter | this.wayOut(s, me);
    }
    this.slipIn = -1;
    if (me.state === ST.BURST) return 0;

    // ----- recovery: get back above the main platform -----
    const offstage = me.x < left - 4 || me.x > right + 4 || (!me.grounded && me.y > main.y + 2);
    if (offstage) {
      this.plan = [];
      if (me.state === ST.ATTACK && me.recoveryUsed) return this.recoverDir;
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
      if (far && falling && !me.airDashUsed && me.dashCd === 0 && this.rand() < this.skill) {
        this.dash = true;
        return me.prevInput & steer ? 0 : steer;
      }
      if (!me.recoveryUsed && me.jumpsLeft === 0 && spend) {
        // A teleport from below the stage's top goes straight up: sideways it would end up under the stage.
        const side = ch.moves.m1.teleport && (hugging || me.y > main.y - 40) ? 0 : toCenter; // it falls during startup
        this.recoverDir = side;
        return me.prevInput & IN_MOVES[0] ? side : side | IN_MOVES[0];
      }
      return steer;
    }

    const ready = (n: number) => me.cds[slotOf(n)] === 0 && (n !== 5 || me.weapon > 0 || me.ult);
    // A move landed: carry on the combo, saving 4 for last. Weaker CPUs drop it more often.
    if (me.state === ST.ATTACK && me.moveHit) {
      this.plan = [];
      if (me.queue.length || this.rand() > 0.02 + 0.2 * this.skill * this.skill) return 0;
      const prey = s.fighters[me.target];
      if (openTo(me, prey)) return press(0);
      const cost = (n: number) => (ready(n) ? linkOf(s, me, prey, slotOf(n)) : 0);
      // They may be about to break out: the smart ones stop now and then, and block.
      if (prey.guts >= 1 && prey.comboCount >= BURST_AFTER && me.grounded && this.rand() < 0.12 * this.skill) return this.queue([0, 0, ...Array(16).fill(IN_BLOCK)]);
      if (ch.moveList[me.move].next && cost(0) && this.rand() < 0.6) return press(0);
      // Hit from afar, only the longer moves get there in time. Guts are for when there are enough of them, or for the kill.
      const far = Math.abs(prey.x - me.x) > 90, rich = me.guts > 1.6 || prey.percent > 90;
      const links = (far ? [1, 2, 5] : [0, 1, 2, 3, 5, 6, 7]).filter((n) => cost(n) === 1 || (cost(n) === 2 && rich && this.rand() < this.skill));
      const kill = cost(4) && (!links.length || (prey.percent > 80 && this.rand() < this.skill));
      if (kill) return this.queue(Array(this.rand() < 0.45 * this.skill ? 8 + Math.floor(this.rand() * (WINDUP + DELAY)) : 2).fill(press(4)));
      return links.length ? press(links[Math.floor(this.rand() * links.length)]) : 0;
    }
    const kneeling = s.fighters.find((f) => openTo(me, f));
    if (kneeling && this.rand() < 0.05 + 0.3 * this.skill) return this.queue([press(0), 0]);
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

    // Somebody breaking out: guard first, and then they are open.
    if (t.state === ST.BURST && adx < BURST.r + 20 && this.rand() < 0.5 * this.skill) return this.queue(Array(6).fill(IN_BLOCK));
    // In the air, over their head or right next to them.
    if (!me.grounded && me.state === ST.AIR && Math.abs(dx) < 70 && this.rand() < p.aggression * (0.1 + 0.25 * this.skill)) {
      if (dy < -40 && dy > -170 && ready(7) && me.x > left + 20 && me.x < right - 20) return this.queue([IN_DOWN | IN_ATTACK, 0]);
      if (Math.abs(dy) < 45 && ready(0)) return this.queue([toward | IN_ATTACK, 0]);
    }
    // Under a punch.
    if (me.grounded && t.attacking && adx < 70 && Math.abs(dy) < 30 && ch.moves.low.duck && ready(7) && this.rand() < 0.25 * this.skill) return this.queue([toward | IN_DOWN | IN_ATTACK, 0]);

    // ----- defense: dodge attacks and incoming projectiles -----
    const shot = s.projectiles.some((pr) => pr.owner !== this.slot && Math.abs(pr.y - (me.y - 30)) < 50 && Math.sign(me.x - pr.x) === Math.sign(pr.vx) && Math.abs(me.x - pr.x) < 110);
    if (shot && me.grounded && this.rand() < 0.25 + 0.35 * this.skill) return this.queue([IN_JUMP, IN_JUMP, IN_JUMP, IN_JUMP, toward, toward]);
    if (me.dodgeCd === 0 && ((t.attacking && adx < 95 && Math.abs(dy) < 90) || shot) && this.rand() < p.dodgeChance * this.skill) {
      return this.queue([me.grounded ? IN_DODGE : IN_DODGE | away, 0]);
    }

    // Block while the guard can still take something. Most hits come too fast to react to, so up close it also guesses.
    const guess = adx < 90 && Math.abs(dy) < 60 && t.state !== ST.HITSTUN && t.state !== ST.BLOCK && this.rand() < 0.2 * p.dodgeChance;
    if (me.grounded && me.posture > POSTURE * 0.5 && (guess || (((t.attacking && adx < 95 && Math.abs(dy) < 90) || shot) && this.rand() < p.dodgeChance)) && this.rand() < this.skill) {
      return this.queue(Array(10 + Math.floor(this.rand() * 10)).fill(IN_BLOCK));
    }

    // ----- offense -----
    // Only a grab gets through a block.
    if (t.state === ST.BLOCK && adx < 110 && Math.abs(dy) < 40 && this.rand() < 0.3 * this.skill) {
      const grab = [1, 2, 3, 4].find((n) => ch.moves[`m${n}`].grab && ready(n));
      if (grab) return this.attack(grab, toward, dy, me.grounded);
    }
    const stunned = t.state === ST.HITSTUN;
    if (stunned && adx < 130 && this.rand() < 0.55 + 0.4 * this.skill) {
      // Follow up while they are still in hitstun.
      if (adx > 60 || (dy > 60 && me.grounded)) return this.queue([toward, toward, toward | (dy > 40 ? IN_JUMP : 0)]);
      return this.attack([0, 1, 2, 4].filter(ready)[0] ?? 0, toward, dy, me.grounded);
    }

    if (touchesOrb(s, me) || (!me.weapon && s.crates.some((c) => touchesCrate(me, c)))) return this.queue([IN_GRAB, 0]);
    // The ultimate: smarter CPUs keep it until it can knock somebody out.
    if (me.ult && ready(5) && adx < p.ult && Math.abs(dy) < 40 && !stunned && this.rand() < (t.percent > 60 * this.skill ? 0.15 : 0.004)) return this.queue([toward | press(5), 0]);
    // Go and get the orb, unless somebody is right here.
    if (s.orb && adx > 70 && this.rand() < 0.3 + 0.6 * this.skill) {
      const [ox, up] = [s.orb.x - me.x, me.y - 30 - s.orb.y];
      if (Math.abs(ox) < 500 && s.orb.x > left && s.orb.x < right) {
        const go = Math.abs(ox) < 15 ? 0 : ox > 0 ? IN_RIGHT : IN_LEFT;
        const jump = up > 50 && Math.abs(ox) < 160 && (me.grounded || (me.jumpsLeft > 0 && me.vy > 0)) && !(me.prevInput & IN_JUMP);
        return jump ? this.queue([go | IN_JUMP, go | IN_JUMP, go | IN_JUMP, go]) : go;
      }
    }
    // Shoot at a target on one of the eight lines the gun can aim along.
    const gun = gunLoaded(me);
    if (gun && ready(0) && adx + Math.abs(dy) > 70 && this.rand() < 0.02 + 0.08 * this.skill) {
      const side = IN_AIM[dx > 0 ? 1 : 0];
      const vert = IN_AIM[dy > 0 ? 2 : 3];
      const aim = Math.abs(dy) < 30 ? side : adx < 25 ? vert : Math.abs(adx - Math.abs(dy)) < 40 ? side | vert : 0;
      if (aim) return this.queue([IN_ATTACK | aim, 0]);
    }
    // Throw a held weapon (or an empty gun) from mid range, facing the target first.
    if (me.weapon && !gun && adx > 110 && adx < 300 && Math.abs(dy) < 60 && this.rand() < 0.04 + 0.08 * this.skill) {
      const facing = (dx >= 0) === (me.facing > 0);
      return this.queue([...(facing ? [] : [toward, 0]), IN_GRAB, 0]);
    }

    if (p.shoots && adx > 170) {
      let mine = 0;
      for (const pr of s.projectiles) if (pr.owner === this.slot) mine++;
      if (mine < 2 && ready(3) && this.rand() < p.aggression * 0.35) return this.queue([toward | press(3), 0]);
    }

    // Reel in someone who is on the thread and out of reach.
    const leash = ch.moves.m2.leash;
    if (leash && adx > 100 && ready(2) && strung(s, me, s.fighters[target], leash) && this.rand() < 0.02 + 0.1 * this.skill) return this.queue([toward | press(2), 0]);

    // Rushing off the stage with no way back is a self-destruct.
    const risky = !me.grounded && me.recoveryUsed && (toward === IN_RIGHT ? right - me.x : me.x - left) < 250;
    const favorites = me.weapon && !me.ult ? [...p.favorites, { move: 5, range: [0, 130, 80, 50][me.weapon], height: 0 }] : [...p.favorites];
    favorites.push({ move: 7, range: ch.moves.low.hitboxes.at(-1)!.x > 0 ? ch.moves.low.hitboxes.at(-1)!.x + 8 : 34 });
    const opts = favorites.filter((fv) => ready(fv.move) && !(risky && (fv.move === 2 || fv.move === 5)) && adx <= fv.range + 10
      && (fv.height ? dy > fv.height - 45 && dy < fv.height + 35 : dy > -40 && dy < 90));
    if (opts.length && this.rand() < p.aggression * (0.4 + 0.6 * this.skill)) {
      // Once the target is at KO percent, smarter CPUs go for the finisher.
      const killing = t.percent > 95 && opts.some((fv) => fv.move === 4) && this.rand() < 0.6 * this.skill;
      const fv = opts[Math.floor(this.rand() * opts.length)];
      const move = killing ? 4 : fv.move;
      // Now and then it charges a finisher for a while.
      const hold = move === 4 && ch.moves.m4.charge ? Math.floor(this.rand() * this.rand() * 50) : 0;
      return this.attack(move, toward, dy, me.grounded, hold);
    }

    // ----- movement -----
    if (ch.breath && me.breath < ch.breath && me.grounded && adx > 190 && !ROSTER[s.fighters[target].char].cpu.shoots) return 0; // nobody near: stand still and hold his breath
    if (dy > 90 && me.grounded && this.rand() < 0.08) return this.queue([IN_JUMP, IN_JUMP, IN_JUMP, IN_JUMP, toward, toward]);
    if (dy < -60 && !me.grounded && me.vy > 0) return IN_DOWN; // drop toward them (fast fall)
    if (adx > p.preferredDist + 25) {
      // Dash in from afar, unless that would end over the edge.
      const room = toward === IN_RIGHT ? right - me.x : me.x - left;
      if (adx > p.preferredDist + 130 && room > 200 && me.dashCd === 0 && (me.grounded || !me.airDashUsed) && this.rand() < 0.15 * this.skill) {
        this.dash = true;
        const strike = adx < 260 && ready(0) && this.rand() < 0.6;
        return this.queue(strike ? [0, toward, 0, toward, toward, toward | IN_ATTACK, 0] : [0, toward, 0, toward, toward, toward]);
      }
      if (me.grounded && !nearEdge(toward)) return this.queue(Array(4 + Math.floor(this.rand() * 6)).fill(toward));
      return toward;
    }
    if (adx < p.preferredDist - 40 && p.preferredDist > 100 && !nearEdge(away)) return this.queue(Array(5).fill(away));
    if (this.rand() < 0.05) return this.queue([IN_JUMP, IN_JUMP, toward, toward]);
    return this.rand() < 0.5 ? 0 : toward;
  }

  /** What it does while it is being hit: slip the finisher, break out, shake off a grab. */
  private wayOut(s: GameState, me: Fighter): number {
    const blow = me.state === ST.HITSTUN ? doomedBy(s, me) : undefined;
    if (blow) {
      if (this.slipIn < 0) { // decided when it starts: how well it can tell when it will land, and whether it dares
        const off = Math.floor((this.rand() - 0.5) * 2 * (3 + 14 * (1 - this.skill)));
        this.slipIn = this.rand() < 0.12 + 0.4 * this.skill ? Math.max(1, WINDUP - (SLIP_WINDOW >> 1) + off) : 999;
      }
      return --this.slipIn === 0 ? IN_DODGE : 0;
    }
    this.slipIn = -1;
    if (me.prevInput & (IN_DODGE | IN_GRAB)) return 0;
    if (me.state === ST.GRABBED) return this.rand() < 0.05 * this.skill ? IN_GRAB : 0;
    return me.state === ST.HITSTUN && me.guts >= 1 && me.comboCount >= BURST_AFTER && this.rand() < 0.022 * this.skill ? IN_DODGE : 0;
  }

  private queue(seq: number[]) {
    this.plan = seq.slice(1);
    return seq[0];
  }

  /** Inputs that perform a move, jumping first if the target is above. */
  private attack(move: number, toward: number, dy: number, grounded: boolean, hold = 0): number {
    const input = toward | press(move);
    if (grounded && dy > 40 && move !== 1) return this.queue([IN_JUMP, IN_JUMP, IN_JUMP, IN_JUMP, toward, toward, input, 0]);
    return this.queue([...Array(hold).fill(input), input, 0]);
  }
}
