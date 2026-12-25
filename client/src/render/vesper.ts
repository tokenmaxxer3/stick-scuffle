// What is Vesper's: the torn hood, the black katana and the short pale blade, and the fire that burns black. The stage (outfits.ts,
// armory.ts), the portraits and his ultimate (catches.ts, ultimates.ts) all take it from here.
// Evenfall swallows light, and Daybreak is what it could not swallow. He never uses one without the other.
import { halo } from './downpour';
import { hash, poly, TAU, type Ctx } from './paint';

type P2 = [number, number];
export const GREEN = '#2f7560', MOSS = '#113c33', BONE = '#efe6cd', LINEN = '#a89a78', PITCH = '#07090c';
/** The dark he fights with, from the edge inward: what is left of the light, how hot it is there, and then nothing at all. */
export const EVEN = ['#ffa01e', '#fff4d0', PITCH] as const;
export const AFTERGLOW = halo('255,190,80'), SHADE = halo('5,7,10');

// ---------- the dark ----------

/** Its rim, the light inside the rim, and the dark: color, how much wider, how far torn. */
const COATS = [[EVEN[0], 0.3, 1], [EVEN[1], 0.2, 0.72], [EVEN[2], 0, 0.3]] as const;
/** A shape torn at its edge like something burning, black inside. `amp` how far it is torn; a new drawing every few frames, so give `seed` that way. `flat`: all in one color. `coat`: only that one of the three, so that many shapes can share one rim. */
export function gloam(c: Ctx, pts: readonly P2[], amp: number, seed: number, flat?: string, step = 7, coat?: number) {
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
  COATS.forEach(([color, wide, tear], i) => { if (coat === undefined || coat === i) pass(color, amp * wide, amp * tear); });
}
/** The path of his blade: from one angle to another around (x, y), as thick as `w` where the blade is now and nothing where it began. */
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
/** Black fire: a tongue of it from (x, y), `w` wide, `h` high, that leans `lean` pixels at its tip. Never the same twice: give it the time. */
export function blackfire(c: Ctx, x: number, y: number, w: number, h: number, time: number, seed = 0, lean = 0, coat?: number) {
  if (h < 3) return;
  const l: P2[] = [], r: P2[] = [], n = 6;
  for (let i = 0; i <= n; i++) {
    const q = i / n, sway = Math.sin(time * 0.21 + seed * 2.3 - q * 4.6) * w * 0.34 * q + lean * q * q, wide = w * 0.5 * (1 - q) ** 0.72 * (1 + 0.34 * Math.sin(q * 5 + seed)) + 0.4;
    l.push([x + sway - wide, y - h * q]); r.push([x + sway + wide, y - h * q]);
  }
  gloam(c, [...l, ...r.reverse()], Math.min(15, 2 + w * 0.2), seed + Math.floor(time / 9), undefined, Math.max(5, h / 11), coat); // the tear holds for a while: a bright edge that is new every other frame is a strobe
}
/** Many tongues and one fire: they share their rim, and here and there a crack of light runs up through the dark. */
export function nightfire(c: Ctx, tongues: readonly (readonly [x: number, y: number, w: number, h: number, seed: number, lean?: number])[], time: number) {
  for (const coat of [0, 1, 2]) for (const [x, y, w, h, seed, lean] of tongues) blackfire(c, x, y, w, h, time, seed, lean, coat);
  for (const [x, y, w, h, seed, lean = 0] of tongues) { const q = (time * 0.031 + seed * 0.37) % 1, a = 0.12 + 0.55 * q; if (h > 40) { c.fillStyle = EVEN[seed % 2 > 1 ? 1 : 0]; const X = x + lean * a * a + Math.sin(time * 0.21 + seed * 2.3 - a * 4.6) * w * 0.34 * a, Y = y - h * a, l = h * 0.2 * Math.sin(Math.PI * q), t = w * 0.075 * Math.sin(Math.PI * q); poly(c, [X - t, Y], [X + t * 0.4, Y - l], [X + t, Y - l * 0.1], [X - t * 0.2, Y + l * 0.6]); } }
}

// ---------- what he carries: each lies along +x, held at (0, 0), its edge down ----------

export const HAND = 96; // from his grip to the point of the katana
const shape = (c: Ctx, pts: P2[], fill: string, line = 0, ink = '#0d0b12') => { c.beginPath(); for (const p of pts) c.lineTo(...p); c.closePath(); if (line) { c.lineJoin = 'round'; c.strokeStyle = ink; c.lineWidth = line * 2; c.stroke(); } c.fillStyle = fill; c.fill(); };
/** The curve of the katana, `d` away from its middle. */
const bow = (d: (q: number) => number, from = 5, to = HAND): P2[] => Array.from({ length: 15 }, (_, i) => { const q = i / 14, x = from + (to - from) * q; return [x, -9.5 * (x / HAND) ** 2.1 + d(q)]; });
const BACK = bow((q) => -2.9 + 1.5 * q ** 6), EDGE = bow((q) => (q < 0.9 ? 3 : 3 - 34 * (q - 0.9)));
export const katana: P2[] = [...BACK, ...[...EDGE].reverse()];
/** Its guard is the rim of a sun, and half of its rays have broken off. */
function sun(c: Ctx, flat?: string) {
  const rays: P2[] = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, r = i % 2 ? 5.4 : [10.4, 9.8, 10.8, 7, 6.2, 7.4, 6, 9, 10][i / 2]; rays.push([3 + Math.cos(a) * r * 0.44, Math.sin(a) * r]); }
  shape(c, rays, flat ?? EVEN[0], flat ? 0 : 1.5);
  if (!flat) { c.fillStyle = EVEN[1]; c.beginPath(); c.ellipse(3, 0, 1.7, 4.2, 0, 0, TAU); c.fill(); }
}
const wrapped = (c: Ctx, x0: number, half: number, color: string, flat?: string) => {
  shape(c, [[x0, -half], [3, -half], [3, half], [x0, half]], flat ?? color, flat ? 0 : 1.5);
  if (!flat) { c.fillStyle = BONE; for (let x = x0 + 2.6; x < 0; x += 4.2) poly(c, [x, 0], [x + 1.6, -half], [x + 3.2, 0], [x + 1.6, half]); }
};
/** Evenfall. `lit` 0..1: it burns; `seed` for a new flame every few frames. */
export function evenfall(c: Ctx, o: { flat?: string; lit?: number; seed?: number } = {}) {
  const { flat, lit = 0, seed = 0 } = o;
  if (flat) { shape(c, katana, flat, 0.9, flat); wrapped(c, -23, 2.5, flat, flat); sun(c, flat); return; }
  if (lit > 0) gloam(c, katana, 8 * lit, seed, undefined, 5);
  shape(c, katana, PITCH, 1.7, lit > 0 ? EVEN[1] : '#0d0b12');
  // The light it has not swallowed yet runs along the edge.
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [color, w, up] of [[EVEN[0], 2.7, 0.3], [EVEN[1], 1.5, 0.1]] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (const [x, y] of EDGE) c.lineTo(x, y - up - 0.9); c.stroke(); }
  c.strokeStyle = '#3b4650'; c.lineWidth = 0.9; c.beginPath(); for (const [x, y] of BACK.slice(0, 13)) c.lineTo(x, y + 1.3); c.stroke();
  wrapped(c, -23, 2.5, MOSS); sun(c);
}
/** Daybreak: short, pale, and cut off at a slant. A ring at the end of it for his finger. */
export function daybreak(c: Ctx, flat?: string) {
  const blade: P2[] = [[4, -3.4], [33, -4.2], [45, 3.8], [4, 3.8]];
  shape(c, blade, flat ?? '#d9d3c0', flat ? 0 : 1.6);
  wrapped(c, -11, 2.3, MOSS, flat);
  c.strokeStyle = '#0d0b12'; if (!flat) { c.lineWidth = 4.4; c.beginPath(); c.arc(-14.6, 0, 3.4, 0, TAU); c.stroke(); } c.strokeStyle = flat ?? EVEN[0]; c.lineWidth = 2; c.beginPath(); c.arc(-14.6, 0, 3.4, 0, TAU); c.stroke();
  shape(c, [[2, -5.6], [5, -5], [5, 5.6], [2, 6]], flat ?? EVEN[0], flat ? 0 : 1.3);
  if (flat) return;
  shape(c, [[5.4, 1], [41, 1.2], [45, 3.8], [5.4, 3.8]], '#ffffff'); shape(c, [[5.4, -3], [32, -3.8], [33.6, -2.8], [5.4, -1.6]], '#8f8a78');
}
/** What the katana came out of, along -x from (0, 0). */
export function sheath(c: Ctx, flat?: string, full = false) {
  const b = bow((q) => -3.8 + 1.6 * q ** 8, 4, 86).map(([x, y]) => [-x, y] as P2), e = bow((q) => 3.8 - 1.6 * q ** 8, 4, 86).map(([x, y]) => [-x, y] as P2);
  shape(c, [...b, ...e.reverse()], flat ?? '#18241f', flat ? 0.6 : 1.7, flat);
  if (!flat) { c.strokeStyle = '#4b6f60'; c.lineWidth = 1.2; c.beginPath(); for (const [x, y] of b.slice(1, 13)) c.lineTo(x, y + 1.9); c.stroke(); for (const x of [-10, -34]) shape(c, [[x, -4.6 - x * 0.012], [x - 4, -4.8 - x * 0.012], [x - 4, 4], [x, 4]], EVEN[0], 1); }
  if (full) { c.save(); c.scale(-1, 1); wrapped(c, -23, 2.5, MOSS, flat); sun(c, flat); c.restore(); }
}

// ---------- the hood ----------

/** Over a head around (0, 0) that looks `way`: it comes to a point behind him, and leaves only his face free. */
export function hood(c: Ctx, r: number, way: number, band: string, flat: boolean, line = r * 0.17) {
  const S = (...p: number[][]): P2[] => p.map(([x, y]) => [x * r * way, y * r]), soft = (p: P2[]) => { const n = p.length; c.beginPath(); c.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath(); };
  const out = S([1.02, -0.66], [0.66, -1.24], [-0.2, -1.34], [-1.2, -1.42], [-2.02, -1.2], [-1.62, -0.7], [-1.2, -0.1], [-1.2, 0.8], [-1.5, 1.62], [-0.86, 1.2], [-0.6, 1.76], [-0.24, 1.2], [0.1, 1.5], [0.46, 1.16], [0.14, 0.82], [-0.34, 0.36], [-0.32, -0.36], [0.42, -0.68]);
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
