// What every cutscene is made with: timing, ink, light, the fighters themselves, and the frames that make a blow land.
// Everything is placed on an 800x390 picture. The scenes themselves are in scenes/.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import { glow, halo } from './downpour';
import { Figure, solvePose } from './figure';
import { BLOOD as DROPS, gush } from './gore';
import { curve, flare, SPEED, type Pt } from './kj';
import { calm, canvas, darken, hash, once, poly, rgbOf, TAU, type Ctx } from './paint';
import { colorsOf, head, paintFor, shadowOf, type Face, type Paint } from './portrait';
import type { Pose } from './poses';

export const W = 800, H = 390;
/** Who is in it: one of them did this to the other. */
export interface Who { char: number; color: number; /** How much they have bled so far, 0 to 1. */ blood?: number }
/** One shot, `t` seconds into the scene; `from` is when it began. */
export type Shot = (c: Ctx, t: number, foe: Who, me: Who, from: number) => void;
export interface Scene {
  shots: [until: number, Shot][]; // seconds from the start
  lines?: [from: number, to: number, text: string][];
  parts: (() => unknown)[]; // stills, to be painted before they are needed
  /** Seconds at which much is painted for the first time, such as silhouettes. They are drawn once before the fight, like the first and the last picture. */
  ahead?: number[];
  /** The last picture goes away and the fight is back: `age` in frames since the blow, `k` how much of that is over. Below 0 it only gets ready. */
  leave: (ctx: Ctx, w: number, h: number, age: number, last: HTMLCanvasElement, k: number) => void;
}

// ---------- timing ----------

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (k: number) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const out = (k: number) => 1 - (1 - clamp(k)) ** 3;
/** Values between [time, ...values] keys, slowing down into each. */
export function track(t: number, ...keys: number[][]): number[] {
  const i = keys.findIndex((k) => k[0] > t);
  if (i === 0) return keys[0].slice(1);
  if (i < 0) return keys[keys.length - 1].slice(1);
  const [a, b] = [keys[i - 1], keys[i]], k = ease((t - a[0]) / (b[0] - a[0]));
  return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
}
/** Values between [time, ...values] keys in one movement: it runs through every one of them without stopping, and never past it. The same key twice is a hold. */
export function flow(t: number, ...keys: number[][]): number[] {
  const n = keys.length - 1, i = keys.findIndex((k) => k[0] > t);
  if (i === 0) return keys[0].slice(1);
  if (i < 0) return keys[n].slice(1);
  const h = keys[i][0] - keys[i - 1][0], q = (t - keys[i - 1][0]) / h, qq = q * q, qqq = qq * q;
  const slope = (j: number, v: number) => (keys[j][v] - keys[j - 1][v]) / (keys[j][0] - keys[j - 1][0]);
  const speed = (j: number, v: number) => { if (j === 0 || j === n) return 0; const a = slope(j, v), b = slope(j + 1, v); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  return keys[i].slice(1).map((b, v) => (2 * qqq - 3 * qq + 1) * keys[i - 1][v + 1] + (qqq - 2 * qq + q) * h * speed(i - 1, v + 1) + (3 * qq - 2 * qqq) * b + (qqq - qq) * h * speed(i, v + 1));
}
/** Drawings are held for two or three frames, as in the clip: which one it is now. */
export const held = (t: number, perSecond = 12) => Math.floor(t * perSecond + 1e-6);

// ---------- ink and light ----------

export const EYE = halo('255,72,92'), COLD = halo('90,240,205'), HOT = halo('255,60,110'), LIGHT = halo('255,255,255'), GOLD = halo('255,205,90'), BLOOD = halo('190,14,34');
export const fill = (c: Ctx, color: string | CanvasGradient) => { c.fillStyle = color; c.fillRect(0, 0, W, H); };
export function ramp(c: Ctx, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}
export const mix = (a: string, b: string, k: number) => { const [p, q] = [rgbOf(a), rgbOf(b)]; return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], k))).join(',')})`; };
/** A closed outline, points every few pixels, for tearing into spikes. */
export function edge(pts: number[][], step = 5): number[][] {
  const loop = [...pts, pts[0]], o: number[][] = [];
  for (let i = 0; i < loop.length - 1; i++) {
    const [a, b] = [loop[i], loop[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  return o;
}
export const smooth = (pts: number[][]) => curve([pts[pts.length - 1], ...pts, pts[0], pts[1]], 6).slice(6, -6);
/** The outline torn into ink spikes, thrown out along `lean` (or away from the middle). */
export function torn(c: Ctx, pts: number[][], amp: number, seed: number, lean?: Pt, step = 5) {
  const e = edge(pts, step), n = e.length, mx = e.reduce((s, p) => s + p[0], 0) / n, my = e.reduce((s, p) => s + p[1], 0) / n;
  c.beginPath();
  e.forEach(([x, y], i) => {
    const k = i % 2 ? hash(seed + i * 1.7) ** 1.8 * amp : -hash(seed + i) * amp * 0.1, d = Math.hypot(x - mx, y - my) || 1;
    const [dx, dy] = lean ? [lean[0] * Math.sign(x - mx || 1), lean[1] * Math.sign(y - my || 1)] : [(x - mx) / d, (y - my) / d];
    c.lineTo(x + dx * k, y + dy * k);
  });
  c.closePath();
  c.fill();
}
/** Thin wedges of ink or light lying in one direction. */
export function streaks(c: Ctx, n: number, seed: number, box: [number, number, number, number], len: number, w: number, color: string, ang = 0) {
  c.fillStyle = color;
  const [ca, sa] = [Math.cos(ang), Math.sin(ang)];
  for (let i = 0; i < n; i++) {
    const x = box[0] + hash(seed + i) * box[2], y = box[1] + hash(seed + i + 300) * box[3], l = len * (0.3 + hash(seed + i + 600) * 0.9), h = w * (0.2 + hash(seed + i + 900) ** 2);
    poly(c, [x - ca * l, y - sa * l], [x - sa * h, y + ca * h], [x + ca * l, y + sa * l], [x + sa * h, y - ca * h]); // one by one: a single shape across the whole picture takes ten times as long
  }
}
export const say = (c: Ctx, text: string) => {
  c.font = '600 19px "Segoe UI", Tahoma, Verdana, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  c.strokeStyle = '#000000'; c.lineWidth = 4.5; c.strokeText(text, 400, 379);
  c.fillStyle = '#ffffff'; c.fillText(text, 400, 379);
};

// ---------- the fighters ----------

/** One of the two, drawn like in the fight: (x, y) is their middle, `s` pixels to a unit. `flat` makes them a silhouette. */
export function actor(c: Ctx, foe: Who, x: number, y: number, s: number, pose: Pose, way: number, rot = 0, flat?: string) {
  const fig = new Figure(ROSTER[foe.char].body), color = flat ?? COLORS[foe.color % COLORS.length];
  c.save();
  c.translate(x, y); c.rotate(rot); c.scale(s, s);
  fig.blood = foe.blood ?? 0; fig.blade = 'sheathed';
  fig.update(0, 30, way, { pose, rot: 0, turn: 0, limp: 0, strike: -1 }, true);
  fig.draw(c, color, flat ?? darken(color), way, 1);
  c.restore();
}

export const LIMP: Pose = [-34, -72, 26, 58, 34, 26, 30, 52, 44], BENT: Pose = [40, 108, -14, 78, 16, 36, 22, 54, 8]; // flying, and folded around a fist
export const PUNCH: Pose = [26, -58, 104, 92, 0, -44, 12, 48, 44], UPPER: Pose = [-16, -34, 96, 168, 4, -26, 26, 44, 66], KICK: Pose = [-38, -76, 44, 34, 62, -10, 6, 98, 2], HEEL: Pose = [-22, -96, 30, 118, 26, -16, 20, 152, 6];
export const RAISED: Pose = [-14, 172, -8, 162, 8, -26, 34, 26, 40], SLAM: Pose = [58, 74, 6, 88, 0, -46, 62, 46, 78], FLOAT: Pose = [-8, -78, 14, 82, 16, -14, 26, 10, 38], CROSS: Pose = [0, -92, 0, 92, 0, -10, 6, 10, 6], SMASHED: Pose = [-70, -130, 18, 150, 14, -52, 24, 70, 20];

/** Their colors for a close-up, lit by what they do. */
export const paintOf = (w: Who): Paint => paintFor(w.char, COLORS[w.color % COLORS.length]);
/** Their head, as big as you like. */
export const closeUp = (c: Ctx, w: Who, x: number, y: number, r: number, mood: Face, roll = 0, flip = false, k = paintOf(w)) => head(c, w.char, x, y, r, k, colorsOf(w.char)[1], mood, roll, flip);

/** What is inside them, for a blow that goes that deep. Placed like `actor`. */
export function bones(c: Ctx, w: Who, x: number, y: number, s: number, pose: Pose, way: number, rot: number, color: string) {
  const b = ROSTER[w.char].body;
  c.save();
  c.translate(x, y); c.rotate(rot); c.scale(s, s);
  skeleton(c, solvePose(pose, b, true).map(([px, py]) => [px * way, 30 - py] as Pt), b.headR, way, color);
  c.restore();
}
/** Bones between the joints of a `Figure`. */
export function skeleton(c: Ctx, p: Pt[], headR: number, way: number, color: string) {
  c.save();
  c.fillStyle = c.strokeStyle = color;
  c.lineCap = 'round';
  const bone = ([ax, ay]: Pt, [bx, by]: Pt, r: number) => {
    const l = Math.hypot(bx - ax, by - ay) || 1, [ux, uy] = [(bx - ax) / l, (by - ay) / l];
    c.lineWidth = r;
    c.beginPath(); c.moveTo(ax + ux * r * 1.4, ay + uy * r * 1.4); c.lineTo(bx - ux * r * 1.4, by - uy * r * 1.4); c.stroke();
    c.beginPath();
    for (const [px, py, d] of [[ax, ay, 1], [bx, by, -1]] as const) for (const q of [-1, 1]) { const [kx, ky] = [px + ux * d * r * 1.2 - uy * q * r * 0.62, py + uy * d * r * 1.2 + ux * q * r * 0.62]; c.moveTo(kx + r * 0.8, ky); c.arc(kx, ky, r * 0.8, 0, TAU); }
    c.fill();
  };
  for (const [i, j] of [[1, 3], [3, 4], [1, 5], [5, 6], [2, 7], [7, 8], [2, 9], [9, 10]]) bone(p[i], p[j], 1.9);
  const [n, h] = [p[1], p[2]], l = Math.hypot(h[0] - n[0], h[1] - n[1]) || 1, [ux, uy] = [(h[0] - n[0]) / l, (h[1] - n[1]) / l];
  for (let i = 0; i < 8; i++) { const q = (i + 0.5) / 8; c.fillRect(lerp(n[0], h[0], q) - 1.5, lerp(n[1], h[1], q) - 1.1, 3, 2.2); }
  c.lineWidth = 1.1;
  for (let i = 0; i < 4; i++) { const q = 0.1 + i * 0.15, [mx, my] = [lerp(n[0], h[0], q), lerp(n[1], h[1], q)], r = 7.4 - i * 0.7; for (const side of [-1, 1]) { c.beginPath(); c.moveTo(mx, my); c.quadraticCurveTo(mx - uy * side * r + ux, my + ux * side * r + uy, mx - uy * side * r * 0.7 + ux * 5, my + ux * side * r * 0.7 + uy * 5); c.stroke(); } }
  // The skull.
  const [hx, hy] = p[0], r = headR * 0.86;
  c.beginPath(); c.arc(hx, hy - r * 0.12, r * 0.86, 0, TAU); c.roundRect(hx - r * 0.5 + way * r * 0.18, hy + r * 0.3, r, r * 0.62, r * 0.2); c.fill();
  c.fillStyle = c.strokeStyle = '#050a1c';
  c.beginPath();
  for (const ex of [-0.18, 0.5]) { c.moveTo(hx + way * ex * r + r * 0.24, hy); c.arc(hx + way * ex * r, hy, r * 0.24, 0, TAU); }
  c.fill();
  c.lineWidth = r * 0.07;
  c.beginPath(); for (let i = 0; i < 4; i++) { const tx = hx + way * r * (0.18 + (i - 1.5) * 0.2); c.moveTo(tx, hy + r * 0.62); c.lineTo(tx, hy + r * 0.9); } c.stroke();
  c.restore();
}

// ---------- blows ----------

const inked = new Map<string, HTMLCanvasElement>();
/** Brush strokes rushing in from everywhere, in this color. There are three drawings, 4 MB each once painted, so only those used last are kept. */
export function inkOf(n: number, color: string) {
  const key = `${n} ${color}`, cv = inked.get(key) ?? shadowOf(SPEED[n](), color);
  inked.delete(key);
  inked.set(key, cv);
  if (inked.size > 45) inked.delete(inked.keys().next().value!);
  return cv;
}
/** The same around (x, y); `n` picks the drawing. */
export function rays(c: Ctx, x: number, y: number, color: string, n = 0, r = 700) {
  c.drawImage(inkOf(Math.abs(Math.floor(n)) % 3, color), x - r, y - r, r * 2, r * 2);
}
/** A splash of ink. */
export function blot(c: Ctx, x: number, y: number, rx: number, ry: number, amp: number, seed: number, color: string) {
  c.fillStyle = color;
  torn(c, Array.from({ length: 34 }, (_, i) => [x + Math.cos((i / 34) * TAU) * rx, y + Math.sin((i / 34) * TAU) * ry]), amp, seed, undefined, 4);
}
/**
 * A light too bright for the eye at (x, y): wedges in bundles with gaps between them, all pointing at it. They start `near` it, so a halo stays free, and run out to `far`.
 * `cone` below PI gathers them before and behind it, along `ang`. The same seed draws the same bundles, so a second drawing can grow out of the first.
 */
export function glare(c: Ctx, x: number, y: number, near: number, far: number, seed: number, color: string, bundles = 13, ang = 0, cone = Math.PI) {
  c.fillStyle = color;
  for (let i = 0; i < bundles; i++) {
    const mid = ang + (i % 2 ? Math.PI : 0) + (cone < Math.PI ? (hash(seed + i * 3.1) * 2 - 1) * cone : ((i + 0.7 * hash(seed + i * 3.1)) / bundles) * TAU - (i % 2 ? Math.PI : 0));
    const wide = 0.05 + 0.12 * hash(seed + i * 5.3) ** 1.5, n = 3 + Math.floor(5 * hash(seed + i * 7.7));
    for (let j = 0; j < n; j++) {
      const a = mid + ((j + 0.5) / n - 0.5) * 2 * wide, w = (wide / n) * (0.35 + 1.1 * hash(seed + i * 11 + j)), from = near * (1 + 1.5 * hash(seed + i * 13 + j) ** 1.4 + 0.9 * Math.abs(j / n - 0.5));
      poly(c, [x + Math.cos(a) * from, y + Math.sin(a) * from], [x + Math.cos(a - w) * far, y + Math.sin(a - w) * far], [x + Math.cos(a + w) * far, y + Math.sin(a + w) * far]);
    }
  }
}
/** Drops thrown from (x, y) along `ang`: blood, ink or sparks. `k` 0..1 is how far they are. */
export function spray(c: Ctx, x: number, y: number, ang: number, cone: number, far: number, n: number, seed: number, k: number, color: string, size = 7) {
  c.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = ang + (hash(seed + i) + hash(seed + i + 50) - 1) * cone, d = far * (0.15 + hash(seed + i + 100)) * out(k), r = size * (0.25 + hash(seed + i + 150) ** 2) * (1 - k * 0.55), l = r * (1.4 + hash(seed + i + 200) * 4 * (1 - k));
    const [px, py, ca, sa] = [x + Math.cos(a) * d, y + Math.sin(a) * d + 130 * k * k * hash(seed + i + 250), Math.cos(a), Math.sin(a)];
    poly(c, [px + ca * l, py + sa * l], [px - sa * r, py + ca * r], [px - ca * l * 1.6, py - sa * l * 1.6], [px + sa * r, py - ca * r]);
  }
}
export const RED = '#c3142a', DRY = '#7d0a1c';
/** Blood: a mist that hangs, loops that tear, and the drops that fly on. */
export function bleed(c: Ctx, x: number, y: number, ang: number, k: number, seed: number, s = 1) {
  c.save();
  c.globalAlpha *= clamp((1 - k) * 2.4);
  glow(c, BLOOD, x + Math.cos(ang) * 60 * s * k, y + Math.sin(ang) * 60 * s * k, (56 + 74 * k) * s, 0.4);
  spray(c, x, y, ang, 0.85, 215 * s, 22, seed, k, DROPS[0], 4.5 * s);
  for (const [i, d] of [0, -0.34, 0.3].entries()) gush(c, x, y, ang + d, (i ? 200 : 300) * s, k, seed + i);
  spray(c, x, y, ang, 0.6, 300 * s, 18, seed + 7, k, DROPS[1], 4 * s);
  c.restore();
}
/** A crescent of light, as a blade or a foot leaves it: `k` 0..1 how much of it is there, `gone` 0..1 how much has gone again. */
export function crescent(c: Ctx, x: number, y: number, r: number, from: number, to: number, w: number, k: number, gone: number, colors: readonly string[]) {
  colors.forEach((color, i) => {
    const a0 = lerp(from, to, gone), a1 = lerp(from, to, k), th = w * (1 - i * 0.32) * (1 - gone * 0.6);
    c.fillStyle = color;
    c.beginPath();
    for (let j = 0; j <= 20; j++) { const a = lerp(a0, a1, j / 20); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    for (let j = 20; j >= 0; j--) { const a = lerp(a0, a1, j / 20), d = r - th * Math.sin((j / 20) ** 1.6 * Math.PI) ** 0.8; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    c.fill();
  });
}
/** Three crescents side by side: a hand with claws has been here. */
export function claws(c: Ctx, x: number, y: number, r: number, from: number, to: number, w: number, k: number, gone: number, colors: readonly string[]) {
  for (const [i, m] of [1, 0.77, 0.55].entries()) crescent(c, x + i * r * 0.05, y, r * m, from + i * 0.1, to - i * 0.1, w * (1 - i * 0.14), k, gone, colors);
}
/** A cut: one line of light through (x, y), thickest in the middle. `k` 1 when it is new, 0 when it is gone. */
export function cut(c: Ctx, x: number, y: number, ang: number, w: number, k: number, colors: readonly string[], len = 900) {
  const [ca, sa] = [Math.cos(ang), Math.sin(ang)];
  colors.forEach((color, i) => {
    const h = w * k * (1 - i / colors.length);
    c.fillStyle = color;
    poly(c, [x - ca * len, y - sa * len], [x + sa * h, y - ca * h], [x + ca * len, y + sa * len], [x - sa * h, y + ca * h]);
  });
}
/** A ring running outward. */
export function wave(c: Ctx, x: number, y: number, r: number, w: number, color: string, squash = 1, tilt = 0) {
  c.strokeStyle = color; c.lineWidth = w;
  c.beginPath(); c.ellipse(x, y, r, r * squash, tilt, 0, TAU); c.stroke();
}
/** Dust or smoke rolling up from a line on the ground. */
export function dust(c: Ctx, x: number, y: number, wide: number, k: number, seed: number, colors: string[], n = 16) {
  for (let i = 0; i < n; i++) {
    const side = hash(seed + i) * 2 - 1, r = (14 + hash(seed + i + 20) * 34) * (0.4 + k) * (1 - k * 0.4);
    c.fillStyle = colors[i % colors.length];
    c.globalAlpha = clamp((1 - k) * 1.6) * 0.8;
    c.beginPath(); c.arc(x + side * wide * (0.3 + out(k) * 0.9), y - hash(seed + i + 40) * 70 * out(k) - r * 0.3, r, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}
/** The hand camera after a blow: `k` 1 right after it, 0 when it is calm again. Small and not too often: a hard edge that jumps far at every picture flickers as much as a light does. */
export function jolt(c: Ctx, t: number, k: number, amp = 12) {
  const n = held(t, 15), z = 1 + 0.07 * k * k; amp *= calm ? 0.15 : 0.55;
  c.translate(W / 2 + (hash(n) - 0.5) * 2 * amp * k, H / 2 + (hash(n + 9) - 0.5) * 2 * amp * k);
  c.scale(z, z); c.rotate((hash(n + 4) - 0.5) * 0.02 * k);
  c.translate(-W / 2, -H / 2);
}

/** An impact frame: everything in flat ink. */
export interface Ink { bg: string; blot: string; rays?: string; me: string; foe: string }
export const PAPER_INK: Ink = { bg: '#ffffff', blot: '#050308', rays: '#050308', me: '#ffffff', foe: '#ffffff' };
export const BLOOD_INK: Ink = { bg: '#050308', blot: RED, rays: RED, me: '#ffffff', foe: '#ffffff' };
export const EMPTY: Ink = { bg: '#ffffff', blot: '#ffffff', me: '#050308', foe: '#050308' };
/** The same drawings sorted by brightness, up or down depending on the first one, so the picture goes from dark to light (or back) only once. Back and forth is what can hurt people. */
export const steady = (inks: Ink[]): Ink[] => {
  const light = (i: Ink) => { const [r, g, b] = rgbOf(i.bg); return r * 0.3 + g * 0.59 + b * 0.11; }, up = light(inks[0]) < 110 ? 1 : -1;
  return [...inks].sort((a, b) => (light(a) - light(b)) * up);
};
/** The three-odd drawings at the moment a blow lands, held for two pictures each; then the shot itself, still shaking. `at` is where it lands. */
export function strobe(c: Ctx, t: number, at: Pt, drawings: Ink[], cast: (ink: Ink | null) => void, back: () => void, seed = 1, each = 1 / 15) {
  const inks = steady(drawings);
  const i = Math.floor(t / each + 1e-6), ink = calm && i < inks.length ? inks[0] : inks[i]; // no flicker for those who asked for less motion
  if (!ink) {
    const k = clamp(1 - (t - inks.length * each) / 0.35);
    jolt(c, t, k, 16);
    back();
    cast(null);
    return;
  }
  fill(c, ink.bg);
  c.save();
  const z = 1.12 + 0.05 * i;
  c.translate(at[0], at[1]); c.scale(z, z); c.translate(-at[0], -at[1]);
  if (ink.blot !== ink.bg) blot(c, at[0], at[1], 170 - 26 * (i % 2), 120 - 18 * (i % 2), 250, seed + i * 7, ink.blot);
  if (ink.rays) rays(c, at[0], at[1], ink.rays, seed + i);
  cast(ink);
  c.restore();
}
/** The cross of light on the spot. */
export const spark = (c: Ctx, x: number, y: number, k: number, glowing: string, w = 22) => { if (k > 0) flare(c, x, y, w * k, 1100 * k ** 0.5, glowing); };

// ---------- skies and still drawings, painted once ----------

export const sky = (c: Ctx, img: () => HTMLCanvasElement, zoom = 1, dx = 0, flip = false) => {
  c.save();
  c.translate(W / 2 + dx, H / 2); c.scale(flip ? -zoom : zoom, zoom);
  c.drawImage(img(), -W / 2 - 8, -W * 0.28125 - 5, W + 16, W * 0.5625 + 10);
  c.restore();
};

export const K = 1.6; // stills are kept at the clip's own size
export const still = (paint: (c: Ctx) => void) => once(() => { const [cv, c] = canvas(W * K, H * K); c.scale(K, K); paint(c); return cv; });
export const show = (c: Ctx, img: () => HTMLCanvasElement) => c.drawImage(img(), 0, 0, W, H);

/** Lightning or cracks between jittered points on rings around (x, y). */
export function net(x: number, y: number, rings: number[], spokes: number, seed: number, squash = 1): Pt[][] {
  const at = (r: number, s: number): Pt => { const n = r * 50 + (s % spokes), a = ((s + hash(seed + n) * 0.75) / spokes) * TAU, d = rings[r] * (0.82 + hash(seed + n + 7) * 0.36); return [x + Math.cos(a) * d, y + Math.sin(a) * d * squash]; };
  const jag = ([ax, ay]: Pt, [bx, by]: Pt, n: number): Pt[] => { const l = Math.hypot(bx - ax, by - ay), o: Pt[] = [[ax, ay]]; for (let i = 1; i < 4; i++) { const k = i / 4, j = (hash(seed + n * 3 + i) - 0.5) * l * 0.5; o.push([lerp(ax, bx, k) - ((by - ay) / l) * j, lerp(ay, by, k) + ((bx - ax) / l) * j]); } o.push([bx, by]); return o; };
  const o: Pt[][] = [];
  rings.forEach((_, r) => { for (let s = 0; s < spokes; s++) { if (hash(seed + r * 9 + s) > 0.12) o.push(jag(at(r, s), at(r, s + 1), r * 31 + s)); if (r && hash(seed + r * 5 + s * 3) > 0.3) o.push(jag(at(r - 1, s), at(r, s), r * 57 + s + 500)); } });
  return o;
}
export const wire = (c: Ctx, lines: Pt[][], passes: [string, number][]) => {
  c.lineJoin = c.lineCap = 'round';
  for (const [color, w] of passes) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (const l of lines) l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
};
