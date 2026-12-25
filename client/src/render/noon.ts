// Where Vesper rings the bell: a causeway out into the sea, and at the end of it a tower with a clock. One hand of the clock is missing. He has it with him.
import { H, lerp, ramp } from './cinema';
import { halo } from './downpour';
import { ink, tube, type Pt } from './kj';
import { blurred, WIDE } from './lake';
import { canvas, hash, once, poly, TAU, type Ctx } from './paint';

/** Where the sea begins, the top of the causeway, and where the tower stands on it. */
export const SEA = 246, ROAD = 300, TOWER = 846, FACE: Pt = [TOWER, 112];
const RES = 1.5;
type Stone = readonly [light: string, mid: string, dark: string];
/** The same place at another hour. */
export interface Hour { sky: string[]; sun: [x: number, y: number, r: number, color: string, glow: string, a: number]; cloud: [lit: string, shade: string]; sea: string[]; glint: string; stone: Stone; roof: Stone; coast: string; face: [paper: string, ink: string]; stars?: number }
export const DAY: Hour = { sky: ['#2f98ac', '#6fc3c2', '#c4e8d2', '#fff4d2'], sun: [600, 34, 25, '#ffffff', '255,250,222', 1], cloud: ['#fffdf0', '#a9d6cf'], sea: ['#8fd3c8', '#3a9fa8', '#15667a'], glint: '#f6fff0', stone: ['#fff3d2', '#d9b98a', '#8a6250'], roof: ['#8fd0b0', '#3f8a70', '#1d4f46'], coast: '#7cb9b8', face: ['#fffbe8', '#2b2430'] };
export const DUSK: Hour = { sky: ['#2a1f4c', '#7c2c56', '#e2573c', '#ffd27a'], sun: [330, 226, 34, '#fff2b8', '255,170,80', 1], cloud: ['#ff9c5e', '#8a3150'], sea: ['#f08a4a', '#9a3552', '#2b1b42'], glint: '#ffe2a0', stone: ['#ffb871', '#a2504a', '#40223f'], roof: ['#d98a5a', '#5b4a55', '#271f3a'], coast: '#8a3553', face: ['#ffdf9c', '#3a1a34'] };
/** What is left when the sun has gone black: only the edge of the world is still lit. */
export const BLACKSUN: Hour = { sky: ['#040605', '#0a120f', '#1f2417', '#c79a48'], sun: [600, 34, 0, '#000000', '0,0,0', 0], cloud: ['#2a2a1c', '#0c1210'], sea: ['#8f6f38', '#1c241d', '#060a09'], glint: '#ffe7a8', stone: ['#c8a358', '#2a2c22', '#0a0f0d'], roof: ['#8a7440', '#182019', '#080c0b'], coast: '#12150f', face: ['#d8b468', '#0a0f0d'] };
export const DARK: Hour = { sky: ['#050a1c', '#0b1d38', '#1b4152', '#4f8a86'], sun: [930, 70, 15, '#fff8df', '200,235,220', 0.5], cloud: ['#2b5766', '#143048'], sea: ['#3f7c80', '#163c52', '#071426'], glint: '#d6f3e2', stone: ['#8fb3a6', '#345263', '#101c33'], roof: ['#5f988a', '#1f4a50', '#0b1c2c'], coast: '#1c4054', face: ['#fff0c0', '#0f1a2c'], stars: 110 };

/** A cloud that stands on the horizon: flat below, and heaped up in the light. */
function cumulus(c: Ctx, x: number, y: number, w: number, h: number, seed: number, [lit, shade]: [string, string]) {
  const p = new Path2D(); p.rect(x - w, y - h * 0.16, w * 2, h * 0.16);
  for (let i = 0; i < 15; i++) { const k = hash(seed + i) * 2 - 1, r = h * (0.16 + 0.24 * hash(seed + i * 3)) * (1.1 - 0.5 * Math.abs(k)); p.moveTo(x + k * w * 0.9 + r, y - r); p.arc(x + k * w * 0.9, y - r * 0.9 - h * 0.62 * hash(seed + i * 7) * (1 - k * k), r, 0, TAU); }
  c.save(); c.beginPath(); c.rect(x - w * 1.4, y - h * 2, w * 2.8, h * 2); c.clip(); c.fillStyle = shade; c.fill(p); c.clip(p); c.translate(-w * 0.03, -h * 0.13); c.fillStyle = lit; c.fill(p); c.restore();
}
/** The clock: twelve strokes, the minute hand, and the pin the other hand is missing from. Angles in turns, 0 at the top. */
export function clockface(c: Ctx, x: number, y: number, r: number, minute: number, [paper, line]: [string, string], hour?: number, seed = 0) {
  c.save(); c.translate(x, y);
  c.fillStyle = line; c.beginPath(); c.arc(0, 0, r * 1.14, 0, TAU); c.fill(); c.fillStyle = paper; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.strokeStyle = line; c.lineWidth = r * 0.03; for (const m of [0.93, 0.66]) { c.beginPath(); c.arc(0, 0, r * m, 0, TAU); c.stroke(); }
  c.fillStyle = line;
  for (let i = 0; i < 60; i++) { const big = i % 5 === 0, quarter = i % 15 === 0; c.save(); c.rotate((i / 60) * TAU); if (big) poly(c, [-r * (quarter ? 0.055 : 0.035), -r * 0.9], [r * (quarter ? 0.055 : 0.035), -r * 0.9], [r * 0.018, -r * 0.7], [-r * 0.018, -r * 0.7]); else c.fillRect(-r * 0.008, -r * 0.92, r * 0.016, r * 0.05); c.restore(); }
  if (r > 60) for (let i = 0; i < 9; i++) { const a = hash(seed + i) * TAU, d = r * (0.2 + 0.7 * hash(seed + i + 20)); c.globalAlpha = 0.3; ink(c, [[Math.cos(a) * d, Math.sin(a) * d], [Math.cos(a + 0.1) * d * 1.1, Math.sin(a + 0.1) * d * 1.1], [Math.cos(a + 0.12) * d * 1.3, Math.sin(a + 0.16) * d * 1.3]], r * 0.012); c.globalAlpha = 1; } // it is old
  const hand = (turn: number, pts: Pt[]) => { c.save(); c.rotate(turn * TAU); poly(c, ...pts.map(([a, b]) => [a * r, -b * r] as Pt)); c.restore(); };
  if (hour !== undefined) hand(hour, [[-0.04, -0.1], [-0.03, 0.34], [-0.1, 0.42], [0, 0.62], [0.1, 0.42], [0.03, 0.34], [0.04, -0.1]]);
  hand(minute, [[-0.03, -0.2], [-0.022, 0.5], [0, 0.86], [0.022, 0.5], [0.03, -0.2]]);
  c.beginPath(); c.arc(0, 0, r * 0.085, 0, TAU); c.fill(); c.fillStyle = paper; c.beginPath(); c.arc(0, 0, r * 0.034, 0, TAU); c.fill();
  c.restore();
}
/** Courses of stone, some of them a little lighter or darker than the rest. */
function blocks(c: Ctx, x0: number, x1: number, y0: number, y1: number, h: number, seed: number, L: Stone, a = 0.5) {
  for (let y = y0, j = 0; y < y1; y += h, j++) for (let x = x0 - h * 2 * hash(seed + j), i = 0; x < x1; i++) {
    const w = h * (1.6 + 1.5 * hash(seed + i * 3 + j * 17)), q = hash(seed + i * 7 + j * 31), l = Math.max(x0, x), r = Math.min(x1, x + w), b = Math.min(h, y1 - y);
    if (r > l + 1) { c.globalAlpha = a * (0.25 + 0.6 * q); c.fillStyle = q > 0.62 ? L[0] : q < 0.32 ? L[2] : L[1]; c.fillRect(l, y, r - l, b); c.globalAlpha = a; c.fillStyle = L[2]; c.fillRect(l, y + b - 0.7, r - l, 0.7); c.fillRect(r - 0.7, y, 0.7, b); }
    x += w;
  }
  c.globalAlpha = 1;
}
function tower(c: Ctx, L: Hour) {
  const [lit, mid, dark] = L.stone, x = TOWER, wall = (w0: number, w1: number, y0: number, y1: number, color: string, from = -1, to = 1) => { c.fillStyle = color; poly(c, [x + w1 * from, y1], [x + w0 * from, y0], [x + w0 * to, y0], [x + w1 * to, y1]); };
  wall(48, 66, 60, ROAD + 1, mid);
  c.save(); c.beginPath(); c.moveTo(x - 66, ROAD); c.lineTo(x - 48, 60); c.lineTo(x + 48, 60); c.lineTo(x + 66, ROAD); c.clip(); blocks(c, x - 70, x + 70, 60, ROAD, 9, 5, L.stone, 0.42); c.restore();
  wall(48, 66, 60, ROAD + 1, dark, 0.42, 1); c.globalAlpha = 0.85; wall(48, 66, 60, ROAD + 1, lit, -1, -0.72); c.globalAlpha = 1;
  for (const [w0, w1, y0, y1] of [[57, 59, 146, 154], [62, 65, 226, 235], [54, 52, 58, 67], [70, 72, 288, ROAD + 1]]) { wall(w0, w1, y0, y1, mid); wall(w0, w1, y0, y1, dark, 0.42, 1); wall(w0, w0, y0, y0 + 2.4, lit); }
  for (const y of [176, 252]) { c.fillStyle = dark; c.beginPath(); c.moveTo(x - 25, y + 20); c.lineTo(x - 25, y); c.arc(x - 20, y, 5, Math.PI, 0); c.lineTo(x - 15, y + 20); c.fill(); }
  c.fillStyle = dark; c.beginPath(); c.moveTo(x - 14, ROAD); c.lineTo(x - 14, 274); c.arc(x, 274, 14, Math.PI, 0); c.lineTo(x + 14, ROAD); c.fill();
  // Where the bell hangs, and one can see through to the sky.
  wall(44, 46, 8, 60, mid); wall(44, 46, 8, 60, dark, 0.42, 1);
  const arch = new Path2D(); arch.moveTo(x - 27, 58); arch.lineTo(x - 27, 32); arch.arc(x, 32, 27, Math.PI, 0); arch.lineTo(x + 27, 58); arch.closePath();
  c.fillStyle = L.sky[1]; c.fill(arch); c.save(); c.clip(arch);
  c.fillStyle = L.face[1]; c.fillRect(x - 27, 10, 54, 5); c.beginPath(); c.moveTo(x - 4, 14); c.bezierCurveTo(x - 15, 18, x - 11, 38, x - 21, 48); c.lineTo(x + 21, 48); c.bezierCurveTo(x + 11, 38, x + 15, 18, x + 4, 14); c.fill(); c.beginPath(); c.arc(x, 51, 4.6, 0, TAU); c.fill(); c.restore();
  c.fillStyle = L.face[0]; c.globalAlpha = 0.8; ink(c, [[x - 10, 24], [x - 11, 36], [x - 16, 45]], 3); c.globalAlpha = 1;
  // A steep roof of copper that has been out in the rain as long as he has.
  const [rl, rm, rd] = L.roof; c.fillStyle = rm; poly(c, [x - 53, 10], [x, -92], [x + 53, 10]); c.fillStyle = rd; poly(c, [x + 14, 10], [x, -92], [x + 53, 10]); c.fillStyle = rl; poly(c, [x - 53, 10], [x, -92], [x - 38, 10]);
  clockface(c, ...FACE, 32, 0.93, L.face);
}
/** The causeway: a road on arches, seen from the side. */
function road(c: Ctx, L: Hour) {
  const [lit, mid, dark] = L.stone, p = new Path2D(); p.rect(-10, ROAD, WIDE + 20, H - ROAD + 10);
  const arches = new Path2D(); for (let x = 70; x < WIDE + 60; x += 152) { arches.moveTo(x - 50, H + 10); arches.lineTo(x - 50, 372); arches.ellipse(x, 372, 50, 42, 0, Math.PI, 0); arches.lineTo(x + 50, H + 10); arches.closePath(); }
  c.fillStyle = mid; c.fill(p); blocks(c, -10, WIDE + 10, ROAD + 8, H + 4, 14, 40, L.stone, 0.5);
  c.fillStyle = dark; c.globalAlpha = 0.5; c.fillRect(-10, ROAD + 8, WIDE + 20, 5); c.globalAlpha = 1;
  c.save(); c.clip(arches); c.fillStyle = ramp(c, 0, 330, 0, H, dark, L.sea[2]); c.fillRect(0, 320, WIDE, H); for (let x = 70; x < WIDE + 60; x += 152) { c.fillStyle = L.sea[1]; c.beginPath(); c.moveTo(x - 32, H + 10); c.lineTo(x - 32, 378); c.ellipse(x + 8, 378, 40, 34, 0, Math.PI, 0); c.lineTo(x + 48, H + 10); c.fill(); } c.restore();
  c.fillStyle = lit; c.fillRect(-10, ROAD - 1, WIDE + 20, 9); c.fillStyle = dark; for (let i = 0, x = 0; x < WIDE; i++) { x += 26 + 40 * hash(i + 9); c.globalAlpha = 0.45; c.fillRect(x, ROAD - 1, 1.2, 9); } c.globalAlpha = 1;
}
const place = (L: Hour, withRoad = true) => once(() => {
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
  if (withRoad) { tower(c, L); road(c, L); }
  return cv;
});
export const NOON = place(DAY), EVENING = place(DUSK), ECLIPSE = place(BLACKSUN), NIGHT = place(DARK), NOON_OPEN = place(DAY, false);
export const NOON_SOFT = blurred(NOON), EVENING_SOFT = blurred(EVENING), ECLIPSE_SOFT = blurred(ECLIPSE), NIGHT_SOFT = blurred(NIGHT);

/** The sun with everything in front of it that he has put there: a black disc, and what still gets past its edge. `k` how much of it has gone. */
export function blackSun(c: Ctx, x: number, y: number, r: number, t: number, k = 1, light = '#fff3cf', hot = '#d99a3a') {
  const n = 40, crown = (far: number, seed: number, color: string) => { c.fillStyle = color; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU + t * 0.05 * (seed % 2 ? 1 : -1), v = i % 2 ? 1 + far * (0.25 + hash(seed + i) ** 2) * (0.85 + 0.15 * Math.sin(t * 5 + i)) : 1.02; c.lineTo(x + Math.cos(a) * r * v, y + Math.sin(a) * r * v); } c.fill(); };
  crown(0.62 * k, 11, hot); crown(0.34 * k, 4, light);
  c.fillStyle = light; c.beginPath(); c.arc(x, y, r * 1.05, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#060a09'; c.beginPath(); c.arc(x + r * 2.1 * (1 - k), y - r * 0.5 * (1 - k), r * 1.02, 0, TAU); c.fill(); c.restore();
}
/** Bell ropes, and weed on the stones, too close to be sharp. */
export const WEED = once(() => { const [cv, c] = canvas(200, 120); for (let i = 0; i < 22; i++) { const x = 10 + 180 * hash(i), h = 30 + 80 * hash(i + 30), lean = 26 * hash(i + 60); c.fillStyle = i % 3 ? '#12342f' : '#2a5c4c'; c.fill(tube([[x, 122, 4], [x + lean * 0.3, 122 - h * 0.6, 3], [x + lean, 122 - h, 0.5]], 5)); } return cv; });
