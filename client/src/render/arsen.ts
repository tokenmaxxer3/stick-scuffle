// Arsen's hands: which weapon belongs to which move, where it points on every frame, what it leaves in the air, and where it goes
// when he takes the next one. Only pictures; the simulation knows nothing of this. The weapons themselves are painted in armory.ts.
import { ST } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import { platformX, STAGES } from '../sim/stages';
import type { Fighter, GameState } from '../sim/types';
import { along, drawArm, drawHeld, flatArm, HUE, LIGHT, SIZE, TIP, type Arm, type Held } from './armory';
import { cut } from './cinema';
import type { Figure } from './figure';
import { fidgeting } from './life';
import type { Motion } from './motion';
import { hash, type Ctx } from './paint';
import { twinkle } from './powers';
import { glow } from './downpour';

/** [when, as in poses.ts; where it points, 0 ahead and 90 up; how far the hand has slid toward the tip]. */
type Grip = [at: number, ang: number, slide?: number];
export interface Hold {
  arm: Arm;
  /** 6 the near hand, 4 the far one, 2 for what he sits on. */
  at?: 4 | 2;
  keys: Grip[];
  /** The other hand is on it too, so far toward the tip from this one. */
  both?: number;
  flip?: true;
  /** Round and round overhead, seen at this slant. */
  tilt?: number;
  /** He has it only from here on, or up to there. */
  from?: number; till?: number;
  size?: number;
}
/** A turn a frame would look like nothing at all: this many degrees per unit of `at` is what whirls. */
export const HOLDS: Record<string, Hold[]> = {
  a1: [{ arm: 'katana', keys: [[0, -170], [0.55, -162], [0.85, -158], [1, 6], [1.4, 34], [2.2, 44]], flip: true }],
  a2: [{ arm: 'dagger', keys: [[0, 110], [0.55, 128], [1, -24], [1.45, -60], [2.3, -110]] }, { arm: 'dagger', at: 4, keys: [[0, -150], [0.55, -170], [1.3, -160], [1.75, 6], [2.3, 24]], flip: true }],
  a3: [{ arm: 'trident', keys: [[0, 10], [0.5, 2, -8], [0.9, 0, -14], [1, 0, 0], [2.2, 0, 0], [3, 14, 6]], both: -30 }],
  a4: [{ arm: 'scythe', keys: [[0, -120], [0.5, -168], [0.86, -176], [1, -62], [1.5, 34], [2, 104], [2.5, 122], [3, 96]], both: -24, flip: true }],
  up: [{ arm: 'claws', keys: [[0, -60], [0.6, -80], [1, 40], [1.6, 92], [2.4, 98]] }, { arm: 'claws', at: 4, keys: [[0, -90], [0.6, -110], [1, -20], [1.6, 84], [2.4, 92]] }],
  low: [{ arm: 'moon', keys: [[0, 30], [0.6, 24], [1, -6], [2, -6], [3, 20]] }],
  rush: [{ arm: 'bike', at: 2, keys: [[0, 0]], from: 0.42, till: 2.3 }],
  air: [{ arm: 'pistol', keys: [[0, 0]] }, { arm: 'pistol', at: 4, keys: [[0, 180]], flip: true }],
  dive: [{ arm: 'longsword', keys: [[0, 60], [0.35, 100], [0.62, 96], [0.95, -92], [2, -90], [3, -90]], both: 9 }],
  m1: [{ arm: 'staff', keys: [[0, 0], [0.6, 10], [1, 120], [2, 760], [2.6, 880], [3, 900]], tilt: 0.28, size: 1.16 }], // any faster, and it would seem to stand still or go backwards
  m2: [{ arm: 'stick', keys: [[0, 60], [0.55, 150], [1, 0], [2.2, -4], [3, 40]], size: 1.4 }, { arm: 'stick', at: 4, keys: [[0, -120], [3, -120]], size: 1.4 }],
  m2t: [{ arm: 'stick', keys: [[0, 0], [0.2, 30], [0.43, 90], [0.56, 140], [0.7, 96], [0.82, 80], [1, -40], [3, -30]], both: 10, size: 1.5 }], // the other one is where the chain ends: across whoever is in it
  m3: [{ arm: 'gun', keys: [[0, 60], [0.3, 18], [0.6, 0], [1, 0], [1.1, 24], [1.6, 30], [2.3, 4], [3, 10]], both: 26 }],
  m4: [{ arm: 'greatsword', keys: [[0, 200], [0.18, 192], [0.4, 170], [0.62, 128], [0.94, 142], [1, 4], [1.5, -14], [2.2, -14], [2.7, 10], [3, 40]], both: -9 }],
  ult: [{ arm: 'trident', keys: [[0, 90], [0.4, 90], [0.5, 90], [0.62, 76], [0.78, 12], [0.95, 8], [1, 0]], from: 0.36, till: 0.999 }],
  ult2: [{ arm: 'greatsword', keys: [[0, 142], [0.984, 142], [1, 4], [1.6, -14], [3, 0]], both: -9 }],
};
const smooth = (k: number) => k * k * (3 - 2 * k);
/** What is in his hands at `at` of a move. */
export function heldIn(move: string, at: number, holds = HOLDS): Held[] {
  return (holds[move] ?? []).filter((h) => at >= (h.from ?? 0) && at < (h.till ?? 9)).map((h) => {
    const K = h.keys, i = Math.max(0, K.findIndex(([t]) => t > at) - 1 + (K[K.length - 1][0] <= at ? K.length + 1 : 0)), a = K[Math.min(i, K.length - 1)], b = K[Math.min(i + 1, K.length - 1)], q = b[0] > a[0] ? Math.max(0, Math.min(1, (at - a[0]) / (b[0] - a[0]))) : 0, k = b[0] === 1 ? q * q : h.tilt ? q : smooth(q);
    return { arm: h.arm, at: h.at ?? 6, ang: a[1] + (b[1] - a[1]) * k, slide: (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * k, both: h.both, flip: h.flip, tilt: h.tilt, size: h.size };
  });
}

/** How each lies in the picture of its move: [turned by, how big, where its middle is, and whether there are two of them, crossed]. */
const LIES: Partial<Record<Arm, [turn: number, size: number, x: number, y: number, two?: boolean]>> = {
  katana: [-52, 1.02, 27, -5], dagger: [-56, 1.7, 10, 0, true], trident: [-52, 0.9, 34, 0], scythe: [-58, 0.9, 20, 12], claws: [-62, 1.36, 12, 0, true], moon: [-24, 1.12, 0, 0], bike: [-10, 0.78, 0, -26],
  pistol: [-46, 1.5, 11, 3, true], longsword: [-52, 0.86, 36, 0], staff: [-50, 0.76, 0, 0], stick: [-52, 1.6, 13, 0, true], gun: [-44, 0.8, 34, 0], greatsword: [-50, 0.8, 34, 0],
};
/** The weapon that belongs to a move, for the picture on its button: 100 by 100, over the color of its light. */
export function emblem(c: Ctx, move: string): string | undefined {
  const arm = HOLDS[move]?.[0].arm, lies = arm && LIES[arm];
  if (!lies) return;
  const [turn, size, x, y, two] = lies, [deep, mid] = HUE[arm];
  c.fillStyle = '#17102a'; c.fillRect(0, 0, 110, 110);
  c.fillStyle = deep; for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; c.beginPath(); c.moveTo(46, 54); c.lineTo(46 + Math.cos(a - 0.17) * 120, 54 + Math.sin(a - 0.17) * 120); c.lineTo(46 + Math.cos(a + 0.17) * 120, 54 + Math.sin(a + 0.17) * 120); c.fill(); }
  glow(c, LIGHT[arm], 47, 52, 62, 0.75);
  for (const way of two ? [-1, 1] : [1]) for (const back of [true, false]) {
    c.save(); c.translate(47 + (back ? 3 : 0), 51 + (back ? 4 : 0)); c.scale(way, 1); c.rotate((turn * Math.PI) / 180); c.scale(size, size); c.translate(-x, -y);
    if (back) flatArm(c, arm, 'rgba(8,4,20,0.7)'); else drawArm(c, arm);
    c.restore();
  }
  return mid;
}

/** How far each reaches back from the hand, for those he can lean on, and whether it is the point that goes into the ground. */
const PLANTED: Partial<Record<Arm, [end: number, point: boolean]>> = { trident: [50, false], scythe: [52, false], staff: [78, false], katana: [74, true], longsword: [104, true], greatsword: [114, true] };
/** How he carries what he has just used: in the far hand, trailing behind him. */
const TRAILING: Partial<Record<Arm, number>> = { katana: 196, trident: 204, scythe: 172, longsword: 200, staff: 206, gun: 158, greatsword: 208, dagger: 210, claws: 230, stick: 214, pistol: 200 };
/** Looking along the blade: when, and where it points. */
const BLADE: [number, number][] = [[8, 70], [28, 8], [84, 8], [96, -6], [118, 4]];
const pace = (t: number, keys: [number, number][]) => { const i = Math.max(0, keys.findIndex(([at]) => at > t) - 1), [a, b] = [keys[i], keys[i + 1] ?? keys[i]]; return a[1] + (b[1] - a[1]) * smooth(Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1)))); };
/** Up it goes, twice around, and into his hand again. */
const tossed = (t: number) => { const up = t > 27 && t < 57 ? (t - 27) / 30 : t > 65 && t < 95 ? (t - 65) / 30 : -1; return up < 0 ? { ang: 68 } : { ang: 68 + 720 * up, lift: 300 * up * (1 - up) }; };
const FREE = new Set<number>([ST.IDLE, ST.RUN, ST.AIR, ST.LAND, ST.JUMPSQUAT, ST.DASH, ST.DODGE]);
const KEPT = 70; // frames he goes on carrying the last one
const LYING = 58; // frames a dropped one stays

interface Loose { arm: Arm; x: number; y: number; vx: number; vy: number; ang: number; spin: number; way: number; flip: boolean; size: number; age: number; stuck: boolean; floor: number }
/** One that has hit somebody and stayed with them, or, `gone` frames ago, has gone through them. */
interface Left { arm: Arm; age: number; gone: number }
interface Wake { arm: Arm; age: number; q: [number, number, number, number] }

/** Everything of his that is not in the simulation: one of these for every Arsen in the fight. */
export class Rack {
  held: Held[] = [];
  /** Frames he has had it, for the glint it comes with. */
  since = 0;
  private last: Arm | null = null;
  private kept = 0;
  private at = -1; // where the move was a frame ago: in a hit pause nothing moves
  private loose: Loose[] = [];
  private wakes: Wake[][] = [[], []];
  /** Frames since his feet touched the ground. */
  landed = 0;
  private before: ({ ang: number; x: number; y: number; h: Held } | null)[] = [null, null];

  /** What he holds now; before the figure moves. */
  hold(f: Fighter, m: Motion, won: boolean) {
    const was = this.held, key = m.at >= 0 ? ROSTER[f.char].moveKeys[f.move] : '';
    let now: Held[] = [];
    if (won) now = [{ arm: 'greatsword', at: 6, ang: -90, both: 2, sunk: true }, { arm: 'hat', at: 0, ang: 0 }];
    else if (f.weapon) now = [];
    else if (m.at >= 0) { now = heldIn(key, m.at); if (key === 'dive' && f.grounded) now[0].sunk = true; }
    else if (f.state === ST.BLOCK) now = [{ arm: 'moon', at: 6, ang: 4 }];
    else if (FREE.has(f.state)) now = this.carried(f, m);
    const main = now[0]?.arm ?? null;
    if (main !== (was[0]?.arm ?? null)) {
      if (f.state === ST.IDLE && m.stood > 330) this.stand(was[0], f, m); // he lets go of it for a moment, and it stays where it is
      else if (was.length && this.since > 3) for (const h of was) this.drop(h, f);
      this.since = 0;
    } else this.since++;
    if (m.at >= 0 && main && main !== 'hat') { this.last = main; this.kept = KEPT; }
    else if (this.kept > 0 && f.state !== ST.IDLE) this.kept--;
    this.held = now;
  }

  private carried(f: Fighter, m: Motion): Held[] {
    const arm = this.last;
    if (f.state === ST.IDLE) {
      const [at, which] = fidgeting('arsen', m.stood);
      if (at >= 8 && at < 118) return which ? [{ arm: 'katana', at: 6, ang: pace(at, BLADE), both: at > 24 && at < 88 ? 34 : undefined }] : [{ arm: 'dagger', at: 6, ...tossed(at) }];
      if (m.stood < 5 && arm && this.kept > 0 && this.held.length) return this.held;
      const lean = arm && this.kept > 0 && PLANTED[arm] ? arm : 'trident', [end, point] = PLANTED[lean]!, s = SIZE[lean];
      if (m.stood < 12 && !this.kept) return [];
      const high = 62; // his hand, over the ground
      return [{ arm: lean, at: 6, ang: point ? -90 : 90, slide: point ? 0 : high / s - end, sunk: point }];
    }
    if (!arm || this.kept <= 0 || TRAILING[arm] === undefined || f.state === ST.DODGE) return [];
    const way = TRAILING[arm]!, up = f.state === ST.AIR ? -14 : 0, b = Math.sin(m.stood * 0.1);
    return [{ arm, at: 4, ang: way + up + b, flip: true }];
  }

  private stand(h: Held | undefined, f: Fighter, m: Motion) {
    const b = this.before[0];
    const [end, point] = (h && PLANTED[h.arm]) ?? [0, false];
    if (h && b && end && fidgeting('arsen', m.stood)[0] < 20) this.loose.push({ arm: h.arm, x: b.x - f.facing * 5, y: point ? b.y : f.y - end * SIZE[h.arm], vx: 0, vy: 0, ang: -h.ang, spin: 0, way: f.facing, flip: !!h.flip, size: SIZE[h.arm], age: LYING - 122, stuck: true, floor: f.y });
  }
  private drop(h: Held, f: Fighter) {
    const b = this.before[h.at === 4 ? 1 : 0];
    if (!b || h.arm === 'hat' || this.loose.length > 7) return;
    this.loose.push({ arm: h.arm, x: b.x, y: b.y, vx: -f.facing * (1.6 + hash(b.x) * 1.4) + f.vx * 0.25, vy: h.arm === 'bike' ? -1 : -4.6 - hash(b.y) * 1.6, ang: -h.ang * f.facing + (f.facing < 0 ? 180 : 0), spin: -f.facing * (h.arm === 'bike' ? 3 : 17), way: f.facing, flip: !!h.flip, size: h.size ?? SIZE[h.arm], age: 0, stuck: false, floor: 0 });
  }

  /** Time stands still for him and somebody else: nothing he swung before that hangs in the air. */
  hush() { this.wakes = [[], []]; }

  private left: Left[][] = [[], [], [], []];
  private at0: [number, number] = [0, 0];
  private way = 1;
  private turned = { rot: 0, turn: 0 };
  /** The place `dist` along what he has in his near or far hand, from his feet, +x ahead. */
  tip(dist: number, far = false): [number, number] {
    const b = this.before[far ? 1 : 0]; if (!b) return [30, -42];
    const [x, y] = along(b.h, b, this.way, this.turned, dist);
    return [(x - this.at0[0]) * this.way, y - this.at0[1]];
  }
  /** Keeps up with what he has left hanging in the air: the simulation only counts them. */
  protected stay(s: GameState, f: Fighter) {
    const now = f.state === ST.ATTACK ? HOLDS[ROSTER[f.char].moveKeys[f.move]]?.[0].arm : undefined;
    s.fighters.forEach((v, i) => {
      const l = this.left[i] ??= [], here = l.filter((q) => q.gone < 0), n = v.markBy === f.slot && v.state !== ST.DEAD && v.state !== ST.OUT ? v.marks : 0;
      for (const q of l) { q.age++; if (q.gone >= 0) q.gone++; }
      for (let k = here.length; k < n; k++) l.push({ arm: [now, 'gun', 'trident', 'katana', 'longsword'].find((a): a is Arm => !!a && !l.some((q) => q.arm === a && q.gone < 0)) ?? 'katana', age: 0, gone: -1 });
      if (n < here.length) { if (n || !v.hitstop) here.slice(n).forEach((q) => l.splice(l.indexOf(q), 1)); else for (const q of here) q.gone = 0; }
      this.left[i] = l.filter((q) => q.gone < 34);
    });
  }

  /** After the figure has moved: what cuts leaves a sheet of light behind, what was dropped falls. */
  follow(s: GameState, f: Fighter, fig: Figure, m: Motion) {
    const t = this.turned = { rot: m.rot, turn: m.turn }, swung = m.at >= 0;
    this.at0 = [f.x, f.y]; this.way = f.facing; this.landed = f.grounded ? this.landed + 1 : 0;
    this.stay(s, f);
    this.held.forEach((h) => {
      const side = h.at === 4 ? 1 : 0, p = fig.pts[h.at];
      if (!p || h.at === 0) return;
      const now = { ang: h.ang, x: p.x, y: p.y, h }, last = this.before[side];
      if (swung && m.at > 0.86 && m.at !== this.at && last && last.h.arm === h.arm && h.arm !== 'bike' && h.arm !== 'gun') {
        const far = Math.abs(h.ang - last.ang) * 0.9 + Math.hypot(p.x - last.x - f.vx, p.y - last.y - f.vy) * 1.2, n = far > 14 ? Math.min(14, Math.ceil(far / 9)) : 0, [tip, cut] = TIP[h.arm];
        for (let i = 1; i <= n; i++) {
          const k = i / n, at = { ...h, ang: last.ang + (h.ang - last.ang) * k, slide: (last.h.slide ?? 0) + ((h.slide ?? 0) - (last.h.slide ?? 0)) * k }, q = { x: last.x + (p.x - last.x) * k, y: last.y + (p.y - last.y) * k };
          this.wakes[side].push({ arm: h.arm, age: 0, q: [...along(at, q, f.facing, t, tip), ...along(at, q, f.facing, t, tip * (1 - cut))] });
        }
      }
      this.before[side] = now;
    });
    if (!this.held.length) this.before = [null, null];
    this.at = m.at;
    for (const w of this.wakes) { for (const q of w) if (f.hitstop === 0 || q.age > 3) q.age++; while (w.length && w[0].age > 8) w.shift(); }
    const ground = (x: number, y: number) => Math.min(...STAGES[s.stage].platforms.filter((p) => { const left = platformX(p, s.frame); return x > left && x < left + p.w && p.y >= y - 14; }).map((p) => p.y), Infinity);
    this.loose = this.loose.filter((l) => l.age < LYING);
    for (const l of this.loose) {
      l.age++;
      if (l.stuck) continue;
      l.vy += 0.72; l.x += l.vx; l.y += l.vy; l.ang += l.spin;
      const floor = ground(l.x, l.y - l.vy);
      if (l.vy > 0 && l.y > floor - 26) { l.stuck = true; l.floor = floor; l.y = floor - (l.arm === 'bike' ? 0 : 30 + 16 * hash(l.x)); l.ang = l.arm === 'bike' ? 0 : 90 + (hash(l.x + 3) - 0.5) * 64; } // point first
    }
  }

  /** Behind everybody: what he has let go of. */
  drawLoose(c: Ctx) {
    for (const l of this.loose) {
      const gone = Math.max(0, (l.age - LYING + 16) / 16);
      c.save(); c.globalAlpha *= (1 - gone) * 0.92; c.translate(l.x, l.y);
      if (l.stuck && l.arm !== 'bike') { c.beginPath(); c.rect(-200, -300, 400, 300 + l.floor - l.y); c.clip(); }
      const h: Held = { arm: l.arm, at: 6, ang: -l.ang, flip: l.flip, size: l.size };
      drawHeld(c, h, { x: 0, y: 0 }, 1, { rot: 0, turn: 0 });
      c.restore();
    }
  }
  /** What has hit them hangs in the air around them, pointing at them, until the greatsword calls it in. */
  drawLeft(c: Ctx, s: GameState, time: number) {
    s.fighters.forEach((v, i) => {
      const l = this.left[i]; if (!l?.length) return;
      const [x, y] = [v.x, v.y - ROSTER[v.char].stats.height * 0.55], late = v.markLeft < 60 && v.markLeft % 14 < 6;
      l.forEach((q, k) => {
        const [tip] = TIP[q.arm], size = SIZE[q.arm] * (tip > 90 ? 0.62 : tip > 60 ? 0.74 : 0.95), a = [-2.62, -0.52, -1.57][k % 3] + 0.09 * Math.sin(time * 0.05 + k * 2);
        const gone = q.gone >= 0 ? q.gone - k * 3 : -1, came = Math.min(1, q.age / 9), into = gone >= 0 ? Math.min(1, gone / 3) ** 2 : 0;
        if (gone > 28) return;
        const far = (54 + 5 * Math.sin(time * 0.09 + k * 1.7) + 46 * (1 - came) + (gone < 0 && q.gone >= 0 ? 16 : 0) /* draws back first */) * (1 - into) - 26 * into, hand = far + tip * size;
        c.save(); c.globalAlpha *= came * (late && gone < 0 ? 0.35 : 1) * (gone > 18 ? 1 - (gone - 18) / 10 : 1);
        if (gone < 0) glow(c, LIGHT[q.arm], x + Math.cos(a) * (far + tip * size * 0.4), y + Math.sin(a) * (far + tip * size * 0.4), 40, 0.75);
        drawHeld(c, { arm: q.arm, at: 6, ang: 0, size }, { x: x + Math.cos(a) * hand, y: y + Math.sin(a) * hand }, 1, { rot: (a * 180) / Math.PI + 180, turn: 0 });
        c.restore();
        if (gone >= 0 && gone < 9) { cut(c, x, y, a, 7 * (1 - gone / 9), 1, HUE[q.arm], 120); twinkle(c, x, y, 30 * (1 - gone / 9), a, '#ffffff'); }
      });
    });
  }
  /** The light his weapons drag through the air. */
  drawWakes(c: Ctx, f: Fighter) {
    if (!this.wakes.some((w) => w.length)) return;
    c.save();
    if (f.grounded) { c.beginPath(); c.rect(f.x - 500, f.y - 600, 1000, 603); c.clip(); } // it stops at the ground
    for (const w of this.wakes) sheet(c, w);
    c.restore();
  }
  /** It comes out of nowhere with a glint, and there is always some light running along it. */
  drawGlint(c: Ctx, fig: Figure, m: Motion, way: number, time: number) {
    const h = this.held[0], p = h && fig.pts[h.at];
    if (!p || h.arm === 'bike' || h.arm === 'hat' || this.since > 9) return;
    const k = this.since / 9, [x, y] = along(h, p, way, m, TIP[h.arm][0] * (0.2 + 0.8 * k));
    glow(c, LIGHT[h.arm], x, y, 26 * (1 - k), 0.8);
    twinkle(c, x, y, 20 * Math.sin(Math.PI * Math.min(1, k + 0.2)), time * 0.05, '#ffffff');
  }
}

/** A sheet of light over `w`, oldest first: dark at the edge, white where the blade is. */
function sheet(c: Ctx, w: readonly Wake[]) {
  const n = w.length;
  if (n < 3) return;
  const [deep, mid, hot] = HUE[w[n - 1].arm], was = c.globalAlpha;
  const layer = (color: string, depth: number, from: number, a: number, pow: number) => {
    const s = Math.floor(n * from); if (n - s < 3) return;
    c.globalAlpha = was * a; c.fillStyle = color; c.beginPath();
    for (let i = s; i < n; i++) c.lineTo(w[i].q[0], w[i].q[1]);
    for (let i = n - 1; i >= s; i--) { const [x, y, u, v] = w[i].q, k = depth * ((i - s) / (n - 1 - s)) ** pow; c.lineTo(x + (u - x) * k, y + (v - y) * k); }
    c.fill();
  };
  const age = w[n - 1].age, a = age > 1 ? 1 - (age - 1) / 8 : 1;
  layer('#120a1c', 1.08, 0, 0.5 * a, 1.1); layer(deep, 0.98, 0, 0.85 * a, 1.3); layer(mid, 0.62, 0.12, 0.95 * a, 1.6); layer(hot, 0.26, 0.3, a, 1.9);
  c.strokeStyle = hot; c.lineWidth = 1.5;
  for (const [k, from] of [[0.5, 0.45], [0.74, 0.62]] as const) { c.globalAlpha = was * 0.6 * a; c.beginPath(); for (let i = Math.floor(n * from); i < n; i++) { const [x, y, u, v] = w[i].q; c.lineTo(x + (u - x) * k, y + (v - y) * k); } c.stroke(); }
  c.globalAlpha = was;
}
