// Drawn for the picture, not taken from the fight: bodies with their hands and feet put wherever a shot needs them, and faces that move.
// A drawing is a list of numbers, so one can turn into the next, stretch into a smear, or be thrown on the paper as a silhouette.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../../sim/characters';
import { ease, lerp, out, type Who } from '../cinema';
import { glow, halo } from '../downpour';
import { BLOOD } from '../gore';
import { ball, face, ink, LOOK, tube, type Look, type Pt } from '../kj';
import { behindHead, clock, drawHead, HIDE } from '../outfits';
import { canvas, hash, poly, TAU, type Ctx } from '../paint';
import { CYAN, ICE, SPARK } from '../shinji';

// ---------- bodies ----------

/**
 * Somebody, facing right, y up, 100 units tall with the ground at 0:
 * neck x y, hip x y, how far the head is tipped forward, how round the back is, and for each hand and each foot where it is and how its elbow or knee bends
 * (elbows below 0, knees above 0, 0 is stretched). First the arm and the leg on this side, then those behind.
 */
export type Draw = readonly number[];
type End = [x: number, y: number, bend?: number];
export const D = (neck: Pt, hip: Pt, tip: number, round: number, h1: End, h2: End, f1: End, f2: End): Draw => [...neck, ...hip, tip, round, h1[0], h1[1], h1[2] ?? -1, h2[0], h2[1], h2[2] ?? -1, f1[0], f1[1], f1[2] ?? 1, f2[0], f2[1], f2[2] ?? 1];
/** One drawing on its way to another. */
export const between = (a: Draw, b: Draw, k: number): Draw => a.map((v, i) => lerp(v, b[i], k));
/** Drawings at their times: it leaves each one at once and slows down into the next. The same drawing twice is a hold. */
export function play(t: number, ...keys: [number, Draw][]): Draw {
  const i = keys.findIndex((k) => k[0] > t);
  if (i === 0) return keys[0][1];
  if (i < 0) return keys[keys.length - 1][1];
  return between(keys[i - 1][1], keys[i][1], out((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
}

const ARM = 17.5, LEG = 23.5;
/** The joint between `a` and `b`, both limbs `l` long. Out of reach they simply stretch. */
export function bent([ax, ay]: Pt, [bx, by]: Pt, l: number, way: number): Pt {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, h = Math.sqrt(Math.max(0, l * l - (d * d) / 4)) * way;
  return [(ax + bx) / 2 - (dy / d) * h, (ay + by) / 2 + (dx / d) * h];
}
export interface Joints { head: Pt; neck: Pt; mid: Pt; hip: Pt; e1: Pt; h1: Pt; e2: Pt; h2: Pt; k1: Pt; f1: Pt; k2: Pt; f2: Pt; ang: number }
export function joints(d: Draw): Joints {
  const [nx, ny, px, py, tip, round, ax, ay, ab, bx, by, bb, fx, fy, fb, gx, gy, gb] = d, l = Math.hypot(nx - px, ny - py) || 1, up = Math.atan2(nx - px, ny - py) + tip;
  const neck: Pt = [nx, ny], hip: Pt = [px, py], should: Pt = [nx - ((nx - px) / l) * 3, ny - ((ny - py) / l) * 3];
  return {
    neck, hip, ang: up, head: [nx + Math.sin(up) * 12.5, ny + Math.cos(up) * 12.5], mid: [(nx + px) / 2 - ((ny - py) / l) * round * 9, (ny + py) / 2 + ((nx - px) / l) * round * 9],
    h1: [ax, ay], e1: bent(should, [ax, ay], ARM, ab), h2: [bx, by], e2: bent(should, [bx, by], ARM, bb), f1: [fx, fy], k1: bent(hip, [fx, fy], LEG, fb), f2: [gx, gy], k2: bent(hip, [gx, gy], LEG, gb),
  };
}
/** What somebody is drawn with. `head` paints it around (0, 0) with a radius of 1, looking right. */
export interface Skin { near: string; far: string; line?: string; head: (c: Ctx) => void; /** Shaded, for when they are big. */ round?: string; /** Light around them. */ aura?: string; thick?: number }
export const HEAD = 10.5;
/** Somebody standing at (x, y), `s` pixels to a unit, turned by `rot` around their middle. */
export function body(c: Ctx, d: Draw, x: number, y: number, s: number, way: number, k: Skin, rot = 0) {
  const J = joints(d), w = k.thick ?? 8.8, F = ([px, py]: Pt, r: number): number[] => [px, -py, r];
  const limb = (a: Pt, b: Pt, e: Pt, m = 1) => [F(a, w * 1.02 * m), F(b, w * 0.94 * m), F(e, w * 0.98 * m)];
  const armA = limb(J.neck, J.e1, J.h1, 0.94), armB = limb(J.neck, J.e2, J.h2, 0.94), legA = limb(J.hip, J.k1, J.f1), legB = limb(J.hip, J.k2, J.f2), trunk = [F(J.neck, w * 1.04), F(J.mid, w * 1.2), F(J.hip, w * 1.12)];
  c.save();
  c.translate(x, y - 45 * s); c.rotate(rot); c.scale(s * way, s); c.translate(0, 45);
  c.lineJoin = c.lineCap = 'round';
  const T = (p: number[][]) => tube(p, 6), whole = [T(armB), T(legB), T(trunk), T(legA), T(armA)];
  if (k.aura) for (const [wide, a] of [[13, 0.1], [8, 0.2], [4, 0.75]]) { const was = c.globalAlpha; c.globalAlpha = was * a; c.strokeStyle = k.aura; c.lineWidth = wide; for (const p of whole) c.stroke(p); c.beginPath(); c.arc(J.head[0], -J.head[1], HEAD, 0, TAU); c.stroke(); c.globalAlpha = was; }
  /** The line around a limb starts a little way down it, so there is no ring around the joint. */
  const line = (p: number[][]) => { if (!k.line) return; c.strokeStyle = k.line; c.lineWidth = 2.4; const [a, b] = p; c.stroke(T([[lerp(a[0], b[0], 0.45), lerp(a[1], b[1], 0.45), a[2] * 0.97], ...p.slice(1)])); };
  const part = (n: number, p: number[][], color: string) => {
    c.fillStyle = color; c.fill(whole[n]);
    if (!k.round) return;
    c.save(); c.clip(whole[n]); c.fillStyle = k.round; // the side away from the light
    c.fill(T(p.map(([px, py, r], i) => { const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(2, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], q = nx * -0.5 + ny > 0 ? 1 : -1; return [px + nx * q * r * 0.42, py + ny * q * r * 0.42, r * 0.62]; })));
    c.restore();
  };
  line(armB); part(0, armB, k.far);
  line(legB); part(1, legB, k.far);
  if (k.line) { c.strokeStyle = k.line; c.lineWidth = 2.4; c.stroke(whole[2]); }
  line(legA);
  part(3, legA, k.near); part(2, trunk, k.near);
  c.save(); c.translate(J.head[0], -J.head[1]); c.rotate(J.ang); c.scale(HEAD, HEAD); k.head(c); c.restore();
  line(armA); part(4, armA, k.near);
  c.restore();
}
/** Where a point of the drawing ends up on the picture. */
export function spot(d: Draw, j: keyof Omit<Joints, 'ang'>, x: number, y: number, s: number, way: number, rot = 0): Pt {
  const [px, py] = joints(d)[j], a = px * s * way, b = (45 - py) * s;
  return [x + a * Math.cos(rot) - b * Math.sin(rot), y - 45 * s + a * Math.sin(rot) + b * Math.cos(rot)];
}
/** What is left behind by something too fast to see: `n` of them from (dx, dy) back to here, each fainter. */
export function smear(c: Ctx, n: number, dx: number, dy: number, a: number, draw: (i: number) => void) {
  for (let i = n; i > 0; i--) { c.save(); c.globalAlpha *= a * (1 - i / (n + 1)); c.translate((dx * i) / n, (dy * i) / n); draw(i); c.restore(); }
}

// ---------- heads, small ----------

/** A head that is one flat color. */
const flatHead = (w: Who, color: string) => (c: Ctx) => { const item = ROSTER[w.char].body.accessory; behindHead(c, item, 1, 1, color, true); drawHead(c, item, 1, 1, color, true, 'calm'); };
export const shadow = (w: Who, color: string): Skin => ({ near: color, far: color, head: flatHead(w, color) });

const heads = new Map<string, HTMLCanvasElement>();
export type Feel = 'calm' | 'angry' | 'hurt' | 'dizzy';
/** Their own head, painted once per mood: 4.4 radii to every side, 34 pixels to a radius. */
function headOf(w: Who, mood: Feel) {
  const key = `${w.char} ${w.color} ${mood}`;
  let cv = heads.get(key);
  if (cv) return cv;
  const [made, c] = canvas(300, 300), item = ROSTER[w.char].body.accessory, tint = COLORS[w.color % COLORS.length], was = clock.t;
  c.translate(150, 150); clock.t = 12;
  behindHead(c, item, 34, 1, tint, false);
  c.fillStyle = '#150d22'; c.beginPath(); c.arc(0, 0, 37, 0, TAU); c.fill();
  drawHead(c, item, 34, 1, tint, false, mood);
  clock.t = was;
  if (heads.size > 40) heads.clear();
  heads.set(key, (cv = made));
  return cv;
}
const INKY = '#150d22';
/** The one this happens to, in their own colors. */
export const victim = (w: Who, mood: Feel, o: Partial<Skin> = {}): Skin => { const h = HIDE[ROSTER[w.char].body.accessory]; return { near: h.color, far: h.dark, line: INKY, head: (c) => c.drawImage(headOf(w, mood), -150 / 34, -150 / 34, 300 / 34, 300 / 34), ...o }; };

/** Gold: him, the side of him that is in the shade, and the marks this fight has left on him. */
export const SUN = '#eda51f', DUSK = '#9a5c0b', MARK = '#4a2303';
/** His head from far away: nothing on it but two slits, if he has any light left. */
const smallHead = (lit: number) => (c: Ctx) => {
  c.fillStyle = INKY; c.beginPath(); c.arc(0, 0, 1.11, 0, TAU); c.fill();
  c.fillStyle = DUSK; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill();
  c.fillStyle = SUN; c.beginPath(); c.arc(0.09, -0.1, 0.89, 0, TAU); c.fill();
  c.fillStyle = MARK; poly(c, [-0.4, -0.36], [0.3, -0.1], [1, -0.4], [0.94, 0.16], [0.34, 0.06], [-0.3, 0.2]);
  if (lit <= 0) return;
  const was = c.globalAlpha; c.globalAlpha = was * Math.min(1, lit);
  for (const [a, b] of [[0.4, 0.96], [0.18, -0.34]]) { glow(c, SPARK, (a + b) / 2, -0.06, 0.8 * lit, 0.8); for (const [color, k] of [[CYAN, 1.35], [ICE, 0.8]] as const) { c.fillStyle = color; poly(c, [a, 0.04 * k], [b, -0.24 * k], [b * 0.9 + a * 0.1, 0.08 * k], [(a + b) / 2, 0.13 * k]); } }
  c.globalAlpha = was;
};
export const golden = (lit = 1, o: Partial<Skin> = {}): Skin => ({ near: SUN, far: DUSK, line: INKY, head: smallHead(lit), ...o });

// ---------- faces ----------

const RAD = Math.PI / 180;
/** A place on a head: (0, 0) is the middle of the face, 1 its edge. It turns with the head. */
export const globe = (x: number, y: number, r: number, yaw = 0, pitch = 0, roll = 0) => {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw * RAD), Math.sin(yaw * RAD), Math.cos(pitch * RAD), Math.sin(pitch * RAD), Math.cos(roll * RAD), Math.sin(roll * RAD)];
  return (u: number, v: number): Pt => { const z = Math.sqrt(Math.max(0, 1 - u * u - v * v)), a = u * cy + z * sy, q = z * cy - u * sy, b = v * cp + q * sp; return [x + (a * cr - b * sr) * r, y + (a * sr + b * cr) * r]; };
};
/** A closed shape torn along its edge: `amp` how far, always outward. It is another one with every `seed`. */
export function ragged(c: Ctx, pts: Pt[], amp: number, seed: number, step = 7) {
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  let n = 0;
  c.beginPath();
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / step));
    for (let j = 0; j < m; j++) { const q = j / m, x = lerp(a[0], b[0], q), y = lerp(a[1], b[1], q), d = Math.hypot(x - mx, y - my) || 1, k = n++ % 2 ? hash(seed + n * 1.7) ** 1.6 * amp : 0; c.lineTo(x + ((x - mx) / d) * k, y + ((y - my) / d) * k); }
  });
  c.closePath(); c.fill();
}

/** An expression of his. There is nothing in this face but light and a mouth, so both of them have to act. */
export interface Mug {
  yaw: number; pitch: number; roll: number; // where the head is turned, in degrees: right, down, clockwise
  lit: number; // how much light is in his eyes
  open: number; // how far they are open: 0.1 a slit, 1 wide
  mean: number; // how far they come down toward the nose
  fire: number; // how high it burns out of them, in radii
  hole: number; // the dark around them
  mouth: [x: number, y: number, w: number, open: number, tilt: number]; // no mouth at all below 0.02
  teeth: number; // 0 all throat, 1 clenched
  brow: number; // creases above the nose
  hurt: number; // blood on it
}
export const MUG: Mug = { yaw: 0, pitch: 0, roll: 0, lit: 1, open: 0.4, mean: 1, fire: 0, hole: 1, mouth: [0, 0.52, 0.5, 0, 0], teeth: 0.5, brow: 0.5, hurt: 1 };
/** Expressions at their times, each slowing down into the next. */
export function mimic<T extends object>(base: T, t: number, ...keys: [number, Partial<T>][]): T {
  const full = (k: Partial<T>): T => ({ ...base, ...k }), i = keys.findIndex((k) => k[0] > t);
  if (i === 0) return full(keys[0][1]);
  if (i < 0) return full(keys[keys.length - 1][1]);
  const [a, b, k] = [full(keys[i - 1][1]), full(keys[i][1]), ease((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))], o = { ...a } as Record<string, unknown>;
  for (const [key, p] of Object.entries(a)) { const q = (b as Record<string, unknown>)[key]; if (typeof p === 'number') o[key] = lerp(p, q as number, k); else if (Array.isArray(p)) o[key] = p.map((v, j) => lerp(v, (q as number[])[j], k)); }
  return o as T;
}

/** Fire that burns upward from (x, y): `h` high, `w` wide, leaning by `lean`. Every `seed` is another drawing of it. */
export function tongues(c: Ctx, x: number, y: number, w: number, h: number, seed: number, lean = 0, colors: readonly string[] = ['rgba(20,120,190,0.6)', CYAN, '#ffffff']) {
  colors.forEach((color, i) => {
    const k = [1, 0.72, 0.4][i]; c.fillStyle = color;
    for (const [n, off, high, wide] of [[0, 0, 1, 1.5], [1, -0.62, 0.62, 0.9], [2, 0.66, 0.72, 0.9]]) {
      const up = h * k * high * (0.75 + 0.5 * hash(seed + n * 3)), sway = (hash(seed + n * 5) - 0.5) * w * 1.3, x0 = x + off * w * k;
      c.fill(tube([[x0, y + w * 0.12, w * k * wide * 0.8], [x0 + sway * 0.3 + lean * up * 0.2, y - up * 0.28, w * k * wide], [x0 - sway * 0.5 + lean * up * 0.55, y - up * 0.62, w * k * wide * 0.5], [x0 + sway + lean * up, y - up, 0]], 6));
    }
  });
}

/** His head from close by. `boil` picks one of several drawings of the same thing: change it a few times a second and it lives. `dim` is how dark it is around him. */
export function mug(c: Ctx, x: number, y: number, r: number, M: Mug, boil: number, dim = 0, aura = 0) {
  const at = globe(x, y, r * 0.95, M.yaw, M.pitch, M.roll), P = (...p: Pt[]) => p.map(([u, v]) => at(u, v)), w = r * 0.022;
  const pen = (color: string, k: number, ...p: Pt[]) => { c.fillStyle = color; ink(c, P(...p.map(([u, v], i): Pt => [u + (hash(boil * 7 + i + u * 9) - 0.5) * 0.014, v + (hash(boil * 11 + i + v * 9) - 0.5) * 0.014])), w * k); };
  if (aura > 0) for (const [k, a] of [[1.16, 0.12], [1.1, 0.24], [1.05, 0.9]]) { c.globalAlpha = a * aura; c.fillStyle = CYAN; c.beginPath(); c.arc(x, y, r * k, 0, TAU); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = INKY; c.beginPath(); c.arc(x, y, r * 1.025, 0, TAU); c.fill();
  c.fillStyle = SUN; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  // The shade is brushed on in strokes, from behind.
  const from = M.yaw < 0 ? 1 : -1, a0 = from > 0 ? -1.15 : 0.95, N = 46;
  c.fillStyle = DUSK; c.beginPath();
  for (let i = 0; i <= N; i++) { const a = a0 + (3.3 * i) / N; c.lineTo(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1); }
  for (let i = N; i >= 0; i--) { const a = a0 + (3.3 * i) / N, deep = Math.sin((Math.PI * i) / N) * (i % 2 ? 0.2 + 0.32 * hash((boil % 3) * 50 + i * 3.3) ** 1.5 : 0.15); c.lineTo(x + Math.cos(a) * r * (1 - deep), y + Math.sin(a) * r * (1 - deep)); }
  c.fill();
  c.globalAlpha = 0.4; c.fillStyle = '#ffe08a'; c.beginPath(); c.ellipse(x - from * r * 0.42, y - r * 0.62, r * 0.26, r * 0.1, from * -0.5, 0, TAU); c.fill(); c.globalAlpha = 1;
  // Dark around the eyes, like something burnt into him.
  const h = M.hole;
  if (h > 0) {
    c.fillStyle = DUSK; ragged(c, P([-0.92, -0.2], [-0.62, -0.42 * h], [-0.2, -0.24 * h], [0, -0.12], [0.2, -0.24 * h], [0.62, -0.42 * h], [0.92, -0.2], [0.72, 0.2 * h], [0.3, 0.2 * h], [0, 0.08], [-0.3, 0.2 * h], [-0.72, 0.2 * h]), r * 0.12 * h, boil * 5, r * 0.07);
    c.fillStyle = MARK; ragged(c, P([-0.84, -0.2], [-0.56, -0.32 * h], [-0.2, -0.14 * h], [0, -0.05], [0.2, -0.14 * h], [0.56, -0.32 * h], [0.84, -0.2], [0.62, 0.11 * h], [0.26, 0.12 * h], [0, 0.03], [-0.26, 0.12 * h], [-0.62, 0.11 * h]), r * 0.1 * h, boil * 3 + 2, r * 0.06);
  }
  for (const s of [-1, 1]) { // lines of somebody who has not slept
    if (M.brow > 0.1) { pen(MARK, 1.5 * M.brow, [s * 0.07, -0.3], [s * 0.1, -0.2], [s * 0.05, -0.1]); pen(MARK, 1.1 * M.brow, [s * 0.16, -0.46], [s * 0.4, -0.52], [s * 0.7, -0.44]); if (M.brow > 0.7) pen(MARK, M.brow, [s * 0.1, -0.6], [s * 0.34, -0.66], [s * 0.58, -0.6]); }
    pen(DUSK, 1.6, [s * 0.76, 0.24], [s * 0.52, 0.32], [s * 0.26, 0.24]);
  }
  // The mouth: torn open, teeth above and below, and nothing nice behind them.
  const [mx, my, mw, open, tilt] = M.mouth;
  if (open > 0.02 || mw < 0) {
    const L = (k: number, v: number): Pt => [mx + k * mw * 0.5, my - Math.abs(k) * tilt + v], up = [L(-1, 0), L(-0.62, -open * 0.44), L(-0.2, -open * 0.56), L(0.2, -open * 0.56), L(0.62, -open * 0.44), L(1, 0)], low = [L(0.8, open * 0.42), L(0.4, open * 0.72), L(0, open * 0.8), L(-0.4, open * 0.72), L(-0.8, open * 0.42)];
    c.fillStyle = MARK; ragged(c, P(...up, ...low), r * (0.03 + 0.05 * open), boil * 9, r * 0.05);
    c.save(); c.beginPath(); for (const p of P(...[...up, ...low].map(([u, v]): Pt => [mx + (u - mx) * 0.95, my + (v - my) * 0.93]))) c.lineTo(...p); c.clip();
    c.fillStyle = '#2b0407'; c.fillRect(x - r, y - r, r * 2, r * 2);
    c.fillStyle = '#7d1219'; const [tx, ty] = at(mx, my + open * 0.72); c.beginPath(); c.ellipse(tx, ty, r * mw * 0.27, r * open * 0.3, 0, 0, TAU); c.fill();
    const bite = lerp(0.2, 1.02, M.teeth);
    for (const [side, edge] of [[-1, -0.56], [1, 0.8]] as const) { // a row above, a row below, each tooth a little different
      const n = 8; c.fillStyle = '#f7edd6';
      for (let i = 0; i < n; i++) { const a = -1 + (2 * i) / n, b = a + 2 / n, long = open * Math.abs(edge) * bite * (0.72 + 0.28 * hash(i * 3 + side)), root = my + open * edge * 1.2; poly(c, at(mx + a * mw * 0.5, root), at(mx + b * mw * 0.5, root), at(mx + (b - 0.05) * mw * 0.5, root - side * (long + open * Math.abs(edge) * 0.2)), at(mx + (a + 0.05) * mw * 0.5, root - side * (long + open * Math.abs(edge) * 0.2) * (0.9 + 0.1 * hash(i)))); }
    }
    c.restore();
    for (const s of [-1, 1]) { pen(MARK, 1.6, [mx + s * mw * 0.58, my - tilt - 0.12 - open * 0.3], [mx + s * mw * 0.72, my - tilt + 0.04], [mx + s * mw * 0.6, my + open * 0.6]); if (open > 0.3) pen(DUSK, 1.4, [mx + s * mw * 0.74, my - 0.2 - open * 0.2], [mx + s * mw * 0.9, my], [mx + s * mw * 0.76, my + open * 0.5]); }
    pen(DUSK, 1.6, [mx - 0.14, my + open * 0.86 + 0.1], [mx, my + open * 0.86 + 0.13], [mx + 0.14, my + open * 0.86 + 0.1]);
  } else if (mw > 0.05) { pen(MARK, 1.9, L0(mx, my, mw, tilt, -1), L0(mx, my, mw, tilt * 0.2, 0), L0(mx, my, mw, tilt, 1)); }
  if (M.hurt > 0) {
    c.fillStyle = BLOOD[0];
    for (const [u, v, l, q] of [[0.3, 0.6, 0.3, 1], [-0.52, -0.62, 0.42, 1.3], [-0.6, -0.5, 0.2, 0.8]]) { const [bx, by] = at(u, v); c.fill(tube([[bx, by, r * 0.035 * q], [bx + r * 0.012, by + r * l * 0.5 * M.hurt, r * 0.026 * q], [bx - r * 0.006, by + r * l * M.hurt, r * 0.05 * q]], 5)); }
    for (let i = 0; i < 14; i++) { const [bx, by] = at(-0.7 + 1.5 * hash(i + 3), -0.75 + 1.6 * hash(i + 33)); c.beginPath(); c.ellipse(bx, by, r * (0.008 + 0.022 * hash(i + 60) ** 2), r * 0.012, hash(i) * 3, 0, TAU); c.fill(); }
  }
  if (dim > 0) { c.fillStyle = `rgba(8,6,16,${dim})`; c.fillRect(x - r, y - r, r * 2, r * 2); }
  c.restore();
  // His eyes, last: they are the light in here.
  if (M.lit <= 0) return;
  for (const s of [-1, 1]) {
    const q = Math.min(1.2, M.open), eye = (k: number) => P([s * 0.13, 0.02 + 0.07 * M.mean * q], [s * 0.3, -0.13 * q * k + 0.02], [s * 0.72, (-0.12 - 0.12 * M.mean) * (0.5 + 0.5 * q) * k], [s * 0.66, 0.05 * q * k], [s * 0.36, (0.05 + 0.1 * q) * k]);
    const [ex, ey] = at(s * 0.42, -0.02), [zx] = at(s * 0.72, 0), wide = Math.abs(zx - at(s * 0.13, 0)[0]) / 2;
    glow(c, SPARK, ex, ey, r * (0.5 + 0.35 * M.lit), 0.85 * Math.min(1, M.lit));
    if (M.fire > 0) tongues(c, ex, ey + r * 0.05, Math.max(r * 0.05, wide * 0.95), r * M.fire, boil * 13 + s * 40, 0.12 * s);
    c.globalAlpha = Math.min(1, M.lit);
    for (const [color, k, o] of [[CYAN, 1.16, 2.4], ['#ffffff', 0.86, 0]] as const) { c.fillStyle = color; const e = eye(k); c.beginPath(); for (const p of e) c.lineTo(...p); c.closePath(); if (o) { c.strokeStyle = color; c.lineWidth = r * 0.016 * o; c.lineJoin = 'round'; c.stroke(); } c.fill(); }
    c.globalAlpha = 1;
  }
}
const L0 = (mx: number, my: number, mw: number, tilt: number, k: number): Pt => [mx + k * mw * 0.5, my + Math.abs(k) * tilt];

/** An expression of whoever this is done to: the same for everybody, under whatever they wear. */
export interface Dread {
  yaw: number; pitch: number; roll: number;
  eye: [open: number, slant: number]; // 0.1 a slit, 1 as wide as they go; and down toward the nose (1) or up (-1)
  look: Pt; // where they are looking: both eyes move over the face
  mouth: [x: number, y: number, w: number, open: number, tilt: number];
  teeth: number;
  squash: Pt; // how the head is pushed out of shape
}
export const DREAD: Dread = { yaw: 0, pitch: 0, roll: 0, eye: [0.5, 0.4], look: [0, 0], mouth: [0, 0.52, 0.34, 0, 0], teeth: 0, squash: [1, 1] };
const NONE = halo('255,255,255');
/** Their head from close by, with their hat on it. `shade` 0..1 how much of it is in the dark. */
export function dread(c: Ctx, w: Who, x: number, y: number, r: number, M: Dread, boil: number, shade = 0, wounds = 0, hide?: { color: string; dark: string; eyes: string }) {
  const item = ROSTER[w.char].body.accessory, tint = COLORS[w.color % COLORS.length], h = hide ?? HIDE[item], kj = item === 'kj', turned = M.yaw < 0 ? -1 : 1;
  c.save();
  c.translate(x, y); c.rotate(M.roll * RAD); c.scale(M.squash[0], M.squash[1]);
  behindHead(c, item, r, turned, tint, false);
  c.fillStyle = INKY; c.beginPath(); c.arc(0, 0, r * 1.03, 0, TAU); c.fill();
  if (kj) { ball(c, 0, 0, r); face(c, 0, 0, r, kjLook(M), '#b3190f', boil, 1.3); }
  else drawHead(c, item, r, turned, tint, false, 'calm', { wake: 0, color: h.color, dark: h.dark, big: true, hurt: () => own(c, r, M, boil, h.eyes, wounds, item === 'jun') });
  if (kj && wounds) scars(c, r, wounds);
  if (shade > 0) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = shade; c.fillStyle = '#080510'; c.beginPath(); c.arc(0, 0, r * 1.03, 0, TAU); c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  c.restore();
}
const kjLook = (M: Dread): Look => ({ ...LOOK, yaw: M.yaw, pitch: M.pitch, brow: M.eye[1] > 0 ? [0.14, -0.14, 0.03] : [-0.18, -0.06, 0.05], eye: [-0.02 - 0.16 * M.eye[0], 0.16 + 0.24 * M.eye[0]], look: [M.look[0] * 1.2, M.look[1]], under: 0.7, frown: M.eye[1] > 0 ? 1 : 0.3, mouth: [M.mouth[0], M.mouth[1] + 0.08, M.mouth[2] + 0.1, M.mouth[3], M.mouth[4]], teeth: M.teeth });
function scars(c: Ctx, r: number, k: number) {
  c.fillStyle = BLOOD[0];
  for (const [u, v, l, q] of [[0.34, 0.5, 0.36, 1.2], [0.1, -0.5, 0.6, 1], [-0.3, -0.36, 0.5, 1.3], [0.6, -0.1, 0.34, 0.9]]) c.fill(tube([[u * r, v * r, r * 0.05 * q], [u * r + r * 0.02, v * r + r * l * 0.5 * k, r * 0.03 * q], [u * r - r * 0.01, v * r + r * l * k, r * 0.06 * q]], 5));
  for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse((hash(i + 3) * 1.6 - 0.8) * r, (hash(i + 33) * 1.6 - 0.8) * r, r * (0.01 + 0.04 * hash(i + 60) ** 2), r * 0.016, hash(i) * 3, 0, TAU); c.fill(); }
}
function own(c: Ctx, r: number, M: Dread, boil: number, color: string, wounds: number, dark: boolean) {
  const at = globe(0, 0, r * 0.95, M.yaw, M.pitch, 0), P = (...p: Pt[]) => p.map(([u, v], i) => at(u + (hash(boil * 7 + i) - 0.5) * 0.014, v + (hash(boil * 11 + i) - 0.5) * 0.014)), shape = (p: Pt[]) => { c.beginPath(); for (const q of p) c.lineTo(...q); c.closePath(); };
  const [open, slant] = M.eye;
  for (const s of [-1, 1]) { // hard corners and nothing in them, like his: fear is how far they come open, and what the brows do
    const e = 0.3 * open, y0 = 0, inn = y0 - e * (1 - 0.85 * Math.max(0, slant)), outer = y0 - e * (1 - 0.8 * Math.max(0, -slant)), low = y0 + e * 0.62, [lx, ly] = M.look, u = (k: number, v: number): Pt => [s * k + lx, v + ly];
    if (dark) glow(c, NONE, ...at(s * 0.42, 0), r * 0.4, 0.25);
    c.lineJoin = 'round'; c.strokeStyle = INKY; c.lineWidth = r * 0.085; shape(P(u(0.17, y0 + 0.05), u(0.26, inn), u(0.68, outer), u(0.74, y0 - 0.04), u(0.58, low), u(0.3, low * 0.9))); c.stroke();
    c.fillStyle = color; c.fill();
    c.fillStyle = INKY; ink(c, P(u(0.1, inn - 0.1 + 0.07 * Math.max(0, slant)), u(0.44, Math.min(inn, outer) - 0.12), u(0.82, outer - 0.05)), r * 0.085); // the brow
    if (open > 0.7) { ink(c, P(u(0.2, low + 0.1), u(0.44, low + 0.15), u(0.68, low + 0.07)), r * 0.035); ink(c, P(u(0.28, inn - 0.24), u(0.5, inn - 0.28), u(0.7, inn - 0.22)), r * 0.03); }
  }
  const [mx, my, mw, gap, tilt] = M.mouth, L = (k: number, v: number): Pt => [mx + k * mw * 0.5, my + Math.abs(k) * tilt + v];
  c.fillStyle = INKY;
  if (gap < 0.04) ink(c, P(L(-1, 0), L(-0.3, 0.01), L(0.3, -0.01), L(1, 0)), r * 0.06);
  else {
    shape(P(L(-1, 0), L(-0.6, -gap * 0.5), L(0, -gap * 0.6), L(0.6, -gap * 0.5), L(1, 0), L(0.7, gap * 0.5), L(0, gap * 0.7), L(-0.7, gap * 0.5))); c.strokeStyle = INKY; c.lineWidth = r * 0.06; c.stroke(); c.fill();
    c.save(); c.clip(); c.fillStyle = '#6d1016'; const [tx, ty] = at(mx, my + gap * 0.6); c.beginPath(); c.ellipse(tx, ty, r * mw * 0.3, r * gap * 0.3, 0, 0, TAU); c.fill();
    c.fillStyle = '#f7edd6'; const t = lerp(0.14, 0.62, M.teeth); shape(P(L(-1.2, -gap), L(1.2, -gap), L(1.2, -gap * 0.6 + gap * t), L(-1.2, -gap * 0.6 + gap * t))); c.fill(); if (M.teeth > 0.5) { shape(P(L(-1.2, gap), L(1.2, gap), L(1.2, gap * 0.7 - gap * t), L(-1.2, gap * 0.7 - gap * t))); c.fill(); }
    c.strokeStyle = INKY; c.lineWidth = r * 0.018; for (let i = -2; i <= 2; i++) { const [a, b] = P(L(i * 0.36, -gap), L(i * 0.36, M.teeth > 0.5 ? gap : -gap * 0.6 + gap * t)); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } c.restore();
  }
  if (wounds) scars(c, r, wounds);
}

