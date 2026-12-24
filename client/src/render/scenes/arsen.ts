// Choose Your Weapon: after "Weapon Master 5", with one weapon after the other, each shown, used and left behind. Slow enough to see every one of them.
// The seconds are those of arsen.mp3, which scripts/arsen_sound.py puts together: every blow is drawn where it is heard.
// No weapon is ever just there. The shot in which he is done with one runs on, without a cut, until he hits with the next: see "from one weapon to the next".
import { drawArm, flatArm, HUE, LIGHT, SIZE, TIP, type Arm } from '../armory';
import { bleed, blot, bones, clamp, cut, ease, fill, FLOAT, flow, H, held, jolt, lerp, LIGHT as WHITE, LIMP, mix, out, rays, still, W, wave, type Scene, type Shot, type Who } from '../cinema';
import { glow, halo } from '../downpour';
import { FOREGROUND, planted, snowfall } from '../field';
import { blaze, burn, stream } from '../fire';
import { GUSH, POOL } from '../gore';
import { flare, ink, type Pt } from '../kj';
import { calm, hash, poly, TAU, type Ctx } from '../paint';
import { twinkle } from '../powers';
import { boom, FIREBALL, fireball } from '../sets';
import { surge } from '../shinji';
import { between, body, D, DREAD, dread, play, shadow, spot, victim, type Draw } from './drawn';
import { YOU } from './keys';
import { under } from './land';
import { clang, FAR, field, G, grasped, him, INKY, mask, moon, NEAR, PAPER, rush, shock, SKY, tipOf, title, trail, UNIT, VIGNETTE, wash, type Grip, type Him } from './rack';
import { look, smoke } from './stage';

const NIGHT = '#07061a', BLOOD = '#e5142e', RAD = Math.PI / 180;

// ---------- drawings of him ----------

const HE = {
  wait: D([0, 77], [0, 46], 0.2, 0.1, [12, 55, -1], [10, 58, -1], [10, 0, 0.6], [-9, 0, 0.6]),
  low: D([12, 62], [-8, 41], 0.25, 0.5, [-18, 36, -1], [-8, 40, -1], [20, 0, 1.1], [-32, 0, 0.6]),
  up: D([10, 82], [0, 49], -0.35, -0.5, [28, 108, -0.2], [20, 102, -0.4], [16, 0, 0.9], [-24, 0, 0.4]),
  over: D([-8, 80], [0, 48], -0.25, -0.4, [-12, 110, 0.6], [-4, 112, 0.8], [18, 0, 0.9], [-22, 0, 0.5]),
  side: D([20, 64], [-6, 44], 0.25, 0.3, [50, 56, 0], [34, 54, -0.3], [22, 0, 1.1], [-38, 0, 0.3]),
  down: D([24, 58], [-6, 42], 0.5, 0.6, [46, 32, -0.2], [38, 36, -0.2], [24, 0, 1.2], [-38, 0, 0.3]),
  back: D([-4, 70], [-4, 44], 0.2, 0.3, [-30, 64, 0.8], [-20, 60, -0.8], [18, 0, 1], [-26, 0, 0.8]),
  coil: D([10, 44], [-12, 27], 0.1, 0.7, [-26, 40, -1], [28, 24, -0.9], [18, 0, 1.4], [-44, 0, 0.9]),
  dash: D([36, 48], [-2, 40], -0.15, 0.1, [62, 36, 0], [-18, 54, -0.6], [34, 2, 1.2], [-54, 5, 0.2]),
  past: D([18, 48], [-10, 27], 0.55, 0.8, [-28, 44, -0.4], [26, 18, -0.9], [20, 0, 1.4], [-46, 0, 0.6]),
  cross: D([6, 72], [-4, 45], 0.2, 0.3, [18, 70, -1.2], [14, 58, -1.2], [16, 0, 1], [-24, 0, 0.6]),
  stab: D([22, 66], [-6, 45], 0.2, 0.1, [56, 62, 0], [-16, 48, -1], [22, 0, 1.1], [-40, 0, 0.3]),
  open: D([14, 66], [-4, 44], 0.1, -0.2, [40, 84, -0.3], [-30, 50, -0.6], [24, 0, 1.1], [-36, 0, 0.4]),
  fling: D([20, 60], [-8, 42], 0.2, 0.3, [54, 70, 0], [-26, 58, -0.8], [22, 0, 1.2], [-42, 0, 0.3]),
  apart: D([10, 38], [-8, 25], 0.55, 0.9, [40, 22, -0.4], [-34, 30, -0.5], [26, 0, 1.4], [-38, 0, 1.2]),
  knee: D([-2, 60], [-10, 31], 0.35, 0.4, [12, 46, -1.2], [36, 50, -0.6], [22, 0, 1.3], [-30, 0, 1.2]),
  kick: D([-12, 58], [-18, 31], 0.05, 0.1, [2, 48, -1.2], [26, 55, -0.6], [16, 0, 1.3], [-40, 0, 1.1]),
  hip: D([12, 56], [-8, 31], 0.55, 0.7, [0, 34, -1.2], [-6, 32, -1.1], [20, 0, 1.4], [-28, 0, 1.3]),
  drawn: D([34, 44], [-6, 34], -0.1, 0.2, [64, 40, 0], [-22, 30, -0.6], [30, 0, 1.3], [-56, 2, 0.2]),
  stand: D([1, 78], [0, 46], 0.1, 0, [-12, 46, -0.8], [14, 46, -0.8], [9, 0, 0.6], [-9, 0, 0.6]),
  sheath: D([2, 76], [0, 46], 0.4, 0.3, [20, 44, -1], [-6, 45, -1.2], [9, 0, 0.6], [-10, 0, 0.7]),
  shoulder: D([-2, 78], [0, 46], -0.05, 0, [12, 72, -1.4], [-14, 46, -0.9], [12, 0, 0.6], [-12, 0, 0.6]),
  ready: D([2, 62], [-6, 38], 0.25, 0.3, [-24, 80, 0.9], [-14, 76, 0.9], [28, 0, 1.2], [-32, 0, 1.1]),
  // On the way from one to the next.
  pull: D([6, 82], [0, 49], -0.1, -0.2, [16, 96, -0.6], [12, 86, -0.8], [12, 0, 0.8], [-14, 0, 0.6]),
  point: D([6, 76], [-2, 46], 0.15, 0, [38, 72, -0.4], [24, 66, -0.8], [16, 0, 0.9], [-22, 0, 0.5]),
  plant: D([16, 68], [-4, 45], 0.3, 0.4, [30, 78, -0.8], [22, 66, -0.9], [18, 0, 1], [-30, 0, 0.5]),
  hang: D([4, 74], [-3, 46], 0.1, -0.5, [22, 100, -0.3], [-18, 60, -0.8], [8, 2, 0.8], [-14, 6, 0.5]),
  dig: D([18, 46], [-10, 30], 0.4, 0.8, [30, 10, -0.8], [6, 8, -0.8], [16, 0, 1.4], [-34, 0, 1.1]),
  crossed: D([2, 75], [-3, 45], 0.12, 0.1, [34, 44, -1.1], [-2, 46, 0.9], [14, 0, 0.9], [-20, 0, 0.6]),
  leap: D([8, 82], [-4, 52], -0.1, -0.3, [24, 104, -0.4], [-16, 96, 0.4], [12, 24, 1.4], [-20, 8, 0.8]),
  ball: D([14, 64], [-6, 48], 0.7, 1.2, [18, 42, -1.2], [12, 40, -1.2], [14, 28, 1.6], [4, 24, 1.6]),
  spread: D([2, 74], [-2, 46], 0, -0.3, [38, 82, -0.3], [-34, 80, 0.3], [18, 14, 1.2], [-18, 8, 1]),
  taut: D([4, 72], [-4, 44], 0.12, 0.1, [40, 62, -0.5], [-32, 62, 0.5], [22, 0, 1.1], [-28, 0, 0.7]),
  cast: D([-6, 78], [-1, 47], -0.15, -0.3, [-22, 88, 0.7], [18, 52, -0.8], [16, 0, 0.8], [-14, 0, 0.6]),
  grab: D([0, 80], [0, 48], -0.35, -0.2, [18, 114, -0.3], [-12, 50, -0.8], [11, 0, 0.7], [-12, 0, 0.6]),
  perch: D([10, 58], [-6, 34], 0.35, 0.6, [28, 44, -0.8], [-20, 50, -0.8], [8, 0, 1.5], [-6, 0, 1.4]),
  hilt: D([22, 76], [-4, 47], 0.15, 0.1, [57, 94, -0.2], [50, 80, -0.4], [22, 0, 1], [-34, 0, 0.4]),
  heave: D([-10, 72], [-12, 42], -0.1, -0.2, [26, 84, -0.4], [22, 74, -0.6], [22, 0, 1.1], [-26, 0, 1]),
  ride: D([16, 92], [-14, 66], 0.35, 0.8, [38, 76, -0.7], [40, 78, -0.7], [2, 40, 1.4], [-8, 38, 1.4]),
};
const sword = (ang: number, arm: Arm = 'longsword'): Grip[] => [{ arm, ang, both: -11 }];
const daggers = (a: number, b: number): Grip[] => [{ arm: 'dagger', ang: a, size: 1.35 }, { arm: 'dagger', ang: b, hand: 2, size: 1.35, behind: true }];

// ---------- helpers ----------

const shake = (c: Ctx, t: number, k: number, amp: number) => { if (k > 0) jolt(c, t, Math.min(k, 1.1), amp); };
/** One of them as big as you like: the hand at (x, y). */
const big = (c: Ctx, arm: Arm, x: number, y: number, ang: number, s: number, flip = false) => { c.save(); c.translate(x, y); c.rotate(-ang * RAD); c.scale(s, flip ? -s : s); drawArm(c, arm); c.restore(); };
const fist = (c: Ctx, x: number, y: number, r: number) => { c.fillStyle = INKY; c.beginPath(); c.arc(x, y, r * 1.1, 0, TAU); c.fill(); c.fillStyle = '#c3c8e4'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = PAPER; c.beginPath(); c.arc(x + r * 0.12, y - r * 0.14, r * 0.84, 0, TAU); c.fill(); };
const gleam = (c: Ctx, arm: Arm, x: number, y: number, r: number, turn = 0) => { if (r <= 0) return; glow(c, LIGHT[arm], x, y, r * 1.6, 0.9); twinkle(c, x, y, r, turn, '#ffffff'); };
const ache = (foe: Who, mood: 'calm' | 'angry' | 'hurt' | 'dizzy' = 'hurt') => victim(foe, mood);
/** What he has already used stands where he left it. */
const LEFT: [number, Arm, number][] = [[96, 'longsword', -9], [590, 'dagger', 14], [706, 'stick', -12], [44, 'gun', 9], [150, 'scythe', 6], [654, 'katana', -7]];
/** The `n`th of them, or the other one if there are two: x, y, how it leans, how big. */
const placed = (n: number, other = false) => { const [x, arm, lean] = LEFT[n], small = arm === 'dagger' || arm === 'stick'; return [x + (other ? 28 : 0), G - 22 + 5 * (n % 2), other ? -lean : lean, small ? 1.9 : 1.25] as const; };
const mound = (c: Ctx, x: number, y: number, w = 15) => { c.fillStyle = '#aab4ea'; c.beginPath(); c.ellipse(x, y, w, w * 0.24, 0, 0, TAU); c.fill(); };
const left = (c: Ctx, n: number, dx = 0) => LEFT.slice(0, n).forEach(([, arm], i) => { for (const other of arm === 'dagger' || arm === 'stick' ? [true, false] : [false]) { const [x, y, lean, s] = placed(i, other); glow(c, LIGHT[arm], x + dx, y - 40, 70, 0.45); planted(c, arm, x + dx, y, s, lean, 0, undefined, false); mound(c, x + dx, y + 1); } });
/** The drawings at the moment it counts: nothing but shapes, held for a moment each. True while one of them is up. */
function stamps(c: Ctx, t: number, at: number, [x, y]: Pt, colors: [bg: string, blot: string, shape: string][], cast: (color: string) => void, seed: number, each = 1 / 15): boolean {
  const i = Math.floor((t - at) / each + 1e-6); if (i < 0 || i >= colors.length) return false;
  const [bg, spot, shape] = colors[calm ? 0 : i];
  c.save(); fill(c, bg); const z = 1.06 + 0.06 * i; c.translate(x, y); c.rotate(0.02 * (i % 2 ? 1 : -1)); c.scale(z, z); c.translate(-x, -y);
  rays(c, x, y, spot, seed + i, 900); blot(c, x, y, 150 - 20 * i, 116 - 12 * i, 200, seed + i * 7, spot); cast(shape); c.restore();
  return true;
}
/** Snow thrown up: one cloud with a dark side, and lumps that fly on. */
const puffs = (c: Ctx, x: number, y: number, wide: number, k: number, seed: number, n = 13) => {
  if (k <= 0 || k >= 1) return;
  const go = out(k), size = (wide / 110) * (0.6 + 0.6 * go) * (1 - k ** 3), bits = Array.from({ length: n }, (_, i) => { const q = hash(seed + i) * 2 - 1; return [x + q * wide * (0.25 + 0.95 * go), y - (1 - q * q) * wide * 0.34 * go * (0.5 + hash(seed + i * 5)), (7 + 13 * hash(seed + i * 3)) * size * (1.15 - 0.5 * Math.abs(q))]; });
  c.globalAlpha = clamp((1 - k) * 2.6);
  for (const [dx, dy, m, color] of [[0, 1, 1.13, '#4a5199'], [0, 0, 1, '#9da8e4'], [-1.5, -3, 0.82, '#e9edff']] as const) { c.fillStyle = color; c.beginPath(); for (const [px, py, r] of bits) { c.moveTo(px + dx + r * m, py + dy); c.arc(px + dx, py + dy, Math.max(0, r * m), 0, TAU); } c.fill(); }
  c.fillStyle = '#e9edff'; for (let i = 0; i < n; i++) { const a = -Math.PI * (0.08 + 0.84 * hash(seed + i * 9)), d = wide * (0.5 + 0.8 * hash(seed + i * 11)) * go, l = 4.5 * (1 - k) * (0.5 + hash(seed + i)); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 + wide * 0.5 * k * k, l, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
};

/** One blow: how he winds up and where it ends, and where whatever he holds points before and after. */
interface Strike { at: number; a: Draw; b: Draw; from: number; to: number; foe: Draw; push?: number; up?: number; rot?: number; r?: number; w?: number }
interface Bout { arm: Arm; way: number; x: number; gap: number; s: number; at: number; hold: (ang: number) => Grip[]; plan: Strike[]; zoom?: [number, number]; mood?: number; left?: number; clangs?: number[]; /** What he has only just let go of. */ stands?: (c: Ctx) => void; /** How big the sparks are. */ spark?: number; seed: number }
/** Him against them, blow by blow: the windup is slow, the blow takes two pictures, and then everything stands still. */
const bout = (o: Bout): Shot => (c, t, foe, _m, from) => {
  const u = t - from, { plan, way, s, arm } = o, lead = 0.067, i = Math.max(0, plan.filter((p) => t >= p.at - lead).length - 1), p = plan[i], next = plan[i + 1], first = t < plan[0].at - lead;
  const since = t - p.at, k = clamp((since + lead) / lead);
  let d = first ? p.a : between(p.a, p.b, k), ang = first ? p.from : lerp(p.from, p.to, k);
  if (!first && next && since > 0.1) { const q = ease((since - 0.1) / Math.max(0.05, next.at - lead - p.at - 0.13)); d = between(p.b, next.a, q); ang = lerp(p.to, next.from, q); }
  else if (!first) ang += (p.to > p.from ? 1 : -1) * 7 * out(since / 0.3);
  const pushed = (n: number) => plan.slice(0, n).reduce((a, q) => a + (q.push ?? 0), 0), shoved = first ? 0 : pushed(i) + (p.push ?? 0) * out(since / 0.22), step = first ? 0 : lerp(pushed(i), pushed(i + 1), next ? ease((since - 0.1) / 0.16) : 0);
  const x = o.x + way * step, fx = o.x + way * (o.gap + shoved), lift = first || since < 0 ? 0 : (p.up ?? 0) * Math.sin(Math.PI * clamp(since / 0.62)), hit = !first && since >= 0;
  const cx = (x + fx) / 2, z = lerp(o.zoom?.[0] ?? 1.25, o.zoom?.[1] ?? 1.45, clamp(u / 1.2)) + (hit ? 0.07 * (1 - out(since / 0.2)) : 0);
  look(c, cx, 214 - lift * 0.3, z, hit ? way * 0.018 * (1 - out(since / 0.2)) : 0); if (hit) shake(c, t, 1 - since / 0.16, 11);
  field(c, o.at + cx * 0.5, t, arm, o.mood ?? 0.5); if (o.left) left(c, o.left); o.stands?.(c);
  under(c, fx, 40 * s * 0.8); under(c, x, 42 * s * 0.8);
  const mood = first ? 'angry' : 'hurt', before = i ? plan[i - 1].foe : YOU.guard;
  const cxx = x + way * 12 * s, cy = G - 60 * s, r = (p.r ?? 150) * s, dirOf = (a: number) => (way > 0 ? -a * RAD : Math.PI + a * RAD);
  if (!first) trail(c, arm, cxx, cy, r * 1.02, dirOf(p.from), dirOf(p.to), (p.w ?? 40) * s, k, clamp((since - 0.06) / 0.3));
  if (hit && since > 0.03) bleed(c, fx, G - lift - 62 * s, way > 0 ? -0.25 : Math.PI + 0.25, clamp(0.12 + since * 1.7), o.seed + i, 0.24 * s);
  body(c, hit ? between(before, p.foe, out(since / 0.07)) : before, fx, G - lift, s, -way, ache(foe, mood), hit ? (p.rot ?? 0) * out(since / 0.4) * way : 0);
  him(c, d, x, G, s, way, o.hold(ang), { time: t, wind: 0.95 });
  if (hit) { const [hx, hy] = [fx - way * 12 * s, G - lift - 62 * s]; clang(c, arm, hx, hy, since / 0.24, (o.spark ?? 52) * s, o.seed + i); shock(c, hx, hy, 2.3 * (o.spark ?? 52) * s, since / 0.32, HUE[arm][2]); puffs(c, fx, G, 70 * s, since / 0.4, o.seed + i * 3, 9); }
  for (const at of o.clangs ?? []) if (t >= at) clang(c, arm, fx - way * 20 * s, G - (50 + 40 * hash(at)) * s, (t - at) / 0.18, 0.55 * (o.spark ?? 52) * s, Math.floor(at * 50));
};

// ---------- from one weapon to the next ----------

/** How he stands at one moment: the drawing, his feet, his size, which way he faces (in between he is turning), and how far he is turned over. */
type Stance = readonly [d: Draw, x: number, y: number, s: number, way: number, rot: number];
const moves = (t: number, ...keys: [number, Draw][]): Draw => flow(t, ...keys.map(([at, d]) => [at, ...d]));
const lens = (c: Ctx, t: number, ...keys: number[][]) => { const [x, y, z] = flow(t, ...keys); look(c, x, y, z); };
/** How high a jump is by now. */
const hop = (t: number, from: number, to: number, high: number) => { const q = clamp((t - from) / (to - from)); return 4 * high * q * (1 - q); };
/** Never quite edge on: he is not made of paper. */
const facing = (w: number) => (Math.abs(w) < 0.45 ? (w < 0 ? -0.45 : 0.45) : w);
const handOf = ([d, x, y, s, way, rot]: Stance, hand: 1 | 2 = 1) => spot(d, hand === 1 ? 'h1' : 'h2', x, y, s, way, rot);
/** The same, but his hand is at (px, py), as far as `k` says. */
const holding = ([d, x, y, s, way, rot]: Stance, [px, py]: Pt, k: number, hand: 1 | 2 = 1): Stance => {
  const dx = px - x, dy = py - y + 45 * s, i = hand === 1 ? 6 : 9, D = [...d];
  D[i] = lerp(d[i], (dx * Math.cos(rot) + dy * Math.sin(rot)) / (s * way), k); D[i + 1] = lerp(d[i + 1], 45 - (dy * Math.cos(rot) - dx * Math.sin(rot)) / s, k);
  return [D, x, y, s, way, rot];
};
/** Him in the middle of a movement: `at` and `hold` say how he stands and what he holds at any moment. What is too fast to see leaves a smear. */
function act(c: Ctx, t: number, at: (t: number) => Stance, hold: (t: number) => Grip[], o: Him & { sky?: boolean } = {}) {
  const [d, x, y, s, way, rot] = at(t), grips = hold(t);
  if (!o.sky) under(c, x, 34 * s * clamp(1 - (G - y) / 260));
  for (const i of [3, 2, 1]) hold(t - i * 0.013).forEach((g, j) => {
    const g1 = grips[j], b = at(t - i * 0.013); if (g1?.arm !== g.arm || g.floor) return;
    const [p, q] = [tipOf(b[0], g, TIP[g.arm][0], b[1], b[2], b[3], b[4], b[5]), tipOf(d, g1, TIP[g.arm][0], x, y, s, way, rot)];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 16 * i) { c.globalAlpha = 0.42 - 0.1 * i; grasped(c, b[0], g, b[1], b[2], b[3], b[4], b[5], HUE[g.arm][1]); c.globalAlpha = 1; }
  });
  him(c, d, x, y, s, way, grips, { time: t, rot, wind: 0.95, ...o });
}
/** Something in the air by itself, turning, from one [when, x, y, angle, size] to another and `up` higher in between. */
function flies(c: Ctx, arm: Arm, t: number, a: number[], b: number[], up: number, flip = false) {
  if (t < a[0] || t >= b[0]) return;
  for (const i of [3, 2, 1, 0]) {
    const k = clamp((t - i * 0.013 - a[0]) / (b[0] - a[0])), [x, y, ang, s] = a.slice(1).map((v, j) => lerp(v, b[j + 1], k)), high = 4 * up * k * (1 - k);
    if (!i) { big(c, arm, x, y - high, ang, s, flip); continue; }
    c.save(); c.globalAlpha = 0.42 - 0.1 * i; c.translate(x, y - high); c.rotate(-ang * RAD); c.scale(s, flip ? -s : s); flatArm(c, arm, HUE[arm][1]); c.restore();
  }
}
/** He is done with it: from his hand, `a`, to where it will stand from now on, with so many turns on the way. */
function tossed(c: Ctx, t: number, a: number[], lands: number, n: number, turns: number, up: number, other = false) {
  const arm = LEFT[n][1], [x, y, lean, s] = placed(n, other), size = s * SIZE[arm], butt = arm === 'scythe', l = (butt ? 52 * 0.88 : TIP[arm][0] * 0.76) * size, side = butt ? 1 : -1;
  flies(c, arm, t, a, [lands, x - side * -Math.sin(lean * RAD) * l, y - Math.cos(lean * RAD) * l, (butt ? 90 : -90) - lean + 360 * turns, size], up, hash(x) <= 0.5);
  puffs(c, x, y, 44, (t - lands) / 0.35, n * 7 + 3, 7);
}
const inHand = (arm: Arm, s: number, size = 1) => SIZE[arm] * UNIT * s * size;
/** Driven into the snow right here, its handle at (x, y). */
function stuck(c: Ctx, arm: Arm, x: number, y: number, ang: number, s: number) {
  c.save(); c.beginPath(); c.rect(x - 500, G - 900, 1000, 904); c.clip(); big(c, arm, x, y, ang, s); c.restore();
  mound(c, x - (G + 4 - y) / Math.tan(ang * RAD), G + 4, 20);
}

// ---------- the longsword ----------

/** They get up. He takes his time. Then it comes out of the snow, and round, and points at them. */
const choosing: Shot = (c, t, foe) => {
  const k = ease(t / 1.4), on = flow(t, [1.38, 0], [1.52, 1], [1.76, 1], [1.92, 0])[0], x = flow(t, [1.72, 570], [1.94, 520])[0], s = flow(t, [1.72, 1.35], [1.94, 1.5])[0];
  c.save(); lens(c, t, [0, 396, 200, 1.02], [1.2, 480, 196, 1.3], [1.5, 500, 184, 2.1], [1.76, 494, 184, 2.2], [1.94, 461, 214, 1.12]); shake(c, t, t > 1.36 ? 0.7 - (t - 1.36) * 4 : 0, 7);
  field(c, 40 + 26 * k, t, undefined, 0, { into: ['longsword', 0.5 * ease((t - 1.4) / 0.4)] }); wash(c, 'longsword', on, 540, 190, t);
  const [fx, fs] = flow(t, [1.5, 270, 1.35], [1.94, 402, 1.5]); under(c, fx, 42); body(c, moves(t, [0.2, YOU.getup1], [0.7, YOU.getup2], [1.15, YOU.uneasy], [1.4, YOU.uneasy], [1.66, YOU.wild], [1.94, YOU.guard]), fx, G, fs, 1, ache(foe, t < 0.6 ? 'hurt' : 'angry'));
  if (t < 1.44) mound(c, 553, G + 5, 20);
  act(c, t, (q) => [moves(q, [0, HE.wait], [1.28, HE.wait], [1.42, HE.pull], [1.55, HE.point], [1.74, HE.point], [1.94, HE.low]), x, G, s, -1, 0], (q) => {
    const [ang, both] = flow(q, [1.28, -90, 8], [1.41, -86, 8], [1.55, 12, -11], [1.74, 5, -11], [1.94, -150, -11]);
    return [{ arm: 'longsword', ang, both, floor: q < 1.6 && ang < 0 ? G + 5 : undefined }];
  }, { wind: 0.85, hue: t > 1.1 ? 'longsword' : undefined });
  puffs(c, 545, G + 5, 80, (t - 1.36) / 0.4, 2);
  const q = (t - 1.54) / 0.24; if (q > 0 && q < 1) gleam(c, 'longsword', 510 - 160 * q, G - 98 - 14 * q, 34 * Math.sin(Math.PI * q), t);
  c.globalAlpha = 1 - ease((t - 1.2) / 0.24); c.drawImage(FOREGROUND(), -160 - 150 * k, 196, 1180, 330); c.globalAlpha = 1;
  c.restore(); title(c, 'LONGSWORD', 'longsword', t - 1.48, 560, 356, 50, 0.44);
};
const swordFight = bout({ arm: 'longsword', way: -1, x: 520, gap: 118, s: 1.5, at: -164, seed: 11, hold: (a) => sword(a), clangs: [2.43, 2.84], zoom: [1.12, 1.24], plan: [
  { at: 2.21, a: HE.low, b: HE.up, from: -150, to: 62, foe: YOU.lifted, push: 26, up: 34, r: 150, w: 46 },
  { at: 2.69, a: HE.over, b: HE.down, from: 150, to: -32, foe: YOU.snapDown, push: 20, r: 152, w: 50 },
] });
/** He goes down low, and the blade begins to shine. */
const swordCoil: Shot = (c, t, foe, _m, from) => {
  const u = t - from, k = ease(u / 0.34), g: Grip[] = [{ arm: 'longsword', ang: 156, both: -10 }];
  look(c, 452 - 10 * k, 222, 1.34 + 0.08 * k); field(c, 560, t, 'longsword', 0.72);
  under(c, 250, 46); body(c, between(YOU.buckle, YOU.lost, k), 250, G, 1.5, 1, ache(foe, 'dizzy'));
  glow(c, LIGHT.longsword, 540, 226, 240 * k, 0.9); him(c, HE.coil, 520, G, 1.5, -1, g, { time: t, wind: 0.7 });
  for (let i = 0; i < 14; i++) { const q = (u * 2.2 + hash(i)) % 1, a = hash(i + 7) * TAU, r = 150 * (1 - q); const [tx, ty] = tipOf(HE.coil, g[0], 62, 520, G, 1.5, -1); c.globalAlpha = q; c.fillStyle = HUE.longsword[i % 3]; ink(c, [[tx + Math.cos(a) * r, ty + Math.sin(a) * r], [tx + Math.cos(a) * r * 0.8, ty + Math.sin(a) * r * 0.8], [tx + Math.cos(a) * r * 0.62, ty + Math.sin(a) * r * 0.62]], 3.4, 0.5); } c.globalAlpha = 1;
  const [ex, ey] = tipOf(HE.coil, g[0], 40 + 64 * k, 520, G, 1.5, -1); gleam(c, 'longsword', ex, ey, 60 * k, t * 2);
};
/** Through them, and out on the other side, and there he lets go of it. */
const swordThrough: Shot = (c, t, foe, _m, from) => {
  const u = t - from, cast = (color: string) => { him(c, HE.dash, 250, G, 1.6, -1, sword(-4), { flat: color }); body(c, YOU.arched, 470, G - 20, 1.6, 1, shadow(foe, color)); };
  if (u < 0.067) { look(c, 400, 210, 1.2); field(c, 560, t, 'longsword', 0.8); under(c, 400, 60); body(c, YOU.lost, 400, G, 1.6, 1, ache(foe)); rush(c, 'longsword', held(t, 30), 5, 700, 22, 120, 320, -1); cut(c, 400, 214, 0, 30, 1, HUE.longsword, 1200); him(c, HE.dash, 500 - 3600 * u, G, 1.6, -1, sword(-4), { time: t }); return; }
  if (stamps(c, u, 0.067, [440, 200], [[NIGHT, HUE.longsword[0], '#ffffff'], [HUE.longsword[1], '#ffffff', NIGHT]], cast, 3)) return;
  // He slides to a stop, drives it into the snow, goes all the way around it, and has the daggers in his hands when he comes up.
  const v = u - 0.2, k = out(v / 0.3), on = flow(t, [3.9, 0], [4.05, 1], [4.3, 1], [4.44, 0])[0], next = ease((t - 3.86) / 0.3);
  const at = (q: number): Stance => {
    const [x, lift, s, way, rot, grip] = flow(q, [3.5, 224, 0, 1.55, -1, 0, 0], [3.6, 212, 0, 1.55, -1, 0, 0.3], [3.7, 202, 4, 1.55, -1, 0.15, 1], [3.8, 126, 46, 1.55, -0.8, 1.2, 1], [3.87, 158, 44, 1.55, 0.8, 0.9, 1], [3.96, 240, 0, 1.55, 1, 0, 0], [4.32, 248, 0, 1.55, 1, 0, 0], [4.46, 300, 0, 1.65, 1, 0, 0]);
    return holding([moves(q, [3.5, HE.past], [3.57, HE.past], [3.7, HE.plant], [3.8, HE.hang], [3.87, HE.hang], [3.96, HE.dig], [4.1, HE.crossed], [4.3, HE.crossed], [4.46, HE.back]), x, G - lift, s, facing(way), rot], HILT, grip);
  };
  const hold = (q: number): Grip[] => {
    if (q < 3.7) { const [ang] = flow(q, [3.5, 150], [3.56, 154], [3.7, -84]); return [{ arm: 'longsword', ang, floor: ang < 0 ? G + 4 : undefined }]; }
    if (q < 3.9) return [];
    const [a, b] = flow(q, [3.95, -86, -94], [4.1, 146, 34], [4.3, 142, 38], [4.46, -110, -150]), floor = q < 4 ? G + 4 : undefined;
    return [{ arm: 'dagger', ang: a, size: 1.35, floor }, { arm: 'dagger', ang: b, hand: 2, size: 1.35, behind: q < 4.02 || q > 4.36, floor }];
  };
  c.save(); lens(c, t, [3.5, 360, 216, 1.34], [3.68, 310, 210, 1.36], [3.86, 236, 196, 1.6], [4.08, 262, 194, 2.45], [4.3, 266, 192, 2.55], [4.46, 346, 214, 1.12]); shake(c, t, Math.max(0.6 - v * 2.4, t > 3.7 ? 0.5 - (t - 3.7) * 4 : 0), 12);
  field(c, 620, t, 'longsword', 0.6 * (1 - next), { into: ['dagger', 0.5 * next] }); wash(c, 'dagger', on, 266, 190, t);
  if (v < 0.24) { c.save(); c.globalAlpha = 1; c.translate(-260 * k, 0); rush(c, 'longsword', 7, 5, 560, 15 * (1 - v / 0.24), 150, 310, -1); c.restore(); } cut(c, 400, 226, -0.02, 13 * clamp(1 - v / 0.3), 1, HUE.longsword, 1200);
  if (t < 4.12) { under(c, 500, 44); bleed(c, 500, 200, -0.35, clamp(0.12 + v), 21, 0.42); body(c, between(YOU.arched, YOU.crumple, k), 500, G - 60 * Math.sin(Math.PI * clamp(0.24 + v * 0.9)), 1.5, 1, ache(foe), -0.3 * k); }
  else { const [fx, s] = flow(t, [4.12, 500, 1.5], [4.46, 392, 1.65]); under(c, fx, 52); body(c, moves(t, [4.12, YOU.getup2], [4.3, YOU.wild], [4.46, YOU.guard]), fx, G, s, -1, ache(foe, 'angry')); }
  const front = t < 3.82; if (!front) standing(c); // once past it in front, once behind
  if (t < 3.7) { const [d, x, y, s, way, rot] = at(t); gleam(c, 'longsword', ...tipOf(d, hold(t)[0], 96, x, y, s, way, rot), 46 * clamp(1 - Math.abs(v - 0.06) / 0.08), t); } else if (front) standing(c);
  act(c, t, at, hold, { hue: t > 3.86 ? 'dagger' : 'longsword', wind: 1.1 - 0.15 * k });
  puffs(c, 300, G, 150, v / 0.4, 4); puffs(c, 160, G, 70, (t - 3.69) / 0.35, 6, 9); puffs(c, 262, G, 80, (t - 3.95) / 0.4, 9, 11);
  gleam(c, 'dagger', 273, G - 88, 40 * clamp(1 - Math.abs(t - 4.18) / 0.09), 0.4);
  c.restore(); title(c, 'TWIN DAGGERS', 'dagger', t - 4.06, 400, 362, 50, 0.36);
};
/** Where he put the longsword, and swung around it. */
const HILT: Pt = [168, G - 120], standing = (c: Ctx) => stuck(c, 'longsword', ...HILT, 264, inHand('longsword', 1.55));

// ---------- the daggers ----------

const daggerFight = bout({ arm: 'dagger', way: 1, x: 300, gap: 92, s: 1.65, at: 447, stands: standing, seed: 31, hold: (a) => daggers(a, a - 40), clangs: [4.7, 5.03], spark: 34, zoom: [1.12, 1.2], plan: [
  { at: 4.55, a: HE.back, b: HE.open, from: -110, to: 74, foe: YOU.arched, push: 8, r: 82, w: 34 },
  { at: 4.87, a: HE.cross, b: HE.side, from: 130, to: -26, foe: YOU.gut, push: 8, r: 86, w: 34 },
] });
/** One of them flies. Then he isn't where he was. */
const daggerThrow: Shot = (c, t, foe, _m, from) => {
  const u = t - from, x = 176, fx = 548, s = 1.6, gone = t >= 5.72, n = clamp(u / 0.2), q = t - 5.72;
  look(c, 400, 206, 1.08 + 0.05 * u); field(c, 940, t, 'dagger', 0.62); left(c, 1);
  under(c, fx, 46); if (n >= 1) bleed(c, fx, 206, -0.2, clamp(0.1 + (u - 0.2) * 1.3), 33, 0.32); body(c, u < 0.2 ? between(YOU.gut, YOU.stagger1, out(u / 0.15)) : between(YOU.arched, YOU.stagger1, out((u - 0.2) / 0.3)), fx, G, s, -1, ache(foe));
  const dx = lerp(x + 100, fx - 14, n), dy = lerp(196, 208, n);
  if (n < 1) { for (const [i, color] of HUE.dagger.entries()) cut(c, dx - 150, dy, 0.03, 13 - 4 * i, 1, [color], 210); big(c, 'dagger', dx - 30, dy, -2, 2.6); }
  else { big(c, 'dagger', fx - 62, 208, -4, 2.6); clang(c, 'dagger', fx - 16, 208, (u - 0.2) / 0.26, 74, 5); }
  if (!gone) { under(c, x, 50); him(c, between(HE.back, HE.fling, out(u / 0.07)), x, G, s, 1, [{ arm: 'dagger', ang: 120, hand: 2, size: 1.35, behind: true }], { hue: 'dagger', time: t }); }
  else { // ink where he stood, and somebody behind them
    const k = clamp(q / 0.3); c.globalAlpha = 1 - k; blot(c, x + 10, 210, 60 * (1 + k), 90 * (1 + k * 0.4), 60, 5 + held(t, 15), HUE.dagger[0]); blot(c, x + 10, 210, 40 * (1 - k), 66 * (1 - k), 50, 9 + held(t, 15), '#0b0718'); c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) surge(c, x + 30, 190 + i * 24, fx + 40, 180 + i * 30, held(t, 30) + i * 5, 15 * (1 - k), [HUE.dagger[0], HUE.dagger[1], '#ffffff']);
    if (q > 0.1) { him(c, HE.back, fx + 96, G, s, -1, daggers(150, 120), { time: t, hue: 'dagger' }); gleam(c, 'dagger', fx + 124, 170, 60 * clamp(1 - Math.abs(q - 0.2) / 0.12), t); }
  }
};
const daggerEnd: Shot = (c, t, foe, _m, from) => {
  const u = t - from, x = 520, s = 1.9, cast = (color: string) => { him(c, HE.cross, x, G + 10, s, -1, daggers(48, -30), { flat: color }); body(c, YOU.back, x - 150, G, s, 1, shadow(foe, color), 0.2); };
  if (stamps(c, u, 0, [390, 190], [['#0b0718', HUE.dagger[0], '#ffffff'], ['#0b0718', '#ffffff', HUE.dagger[1]], ['#ffffff', '#0b0718', '#0b0718']], cast, 41, 1 / 15)) { for (const a of [0.62, -0.62]) cut(c, 390, 190, a, 15, 1, [BLOOD], 900); return; }
  // Over their head he throws them away, and two sticks come to him out of the snow.
  const v = u - 0.2, k = out(v / 0.25), n = held(t, 20), on = flow(t, [6.78, 0], [6.94, 1], [7.04, 1], [7.15, 0])[0], next = ease((t - 6.6) / 0.35), [free, got] = [6.55, 6.73];
  const at = (q: number): Stance => {
    const [x1, s1, way, rot] = flow(q, [6.33, 520, 1.9, -1, 0], [6.44, 532, 1.9, -1, 0], [6.51, 506, 1.86, -1, -0.4], [6.77, 306, 1.56, -1, -5.6], [6.84, 278, 1.5, -1, -TAU], [6.94, 270, 1.5, 1, -TAU]);
    return [moves(q, [6.33, HE.cross], [6.35, HE.cross], [6.46, HE.low], [6.53, HE.leap], [6.62, HE.ball], [6.73, HE.spread], [6.84, HE.low], [6.94, HE.taut], [7.04, HE.taut], [7.16, HE.fling]), x1, G - hop(q, 6.48, 6.83, 160), s1, facing(way), q < 6.84 ? rot : 0];
  };
  const hold = (q: number): Grip[] => {
    if (q < free) { const [a, b] = flow(q, [6.33, 52, -34], [6.36, 52, -34], [6.46, 150, 170], [free, 60, 120]); return daggers(a, b); }
    if (q < got) return [];
    const [a, b] = flow(q, [got, 60, 120], [6.84, -30, 210], [6.94, 6, 174], [7.04, 8, 172], [7.16, 10, 160]); return sticks(a, b);
  };
  c.save(); lens(c, t, [6.33, 450, 208, 1.16], [6.5, 440, 190, 1.1], [6.66, 380, 158, 1.14], [6.9, 292, 206, 2], [7.04, 284, 208, 2.12], [7.16, 392, 196, 1.1]); shake(c, t, Math.max(0.7 - v * 4, t > 6.83 ? 0.5 - (t - 6.83) * 4 : 0), 12);
  field(c, 1010, t, 'dagger', 0.66 * (1 - next), { into: ['stick', 0.55 * next] }); left(c, t < 6.8 ? 1 : 2); wash(c, 'stick', on, 276, 212, t);
  const [fx, fs, fw, fy] = flow(t, [6.33, x - 130, s, 1, G], [6.5, x - 160, s, 1, G], [6.7, 372, 1.8, 0.9, G], [6.82, 440, 1.7, -0.9, G], [7.16, 526, 1.5, -1, G - 34]);
  under(c, fx, 50); if (t < 6.7) bleed(c, fx, 196, Math.PI - 0.3, clamp(0.15 + v), 44, 0.4); body(c, moves(t, [6.33, YOU.back], [6.5, YOU.snap], [6.7, YOU.stagger2], [6.9, YOU.stagger1], [7.16, YOU.lost]), fx, fy, fs, facing(fw), ache(foe, t < 6.8 ? 'hurt' : 'angry'));
  for (const a of [0.72, -0.72]) { const hot = clamp(1 - v / 0.4); if (hot > 0) cut(c, 390 - 30 * k, 196, a, 9 * clamp(hot * 4) + 22 * hot, 1, HUE.dagger, 150 + 700 * hot); }
  const go = at(free); for (const [i, hand] of ([1, 2] as const).entries()) tossed(c, t, [free, ...handOf(go, hand), i ? 60 : 120, inHand('dagger', go[3], 1.35)], 6.8 + 0.05 * i, 1, i ? -1 : 1, 40, i > 0);
  const come = at(got); for (const [i, hand] of ([1, 2] as const).entries()) { const [hx, hy] = handOf(come, hand), from = [250 + 150 * i, G + 10]; flies(c, 'stick', t, [6.56, ...from, 90 + 540 * (i ? -1 : 1), inHand('stick', 1.5, 1.5)], [got, hx, hy, 90 + (i ? 60 : -60), inHand('stick', 1.56, 1.5)], 60); puffs(c, from[0], G, 60, (t - 6.56) / 0.35, 12 + i, 8); if (t > 6.56 && t < got) { const now = handOf(at(t), hand), q = (t - 6.56) / (got - 6.56); surge(c, ...now, lerp(from[0], hx, q), lerp(from[1], hy, q) - 240 * q * (1 - q), n + i * 7, 11, CHAIN); } }
  act(c, t, at, hold, { hue: t > 6.7 ? 'stick' : 'dagger' });
  if (t >= got && t < 7.12) { const me = at(t); for (let i = 0; i < 3; i++) surge(c, ...handOf(me, 1), ...handOf(me, 2), n + i * 9, (15 - 4 * i) * clamp((7.12 - t) / 0.06), CHAIN); }
  if (on > 0.6) for (const w of [-1, 1]) for (let i = 0; i < 2; i++) surge(c, 276 + w * 150, G - 98, 276 + w * 196, G - 98 + (hash(n + i + w) - 0.5) * 120, n + i * 7, 6, CHAIN);
  puffs(c, 280, G, 90, (t - 6.83) / 0.4, 14, 11);
  c.restore(); title(c, 'CHAIN STICKS', 'stick', t - 6.86, 400, 362, 50, 0.32);
};

// ---------- the chain ----------

const CHAIN = [HUE.stick[0], HUE.stick[1], '#ffffff'];
const sticks = (a: number, b: number): Grip[] => [{ arm: 'stick', ang: a, size: 1.5 }, { arm: 'stick', ang: b, hand: 2, size: 1.5, behind: true }];
/** Around them, off the ground, and all the way over. */
const chainSwing: Shot = (c, t, foe, _m, from) => {
  const u = t - from, s = 1.5, x = 270, n = held(t, 20), caught = out(u / 0.1), a = track3(t, [7.16, 4], [7.44, 8], [7.7, 82], [7.84, 86], [7.9, -14]), r = 158;
  const d = t < 7.44 ? HE.fling : play(t, [7.44, HE.fling], [7.7, HE.over], [7.84, HE.over], [7.9, HE.down]), g = sticks(t < 7.84 ? a + 6 : a, t < 7.6 ? 160 : 120);
  look(c, 392, 196 - 34 * clamp((a - 10) / 70), 1.1 - 0.08 * clamp((a - 10) / 70)); field(c, 1010, t, 'stick', 0.55 + 0.25 * clamp(u / 0.7)); left(c, 2);
  const fx = x + 20 + Math.cos(a * RAD) * r * lerp(1.5, 1, clamp((t - 7.4) / 0.2)), fy = 190 - Math.sin(a * RAD) * r * 0.92, up = Math.max(0, 232 - fy);
  if (up < 30) under(c, fx, 46); under(c, x, 50);
  for (const m of [0.28, 0.16]) if (t > 7.5 && t < 7.8) { const b = (a - m * 60) * RAD; c.globalAlpha = 0.3; body(c, YOU.falling, x + 20 + Math.cos(b) * r, 262 - Math.sin(b) * r * 0.92, s, -1, shadow(foe, HUE.stick[1]), -b); c.globalAlpha = 1; }
  body(c, a < 14 ? YOU.gutted : YOU.tossed, fx, fy + (a < 14 ? 92 : 72), s, -1, ache(foe), a < 14 ? 0 : -a * RAD * 0.5);
  him(c, d, x, G, s, 1, g, { time: t, wind: 0.8 });
  const [tx, ty] = tipOf(d, g[0], 33, x, G, s, 1); for (let i = 0; i < 2; i++) surge(c, tx, ty, lerp(tx, fx, caught), lerp(ty, fy, caught), n + i * 11, 18 - 6 * i, CHAIN);
  if (caught >= 1) for (let i = 0; i < 4; i++) { const y = fy - 26 + i * 17; surge(c, fx - 30, y + 5, fx + 30, y - 5, n + i * 3, 9, CHAIN); }
  if (t > 7.6) for (let i = 0; i < 6; i++) { const b = Math.PI * (1 + (i + hash(n + i)) / 6), hx = x + 6, hy = 120; surge(c, hx, hy, hx + Math.cos(b) * 130, hy + Math.sin(b) * 100, n * 3 + i, 12 * clamp((t - 7.6) / 0.1), CHAIN); }
};
/** Values at their times, slowing into each. */
function track3(t: number, ...keys: [number, number][]): number { const i = keys.findIndex((q) => q[0] > t); if (i === 0) return keys[0][1]; if (i < 0) return keys[keys.length - 1][1]; const [a, b] = [keys[i - 1], keys[i]]; return lerp(a[1], b[1], ease((t - a[0]) / (b[0] - a[0]))); }
const PILLARS = [[500, 0], [596, 0.05], [404, 0.05], [690, 0.11], [310, 0.11], [780, 0.18], [214, 0.18], [120, 0.25]];
/** Then he throws them away, and what comes for him out of the dark has two wheels. */
const chainSlam: Shot = (c, t, foe, _m, from) => {
  const u = t - from, x = 300, fx = 500, s = 1.5, n = held(t, 15), cast = (color: string) => { him(c, HE.down, x, G, s, 1, sticks(-16, 150), { flat: color }); body(c, YOU.tuck, fx, G - 4, s, -1, shadow(foe, color)); };
  if (stamps(c, u, 0, [fx, G - 20], [['#12031c', HUE.stick[0], '#ffffff'], [HUE.stick[1], '#ffffff', '#12031c'], ['#ffffff', HUE.stick[1], '#12031c']], cast, 61, 1 / 15)) return;
  const v = u - 0.2, k = clamp(v / 0.9), hot = clamp(1.25 - v * 0.95);
  const on = flow(t, [9.26, 0], [9.38, 1], [9.56, 1], [9.7, 0])[0], next = ease((t - 9.1) / 0.3), [free, sits] = [8.77, 9.28], X = flow(t, [8.9, -420], [9.17, 214], [sits, 236], [9.6, 238], [9.73, 230])[0], seat = 236 + 36.8 * 1.5 * 1.75;
  c.save(); lens(c, t, [8.1, 410, 206, 1.05], [8.7, 408, 206, 1.09], [9, 350, 200, 1.12], [9.25, 318, 200, 1.5], [9.4, 330, 200, 1.72], [9.58, 336, 196, 1.76], [9.73, 400, 205, 1.12]); shake(c, t, Math.max(0.95 - v * 1.3, t > sits ? 0.6 - (t - sits) * 4 : 0), 15);
  field(c, 1080, t, 'stick', 0.88 * (1 - next), { into: ['bike', 0.45 * next] }); left(c, t < 9.1 ? 2 : 3); wash(c, 'bike', on, 350, 200, t);
  for (const [px, late] of PILLARS) {
    const q = clamp((v - late + 0.1) / 0.07), w = 15 * q * hot * (px === fx ? 1.8 : 1), px1 = px + 14 * (hash(px) - 0.5); if (q <= 0 || w < 0.6) continue;
    glow(c, LIGHT.stick, px, G - 20, 150 * q * hot, 0.8);
    for (let i = 0; i < 2; i++) surge(c, px, G + 2, px1, G - 330 * q, n * 7 + px + i * 31, w * (1.5 - 0.5 * i), CHAIN);
    c.fillStyle = HUE.stick[1]; c.beginPath(); c.ellipse(px, G + 4, 40 * hot, 7 * hot, 0, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(px, G + 4, 22 * hot, 3.6 * hot, 0, 0, TAU); c.fill();
  }
  shock(c, fx, G, 460, k, HUE.stick[1], 0.2); puffs(c, fx, G, 150, v / 0.6, 8);
  const [run, rs, rw] = flow(t, [8.9, fx, s, -1], [9.2, 530, s, -0.8], [9.32, 580, s, 0.8], [9.7, 960, 1.6, 1]), hurt = 0.2 * Math.sin(Math.PI * clamp(v / 0.42)); // they have seen it too
  under(c, run, 60); body(c, t < 8.9 ? between(YOU.tuck, YOU.sprawl, out(v / 0.3)) : moves(t, [8.9, YOU.sprawl], [9.08, YOU.getup1], [9.24, YOU.getup2], [9.4, YOU.wild], [9.5, YOU.lost], [9.6, YOU.wild]), run, G - 34 * Math.sin(Math.PI * clamp(v / 0.42)), rs, facing(rw), ache(foe, 'dizzy'), hurt);
  if (n % 2 && hot > 0.3) bones(c, foe, fx + 4, G - 24, 1.4, LIMP, -1, 1.45, '#ffe6ff');
  const at = (q: number): Stance => { const [px, ps, rot] = flow(q, [8.1, x, s, 0], [8.8, x, s, 0], [9.03, 290, s, 0], [9.08, 294, 1.55, -0.4], [9.24, 324, 1.72, -5.8], [sits, seat, 1.75, -TAU]); return [moves(q, [8.1, HE.down], [8.32, HE.apart], [8.64, HE.apart], [8.8, HE.spread], [8.98, HE.low], [9.06, HE.leap], [9.15, HE.ball], [sits, HE.ride]), px, G + 4 * clamp((q - 9.1) * 6) - hop(q, 9.03, sits, 135), ps, 1, q < sits ? rot : 0]; };
  const hold = (q: number): Grip[] => { const [a, b] = flow(q, [8.1, -20, 200], [8.64, -20, 200], [free, 60, 130]); return q < free ? sticks(a, b) : []; }, go = at(free);
  for (const [i, hand] of ([1, 2] as const).entries()) tossed(c, t, [free, ...handOf(go, hand), i ? 130 : 60, inHand('stick', s, 1.5)], 9.1 + 0.05 * i, 2, -2, 120, i > 0);
  if (t < sits) { if (t > 8.9) ride(c, X, G + 4, 1.75, 0, t, { fire: 0.5, alone: true }); act(c, t, at, hold, { hue: t > 9.1 ? 'bike' : 'stick', wind: 0.7 }); }
  else { under(c, X + 110, 130); ride(c, X, G + 4, 1.75, flow(t, [sits, -0.04], [9.35, 0.03], [9.52, 0.26], [9.62, 0.24], [9.73, 0.07])[0], t, { fire: 0.5 + 0.5 * clamp((t - 9.4) / 0.2) }); puffs(c, X - 30, G + 4, 120, ((t - 9.4) * 4) % 1, held(t, 6), 8); }
  if (t > 8.98) beam(c, X, clamp((t - 8.98) / 0.05) * (held(t, 30) % 5 === 0 && t < 9.2 ? 0.4 : 1));
  const zap = 12 * hot * clamp((free - t) / 0.08); if (zap > 0) for (const h of [1, 2] as const) { const [hx, hy] = handOf(at(t), h); surge(c, hx, hy, hx + (h === 1 ? 70 : -70), G + 2, n * 5 + hx, zap, CHAIN); }
  puffs(c, seat - 60, G + 4, 150, (t - sits) / 0.4, 17); const dim = 0.7 * (1 - ease((t - 8.8) / 0.4)); if (dim > 0) { c.globalAlpha = dim; c.drawImage(VIGNETTE(), 0, 0, W, H); c.globalAlpha = 1; }
  c.restore(); title(c, 'MOTORBIKE', 'bike', t - 9.34, 400, 362, 50, 0.38);
};

// ---------- the motorbike ----------

/** Him on it, the back wheel at (x, y), its nose up by `rot`. */
function ride(c: Ctx, x: number, y: number, s: number, rot: number, t: number, o: { flat?: string; fire?: number; alone?: boolean } = {}) {
  const n = held(t, 30), k = 1.5 * s; // the bike stands on the middle of itself; its back wheel is 40 behind that
  c.save(); c.translate(x, y); c.rotate(-rot); c.translate(40 * k, 0);
  if (o.fire && !o.flat) { const [wx, wy] = [-42 * k, -17 * k]; glow(c, LIGHT.greatsword, wx, wy, 80 * s, 0.9); c.strokeStyle = '#ff7a1a'; c.lineWidth = 5 * s; c.beginPath(); c.arc(wx, wy, 19 * k, n, n + 4.6); c.stroke(); c.strokeStyle = '#ffe08a'; c.lineWidth = 2 * s; c.beginPath(); c.arc(wx, wy, 19 * k, n + 0.5, n + 4); c.stroke(); for (let i = 0; i < 12; i++) { const a = Math.PI + 0.12 + 0.5 * hash(n + i), l = (50 + 130 * hash(n * 3 + i)) * s * o.fire; c.fillStyle = i % 2 ? '#ffd23f' : '#ff8a24'; poly(c, [wx, wy + 15 * k], [wx + Math.cos(a) * l, wy + 15 * k - Math.abs(Math.sin(a)) * l - 3], [wx + Math.cos(a) * l * 0.9, wy + 15 * k - Math.abs(Math.sin(a)) * l + 3]); } }
  c.save(); c.scale(k, k); if (o.flat) flatArm(c, 'bike', o.flat); else drawArm(c, 'bike'); c.restore();
  if (!o.alone) him(c, HE.ride, -8 * k * 0.4, 0, s, 1, [], { hue: 'bike', time: t, wind: 1.25, flat: o.flat });
  if (!o.flat) for (let i = 0; i < 3; i++) surge(c, (-46 + 34 * i) * k, (-20 - 30 * hash(n + i)) * k, (-14 + 34 * i) * k, (-14 - 34 * hash(n + i + 5)) * k, n * 3 + i, 9 * s, [HUE.bike[0], HUE.bike[1], '#ffffff']);
  c.restore();
}
/** Its headlight, the back wheel at `x`. */
const beam = (c: Ctx, x: number, k = 1) => { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4 * k; const g = c.createLinearGradient(x + 260, 0, x + 560, 0); g.addColorStop(0, '#ffe6f6'); g.addColorStop(1, 'rgba(255,122,208,0)'); c.fillStyle = g; poly(c, [x + 262, 196], [x + 660, 120], [x + 660, 340], [x + 262, 212]); c.restore(); };
const bikeRide: Shot = (c, t, _f, _m, from) => {
  const u = t - from, x = 230 + 70 * u;
  look(c, 400 + 12 * Math.sin(t * 40) * 0.2, 205, 1.12, -0.02 * clamp(u / 0.1)); field(c, 1080 + 2300 * u, t, 'bike', 0.45); for (const dx of [0, 900]) left(c, 3, dx - 2300 * u);
  rush(c, 'bike', held(t, 30), 3, 520, 7, 60, 370, -1); under(c, x + 110, 150); ride(c, x, G + 4, 1.75, 0.05 + 0.05 * Math.sin(t * 22), t, { fire: 1 });
  beam(c, x);
  puffs(c, x - 30, G + 4, 120, (u * 4) % 1, held(t, 6), 8);
};
/** They see it coming. */
const bikeFace: Shot = (c, t, foe, _m, from) => {
  const u = t - from, k = clamp(u / 0.28);
  fill(c, '#14041f'); glow(c, LIGHT.bike, 400, 210, 640, 0.35 + 0.6 * k); look(c, 400, 195, 1 + 0.12 * k); shake(c, t, 0.2 + 0.5 * k, 7);
  dread(c, foe, 390, 214, 150, { ...DREAD, yaw: 0.1, eye: [1.15, -0.7], look: [0.04, 0], mouth: [0, 0.56, 0.5, 0.36 + 0.14 * k, 0.05], teeth: 0.4 }, held(t, 12), 0.35 * (1 - k), 0.3);
  for (const s of [-1, 1]) twinkle(c, 390 + s * 62, 196, 40 * k, 0.2, '#ffffff'); c.globalAlpha = 0.55 * k * k; fill(c, '#fff2fb'); c.globalAlpha = 1;
};
const bikeHit: Shot = (c, t, foe, _m, from) => {
  const u = t - from, s = 1.7, up = 0.16 + 0.62 * ease(u / 0.32), x = 170 + 150 * u, k = 1.5 * s, [wx, wy] = [x + Math.cos(up) * 82 * k - Math.sin(up) * -17 * k * -1, G - Math.sin(up) * 82 * k - 17 * k];
  look(c, 400, 196, 1.08); shake(c, t, 1 - u / 0.2, 14); field(c, 1500 + 700 * u, t, 'bike', 0.5); left(c, 3, 200 - 700 * u); rush(c, 'bike', held(t, 30), 3, 420, 5, 60, 370, -1);
  body(c, u < 0.1 ? YOU.gutted : YOU.back, wx + 46, wy + 66, s * 0.95, -1, ache(foe), 0.5 * ease(u / 0.3)); ride(c, x, G + 4, s, up, t, { fire: 1.2 });
  clang(c, 'pistol', wx + 26, wy, u / 0.3, 130, 7); if (u < 0.16) twinkle(c, wx + 24, wy, 300 * (1 - u / 0.16), 0.78, '#fff6c8');
};
/** Up past the moon. He lets it fly on without him, and what he catches on the way down is long and heavy. */
const bikeFly: Shot = (c, t, foe, _m, from) => {
  const u = t - from, cast = (color: string) => { ride(c, 250, 330, 1.7, 0.95, t, { flat: color }); body(c, YOU.spread, 560, 190, 1.6, -1, shadow(foe, color), 0.7); };
  if (stamps(c, u, 0, [520, 130], [['#14041f', HUE.bike[0], '#ffffff'], ['#ffffff', HUE.bike[1], '#14041f']], cast, 71, 1 / 15)) return;
  const v = u - 0.133, k = out(v / 0.9), y = 330 - 34 * k; // in the air, in front of the moon, for as long as that takes
  const [off, got, down] = [11.2, 11.65, 11.98], q = ease((t - 11.36) / (down - 11.36)), on = flow(t, [11.6, 0], [11.76, 1], [12.02, 1], [12.18, 0])[0];
  c.save(); const [cx, cy, z] = flow(t, [10.753, 400, 195, 1.1], [off, 398, 190, 1.05], [11.46, 350, 128, 1.16], [11.66, 316, 148, 1.5], [11.8, 284, 188, 1.74], [12.02, 268, 214, 1.78], [12.22, 410, 196, 1.02]); look(c, cx, cy, z, 0.03 * (1 - q)); shake(c, t, Math.max(0.6 - v * 2, t > down ? 0.7 - (t - down) * 5 : 0), 12);
  descend(c, q, t, k); wash(c, 'gun', on, 250, 190, t);
  for (const [i, a] of [[0, -0.9], [1, -0.7], [2, -1.1]]) if (k < 1) cut(c, 610 - i * 30, 90 - 40 * k, a, 5 * (1 - k) + 0.6, 1, ['rgba(255,122,208,0.8)', '#ffffff'], 260);
  if (t < 11.8) bleed(c, 590 + 36 * k, 146 - 40 * k, 2.4, clamp(0.12 + v), 73, 0.3);
  const [fx, fy, fs, turn] = flow(t, [11.6, 0, 0, 0, 0], [12.22, 1, 1, 1, 1]); body(c, moves(t, [11.6, YOU.spread], [12.22, YOU.falling]), lerp(596 + 40 * k, 640, fx), lerp(196 - 44 * k, 168, fy), lerp(1.5, 1.35, fs), -1, ache(foe, t < 11.6 ? 'hurt' : 'dizzy'), lerp(0.8 + 1.5 * k, 2.3, turn));
  // The bike: with him, and then by itself, over and down.
  const along = (w: number) => { const kk = out((w - 10.753) / 0.9); return [232 + 26 * kk, 330 - 34 * kk, 0.78 - 0.22 * kk] as const; }, [bx, by, br] = along(t), fall = Math.max(0, t - off - 0.1);
  if (t < off) ride(c, bx, y, 1.7, br, t, { fire: 1.1 }); else if (t < 12) ride(c, bx + 620 * fall, by + 900 * fall * fall, 1.7, br - 2.6 * fall, t, { fire: 1.1 * (1 - fall), alone: true });
  if (t < off) { c.restore(); return; }
  const seat = (w: number): number[] => { const [x, y1, r] = along(w), l = 36.8 * 1.5 * 1.7, m = 45 * 1.7; return [x + Math.cos(r) * l - Math.sin(r) * m, y1 - Math.sin(r) * l - Math.cos(r) * m + m, 1.7, -r]; };
  const at = (w: number): Stance => { const a = seat(off), [x, y1, s, rot] = flow(w, [off, ...a], [11.3, a[0] - 4, a[1] - 26, 1.7, a[3] + 0.1], [11.42, a[0] - 34, a[1] - 96, 1.72, -1.3], [11.56, 262, a[1] - 128, 1.74, -3], [11.76, 214, 226, 1.75, -4.9], [down, 172, G, 1.75, -TAU], [12.22, 170, G, 1.75, -TAU]); return [moves(w, [off, HE.ride], [11.31, HE.leap], [11.44, HE.ball], [11.56, HE.spread], [11.68, HE.knee], [11.86, HE.knee], [12, HE.hip], [12.14, HE.knee]), x, y1, s, 1, w < down ? rot : 0]; };
  const hold = (w: number): Grip[] => (w < got ? [] : [{ arm: 'gun', ang: flow(w, [got, 34], [11.8, 4], [12.05, 2], [12.22, AIM])[0] + at(w)[5] / RAD, slide: -6, size: 0.92, behind: true }]); // it stays level while he turns around it
  const catches = at(got), size = inHand('gun', 1.75, 0.92); flies(c, 'gun', t, [11.38, 200, -180, 34 + 500, size], [got, ...handOf(catches), 34, size], 0);
  act(c, t, at, hold, { hue: t > 11.55 ? 'gun' : 'bike', wind: 0.8, sky: q < 1 });
  if (t >= got) { const [d, x, y1, s, way, rot] = at(t), [mx, my] = tipOf(d, hold(t)[0], 104, x, y1, s, way, rot); glow(c, LIGHT.gun, mx, my, 60 * on + 60 * clamp((t - 12.1) / 0.1), 0.9); twinkle(c, mx, my, 34 * clamp(1 - Math.abs(t - 11.9) / 0.12), 0.2 + t, '#ffffff'); }
  puffs(c, 180, G, 130, (t - down) / 0.24, 23, 15); shock(c, 175, G, 260, (t - down) / 0.24, '#ffffff', 0.2); const dark = 0.3 * clamp((t - 12.04) / 0.18); if (dark > 0) { c.fillStyle = `rgba(4,6,26,${dark})`; c.fillRect(-300, -300, 1400, 1000); }
  c.restore(); title(c, 'LONG GUN', 'gun', t - 11.74, 560, 362, 50, 0.44);
};
/** From in front of the moon down to the snow: at 0 only sky, at 1 the field. */
function descend(c: Ctx, q: number, t: number, k: number) {
  if (q >= 1) { field(c, 1320, t, 'gun', 0.62); left(c, 3); return; }
  const y = 540 * (1 - q), tint = 1 - clamp(q * 1.6);
  c.fillStyle = '#06061c'; c.fillRect(-300, -300, W + 600, H + 600); c.drawImage(SKY(), lerp(-60, -120, q), lerp(60 + 40 * k, -79, q), lerp(W + 120, W * 1.3, q), lerp(H * 1.15, H * 1.3, q)); moon(c, lerp(470, 539.6, q), lerp(176, 92, q), lerp(150, 40, q), mix('#ffe6f4', '#f2f4ff', q), 'rgba(200,146,206,0.42)', LIGHT.bike);
  c.drawImage(FAR(), lerp(-300, -396, q), lerp(210 + 60 * k, 0, q), 1601, H); c.save(); c.translate(0, y); for (const x of [-1320, 280]) c.drawImage(NEAR(), x, 0, 1601, H); c.fillStyle = '#434996'; c.fillRect(-300, H - 2, W + 600, 300); c.restore();
  for (const [a, color] of [[tint, 'rgba(180,110,190,0.45)'], [0.62 * q, HUE.gun[0]]] as const) if (a > 0) { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = a; c.fillStyle = color; c.fillRect(-300, -300, W + 600, H + 600); c.restore(); }
  c.save(); c.translate(0, y); left(c, 3); c.restore(); snowfall(c, -100, W + 100, H, t * 60, 34, 1.2 - 4 * q * (1 - q));
}

// ---------- the gun ----------

const AIM = 10;
/** Everything goes dark but this. */
const gunAim: Shot = (c, t, foe, _m, from) => {
  const u = t - from, k = clamp(u / 0.62), x = 170, s = 1.75, g: Grip = { arm: 'gun', ang: AIM, slide: -6, size: 0.92, behind: true }, [mx, my] = tipOf(HE.knee, g, 104, x, G, s, 1);
  look(c, 410, 196, 1.02 + 0.06 * k); field(c, 1320, t, 'gun', 0.62 + 0.25 * k); left(c, 3);
  c.fillStyle = `rgba(4,6,26,${0.3 + 0.3 * k})`; c.fillRect(-100, -100, 1000, 600);
  body(c, YOU.falling, 640, 168 + 34 * u, 1.35, -1, ache(foe, 'dizzy'), 2.3 + 0.8 * u);
  glow(c, LIGHT.gun, mx, my, 60 + 120 * k, 0.9); under(c, x, 62); him(c, HE.knee, x, G, s, 1, [g], { time: t, wind: 0.6 });
  for (let i = 0; i < 16; i++) { const q = (u * 1.7 + hash(i)) % 1, a = hash(i + 3) * TAU, r = 190 * (1 - q); c.globalAlpha = q; c.fillStyle = i % 2 ? HUE.gun[1] : '#ffffff'; ink(c, [[mx + Math.cos(a) * r, my + Math.sin(a) * r], [mx + Math.cos(a) * r * 0.8, my + Math.sin(a) * r * 0.8], [mx + Math.cos(a) * r * 0.64, my + Math.sin(a) * r * 0.64]], 3, 0.5); } c.globalAlpha = 1;
  twinkle(c, mx, my, 70 * k, t * 3, '#ffffff'); cut(c, mx, my, -AIM * RAD, 2.4 * k, 1, [HUE.gun[1]], 1000);
};
/** One eye, one hole, and the light in it. */
const gunEye: Shot = (c, t, _f, _m, from) => {
  const u = t - from, k = ease(u / 0.5);
  fill(c, '#03040f'); glow(c, LIGHT.gun, 560, 210, 520 * k, 0.75); shake(c, t, 0.15 + 0.35 * k, 5);
  mask(c, 210, 176, 172, { hue: 'gun', yaw: 0.5, open: 0.34, slant: 0.5, dark: 0.62 * (1 - k), time: t });
  c.save(); c.translate(576, 226); for (const [r, color] of [[132, INKY], [122, '#5a6a96'], [112, '#2a3560'], [92, INKY], [84, '#10193e'], [70, '#060a1e']] as const) { c.fillStyle = color; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
  c.fillStyle = '#a9bce6'; c.beginPath(); c.arc(0, 0, 120, -2.5, -1.2); c.arc(0, 0, 113, -1.2, -2.5, true); c.fill();
  c.strokeStyle = HUE.gun[0]; c.lineWidth = 5; for (let i = 0; i < 6; i++) { const a = t * 4 + (i / 6) * TAU; c.beginPath(); c.arc(0, 0, 78, a, a + 0.5); c.stroke(); }
  for (const [r, color] of [[58, HUE.gun[0]], [44, HUE.gun[1]], [28, '#ffffff']] as const) { c.fillStyle = color; c.beginPath(); c.arc(0, 0, r * k * (0.94 + 0.06 * Math.sin(t * 60)), 0, TAU); c.fill(); }
  c.restore(); glow(c, LIGHT.gun, 576, 226, 260 * k, 0.9); twinkle(c, 576, 226, 210 * k, 0.2, '#ffffff');
};
const gunShot: Shot = (c, t, foe, _m, from) => {
  const u = t - from, a = -AIM * RAD, k = clamp(u / 0.62), g: Grip = { arm: 'gun', ang: AIM, slide: -6, size: 0.92, behind: true }, x = 130, s = 1.75, n = held(t, 20), [mx, my] = tipOf(HE.kick, g, 104, x, G, s, 1), fx = 590, fy = my + Math.tan(a) * (fx - mx);
  if (u < 0.067) { fill(c, '#03040f'); cut(c, mx, my, a, 12, 1, ['#ffffff'], 1300); him(c, HE.knee, x, G, s, 1, [g], { flat: '#ffffff' }); body(c, YOU.falling, fx, fy + 60, 1.4, -1, shadow(foe, HUE.gun[1]), 2.6); return; }
  const v = u - 0.067, w = 74 * (v < 0.42 ? 1 - 0.18 * v : clamp(1 - (v - 0.42) / 0.16)) * out(v / 0.05);
  look(c, 400, 194, 1.04); shake(c, t, 1 - v / 0.55, 18); field(c, 1320, t, 'gun', 0.55); left(c, 3); glow(c, LIGHT.gun, 460, 160, 760, 0.9 * clamp(w / 40));
  if (w > 1) {
    c.save(); c.translate(mx, my); c.rotate(a);
    for (const [m, color] of [[1.5, 'rgba(15,88,216,0.5)'], [1.12, HUE.gun[0]], [0.84, HUE.gun[1]], [0.5, '#ffffff']] as const) { c.fillStyle = color; c.beginPath(); c.moveTo(-8, 0); for (let i = 0; i <= 14; i++) c.lineTo(i * 80, -w * m * Math.min(1, 0.36 + i * 0.4) * (0.93 + 0.12 * hash(i + n * 3))); for (let i = 14; i >= 0; i--) c.lineTo(i * 80, w * m * Math.min(1, 0.36 + i * 0.4) * (0.93 + 0.12 * hash(i + n * 5 + 40))); c.fill(); }
    for (let i = 0; i < 4; i++) { const q = (v * 2.4 + i / 4) % 1; c.globalAlpha = 1 - q; wave(c, 60 + 760 * q, 0, w * (0.9 + 0.7 * q), 5, '#ffffff', 3.2); } c.globalAlpha = 1;
    c.restore();
    if (n % 2 || calm) { body(c, YOU.spread, fx + 60 * k, fy + 62, 1.5, -1, shadow(foe, HUE.gun[0]), 0.5 + k); bones(c, foe, fx + 60 * k, fy, 1.55, FLOAT, -1, 0.5 + k, '#ffffff'); } else body(c, YOU.spread, fx + 60 * k, fy + 62, 1.5, -1, shadow(foe, '#07123a'), 0.5 + k);
  }
  under(c, x, 66); him(c, HE.kick, x - 26 * out(v / 0.2), G, s, 1, [g], { time: t, wind: 1.3 }); if (v < 0.4) flare(c, mx - 10, my, 13 * (1 - v / 0.4), 420, '84,194,255'); puffs(c, x - 40, G, 120, v / 0.5, 19);
};
/** There is a hole in the sky now. He plants the gun, goes over it like over a fence, and has the scythe, which falls out of the sky, by the time he comes down. */
const gunAfter: Shot = (c, t, foe, _m, from) => {
  const u = t - from, k = clamp(u / 0.55), on = flow(t, [14.62, 0], [14.8, 1], [15, 1], [15.12, 0])[0], next = ease((t - 14.5) / 0.3), [down, got] = [14.36, 14.56];
  const at = (q: number): Stance => {
    const [x, s, rot, a, b] = flow(q, [14.03, 104, 1.75, 0, 0, 0], [14.24, 128, 1.75, 0, 0, 0], [down, 142, 1.75, 0, 1, 0], [14.48, 186, 1.7, 1.9, 1, 0.2], [got, 236, 1.62, 3.9, 0, 1], [14.68, 292, 1.55, TAU, 0, 0], [15, 296, 1.55, TAU, 0, 0], [15.13, 262, 1.55, TAU, 0, 0]);
    return holding(holding([moves(q, [14.03, HE.kick], [14.2, HE.knee], [down, HE.plant], [14.48, HE.ball], [got, HE.spread], [14.68, HE.low], [14.8, HE.up], [14.9, HE.shoulder], [15, HE.shoulder], [15.13, HE.back]), x, G - hop(q, down + 0.02, 14.68, 105), s, 1, q < 14.68 ? rot : 0], STOCK, a), SHAFT, q < got ? b : 0);
  };
  const hold = (q: number): Grip[] => {
    if (q < down) { const [ang] = flow(q, [14.03, AIM], [14.2, AIM - 5], [down, -86]); return [{ arm: 'gun', ang, slide: -6, size: 0.92, behind: true, floor: ang < 0 ? G + 4 : undefined }]; }
    if (q < got) return [];
    const [ang] = flow(q, [got, 88], [14.62, 80], [14.9, -282], [15, -286], [15.13, -170]); return [{ arm: 'scythe', ang: ang + at(q)[5] / RAD, both: -30 }]; // once around, and over his shoulder
  };
  c.save(); lens(c, t, [14.03, 400, 194, 1.04], [14.3, 380, 196, 1.08], [14.56, 290, 188, 1.3], [14.82, 316, 160, 1.6], [15, 318, 160, 1.66], [15.13, 326, 214, 1.06]); shake(c, t, t > 14.68 ? 0.5 - (t - 14.68) * 4 : 0, 10);
  field(c, 1320, t, 'gun', 0.45 * (1 - next), { into: ['scythe', 0.5 * next] }); left(c, 3); wash(c, 'scythe', on, 320, 160, t); if (on > 0) { c.globalAlpha = on; moon(c, 320, 150, 92, RED_MOON[0], RED_MOON[1], LIGHT.scythe); c.globalAlpha = 1; }
  const gone = clamp(1 - (t - 14.4) / 0.25); if (gone > 0) { c.globalAlpha = gone; for (const [r, w] of [[70, 7], [104, 3], [140, 1.4]]) wave(c, 650, 118, r + 30 * out(k), w * (1 - 0.6 * k), w > 5 ? '#bfe8ff' : HUE.gun[1], 1); glow(c, LIGHT.gun, 650, 118, 130, 0.5 * (1 - k * 0.5)); c.globalAlpha = 1; }
  if (t < 14.62) { body(c, YOU.falling, 634 - 26 * k, 196 + 130 * k * k, 1.35, -1, ache(foe, 'dizzy'), 3 + 1.4 * k); for (let i = 0; i < 8; i++) { const q = i / 8; smoke(c, 'soot', 636 - 26 * k * (1 - q) + 6 * Math.sin(i * 2), 136 + 120 * k * k * (1 - q), 13 + 16 * q, 0.6 * (1 - q), i); } }
  else { const [fx, s] = flow(t, [14.62, 612, 1.4], [14.84, 600, 1.45], [15.13, 390, 1.55]); under(c, fx, 46); body(c, moves(t, [14.62, YOU.sprawl], [14.78, YOU.getup1], [14.9, YOU.getup2], [15.02, YOU.wild], [15.13, YOU.guard]), fx, G, s, -1, ache(foe, t < 14.9 ? 'dizzy' : 'angry')); }
  if (t >= down) planting(c); if (t > 14.3 && t < got) { const fall = clamp((14.45 - t) / 0.15); c.save(); c.translate(-90 * fall, -480 * fall); if (fall) { cut(c, SHAFT[0] - 50, SHAFT[1] - 270, 1.386, 26, 1, HUE.scythe, 420); big(c, 'scythe', ...SHAFT, 88, inHand('scythe', 1.62)); } else stuck(c, 'scythe', ...SHAFT, 88, inHand('scythe', 1.62)); c.restore(); }
  act(c, t, at, hold, { hue: t > got ? 'scythe' : 'gun', wind: 0.9 });
  if (t < down) { const [d, x, y, s] = at(t), [mx, my] = tipOf(d, hold(t)[0], 104, x, y, s, 1); if (my < G) for (let i = 0; i < 7; i++) { const q = (u * 1.3 + i / 7) % 1; smoke(c, 'dust', mx + 22 * q + 8 * Math.sin(i + t * 5), my - 60 * q, 8 + 20 * q, 0.4 * (1 - q), i); } }
  puffs(c, 190, G, 80, (t - 14.31) / 0.4, 25, 10); puffs(c, SHAFT[0], G, 80, (t - 14.45) / 0.35, 26, 11); clang(c, 'scythe', SHAFT[0], G, (t - 14.45) / 0.16, 40, 28); puffs(c, 292, G, 100, (t - 14.68) / 0.4, 27);
  const q = (t - 14.88) / 0.16; if (q > 0 && q < 1) gleam(c, 'scythe', 350 + 46 * q, 30 + 26 * q, 40 * Math.sin(Math.PI * q), 0.3);
  c.restore(); title(c, 'SCYTHE', 'scythe', t - 14.76, 560, 356, 50, 0.32);
};
/** Where the gun goes into the snow, and where the scythe stands. */
const STOCK: Pt = [190, G - 128], SHAFT: Pt = [304, G - 96], planting = (c: Ctx) => stuck(c, 'gun', ...STOCK, -86, inHand('gun', 1.75, 0.92));

// ---------- the scythe ----------

const RED_MOON = ['#ff5a62', 'rgba(150,10,34,0.42)'] as const;
const scytheFight = bout({ arm: 'scythe', way: 1, x: 262, gap: 128, s: 1.55, at: 1157, stands: planting, seed: 81, hold: (a) => [{ arm: 'scythe', ang: a, both: -30 }], left: 3, zoom: [1.06, 1.14], plan: [
  { at: 15.5, a: HE.back, b: HE.side, from: 190, to: -20, foe: YOU.gut, push: 10, r: 128, w: 60 },
  { at: 15.95, a: HE.low, b: HE.up, from: -140, to: 66, foe: YOU.lifted, push: 18, up: 60, rot: 0.4, r: 132, w: 62 },
] });
/** All the way back, and nothing moves. */
const scytheWind: Shot = (c, t, foe, _m, from) => {
  const u = t - from, k = ease(u / 0.35), g: Grip = { arm: 'scythe', ang: 168 + 14 * k, both: -34, size: 1.1 };
  look(c, 392, 210, 1.2 + 0.07 * k); field(c, 1540, t, 'scythe', 0.86, { moon: false }); moon(c, 330, 104, 74, RED_MOON[0], RED_MOON[1], LIGHT.scythe); left(c, 4);
  under(c, 566, 50); body(c, between(YOU.buckle, YOU.lost, k), 566, G, 1.6, -1, ache(foe, 'dizzy')); under(c, 316, 60); him(c, between(HE.low, HE.back, k), 316, G, 1.65, 1, [g], { time: t, wind: 0.4 });
  gleam(c, 'scythe', ...tipOf(HE.back, g, 78, 316, G, 1.65, 1), 60 * clamp((u - 0.2) / 0.12), t); c.globalAlpha = 0.8; c.drawImage(VIGNETTE(), 0, 0, W, H); c.globalAlpha = 1;
};
/** So wide that the moon is in it. Then he throws it over his shoulder without a look, holds up his hand, and it gets quiet. */
const scytheCut: Shot = (c, t, foe, _m, from) => {
  const u = t - from, cast = (color: string) => { him(c, HE.side, 330, G, 1.7, 1, [{ arm: 'scythe', ang: 54, both: -30, size: 1.1 }], { flat: color }); body(c, YOU.back, 590, G - 16, 1.6, -1, shadow(foe, color), -0.2); };
  const arc = (k: number, gone: number, w: number) => trail(c, 'scythe', 330, 232, 400, -Math.PI * 1.02, 0.35, w, k, gone, 0.62);
  if (u < 0.067) { look(c, 400, 200, 1.1); field(c, 1540, t, 'scythe', 0.9, { moon: false }); moon(c, 330, 104, 74, RED_MOON[0], RED_MOON[1], LIGHT.scythe); body(c, YOU.lost, 566, G, 1.6, -1, ache(foe)); him(c, HE.side, 330, G, 1.65, 1, [{ arm: 'scythe', ang: 60, both: -30, size: 1.1 }], { time: t }); arc(0.8, 0, 120); return; }
  if (stamps(c, u, 0.067, [540, 200], [['#120208', '#a80d22', '#ffffff'], ['#120208', '#ffffff', BLOOD], ['#ffffff', BLOOD, '#120208']], (color) => { cast(color); cut(c, 480, 196, 0.1, 13, 1, [color], 1000); }, 87)) return;
  const v = u - 0.267, k = out(v / 0.5), [free, got, down] = [17.25, 17.43, 17.68], calmed = ease((t - 17.12) / 0.45);
  const at = (q: number): Stance => { const [x, s] = flow(q, [16.867, 320, 1.65], [17.24, 322, 1.65], [down, 240, 1.75]); return [moves(q, [16.867, HE.side], [16.92, HE.side], [17.12, HE.shoulder], [free, HE.cast], [got, HE.grab], [17.55, HE.sheath], [down, HE.hip]), x, G, s, 1, 0]; };
  const hold = (q: number): Grip[] => {
    if (q < free) return [{ arm: 'scythe', ang: flow(q, [16.867, -30], [16.92, -30], [17.12, 34], [free, 150])[0], both: q < 17.12 ? -26 : undefined }];
    return q < got ? [] : [{ arm: 'katana', ang: flow(q, [got, 84], [17.55, 150], [down, 196])[0], behind: true }];
  };
  c.save(); lens(c, t, [16.867, 410, 204, 1.12], [17.2, 392, 200, 1.1], [17.43, 316, 186, 1.32], [17.66, 290, 212, 1.72], [17.78, 292, 212, 1.74], [18.14, 356, 208, 1.26]); shake(c, t, Math.max(0.9 - v * 3, t > down ? 0.4 - (t - down) * 3 : 0), 13);
  field(c, 1540, t, 'scythe', 0.72, { moon: false });
  for (const s of [-1, 1]) { c.save(); c.beginPath(); c.moveTo(-200, 104 - 530 * 0.2 + 0); c.lineTo(1000, 104 + 670 * 0.2); c.lineTo(1000, s < 0 ? -500 : 900); c.lineTo(-200, s < 0 ? -500 : 900); c.clip(); moon(c, 330 + s * 13 * k, 104 + s * 5 * k, 74, RED_MOON[0], RED_MOON[1], LIGHT.scythe); c.restore(); } // in two
  if (calmed > 0) { c.globalAlpha = calmed; c.drawImage(DARK_FIELD(), -100, -48, 1000, 487); moon(c, 560, 84, 44, '#d8f4ff', 'rgba(90,150,200,0.45)', LIGHT.katana); snowfall(c, -50, 850, H, t * 26, 40, 0.6); c.globalAlpha = 1; }
  left(c, t < 17.5 ? 4 : 5); if (v < 0.42) arc(1, clamp(v / 0.42), 90);
  if (t < 17.4) { const fly = 590 + 26 * k + 900 * Math.max(0, v - 0.2) ** 2 * 3; under(c, fly, 50); bleed(c, fly, 206, -0.3, clamp(0.12 + v * 1.1), 88, 0.5); body(c, between(YOU.back, YOU.crumple, k), fly, G - 50 * Math.sin(Math.PI * clamp(0.1 + v * 1.3)), 1.55, -1, ache(foe), -0.3 * k); }
  else { const fx = lerp(880, 650, (t - 17.4) / 0.74); under(c, fx, 46); body(c, [YOU.wild, YOU.stagger2, YOU.lost, YOU.stagger2][held(t, 9) % 4], fx, G, 1.55, -1, ache(foe, 'angry')); }
  tossed(c, t, [free, ...handOf(at(free)), 150, inHand('scythe', 1.65)], 17.5, 4, 1, 70);
  const [hx, hy] = handOf(at(got)), size = 1.7, drop = clamp((t - 17.14) / (got - 17.14)), ang = lerp(84 - 700, 84, drop); // it comes down turning, in its sheath
  if (t > 17.14 && t < got) { const [px, py] = [lerp(hx + 26, hx, drop), lerp(-190, hy, drop)]; glow(c, LIGHT.katana, px, py, 90, 0.8); big(c, 'katana', px, py, ang, inHand('katana', size)); sheath(c, px, py, ang, size, 1); }
  glow(c, LIGHT.katana, 250, 250, (130 + 60 * clamp(t - down)) * clamp((t - got) / 0.15), 0.6);
  if (t < got) act(c, t, at, hold, { hue: t > free ? 'katana' : 'scythe', wind: 1 - 0.5 * calmed }); else sheathed(c, t, at, hold(t)[0]);
  if (t > got) gleam(c, 'katana', hx, hy, 40 * clamp(1 - (t - got) / 0.14), 0.4);
  if (t > down) { const w = t - down; if (w < 0.25) cut(c, 250, G - 6, 0, 8 * (1 - w / 0.25), 1, HUE.katana, 900 * out(w / 0.1)); puffs(c, 240, G, 110, w / 0.4, 90); for (const late of [0, 0.26]) shock(c, 250, 236, 330, (w - late) / 0.5, HUE.katana[1], 1); }
  c.restore(); title(c, 'KATANA', 'katana', t - 17.62, 560, 362, 54);
};

// ---------- the katana ----------

const DARK_FIELD = still((c) => { c.drawImage(SKY(), 0, 0, W, H); c.drawImage(FAR(), -400, 0, 1600, H); c.drawImage(NEAR(), -200, 0, 1600, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#28345e'; c.fillRect(0, 0, W, H); });
/** Its sheath, from the hand at (x, y) back. */
function sheath(c: Ctx, x: number, y: number, ang: number, s: number, way: number) { c.save(); c.translate(x, y); c.scale(way, 1); c.rotate(-ang * RAD); for (const [w, color] of [[7.4, INKY], [4.8, '#1c2646'], [1.4, '#7fe6ff']] as const) { c.strokeStyle = color; c.lineWidth = w * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(9 * s, 0); c.quadraticCurveTo(60 * s, 2 * s, 100 * s, -12 * s); c.stroke(); } c.restore(); }
const fistAt = (c: Ctx, [x, y]: Pt, r: number) => fist(c, x, y, r);
/** Him with it still in there: in one hand at first, then in both, at his hip. */
function sheathed(c: Ctx, t: number, at: (t: number) => Stance, g: Grip) {
  const me = at(t), [a, b] = [handOf(me, 1), handOf(me, 2)], k = ease((g.ang - 84) / 100), [d, x, y, s] = me;
  under(c, x, 38 * s); him(c, d, x, y, s, 1, [g], { time: t, wind: 0.5 }); sheath(c, lerp(a[0], b[0], k), lerp(a[1], b[1], k), g.ang, s, 1); fistAt(c, b, 5 * s); fistAt(c, a, 5 * s);
}
/** A thumb against the guard. A finger's width of steel, and his eye in it. */
const katanaThumb: Shot = (c, t, _f, _m, from) => {
  const u = t - from, k = out((u - 0.1) / 0.1), gap = 96 * k;
  fill(c, '#050a1c'); glow(c, LIGHT.katana, 420, 200, 560, 0.2 + 0.5 * k); look(c, 400, 195, 1 + 0.06 * u, -0.1); shake(c, t, 0.5 * (1 - (u - 0.1) / 0.1) * (u > 0.1 ? 1 : 0), 7);
  c.save(); c.translate(400, 214); // the sheath to the right, the handle to the left
  c.fillStyle = INKY; c.fillRect(30, -52, 600, 104); c.fillStyle = '#1c2646'; c.fillRect(34, -46, 600, 92); c.fillStyle = '#34457c'; c.fillRect(34, -46, 600, 22); c.fillStyle = '#e0a93e'; c.fillRect(30, -52, 34, 104); c.fillStyle = '#8a5a16'; c.fillRect(30, 20, 34, 32);
  if (gap > 1) { c.save(); c.beginPath(); c.rect(30 - gap, -40, gap + 2, 80); c.clip(); const g = c.createLinearGradient(0, -40, 0, 40); g.addColorStop(0, '#33507e'); g.addColorStop(0.42, '#a9c6e6'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#d6f4ff'); c.fillStyle = g; c.fillRect(-120, -40, 200, 80); mask(c, -16, 4, 84, { hue: 'katana', yaw: 0, open: 0.4, slant: 0.7, bare: true, dark: 0.1 }); c.fillStyle = 'rgba(127,230,255,0.28)'; c.fillRect(-120, -40, 200, 80); c.restore(); }
  c.translate(-gap, 0); c.fillStyle = INKY; c.beginPath(); c.roundRect(-8, -86, 42, 172, 14); c.fill(); c.fillStyle = '#d99a34'; c.beginPath(); c.roundRect(-2, -80, 30, 160, 11); c.fill(); c.fillStyle = '#ffe9a8'; c.fillRect(2, -74, 7, 120);
  c.fillStyle = INKY; c.fillRect(-520, -48, 514, 96); c.fillStyle = '#12182c'; c.fillRect(-520, -42, 512, 84); for (let i = 0; i < 11; i++) { const x = -30 - i * 48; c.fillStyle = '#dff6ff'; poly(c, [x, -42], [x - 24, 0], [x, 42], [x - 14, 42], [x - 38, 0], [x - 14, -42]); }
  c.restore();
  c.lineCap = 'round'; for (const [w, color] of [[50, INKY], [40, PAPER]] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(540, 168); c.quadraticCurveTo(470, 132, 440 - gap * 0.94, 152); c.stroke(); } fist(c, 560, 208, 78); fist(c, 206 - gap, 222, 80); // one holds the sheath, and its thumb does it
  if (u > 0.1) { gleam(c, 'katana', 400 - gap * 0.4, 196, 190 * clamp(1 - (u - 0.1) / 0.28), 0.25); shock(c, 400, 200, 520, (u - 0.1) / 0.4, '#ffffff', 1); }
};
/** [when, from the left edge or the right, height there, slope]: the cuts, and they stay. */
const CUTS: [number, Pt, number][] = [[18.5, [400, 216], 0], [18.66, [430, 190], -0.36], [18.76, [390, 200], 0.5], [18.84, [450, 220], -1.05], [18.94, [410, 170], 0.24], [19.1, [440, 230], 1.12]];
/** A click, and they feel all of it. The katana stays behind; he goes over their head, onto what comes down there. */
const katanaCuts: Shot = (c, t, foe, _m, from) => {
  const u = t - from, click = 20.16, fx = 430, s = 1.75, broken = clamp((t - 19.1) / 0.5), i = CUTS.filter(([at]) => t >= at).length - 1, since = t - CUTS[Math.max(0, i)][0];
  if (t < click) {
    const scene = () => { c.drawImage(DARK_FIELD(), -100, -48, 1000, 487); c.fillStyle = 'rgba(3,8,26,0.45)'; c.fillRect(-100, -100, 1000, 600); snowfall(c, -50, 850, H, 1100 + (t - 18.5) * 6, 40, 0.6); under(c, fx, 52); body(c, u < 0.1 ? YOU.wild : YOU.buckle, fx, G, s, -1, ache(foe, 'dizzy')); };
    look(c, 400, 200, 1.1); shake(c, t, 0.7 * (1 - since / 0.1), 9); scene();
    if (t > 18.66) CUTS.slice(1, i + 1).forEach(([at, [x, y], a], j) => { // each has moved a piece of the picture
      const q = Math.min(1, (t - at) / 0.1) * 7 * (j % 2 ? 1 : -1); c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.rect(-900, 0, 1800, 34 + 12 * j); c.clip(); c.rotate(-a); c.translate(-x + Math.cos(a) * q, -y + Math.sin(a) * q); scene(); c.restore();
    });
    CUTS.slice(0, i + 1).forEach(([at, [x, y], a]) => { const q = t - at, w = 34 * clamp(1 - q / 0.12); if (w > 0.5) { glow(c, LIGHT.katana, x, y, 300, clamp(w / 30)); cut(c, x, y, a, w, 1, HUE.katana, 1300); } c.globalAlpha = 0.95; cut(c, x, y, a, 2.6 - broken, 1, [HUE.katana[1], '#ffffff'], 1300); c.globalAlpha = 1; });
    if (u < 0.13) { rush(c, 'katana', held(t, 30), 3, 800, 16, 180, 300); him(c, HE.drawn, 300 + 5200 * u, G, s, 1, [{ arm: 'katana', ang: -6 }], { time: t }); }
    if (t > 19.16) { // and he has been standing there for a while
      const k = clamp((t - 19.2) / 0.92), x = 640, away = lerp(38, 9, ease(k)), d = [...HE.sheath], [sx, sy] = spot(d, 'h2', x, G, s, 1); d[6] = d[9] + 0.906 * away; d[7] = d[10] + 0.42 * away; c.globalAlpha = clamp((t - 19.16) / 0.1); under(c, x, 50);
      him(c, d, x, G, s, 1, [{ arm: 'katana', ang: 205, behind: true }], { time: t, wind: 0.5 }); sheath(c, sx, sy, 205, s, 1); fistAt(c, [sx, sy], 5 * s); c.globalAlpha = 1;
      if (k > 0.86) gleam(c, 'katana', sx + 10, sy - 6, 46 * clamp((k - 0.86) / 0.14), 0.3);
    }
    return;
  }
  const v = t - click, cast = (color: string) => { him(c, HE.sheath, 640, G, s, 1, [], { flat: color }); body(c, YOU.arched, fx, G - 20, s, -1, shadow(foe, color)); for (const [, [x, y], a] of CUTS) cut(c, x, y, a, 11, 1, [color], 1300); };
  if (stamps(c, v, 0, [fx, 200], [['#050a1c', '#1f7fc4', '#ffffff'], [HUE.katana[1], '#ffffff', '#050a1c'], ['#ffffff', BLOOD, '#050a1c']], cast, 91, 1 / 15)) return;
  const w = v - 0.2, hit = 20.7, h = t - hit, wide = out(h / 0.5), [free, lands] = [20.48, 20.93], fall = clamp(-h / 0.12), next = ease((t - 20.6) / 0.3), wob = calm || h < 0 ? 0 : 4 * Math.sin(h * 46) * Math.max(0, 1 - h / 0.25), top = G - POMMEL[1] + 14;
  const at = (q: number): Stance => {
    const [x1, s1, rot, grip] = flow(q, [20.36, 640, s, 0, 0], [20.52, 646, s, 0, 0], [20.58, 624, 1.72, -0.5, 0], [20.86, 424, 1.61, -5.8, 0], [lands, 392, 1.6, -TAU, 0], [21.06, 388, 1.6, -TAU, 0], [21.16, 330, 1.6, -TAU, 1], [21.28, 300, 1.6, -TAU, 1]);
    const rise = q < lands ? top * clamp((q - 20.54) / (lands - 20.54)) + hop(q, 20.54, lands, 76) : top * (1 - clamp((q - 21.06) / 0.2) ** 2);
    return holding([moves(q, [20.36, HE.stand], [free, HE.cast], [20.53, HE.low], [20.6, HE.leap], [20.72, HE.ball], [20.84, HE.spread], [lands, HE.perch], [21.06, HE.perch], [21.18, HE.hang], [21.3, HE.hilt]), x1, G - rise, s1, 1, q < lands ? rot : 0], POMMEL, grip);
  };
  c.save(); lens(c, t, [20.36, 420, 200, 1.12], [20.6, 422, 164, 1.05], [20.8, 408, 130, 1.06], [20.95, 392, 146, 1.16], [21.06, 388, 154, 1.24], [21.36, 360, 214, 1.24]); shake(c, t, Math.max(0.8 - w * 2.5, h > 0 ? 1.1 - h * 2.6 : 0), 18);
  field(c, 160, t, 'katana', 0.4 * (1 - next), { into: ['greatsword', 0.6 * next] }); left(c, t < 20.62 ? 5 : 6); if (h > 0) wash(c, 'greatsword', 0.5 * flow(t, [hit, 0], [20.85, 1], [21.1, 1], [21.34, 0])[0], 392, 150, t);
  const [px, py] = POMMEL;
  if (h > 0) { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + hash(i), l = 60 + 170 * hash(i + 3); c.strokeStyle = INKY; c.lineWidth = 5; c.beginPath(); c.moveTo(px, G + 8); c.lineTo(px + Math.cos(a) * l * 0.5 * wide, G + 5 + Math.sin(a) * l * 0.11 * wide); c.lineTo(px + Math.cos(a + 0.2) * l * wide, G + 8 + Math.sin(a + 0.2) * l * 0.2 * wide); c.stroke(); c.strokeStyle = HUE.greatsword[1]; c.lineWidth = 2; c.stroke(); } glow(c, LIGHT.greatsword, px, G - 40, 260, 0.55); }
  const [x2, s2] = flow(t, [20.36, fx, s], [20.66, fx + 4, s], [20.95, 606, 1.5], [21.36, 640, 1.45]), blown = hop(t, 20.68, 21, 74), up = 34 * out(w / 0.3) * clamp(1 - (t - 20.5) / 0.18);
  if (t < 20.8) for (const [j, a] of [-0.5, 3.5, 0.3].entries()) bleed(c, x2, 190, a, clamp(0.14 + w), 95 + j, 0.36);
  under(c, x2, 46); body(c, moves(t, [20.36, YOU.arched], [20.56, YOU.lifted], [20.68, YOU.buckle], [20.8, YOU.tossed], [20.98, YOU.getup1], [21.14, YOU.getup2], [21.36, YOU.uneasy]), x2, G - up - blown, s2, -1, ache(foe, t < 21 ? 'hurt' : 'dizzy'));
  for (const [, [x, y], a] of CUTS) if (w < 0.3) cut(c, x, y, a, 7 * clamp(1 - w / 0.3), 1, [BLOOD, '#ffffff'], 1000);
  if (h > -0.12) { c.save(); c.translate(0, -560 * fall); if (fall) big(c, 'greatsword', px, py, -86, inHand('greatsword', 1.6, 1.06)); else stuck(c, 'greatsword', px, py, -86 + wob, inHand('greatsword', 1.6, 1.06)); c.restore(); if (fall) cut(c, px, 100 - 300 * fall, -Math.PI / 2, 70, 1, HUE.greatsword, 420); }
  if (h > 0) { shock(c, px, G + 8, 380, h / 0.5, '#ffffff', 0.22); puffs(c, px, G + 8, 190, h / 0.6, 101, 17); clang(c, 'greatsword', px, G, h / 0.25, 110, 102); }
  tossed(c, t, [free, ...handOf(at(free)), 120, inHand('katana', s)], 20.62, 5, -1, 26);
  act(c, t, at, (q) => (q < free ? [{ arm: 'katana', ang: flow(q, [20.36, 205], [20.4, 205], [free, 120])[0], behind: q < 20.42 }] : []), { hue: t > lands ? 'greatsword' : 'katana', wind: 1 });
  if (t > lands) gleam(c, 'greatsword', px + 4, py + 40, 60 * clamp(1 - Math.abs(t - 21) / 0.1), 0.3);
  c.restore(); title(c, 'GREATSWORD', 'greatsword', h - 0.08, 400, 362, 58);
};

// ---------- the greatsword ----------

/** Where its handle is once it has come down. */
const POMMEL: Pt = [392, G - 150];
/** Up over his head with it. It weighs as much as it looks. */
const greatLift: Shot = (c, t, foe, _m, from) => {
  const u = t - from, k = ease((u - 0.02) / 0.42), lit = clamp((t - 21.94) / 0.2), x = 300, s = 1.6, g: Grip = { arm: 'greatsword', ang: lerp(-86, 122, k), both: -14, size: 1.06, floor: k < 0.3 ? G + 5 : undefined }, d = moves(u, [0, HE.hilt], [0.14, HE.heave], [0.42, HE.over]);
  look(c, lerp(360, 380, k), lerp(214, 134, k), lerp(1.24, 0.83, k)); shake(c, t, lit > 0 ? 0.7 - (t - 21.94) * 2 : 0, 10); field(c, 160, t, 'greatsword', 0.6 + 0.2 * lit); left(c, 6);
  if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, LIGHT.greatsword, x - 60, 120, 520 * lit, 0.7); c.fillStyle = `rgba(255,150,60,${0.2 * lit})`; c.beginPath(); c.ellipse(x, G + 14, 340, 40, 0, 0, TAU); c.fill(); c.restore(); }
  under(c, 640, 46); body(c, between(YOU.uneasy, YOU.stagger1, ease(u / 0.6)), 640, G, 1.45, -1, ache(foe, 'dizzy')); under(c, x, 60);
  if (lit) flames(c, d, g, x, s, t, lit * 1.25, false); him(c, d, x, G, s, 1, [g], { time: t, wind: 0.7 }); if (lit) flames(c, d, g, x, s, t, lit, true);
  puffs(c, x + 80, G, 130, u / 0.4, 111);
};
/** Fire on the blade: most of it behind, and a few tongues in front. */
function flames(c: Ctx, d: Draw, g: Grip, x: number, s: number, t: number, k: number, front: boolean, y = G) {
  if (k <= 0) return;
  for (let i = front ? 1 : 0; i < 9; i += front ? 3 : 1) { const [px, py] = tipOf(d, g, 24 + i * 11, x, y, s, 1); burn(c, px, py + 6 * s, (front ? 7 : 17 + 5 * hash(i)) * s * k, -Math.PI / 2 - 0.3 + 0.3 * (hash(i + 9) - 0.5), t * 60 + i * 7, front ? 3 : 3.8); }
  if (!front) return;
  for (let i = 0; i < 16; i++) { const q = (t * 1.1 + hash(i)) % 1, [px, py] = tipOf(d, g, 30 + 84 * hash(i + 4), x, y, s, 1); c.globalAlpha = (1 - q) * k; c.fillStyle = i % 2 ? '#ffd23f' : '#ff8a24'; const r = 3.4 * (1 - q) + 0.6; c.fillRect(px + 40 * (hash(i + 8) - 0.6) * q, py - 130 * q, r, r); }
  c.globalAlpha = 1;
}
/** From below: him, and that thing over him. And for a moment that is all there is. */
const greatHeld: Shot = (c, t, _f, _m, from) => {
  const u = t - from, k = ease(u / 0.5), x = 420, s = 2.7, y = 414, g: Grip = { arm: 'greatsword', ang: 156 - 5 * k, both: -13, size: 1.02, behind: true }, d = HE.ready;
  look(c, 400, 195, 1.02 + 0.05 * k, -0.03); fill(c, '#1c0610'); c.fillRect(-100, -100, 1000, 600); glow(c, LIGHT.greatsword, 260, 190, 700, 0.9); glow(c, LIGHT.greatsword, 240, 150, 380, 0.8); c.save(); c.globalAlpha = 0.5; c.globalCompositeOperation = 'multiply'; c.drawImage(FAR(), -420, 70, 1601, H); c.restore();
  for (const [x1, arm, lean, s1] of [[70, 'scythe', -8, 2.2], [742, 'longsword', 9, 2.4], [668, 'katana', -6, 1.8]] as const) planted(c, arm, x1, 392, s1, lean, 0.25, '#3a0a12', false);
  blaze(c, 402, 54, t * 60, -40, 840, 2); flames(c, d, g, x, s, t, 1.1, false, y); him(c, d, x, y, s, 1, [g], { time: t, wind: 1.1 }); flames(c, d, g, x, s, t, 1, true, y);
  c.globalAlpha = 0.75; c.drawImage(VIGNETTE(), 0, 0, W, H); c.globalAlpha = 1;
};
/** They know. */
const greatFace: Shot = (c, t, foe, _m, from) => {
  const u = t - from, k = ease(u / 0.3);
  fill(c, '#260810'); glow(c, LIGHT.greatsword, 120, 150, 620, 0.95); look(c, 400, 195, 1 + 0.07 * k); 
  for (let i = 0; i < 20; i++) { const q = (t * 0.9 + hash(i)) % 1; c.globalAlpha = 1 - q; c.fillStyle = i % 2 ? '#ffd23f' : '#ff8a24'; c.fillRect(hash(i + 5) * W + 60 * q, H * (1.1 - 1.2 * q), 4, 4); } c.globalAlpha = 1;
  dread(c, foe, 430, 210, 158, { ...DREAD, yaw: -0.25, eye: [1.1 - 0.5 * k, -0.8], look: [-0.06, -0.05], mouth: [0, 0.56, 0.34 - 0.06 * k, 0.12 * (1 - k), 0.1], teeth: 0.2 }, held(t, 10), 0, 0.6);
  c.save(); c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(260, 0, 620, 0); g.addColorStop(0, 'rgba(255,190,120,1)'); g.addColorStop(0.45, 'rgba(255,150,100,1)'); g.addColorStop(1, 'rgba(110,30,60,1)'); c.fillStyle = g; c.fillRect(-60, -60, 940, 520); c.restore();
};
const greatSwing: Shot = (c, t, foe, _m, from) => {
  const u = t - from, x = 220, s = 1.6, k = clamp((u - 0.03) / 0.07), g: Grip = { arm: 'greatsword', ang: lerp(140, -18, k), both: -14, size: 1.12 }, d = between(HE.over, HE.down, k), v = u - 0.1, go = out(v / 0.55), fx = 650;
  look(c, lerp(400, 414, go), 204, 1.03 + 0.03 * go); shake(c, t, v > 0 ? 1 - v * 1.5 : 0, 9); field(c, 160, t, 'greatsword', 0.85); left(c, 6); glow(c, LIGHT.greatsword, x + 160, 210, 620, 0.75);
  under(c, fx, 46); body(c, between(YOU.stagger1, YOU.uneasy, go), fx, G, 1.45, -1, ache(foe, 'dizzy')); 
  if (v > 0) { // a wall of it, on its way
    const front = lerp(x + 110, fx - 74, go), n = held(t, 15);
    trail(c, 'greatsword', x + 24, G - 92, 250, -2.4, 0.42, 80, clamp(v / 0.05), clamp((v - 0.06) / 0.26));
    c.save(); c.translate(x + 40, G - 74); c.rotate(-0.05); stream(c, 0, 0, front - x + 30, 104, t * 60); c.restore();
    for (const [dx, dy, r] of [[-26, -112, 74], [10, -58, 92], [-14, -14, 70]]) fireball(c, front + dx, G + dy, r * (0.6 + 0.4 * go), t * 60 + dx);
    for (let i = 0; i < 12; i++) { const y = G - 200 + 200 * hash(i), l = 80 + 180 * hash(i + n); c.fillStyle = i % 2 ? '#ffd23f' : '#ff8a24'; ink(c, [[front - l - 60, y], [front - 60 - l * 0.4, y - 4], [front - 40, y]], 6 * hash(i + 3) + 2, 0.6); }
  }
  under(c, x, 60); him(c, d, x, G, s, 1, [g], { time: t, wind: 1.2 }); flames(c, d, g, x, s, t, 0.9, true);
};
/** All of it at once: the fire, and everything he left standing. */
const greatHit: Shot = (c, t, foe, _m, from) => {
  const u = t - from, x = 420, y = 196, s = 2.1, ALL: Arm[] = ['longsword', 'katana', 'trident', 'scythe', 'staff', 'dagger', 'gun', 'longsword'], n = held(t, 20);
  const blades = (k: (i: number) => number, flat?: string) => ALL.forEach((arm, i) => { const q = k(i); if (q <= 0) return; const a = (i / ALL.length) * TAU + 0.35, d = lerp(640, arm === 'dagger' ? 92 : 156, q); if (q < 1 && !flat) cut(c, x + Math.cos(a) * (d + 170), y + Math.sin(a) * (d + 170), a, 9, 1, HUE[arm], 220); c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); c.rotate(a + Math.PI); c.scale(1.25, 1.25); if (flat) flatArm(c, arm, flat); else drawArm(c, arm); c.restore(); });
  const cast = (color: string) => { blades(() => 1, color); body(c, YOU.lifted, x, y + 106, s, -1, shadow(foe, color)); };
  if (stamps(c, u, 0, [x, y], [['#1a0408', HUE.greatsword[0], '#ffffff'], ['#1a0408', BLOOD, '#ffd23f'], [HUE.greatsword[1], '#fff6d0', '#1a0408'], ['#ffffff', HUE.greatsword[1], '#1a0408']], cast, 121, 1 / 15)) return;
  const v = u - 0.267, w = clamp((t - 24.3) / 0.12);
  look(c, x - 20, 195, 1.04 + 0.12 * v); shake(c, t, 0.75, 13); fill(c, '#ff8a16'); c.fillRect(-100, -100, 1000, 600);
  for (let i = 0; i < 60; i++) { const py = hash(i) * H, l = 160 + 420 * hash(i + n), px = hash(i * 3 + n) * (W + 300) - 150; c.fillStyle = ['#ffb21f', '#f0560c', '#d8360a', '#ffd23f'][i % 4]; ink(c, [[px - l / 2, py], [px, py - 3], [px + l / 2, py]], 5 + 20 * hash(i + 9) ** 2, 0.6); } // in the middle of it
  glow(c, WHITE, x, y, 230, 0.85); body(c, between(YOU.lifted, YOU.arched, v), x + 3 * Math.sin(t * 90), y + 106, s, -1, shadow(foe, '#4a0a06')); blades((i) => clamp((v - i * 0.035) / 0.07));
  ALL.forEach((arm, i) => { const q = v - i * 0.035 - 0.07, a = (i / ALL.length) * TAU + 0.35; if (q > 0) clang(c, arm, x + Math.cos(a) * 40, y + Math.sin(a) * 56, q / 0.16, 30, i); });
  if (w > 0) { c.globalAlpha = w; fill(c, '#fff8e6'); c.fillRect(-100, -100, 1000, 600); c.globalAlpha = 1; }
};
/** From far away it is almost beautiful. */
const greatFar: Shot = (c, t, _f, _m, from) => {
  const u = t - from, k = clamp(u / 0.85), x = 520, r = 170 * out(u / 0.4), n = held(t, 15);
  look(c, 400, 196, 1.12 - 0.08 * k); shake(c, t, 0.9 - u * 1.6, 13); field(c, 160, t, 'greatsword', 0.7);
  glow(c, LIGHT.greatsword, x, 190, 620 * (1 - 0.3 * k), 0.95); c.fillStyle = 'rgba(255,170,80,0.35)'; c.beginPath(); c.ellipse(x, G - 10, 420 * out(u / 0.3), 34, 0, 0, TAU); c.fill();
  c.fillStyle = HUE.greatsword[1]; const h = 330 * out(u / 0.12), b = 56 * (1 - 0.55 * k); poly(c, [x - b * 1.6, G - 8], [x - b, G - h], [x + b, G - h], [x + b * 1.6, G - 8]); c.fillStyle = '#fff6d0'; poly(c, [x - b, G - 8], [x - b * 0.55, G - h], [x + b * 0.55, G - h], [x + b, G - 8]);
  c.save(); c.beginPath(); c.rect(-200, -200, 1300, G + 206); c.clip(); boom(c, FIREBALL, x, G - 70, r, 0.1 + 0.62 * k, 0); c.restore(); blaze(c, G + 4, 80 * (1 - 0.4 * k), t * 60, x - 240 * out(u / 0.3), x + 240 * out(u / 0.3), 1);
  for (const q of [0, 0.16]) shock(c, x, G - 10, 560, (u - q) / 0.6, q ? HUE.greatsword[1] : '#ffffff', 0.2);
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + 0.8 * hash(i)), d = 330 * out(u / 0.7) * (0.5 + 0.6 * hash(i + 3)), arm = (['longsword', 'scythe', 'katana', 'staff', 'trident', 'dagger'] as const)[i % 6]; c.save(); c.translate(x + Math.cos(a) * d, G - 40 + Math.sin(a) * d + 190 * u * u); c.rotate(i + u * 9 * (i % 2 ? 1 : -1)); c.scale(0.8, 0.8); drawArm(c, arm); c.restore(); }
  under(c, 150, 36); him(c, HE.down, 150, G, 1.15, 1, [{ arm: 'greatsword', ang: -22, both: -14, size: 1.12 }], { time: t, wind: 1.6, hue: 'greatsword' }); if (n % 2 && u < 0.2) glow(c, WHITE, x, 200, 420, 0.8);
};

// ---------- and then ----------

/** Snow again, and everything he owns coming back down around him. */
const rest: Shot = (c, t, _f, _m, from) => {
  const u = t - from, k = ease(u / 1.9), x = 400, s = 1.6, set = u > 0.05, hat = clamp((t - 25.62) / 0.3);
  look(c, 400, lerp(206, 196, k), lerp(1.26, 1.08, k)); shake(c, t, 0.6 - u * 3, 9); field(c, 190, t, 'greatsword', 0.34 * (1 - 0.5 * k), { snow: 46 }); glow(c, LIGHT.greatsword, 660, 250, 260 * (1 - 0.4 * k), 0.6); blaze(c, G - 24, 40 * (1 - 0.4 * k), t * 60, 560, 790, 3);
  LANDED.forEach(([dx, arm, lean, at], i) => { const q = clamp((u - at + 0.1) / 0.1), y = G - 8 + 5 * (i % 3), v = u - at; if (q <= 0) return; c.save(); c.translate(0, -340 * (1 - q)); planted(c, arm, x + dx, y, arm === 'dagger' || arm === 'stick' ? 2.1 : 1.35, lean + (v > 0 && !calm ? 6 * Math.sin(v * 50) * Math.max(0, 1 - v / 0.25) : 0), 0, undefined, false); c.restore(); if (v > 0) { puffs(c, x + dx, y, 40, v / 0.4, i * 7, 6); c.fillStyle = '#aab4ea'; c.beginPath(); c.ellipse(x + dx, y + 1, 16, 4, 0, 0, TAU); c.fill(); } });
  under(c, x, 52); him(c, HE.shoulder, x, G, s, 1, [{ arm: 'greatsword', ang: 142, size: 1.02, behind: true }], { time: t, wind: 0.75, hue: u < 1 ? 'greatsword' : undefined });
  if (set) puffs(c, x, G + 6, 100, (u - 0.05) / 0.5, 131);
  if (hat > 0) { const [hx, hy] = spot(HE.shoulder, 'head', x, G, s, 1), v = 1 - ease(hat); big(c, 'hat', hx - 2 - 120 * v, hy - 12 * s - 190 * v * v, 40 * v + 4, 1.75); if (hat >= 1) gleam(c, 'hat', hx + 16, hy - 16 * s, 34 * clamp(1 - (t - 25.92) / 0.25), 0.4); }
  for (let i = 0; i < 18; i++) { const q = (t * 0.4 + hash(i)) % 1; c.globalAlpha = 0.9 * (1 - q); c.fillStyle = i % 2 ? '#ffb040' : '#ff6a10'; c.fillRect(480 + 340 * hash(i + 5) - 90 * q, G - 260 * q, 3, 3); } c.globalAlpha = 1;
};
/** [how far from him, which, how it leans, when it lands] */
const LANDED: [number, Arm, number, number][] = [[-92, 'katana', 9, 0.3], [104, 'longsword', -8, 0.42], [-168, 'scythe', -7, 0.54], [186, 'staff', 8, 0.62], [-240, 'gun', 10, 0.7], [54, 'dagger', 16, 0.76], [262, 'trident', -6, 0.82], [-318, 'greatsword', -9, 0.9]];

/** The last picture is cut in two by the sword he is holding, and what is behind it burns. */
const leave: Scene['leave'] = (ctx, w, h, age, last) => {
  if (age < 0) return;
  const k = clamp((age - 3) / 20), open = k * k * h * 0.9, a = -0.2, tan = Math.tan(a);
  if (k < 1) for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * open * 0.25, s * open); ctx.beginPath(); ctx.moveTo(-w, h / 2 - w * 1.5 * tan); ctx.lineTo(w * 2, h / 2 + w * 1.5 * tan); ctx.lineTo(w * 2, s < 0 ? -h : h * 2); ctx.lineTo(-w, s < 0 ? -h : h * 2); ctx.clip(); ctx.drawImage(last, 0, 0); ctx.restore(); ctx.save(); ctx.translate(s * open * 0.25, s * open); cut(ctx, w / 2, h / 2, a, h * 0.02, 1, [HUE.greatsword[1], '#fff6d0'], w * 1.3); ctx.restore(); }
  const f = clamp(1 - age / 16); if (f > 0) cut(ctx, w / 2, h / 2, a, h * 0.16 * f, clamp((age + 1) / 3), HUE.greatsword, w * 1.4);
};

export const ARSEN: Scene = {
  shots: [
    [1.94, choosing], [2.96, swordFight], [3.3, swordCoil], [4.46, swordThrough],
    [5.27, daggerFight], [6.13, daggerThrow], [7.16, daggerEnd],
    [7.9, chainSwing], [9.73, chainSlam],
    [10.07, bikeRide], [10.3, bikeFace], [10.62, bikeHit], [12.22, bikeFly],
    [12.86, gunAim], [13.38, gunEye], [14.03, gunShot], [15.13, gunAfter],
    [16.28, scytheFight], [16.6, scytheWind], [18.14, scytheCut],
    [18.5, katanaThumb], [21.36, katanaCuts],
    [22.12, greatLift], [22.52, greatHeld], [22.84, greatFace], [23.55, greatSwing], [24.42, greatHit], [25.21, greatFar], [Infinity, rest],
  ],
  lines: [[0.2, 1.3, 'WHICH ONE…'], [26.05, 27.2, 'ALL OF THEM.']],
  ahead: [1.7, 3.33, 3.38, 3.45, 4.2, 6.15, 6.22, 6.29, 6.9, 7.92, 7.99, 8.06, 9.5, 10.15, 10.64, 10.71, 12, 13.1, 13.42, 14.9, 16.68, 16.75, 16.82, 17.8, 20.18, 20.25, 20.32, 21.1, 22.3, 22.6, 23, 23.57, 23.64, 23.71, 23.78, 24.5],
  parts: [SKY, FAR, NEAR, DARK_FIELD, VIGNETTE, FOREGROUND, ...FIREBALL, ...POOL, ...GUSH, ...Object.values(LIGHT)],
  leave,
};
