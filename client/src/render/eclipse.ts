// Where Vesper's evenings end: open sea, clouds as high as mountains, and the sun. Once while it goes down, and once when he has put it out.
import { H, lerp, ramp } from './cinema';
import { halo } from './downpour';
import { ink } from './kj';
import { WIDE } from './lake';
import { canvas, hash, once, TAU, type Ctx } from './paint';

const SEA = 246, RES = 1.5; // where the sea begins
/** The same place at another hour. */
interface Hour { sky: string[]; sun: [x: number, y: number, r: number, color: string, glow: string, a: number]; cloud: [lit: string, shade: string]; sea: string[]; glint: string; coast: string; stars?: number }
const DUSK: Hour = { sky: ['#131a3a', '#2f3560', '#c2603c', '#ffc65e'], sun: [600, 226, 34, '#fff2b8', '255,170,80', 1], cloud: ['#f08a48', '#4a3154'], sea: ['#e88a3c', '#5a3a58', '#141a36'], glint: '#ffe2a0', coast: '#3a2a4c' };
/** What is left when the sun has gone black: only the edge of the world is still lit. */
const BLACKSUN: Hour = { sky: ['#030508', '#0a141a', '#12332f', '#e08a1e'], sun: [600, 34, 0, '#000000', '0,0,0', 0], cloud: ['#1c4038', '#060d10'], sea: ['#c27a1e', '#12302c', '#04080b'], glint: '#ffe7a8', coast: '#050a0c', stars: 60 };

/** A cloud that stands on the horizon: flat below, and heaped up in the light. */
function cumulus(c: Ctx, x: number, y: number, w: number, h: number, seed: number, [lit, shade]: [string, string]) {
  const p = new Path2D(); p.rect(x - w, y - h * 0.16, w * 2, h * 0.16);
  for (let i = 0; i < 15; i++) { const k = hash(seed + i) * 2 - 1, r = h * (0.16 + 0.24 * hash(seed + i * 3)) * (1.1 - 0.5 * Math.abs(k)); p.moveTo(x + k * w * 0.9 + r, y - r); p.arc(x + k * w * 0.9, y - r * 0.9 - h * 0.62 * hash(seed + i * 7) * (1 - k * k), r, 0, TAU); }
  c.save(); c.beginPath(); c.rect(x - w * 1.4, y - h * 2, w * 2.8, h * 2); c.clip(); c.fillStyle = shade; c.fill(p); c.clip(p); c.translate(-w * 0.03, -h * 0.13); c.fillStyle = lit; c.fill(p); c.restore();
}
const place = (L: Hour) => once(() => {
  const [cv, c] = canvas(WIDE * RES, H * RES), [sx, sy, sr, sun, light, a] = L.sun, g = halo(light);
  c.scale(RES, RES);
  c.fillStyle = ramp(c, 0, 0, 0, SEA, ...L.sky); c.fillRect(0, 0, WIDE, SEA + 1);
  for (let i = 0; i < (L.stars ?? 0); i++) { const r = 0.5 + 1.3 * hash(i + 9) ** 4, y = 200 * hash(i + 40) ** 1.3; c.globalAlpha = (0.35 + 0.65 * hash(i + 70)) * (1 - y / 230); c.fillStyle = i % 5 ? '#eafbe9' : '#ffdf9a'; c.beginPath(); c.arc(WIDE * hash(i + 3), y, r, 0, TAU); c.fill(); } c.globalAlpha = 1;
  if (a) for (const [r, m] of [[330, 0.8], [130, 1]]) { c.globalAlpha = a * m; c.drawImage(g(), sx - r, sy - r, r * 2, r * 2); } c.globalAlpha = 1;
  if (sr) { c.fillStyle = sun; c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill(); }
  for (let i = 0; i < 14; i++) { const y = 26 + 120 * hash(i + 3), l = 70 + 210 * hash(i + 23), x = hash(i + 63) * WIDE; c.globalAlpha = 0.14 + 0.26 * hash(i + 43); c.fillStyle = L.cloud[0]; ink(c, [[x - l, y + 3], [x - l * 0.2, y - 2], [x + l * 0.4, y + 1], [x + l, y - 3]], 2 + 6 * hash(i + 83) ** 2, 0.4); } c.globalAlpha = 1;
  for (const [x, w, h, s] of [[130, 190, 104, 3], [400, 120, 52, 12], [690, 150, 66, 21], [1060, 200, 118, 34]]) cumulus(c, x, SEA + 1, w, h, s, L.cloud);
  c.fillStyle = L.coast; for (const [x0, x1, h, s] of [[-20, 300, 15, 4], [560, 760, 8, 9], [930, 1240, 20, 14]]) { c.beginPath(); c.moveTo(x0, SEA + 1); for (let i = 0; i <= 18; i++) { const k = i / 18; c.lineTo(lerp(x0, x1, k), SEA - h * Math.sin(Math.PI * k) ** 0.6 * (0.6 + 0.6 * hash(s + i))); } c.lineTo(x1, SEA + 1); c.fill(); }
  c.fillStyle = ramp(c, 0, SEA, 0, H, ...L.sea); c.fillRect(0, SEA, WIDE, H - SEA);
  for (let i = 0; i < 170; i++) { const k = hash(i + 200) ** 2, y = SEA + 2 + k * (H - SEA), near = Math.abs(hash(i + 600) - 0.5) < 0.2, x = near && a ? sx + (hash(i + 500) - 0.5) * (60 + 260 * k) : hash(i + 600) * WIDE, l = (8 + 70 * hash(i + 400)) * (0.35 + 1.3 * k); c.globalAlpha = (near ? 0.85 : 0.4) * (0.4 + 0.6 * hash(i + 800)); c.fillStyle = i % 4 ? L.glint : L.sea[2]; ink(c, [[x - l, y], [x, y + (hash(i) - 0.5) * 1.6], [x + l, y]], 0.6 + 1.8 * k, 0.4); } c.globalAlpha = 1;
  return cv;
});
export const DUSKFALL = place(DUSK), ECLIPSE = place(BLACKSUN);

/** The sun with everything in front of it that he has put there: a black disc, and what still gets past its edge. `k` how much of it has gone. */
export function blackSun(c: Ctx, x: number, y: number, r: number, t: number, k = 1, light = '#fff3cf', hot = '#d99a3a') {
  const n = 40, crown = (far: number, seed: number, color: string) => { c.fillStyle = color; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU + t * 0.05 * (seed % 2 ? 1 : -1), v = i % 2 ? 1 + far * (0.25 + hash(seed + i) ** 2) * (0.85 + 0.15 * Math.sin(t * 5 + i)) : 1.02; c.lineTo(x + Math.cos(a) * r * v, y + Math.sin(a) * r * v); } c.fill(); };
  crown(0.62 * k, 11, hot); crown(0.34 * k, 4, light);
  c.fillStyle = light; c.beginPath(); c.arc(x, y, r * 1.05, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#060a09'; c.beginPath(); c.arc(x + r * 2.1 * (1 - k), y - r * 0.5 * (1 - k), r * 1.02, 0, TAU); c.fill(); c.restore();
}
