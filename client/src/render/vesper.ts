// What is Vesper's: the pointed hood, the notched blade, the hook, the case on his back and what is in it. The stage (outfits.ts,
// armory.ts), the portraits and his cutscene (scenes/vesper.ts) all take it from here.
// The sword in the case is the hour hand of the clock he used to ring the bell under. Wherever it points, evening comes.
import { halo } from './downpour';
import { hash, poly, TAU, type Ctx } from './paint';

type P2 = [number, number];
export const GREEN = '#4c8f70', MOSS = '#1f4f3e', BONE = '#ece2c6', LINEN = '#b9a87f', PITCH = '#0a0f0d', OAK = ['#1c1a1e', '#3a3236', '#6b5c50'] as const, BRASS = ['#6d5120', '#c89a45', '#fff0bd'] as const;
/** The dark he lets out, from the edge inward: what is left of the light, how hot it is there, and then nothing at all. */
export const EVEN = ['#8c7440', '#fff3cf', PITCH] as const;
export const AFTERGLOW = halo('255,226,160'), SHADE = halo('6,12,10');

// ---------- the dark ----------

/** A shape torn at its edge like something burning, black inside. `amp` how far it is torn; a new drawing every few frames, so give `seed` that way. `flat`: all in one color. */
export function gloam(c: Ctx, pts: readonly P2[], amp: number, seed: number, flat?: string, step = 7) {
  const e: P2[] = [], n = pts.length;
  for (let i = 0; i < n; i++) { const [a, b] = [pts[i], pts[(i + 1) % n]], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < m; k++) e.push([a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m]); }
  let area = 0; for (let i = 0; i < e.length; i++) { const [a, b] = [e[i], e[(i + 1) % e.length]]; area += a[0] * b[1] - b[0] * a[1]; }
  const s = area > 0 ? 1 : -1;
  const pass = (color: string, wide: number, tear: number) => {
    c.fillStyle = color; c.beginPath();
    e.forEach(([x, y], i) => {
      const a = e[(i + e.length - 1) % e.length], b = e[(i + 1) % e.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = wide + (i % 2 ? tear * hash(seed + i * 1.37) ** 1.6 : 0);
      c.lineTo(x + ((b[1] - a[1]) / l) * s * d, y - ((b[0] - a[0]) / l) * s * d);
    });
    c.closePath(); c.fill();
  };
  if (flat) return pass(flat, amp * 0.1, amp * 0.5);
  pass(EVEN[0], amp * 0.3, amp); pass(EVEN[1], amp * 0.2, amp * 0.72); pass(EVEN[2], 0, amp * 0.3);
}
/** The path of a hand over a clock: from one angle to another around (x, y), as thick as `w` where the hand is now and nothing where it began. */
export function dial(x: number, y: number, r: number, from: number, to: number, w: number, k = 1): P2[] {
  const out: P2[] = [], back: P2[] = [], n = 22;
  for (let i = 0; i <= n; i++) { const q = i / n, a = from + (to - from) * k * q, d = w * Math.sin(Math.PI * Math.min(1, q * 0.62 + 0.02)) ** 1.2; out.push([x + Math.cos(a) * (r + d * 0.3), y + Math.sin(a) * (r + d * 0.3)]); back.push([x + Math.cos(a) * (r - d), y + Math.sin(a) * (r - d)]); }
  return [...out, ...back.reverse()];
}
/** Pieces of it that fly off and get smaller: `q` 0..1. */
export function flakes(c: Ctx, x: number, y: number, n: number, seed: number, ang: number, wide: number, far: number, size: number, q: number) {
  if (q <= 0 || q >= 1) return;
  const k = 1 - (1 - q) ** 3;
  for (let i = 0; i < n; i++) {
    const a = ang + (hash(seed + i) - 0.5) * wide, d = far * (0.25 + 0.9 * hash(seed + i * 3)) * k, r = size * (0.4 + hash(seed + i * 5)) * (1 - q), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + far * 0.22 * q * q, t = a + q * 5 * (hash(i + seed * 2) - 0.5);
    for (const [color, m] of [[EVEN[1], 1.35], [PITCH, 0.8]] as const) { c.fillStyle = color; poly(c, [px + Math.cos(t) * r * 1.9 * m, py + Math.sin(t) * r * 1.9 * m], [px - Math.sin(t) * r * 0.7 * m, py + Math.cos(t) * r * 0.7 * m], [px - Math.cos(t) * r * 1.2 * m, py - Math.sin(t) * r * 1.2 * m], [px + Math.sin(t) * r * 0.6 * m, py - Math.cos(t) * r * 0.6 * m]); }
  }
}

// ---------- what he carries: each lies along +x, held at (0, 0) ----------

export const HAND = 104; // from his grip to the point of the hour hand
const shape = (c: Ctx, pts: P2[], fill: string, line = 0, ink = '#0d0b12') => { c.beginPath(); for (const p of pts) c.lineTo(...p); c.closePath(); if (line) { c.lineJoin = 'round'; c.strokeStyle = ink; c.lineWidth = line * 2; c.stroke(); } c.fillStyle = fill; c.fill(); };
/** The hour hand: a thin shaft, a ring in the middle of it, and a head like a spade. */
export const hourHand: P2[] = [[2, -2.6], [44, -1.7], [48, -5.6], [55, -7.4], [62, -5.6], [66, -2], [72, -9.6], [82, -8], [HAND, 0], [82, 8], [72, 9.6], [66, 2], [62, 5.6], [55, 7.4], [48, 5.6], [44, 1.7], [2, 2.6]];
export function evenfall(c: Ctx, o: { flat?: string; seed?: number; amp?: number } = {}) {
  const { flat, seed = 0, amp = 5 } = o;
  if (flat) { shape(c, hourHand, flat, 0.8, flat); shape(c, [[-17, -2.4], [2, -2.4], [2, 2.4], [-17, 2.4]], flat); return; }
  if (amp) gloam(c, hourHand, amp, seed, undefined, 5); else shape(c, hourHand, PITCH, 1.5, EVEN[1]);
  c.strokeStyle = EVEN[1]; c.lineWidth = 1.5; c.beginPath(); c.arc(55, 0, 3, 0, TAU); c.stroke();
  shape(c, [[-17, -2.3], [2, -2.3], [2, 2.3], [-17, 2.3]], '#3a2c22', 1.2); c.fillStyle = BONE; for (let i = 0; i < 4; i++) c.fillRect(-14.4 + i * 4, -2.3, 1.7, 4.6);
  c.lineWidth = 4.4; c.strokeStyle = '#0d0b12'; c.beginPath(); c.arc(-21, 0, 4.2, 0, TAU); c.stroke(); c.lineWidth = 2.1; c.strokeStyle = BRASS[1]; c.stroke(); // the hole it turned on
  shape(c, [[1, -5.4], [4.4, -4.6], [4.4, 4.6], [1, 5.4]], BRASS[1], 1.2);
}
/** Short, broad, and four teeth along its back that hold whatever they catch. */
export function breaker(c: Ctx, flat?: string) {
  const blade: P2[] = [[4, 4.6], [38, 5.2], [45, 0.6], [42, -5], [38, -5], [37, -0.6], [33.4, -0.6], [32.4, -5.4], [28.6, -5.4], [27.6, -0.6], [24, -0.6], [23, -5.6], [19, -5.6], [18, -0.6], [14.6, -0.6], [13.6, -5.6], [4, -5.4]];
  shape(c, blade, flat ?? '#8ba79b', flat ? 0 : 1.5);
  shape(c, [[-12, -2.5], [4, -2.5], [4, 2.5], [-12, 2.5]], flat ?? '#33261f', flat ? 0 : 1.4);
  shape(c, [[2.6, -7.8], [6, -7.2], [6, 8.4], [2.6, 8]], flat ?? BRASS[1], flat ? 0 : 1.3);
  if (flat) return;
  shape(c, [[6, 1.4], [40, 1.6], [45, 0.6], [38, 5.2], [6, 4.6]], '#f3f7e6'); shape(c, [[6, -4.4], [12.6, -4.6], [13.4, -0.2], [40, 0], [6, 0.4]], '#5b776c');
  c.fillStyle = BONE; for (const x of [-9.6, -6, -2.4]) c.fillRect(x, -2.5, 1.5, 5);
}
/** The case: narrow at its foot, where he takes hold of it to swing it. `open` 0..1 the lid; `full` the hand is in it, and its ring sticks out. */
export function casket(c: Ctx, o: { flat?: string; full?: boolean; open?: number } = {}) {
  const { flat, full = true, open = 0 } = o, box: P2[] = [[-8, -5], [48, -8.6], [64, -6], [64, 6], [48, 8.6], [-8, 5]];
  if (full) { const [w, r] = flat ? [3, 4.4] : [2.1, 4.2]; if (!flat) { c.strokeStyle = '#0d0b12'; c.lineWidth = 4.6; c.beginPath(); c.arc(74, 0, r, 0, TAU); c.stroke(); } c.strokeStyle = flat ?? BRASS[1]; c.lineWidth = w; c.beginPath(); c.arc(74, 0, r, 0, TAU); c.stroke(); shape(c, [[63, -2.4], [70, -2.2], [70, 2.2], [63, 2.4]], flat ?? '#3a2c22', flat ? 0 : 1.2); }
  shape(c, box, flat ?? OAK[1], flat ? 0.6 : 1.6, flat);
  if (flat) return;
  shape(c, [[-7, 1.4], [63, 2.2], [63, 5.4], [48, 7.8], [-7, 4.4]], OAK[0]); shape(c, [[-6, -4], [47, -7.4], [62, -5], [62, -3.6], [47, -5.4], [-6, -2.6]], OAK[2]);
  for (const x of [4, 26, 46]) { const h = 5.6 + x * 0.066; shape(c, [[x, -h], [x + 4.4, -h - 0.2], [x + 4.4, h + 0.2], [x, h]], BRASS[0], 0.8); c.fillStyle = BRASS[1]; c.fillRect(x + 0.7, -h + 0.6, 3, h); c.fillStyle = BRASS[2]; c.fillRect(x + 1.4, -h + 1, 1.4, 1.6); }
  if (open > 0) { c.fillStyle = PITCH; c.fillRect(8, -2.4 * open, 54, 4.8 * open); c.strokeStyle = EVEN[1]; c.lineWidth = 0.9; c.strokeRect(8, -2.4 * open, 54, 4.8 * open); }
}
/** An iron hook with three points, tied at (0, 0). */
export function hook(c: Ctx, flat?: string) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [color, w] of flat ? [[flat, 3.4]] as const : [['#0d0b12', 5.2], ['#a9b8ad', 2.4]] as const) { c.strokeStyle = color; c.lineWidth = w; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(9, 0); c.quadraticCurveTo(18, s * 0.5, 16.5, s * 7); c.quadraticCurveTo(14, s * 11, 8.6, s * 8.2); c.stroke(); } }
}
/** The rope of the bell, from one place to another; `slack` how far it hangs, `twist` waves on their way through it. */
export function rope(c: Ctx, [x0, y0]: P2, [x1, y1]: P2, slack: number, time = 0, twist = 0, w = 2.2) {
  const pts: P2[] = [], l = Math.hypot(x1 - x0, y1 - y0) || 1, [nx, ny] = [-(y1 - y0) / l, (x1 - x0) / l];
  for (let i = 0; i <= 24; i++) { const k = i / 24, v = twist * Math.sin(k * 14 - time * 0.9) * Math.sin(k * Math.PI); pts.push([x0 + (x1 - x0) * k + nx * v, y0 + (y1 - y0) * k + ny * v + slack * 4 * k * (1 - k)]); }
  c.lineCap = c.lineJoin = 'round';
  for (const [color, m] of [['#0d0b12', w + 2.4], [LINEN, w]] as const) { c.strokeStyle = color; c.lineWidth = m; c.beginPath(); for (const p of pts) c.lineTo(...p); c.stroke(); }
  c.save(); c.strokeStyle = BONE; c.lineWidth = w * 0.55; c.setLineDash([w * 1.5, w * 1.5]); c.stroke(); c.restore();
}

// ---------- the hood ----------

/** Over a head around (0, 0) that looks `way`: it comes to a point behind him, and leaves only his face free. */
export function hood(c: Ctx, r: number, way: number, band: string, flat: boolean, line = r * 0.17) {
  const S = (...p: number[][]): P2[] => p.map(([x, y]) => [x * r * way, y * r]), soft = (p: P2[]) => { const n = p.length; c.beginPath(); c.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath(); };
  const out = S([1.02, -0.66], [0.66, -1.24], [-0.2, -1.34], [-1.2, -1.42], [-2.02, -1.2], [-1.62, -0.7], [-1.2, -0.1], [-1.2, 0.8], [-0.8, 1.3], [0.1, 1.24], [0.46, 1.16], [0.14, 0.82], [-0.34, 0.36], [-0.32, -0.36], [0.42, -0.68]);
  soft(out);
  if (!flat) { c.lineJoin = 'round'; c.strokeStyle = '#120a1c'; c.lineWidth = line * 2; c.stroke(); }
  c.fillStyle = flat ? band : BONE; c.fill();
  if (flat) return;
  c.save(); soft(out); c.clip();
  soft(S([-2.2, -1.1], [-1.5, -0.98], [-0.86, -0.3], [-0.82, 0.6], [-0.3, 1.4], [-1.6, 1.6])); c.fillStyle = LINEN; c.fill();
  soft(S([1.2, -0.72], [0.36, -0.9], [-0.5, -0.52], [-0.54, 0.4], [0.1, 1.06], [0.56, 1.2], [0.4, 0.74], [-0.2, 0.3], [-0.2, -0.3], [0.52, -0.6])); c.fillStyle = band; c.fill(); // the hem, in his player's color
  c.restore();
  if (r > 30) { c.strokeStyle = 'rgba(80,64,36,0.6)'; c.lineWidth = r * 0.022; c.lineCap = 'round'; for (const p of [[[-1.7, -1.16], [-0.9, -1], [-0.5, -0.5]], [[-1.02, 0.5], [-0.74, 0.8], [-0.6, 1.14]], [[0.2, -1.12], [-0.3, -1], [-0.7, -0.76]]]) { const [a, b, d] = S(...p); c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...b, ...d); c.stroke(); } }
}
