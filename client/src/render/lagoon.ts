// The Lagoon: a hot, clear day on an island. The view over the sea, the rock with a beach bar and a lookout on it that they fight on,
// and the petals in front. The main menu is the same place.
import { STAGES } from '../sim/stages';
import { clamp, field, glow, halo, rolls, texture } from './downpour';
import { man, POSES } from './neon';
import { canvas, CHEER_FRAMES, darken, dot, gradient, hash, INK, inked, once, poly, rgbOf, TAU, type Ctx, type Theme, type View } from './paint';
import { bamboo, board, brush, crown, FLOWERS, lashing, lighten, MONSTERA, PAINT, sprig, trunk } from './tropics';
import { blend, stone } from './undertow';

const SEA = 388; // where the sky ends
const SUN = { x: 452, y: 104 };
const SHINE = halo('255,226,150'), FIRE = halo('255,150,50');

// ---------- the sky ----------

/** A heap of summer cloud with a flat foot: blue in its folds, white where the sun gets to it from the upper right. `tones`: line, body, folds, three steps into the light, and the haze at its foot. */
export const cumulus = (seed: number, w: number, h: number, tones = ['#5d9fdb', '#a9d0f2', '#9cc6ee', '#cbe4f8', '#f4faff', '#fffbe9', '120,180,232']) => once(() => {
  const [cv, c] = canvas(w * 1.5, h * 1.5), roll = rolls(seed), foot = h * 0.86, n = Math.round(w / 15);
  c.scale(1.5, 1.5);
  const balls = Array.from({ length: n * 2 }, (_, i) => {
    const k = ((i * 0.618) % 1) * 2 - 1, up = (1 - Math.abs(k + 0.16) ** 1.5) * (0.6 + 0.4 * Math.sin(k * 7 + seed)), r = h * (0.07 + 0.13 * Math.max(0, up) * (0.6 + 0.6 * roll()) + 0.05 * roll());
    return [w * (0.5 + 0.41 * k), foot - Math.max(0, up) * h * 0.62 * roll() ** 0.6 - r * 0.3, r, i / n / 2] as const;
  }).sort((a, b) => a[1] - b[1]);
  const heap = (some: typeof balls, dx: number, dy: number, thin: number) => { const p = new Path2D(); for (const [x, y, r] of some) { const q = Math.max(0.5, r * (1 - thin)); p.moveTo(x + dx * r + q, y + dy * r); p.arc(x + dx * r, y + dy * r, q, 0, TAU); } return p; };
  c.beginPath(); c.rect(0, 0, w, foot); c.clip();
  const all = heap(balls, 0, 0, 0);
  c.strokeStyle = tones[0]; c.lineWidth = 4.4; c.stroke(all);
  c.fillStyle = tones[1]; c.fill(all);
  c.save(); c.clip(all);
  // From the back to the front, each row in front of the shade of the one behind.
  for (let k = 0; k < 4; k++) {
    const row = balls.slice(Math.floor((k * balls.length) / 4), Math.floor(((k + 1) * balls.length) / 4));
    c.fillStyle = tones[2]; c.fill(heap(row, -0.12, 0.1, -0.06));
    c.fillStyle = tones[3]; c.fill(heap(row, 0.02, -0.03, 0.05));
    c.fillStyle = tones[4]; c.fill(heap(row, 0.16, -0.2, 0.2));
    c.fillStyle = tones[5]; c.fill(heap(row, 0.28, -0.36, 0.48));
  }
  c.fillStyle = gradient(c, foot - h * 0.24, foot, `rgba(${tones[6]},0)`, `rgba(${tones[6]},0.75)`); c.fillRect(0, 0, w, h);
  c.restore();
  return cv;
});
const HEAPS: [img: () => HTMLCanvasElement, w: number, h: number][] = [[cumulus(4, 520, 250), 520, 250], [cumulus(9, 400, 170), 400, 170], [cumulus(17, 300, 110), 300, 110], [cumulus(23, 230, 74), 230, 74]];
const heap = (c: Ctx, n: number, x: number, foot: number, s = 1) => { const [img, w, h] = HEAPS[n]; c.drawImage(img(), x - (w * s) / 2, foot - h * 0.86 * s, w * s, h * s); };
/** High ice clouds, combed by the wind. */
const wisps = once(() => {
  const [w, h] = [1024, 220], d = field(w, h, 3, 5), e = field(w, h, 9, 7);
  return texture(w, h, (x, y) => { const i = y * w + ((x + y * 2) % w); return [236, 249, 255, clamp((d[i] - 0.5) * 3.4 + (e[i] - 0.5) * 1.5) * Math.sin((y / h) * Math.PI) * 190]; });
});

// ---------- the sea ----------

const DEEPS: [number, number, number][] = [[20, 98, 190], [18, 124, 208], [18, 152, 215], [24, 180, 214], [44, 204, 208], [98, 224, 210], [156, 238, 214]];
/** Deep blue far out, reefs and pale sand under it closer by. Repeats sideways. */
const water = once(() => {
  const [w, h] = [1024, 360], d = field(w, h, 4, 5), e = field(w, h, 11, 5);
  return texture(w, h, (x, y) => {
    const i = y * w + x, k = y / h, v = k ** 0.62 * 5.6 + (d[i] - 0.5) * (3.4 * k + 1) + (e[i] - 0.5) * 1.5 * k, n = Math.max(0, Math.min(6, Math.floor(v))), reef = e[i] > 0.6 && d[i] > 0.42 && k > 0.2;
    return [...(reef ? blend(DEEPS[n], [16, 96, 140], 0.42) : DEEPS[n]), 255] as [number, number, number, number];
  }, 0);
});
/** The little waves on it, as one strip that repeats sideways. */
const ripples = once(() => {
  const [cv, c] = canvas(1024, 160), roll = rolls(3);
  c.scale(2, 2);
  for (let i = 0; i < 74; i++) {
    const x = roll() * 512, y = 5 + roll() * 70, l = 8 + roll() * 34, h = 1 + roll() * 1.7;
    for (const [color, dy] of [['rgba(6,78,150,0.55)', h * 1.3], ['#ffffff', 0]] as const) for (const at of [x - 512, x, x + 512]) {
      c.fillStyle = color;
      c.beginPath(); c.moveTo(at - l, y + dy); c.quadraticCurveTo(at - l * 0.2, y + dy - h * 2, at + l, y + dy); c.quadraticCurveTo(at, y + dy + h * 0.4, at - l, y + dy); c.fill();
    }
  }
  return cv;
});
function swell(c: Ctx, v: View, y0: number, y1: number, rows: number, a: number, from = 0.3, to = 1.7) {
  for (let i = 0; i < rows; i++) {
    const k = i / (rows - 1), s = from + (to - from) * k, y = y0 + (y1 - y0) * k ** 1.5 + Math.sin(v.t * 0.03 + i * 2) * 1.6 * s, w = 512 * s, x0 = -v.hw - ((v.t * (0.1 + 0.32 * k) * (i % 2 ? 1 : 0.55) + i * 170) % w);
    c.globalAlpha = a * (0.7 + 0.3 * Math.sin(v.t * 0.021 + i * 1.7));
    for (let x = x0; x < v.hw; x += w) c.drawImage(ripples(), x, y, w + 0.5, 46 * s);
  }
  c.globalAlpha = 1;
}

// ---------- islands ----------

/** Balls of leaves, lit from the upper right. `balls` are [x, y, r]. With `soft` they are balls of blossom, with a round edge. */
export function jungle(c: Ctx, balls: number[][], [low, mid, lit]: string[], line: string, ink = 1.6, soft = false) {
  const heap = (dx: number, dy: number, thin: number) => {
    const p = new Path2D();
    if (soft) balls.forEach(([x, y, r], b) => {
      const q = r * (1 - thin), n = Math.max(7, Math.round(r * 0.42)), ball = (X: number, Y: number, R: number) => { p.moveTo(X + R, Y); p.arc(X, Y, R, 0, TAU); };
      ball(x + dx * r, y + dy * r, q * 0.9);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + b; ball(x + dx * r + Math.cos(a) * q * 0.82, y + dy * r + Math.sin(a) * q * 0.82, (q * (2.1 + 0.9 * hash(b * 7 + i))) / n); }
    });
    else balls.forEach(([x, y, r], b) => { const n = Math.max(9, Math.round(r * 1.1)), q = r * (1 - thin); for (let i = 0; i <= n * 2; i++) { const a = (i / n / 2) * TAU, k = i % 2 ? 1.09 : 0.86 + 0.08 * hash(b * 7 + i); p[i ? 'lineTo' : 'moveTo'](x + dx * r + Math.cos(a) * q * k, y + dy * r + Math.sin(a) * q * k); } });
    return p;
  };
  const all = heap(0, 0, 0);
  c.save();
  c.lineJoin = 'round'; c.strokeStyle = line; c.lineWidth = ink * 2; c.stroke(all);
  c.fillStyle = low; c.fill(all);
  c.clip(all);
  c.fillStyle = mid; c.fill(heap(0.14, -0.2, 0.18));
  c.fillStyle = lit; c.fill(heap(0.32, -0.4, 0.52));
  c.restore();
}
const GREENS = ['#1c8a5c', '#39ad54', '#86d24b'];

/** An old volcano, far away: ribs fanning out from the crater, jungle around its foot. */
function volcano(on: Ctx, x: number, top: number, w: number, s: number) {
  const at = (k: number, up = 0): [number, number] => [x + (k * w) / 2, SEA - (SEA - top) * Math.max(0, 1 - Math.abs(k)) ** 1.55 * (1 - 0.05 * hash(Math.round(k * 40) + s)) + up];
  const side: [number, number][] = [];
  for (let i = -40; i <= 40; i++) if (Math.abs(i) > 2) side.push(at(i / 40)); else if (i === 0) side.push([x, top + 26]);
  inked(on, 1.8, (c) => { c.fillStyle = '#4c9fc4'; poly(c, ...side, [x + w / 2, SEA + 4], [x - w / 2, SEA + 4]); }, '#2f78a8');
  on.save();
  on.beginPath(); side.forEach(([a, b]) => on.lineTo(a, b)); on.lineTo(x + w / 2, SEA); on.lineTo(x - w / 2, SEA); on.clip();
  for (let i = 0; i < 15; i++) {
    const k = (i / 14) * 2 - 1, a = 0.09 * k, foot = x + (k * w) / 2, wide = w * 0.052 * (0.7 + 0.6 * hash(i + s));
    const ridge = (dx: number, color: string) => {
      on.fillStyle = color;
      on.beginPath(); on.moveTo(x + (a * w) / 2, top + 10);
      for (let j = 1; j <= 7; j++) { const q = j / 7; on.lineTo(x + (a * w) / 2 + (foot - x) * q + (j % 2 ? 3 : -3), top + (SEA + 40 - top) * q ** 0.8); }
      on.lineTo(foot + dx, SEA + 40); on.fill();
    };
    ridge(-wide * 1.2, '#3c88b6'); ridge(wide, k > -0.2 ? '#8dd0cf' : '#63b3c9');
  }
  on.fillStyle = gradient(on, SEA - 130, SEA, 'rgba(60,170,140,0)', 'rgba(60,170,140,0.75)'); on.fillRect(x - w, 0, w * 2, SEA);
  on.restore();
  jungle(on, Array.from({ length: 34 }, (_, i) => { const k = ((i * 0.618) % 1) * 2 - 1; return [x + k * w * 0.5, SEA - 5 - 15 * (1 - k * k) * hash(i + s), 8 + 9 * hash(i * 3 + s)]; }), ['#2f9a86', '#4db58a', '#8bd19a'], '#247c80', 1.4);
}
/** A pillar of limestone standing in the sea, with a wig of jungle. */
function pillar(on: Ctx, x: number, y: number, w: number, h: number, seed: number, haze = 0) {
  const roll = rolls(seed), mix = (color: string) => (haze ? `rgb(${blend(rgb(color), [120, 196, 226], haze).join(',')})` : color), sides: [number, number][] = [];
  const half = (k: number) => (w / 2) * (k < 0.05 ? 0.8 : 1 - 0.3 * k ** 2.2) * (0.94 + 0.12 * roll()) * (k > 0.86 ? 1 - ((k - 0.86) / 0.14) ** 2 * 0.7 : 1);
  for (let i = 0; i <= 14; i++) sides.push([x + half(i / 14), y - (h * i) / 14]);
  for (let i = 14; i >= 0; i--) sides.push([x - half(i / 14), y - (h * i) / 14]);
  inked(on, 1.9, (c) => { c.fillStyle = mix('#cdb398'); poly(c, ...sides); }, mix('#7a6470'));
  on.save();
  on.beginPath(); sides.forEach(([a, b]) => on.lineTo(a, b)); on.clip();
  for (let i = 0; i < 26; i++) { // cracks and ledges run down it
    const k = roll() * 2 - 1, a = x + k * w * 0.5, b = 3 + roll() * w * 0.09, y0 = y - h * roll(), y1 = y0 + h * (0.12 + 0.4 * roll());
    on.fillStyle = mix(k + roll() * 0.9 - 0.45 > 0.1 ? (i % 3 ? '#f0dcb8' : '#fff0cf') : i % 3 ? '#a58a88' : '#8a7181');
    on.beginPath(); on.moveTo(a, y0); on.lineTo(a + b * 0.7, y0 + 7); on.lineTo(a + b * 0.4, (y0 + y1) / 2); on.lineTo(a + b, y1 - 9); on.lineTo(a - b * 0.2, y1); on.lineTo(a - b, y0 + (y1 - y0) * 0.6); on.fill();
  }
  on.fillStyle = mix('#6d5b72'); on.fillRect(x - w, y - h * 0.045, w * 2, h * 0.05);
  on.restore();
  const tones = GREENS.map(mix), line = mix('#0f5a4c');
  jungle(on, [...Array.from({ length: Math.round(w / 6) }, (_, i) => { const k = ((i * 0.618) % 1) * 2 - 1; return [x + k * w * 0.4, y - h * (1.01 - 0.12 * k * k) - 4 * roll(), w * (0.09 + 0.08 * roll())]; }), ...Array.from({ length: 6 }, () => { const k = roll() < 0.5 ? -1 : 1; return [x + k * w * (0.3 + 0.16 * roll()), y - h * (0.4 + 0.45 * roll()), w * (0.05 + 0.06 * roll())]; })], tones, line);
  // Its own shade on the water, and the foam it stands in.
  on.fillStyle = 'rgba(8,84,128,0.42)'; for (let i = 0; i < 7; i++) on.fillRect(x - w * (0.46 - 0.03 * i) + 5 * Math.sin(i * 2.3), y + 2 + i * 4, w * (0.92 - 0.07 * i), 2.6);
  on.fillStyle = '#f4ffff'; on.beginPath(); on.ellipse(x, y + 1, w * 0.5, 2.6, 0, 0, TAU); on.fill();
}
const rgb = (hex: string) => rgbOf(hex) as [number, number, number];

/** Straw laid in rows from the ridge (x1..x2, y1) down to (x3..x4, y2). */
function thatch(on: Ctx, x1: number, x2: number, y1: number, x3: number, x4: number, y2: number, rows: number, seed: number, tones = ['#c98d3a', '#edbe5e', '#96632a']) {
  const n = Math.round((x4 - x3) / 7);
  for (let r = rows - 1; r >= 0; r--) {
    const top = r / rows, foot = Math.min(1.1, (r + 1.25) / rows), a = (k: number) => x1 + (x3 - x1) * k, b = (k: number) => x2 + (x4 - x2) * k, y = (k: number) => y1 + (y2 - y1) * k;
    inked(on, 1.8, (c) => {
      c.fillStyle = tones[0];
      c.beginPath(); c.moveTo(a(top), y(top)); c.lineTo(b(top), y(top));
      for (let i = n; i >= 0; i--) { const q = i / n; c.lineTo(a(foot) + (b(foot) - a(foot)) * q, y(foot) + (i % 2 ? 4 : -2) + 4 * hash(seed + i * 1.7 + r)); }
      c.fill();
    });
    for (let i = 0; i < n * 2; i++) {
      const q = (i + hash(seed + i + r * 9)) / n / 2, p = q + 0.02 * (hash(i * 3 + r) - 0.5), k = top + (foot - top) * (0.06 + 0.3 * hash(seed + i * 5 + r));
      on.strokeStyle = tones[i % 3 ? 1 : 2]; on.lineWidth = 1.5;
      on.beginPath(); on.moveTo(a(k) + (b(k) - a(k)) * q, y(k)); on.lineTo(a(foot) + (b(foot) - a(foot)) * p, y(foot) - 1); on.stroke();
    }
  }
}
/** A hut on stilts, `s` times 100 wide. */
function hut(on: Ctx, x: number, y: number, s: number, seed: number) {
  on.save(); on.translate(x, y); on.scale(s, s);
  inked(on, 2, (c) => {
    c.fillStyle = '#6d4630'; for (const p of [-40, -14, 14, 40]) c.fillRect(p - 2, -26, 4, 34);
    c.fillStyle = '#c98f4e'; c.fillRect(-35, -62, 70, 36);
    c.fillStyle = '#8a5a35'; c.fillRect(-52, -28, 104, 6);
  }, '#33202c');
  on.fillStyle = '#a56f3a'; for (let i = -32; i < 34; i += 8) on.fillRect(i, -62, 2, 34);
  on.fillStyle = '#4b2f33'; on.fillRect(-9, -52, 17, 24); on.fillStyle = '#ffd36b'; on.fillRect(16, -52, 12, 12); on.fillRect(-28, -52, 12, 12);
  thatch(on, -14, 14, -98, -50, 50, -56, 3, seed);
  on.restore();
  on.fillStyle = 'rgba(8,70,110,0.45)'; on.fillRect(x - 46 * s, y + 8 * s, 92 * s, 4 * s); on.fillRect(x - 34 * s, y + 15 * s, 70 * s, 2.6 * s);
}

// ---------- the beach on the right ----------

/** Where the waves stop, and where the plants begin. */
const tide = (x: number) => 446 + 0.17 * Math.max(0, x - 262) + 0.00022 * Math.max(0, x - 262) ** 2 + 7 * Math.sin(x * 0.021), dune = (x: number) => 446 - 20 * clamp((x - 262) / 190) - 5 * Math.sin(x * 0.03);
/** The same for the small bank on the left. */
const tide2 = (x: number) => 452 + 0.2 * Math.max(0, -x - 470) + 6 * Math.sin(x * 0.026), dune2 = (x: number) => 452 - 17 * clamp((-x - 470) / 150) - 4 * Math.sin(x * 0.034);
const grains = once(() => { const w = 256, d = field(w, w, 6, 2.4), e = field(w, w, 21, 1); return texture(w, w, (x, y) => { const v = d[y * w + x] * 0.7 + e[y * w + x] * 0.3; return v < 0.42 ? [233, 178, 104, 210] : v > 0.6 ? [255, 243, 200, 230] : [0, 0, 0, 0]; }, 0); });
function beach(c: Ctx, v: View, from: number, way: number, low: (x: number) => number, high: (x: number) => number) {
  const end = way * v.hw, line = (y: (x: number) => number, back: boolean) => { const n = 60; for (let i = 0; i <= n; i++) { const x = from + (end - from) * (back ? 1 - i / n : i / n); c.lineTo(x, y(x)); } };
  const body = (d: number) => { c.beginPath(); line(high, false); line((x) => low(x) + d, true); c.closePath(); };
  body(15); c.fillStyle = 'rgba(214,250,226,0.7)'; c.fill();
  body(5); c.fillStyle = '#c98f55'; c.fill();
  c.save(); body(0); c.strokeStyle = '#9a6a48'; c.lineWidth = 2.4; c.stroke(); c.fillStyle = '#ffd98f'; c.fill(); c.clip();
  c.fillStyle = c.createPattern(grains(), 'repeat')!; c.save(); c.scale(0.8, 0.34); c.fillRect(-v.hw * 2, 900, v.hw * 4, 1800); c.restore();
  c.strokeStyle = '#e3ae6d'; c.lineWidth = 16; c.beginPath(); line((x) => low(x) - 4, false); c.stroke();
  c.restore();
}
function parasol(on: Ctx, x: number, y: number, s: number, a: number, one: string, two: string) {
  on.save(); on.translate(x, y); on.scale(s, s); on.rotate(a);
  inked(on, 2, (c) => { c.fillStyle = '#e8d6b0'; c.fillRect(-1.6, -74, 3.2, 74); });
  inked(on, 2.2, (c) => { c.fillStyle = one; c.beginPath(); c.moveTo(-48, -60); c.quadraticCurveTo(-34, -96, 0, -98); c.quadraticCurveTo(34, -96, 48, -60); for (let i = 0; i < 6; i++) c.quadraticCurveTo(40 - i * 16, -54, 32 - i * 16, -60); c.fill(); });
  on.fillStyle = two; for (const [a, b, m, n] of [[-32, -16, -22, -10], [0, 16, 0, 10], [32, 47, 21, 33]]) { on.beginPath(); on.moveTo(0, -97); on.quadraticCurveTo(m, -92, a, -61); on.lineTo(b, -61); on.quadraticCurveTo(n, -92, 0, -97); on.fill(); }
  on.fillStyle = 'rgba(40,0,60,0.16)'; on.beginPath(); on.moveTo(-48, -60); on.quadraticCurveTo(-34, -96, 0, -98); on.quadraticCurveTo(-20, -84, -20, -60); on.fill();
  on.restore();
}
function surfboard(on: Ctx, x: number, y: number, l: number, a: number, color: string, stripe: string) {
  on.save(); on.translate(x, y); on.rotate(a);
  const shape = (c: Ctx, k: number) => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.13 * k, -l * 0.08, l * 0.15 * k, -l * 0.6, 0, -l); c.bezierCurveTo(-l * 0.15 * k, -l * 0.6, -l * 0.13 * k, -l * 0.08, 0, 0); c.fill(); };
  inked(on, Math.max(1.4, l * 0.018), (c) => { c.fillStyle = color; shape(c, 1); });
  on.save(); on.beginPath(); on.rect(-l, -l * 0.5, l * 2, l * 0.16); on.rect(-l, -l * 0.3, l * 2, l * 0.05); on.clip(); on.fillStyle = stripe; shape(on, 1); on.restore();
  on.save(); on.beginPath(); on.rect(l * 0.035, -l, l, l); on.clip(); on.fillStyle = 'rgba(255,255,255,0.35)'; shape(on, 1); on.restore();
  on.strokeStyle = darken(color, 0.6); on.lineWidth = Math.max(0.8, l * 0.012); on.beginPath(); on.moveTo(0, -l * 0.04); on.lineTo(0, -l * 0.96); on.stroke();
  on.restore();
}
/** An outrigger with a sail: hull at (0, 0). */
const boat = (sail: string, stripe: string) => once(() => {
  const [cv, c] = canvas(320, 320);
  c.scale(2, 2); c.translate(76, 136);
  inked(c, 2, (c) => { c.fillStyle = '#7b4a2f'; c.fillRect(-1.5, -112, 3, 112); });
  inked(c, 2, (c) => { c.fillStyle = sail; c.beginPath(); c.moveTo(4, -110); c.quadraticCurveTo(58, -66, 50, -14); c.quadraticCurveTo(24, -18, 4, -12); c.fill(); c.fillStyle = lighten(sail, 0.5); c.beginPath(); c.moveTo(-4, -92); c.quadraticCurveTo(-34, -48, -38, -14); c.quadraticCurveTo(-20, -18, -4, -12); c.fill(); });
  c.fillStyle = stripe; c.beginPath(); c.moveTo(28, -84); c.quadraticCurveTo(44, -66, 49, -48); c.lineTo(4, -56); c.lineTo(4, -72); c.fill();
  inked(c, 2, (c) => { c.fillStyle = '#b5673a'; c.beginPath(); c.moveTo(-56, -10); c.quadraticCurveTo(0, 2, 62, -14); c.quadraticCurveTo(46, 8, 10, 8); c.lineTo(-34, 8); c.quadraticCurveTo(-50, 6, -56, -10); c.fill(); });
  c.fillStyle = '#ffd36b'; c.beginPath(); c.moveTo(-50, -5); c.quadraticCurveTo(0, 6, 55, -8); c.lineTo(52, -4); c.quadraticCurveTo(0, 10, -47, -1); c.fill();
  return cv;
});
const BOATS = [boat(PAINT.coral, '#fff1cf'), boat('#fff6dd', PAINT.sea)];

// ---------- who lives here ----------

const dolphin = once(() => {
  const [cv, c] = canvas(240, 140);
  c.scale(2, 2); c.translate(60, 38);
  inked(c, 1.8, (c) => {
    c.fillStyle = '#3f83b8';
    c.beginPath(); c.moveTo(54, 6); c.quadraticCurveTo(44, -1, 38, -6); c.quadraticCurveTo(16, -22, -16, -10); c.quadraticCurveTo(-36, -2, -46, 6); c.lineTo(-58, 2); c.lineTo(-52, 12); c.lineTo(-54, 24); c.lineTo(-42, 13); c.quadraticCurveTo(-10, 14, 14, 13); c.quadraticCurveTo(38, 13, 54, 6); c.fill();
    c.beginPath(); c.moveTo(2, -14); c.quadraticCurveTo(-8, -30, -20, -30); c.quadraticCurveTo(-12, -20, -14, -10); c.fill();
    c.beginPath(); c.moveTo(18, 9); c.quadraticCurveTo(8, 24, -4, 28); c.quadraticCurveTo(0, 16, 4, 8); c.fill();
  }, '#123a63');
  c.fillStyle = '#d9f1f7'; c.beginPath(); c.moveTo(53, 7); c.quadraticCurveTo(24, 4, -8, 10); c.quadraticCurveTo(20, 14, 53, 7); c.fill();
  c.fillStyle = '#8cc9ea'; c.beginPath(); c.moveTo(36, -5); c.quadraticCurveTo(14, -19, -14, -9); c.quadraticCurveTo(12, -13, 36, -5); c.fill();
  c.fillStyle = '#0c2238'; dot(c, 35, 0, 1.7);
  return cv;
});
/** One leap out of the water at (x, y): `k` from 0 to 1. */
function leap(c: Ctx, x: number, y: number, s: number, k: number, way: number) {
  if (k > -0.05 && k < 1.1) { // the splash going in and coming out
    c.fillStyle = '#ffffff';
    for (const [at, dx] of [[0, 0], [1, 132]]) { const q = (k - at + 0.06) * 6; if (q > 0 && q < 1) for (let i = 0; i < 7; i++) dot(c, x + way * (dx + (i - 3) * 7 * q) * s, y - Math.sin(q * Math.PI) * (12 + 14 * hash(i)) * s, 2.4 * s * (1 - q)); }
  }
  if (k <= 0 || k >= 1) return;
  c.save();
  c.beginPath(); c.rect(x - 400, y - 400, 800, 400 + 2 * s); c.clip();
  c.translate(x + way * 132 * k * s, y + (20 - 330 * k * (1 - k)) * s); c.scale(way * s, s); c.rotate((k - 0.5) * 2.1);
  c.drawImage(dolphin(), -60, -38, 120, 70);
  c.restore();
}
/** A macaw with its wings up or down. */
const macaw = (body: string, wing: string, up: boolean) => once(() => {
  const [cv, c] = canvas(144, 144);
  c.scale(2, 2); c.translate(38, 36);
  const w = up ? -1 : 0.9;
  inked(c, 1.6, (c) => {
    c.fillStyle = darken(wing, 0.75); c.beginPath(); c.moveTo(6, -2); c.quadraticCurveTo(4, 18 * w, -12, 30 * w); c.lineTo(-10, 0); c.fill();
    c.fillStyle = body; c.beginPath(); c.moveTo(-34, 7); c.quadraticCurveTo(-12, -6, 12, -8); c.quadraticCurveTo(24, -9, 24, 0); c.quadraticCurveTo(10, 10, -8, 7); c.closePath(); c.fill();
    c.fillStyle = '#2b2233'; c.beginPath(); c.moveTo(22, -5); c.quadraticCurveTo(32, -4, 27, 5); c.lineTo(22, 1); c.fill();
    c.fillStyle = wing; c.beginPath(); c.moveTo(12, -4); c.quadraticCurveTo(8, 20 * w, -16, 32 * w); c.quadraticCurveTo(-16, 14 * w, -10, -1); c.fill();
  });
  c.fillStyle = '#ffd23d'; c.beginPath(); c.moveTo(11, -3); c.quadraticCurveTo(6, 10 * w, -9, 15 * w); c.lineTo(-7, 0); c.fill();
  c.fillStyle = '#ffffff'; dot(c, 17, -3, 3.4); c.fillStyle = INK; dot(c, 18, -3, 1.4);
  return cv;
});
const MACAWS = [['#ff3f3a', '#2b7be0'], ['#1f8fe6', '#ffb51f'], ['#ff3f3a', '#29a84c']].map(([a, b]) => [macaw(a, b, true), macaw(a, b, false)]);
function gull(c: Ctx, x: number, y: number, s: number, t: number) {
  const flap = Math.sin(t * 0.13) * (Math.sin(t * 0.011) > -0.2 ? 1 : 0.25);
  for (const [color, w] of [['#4a6f96', 5], ['#ffffff', 2.9]] as const) { c.strokeStyle = color; c.lineWidth = w * s; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 17 * s, y - (4 + 7 * flap) * s); c.quadraticCurveTo(x - 8 * s, y - (7 + 4 * flap) * s, x, y); c.quadraticCurveTo(x + 8 * s, y - (7 + 4 * flap) * s, x + 17 * s, y - (4 + 7 * flap) * s); c.stroke(); }
}

// ---------- the view ----------

export const LAGOON: Theme = {
  sky: ['#0b6fd8', '#1c93ec', '#4dbbf5', '#9fe0f6', '#fbf3cd'],
  layers: [
    { depth: 0.012,
      paint: (c, v) => {
        c.fillStyle = '#ffffff'; c.globalAlpha = 0.16; dot(c, SUN.x, SUN.y, 210); c.globalAlpha = 0.2; dot(c, SUN.x, SUN.y, 138); c.globalAlpha = 1; // the glare, in two flat rings
        for (let x = -v.hw - 200; x < v.hw; x += 1100) c.drawImage(wisps(), x, 6, 1101, 210);
        glow(c, SHINE, SUN.x, SUN.y, 330, 0.9);
        inked(c, 3, (c) => { c.fillStyle = '#ffd43f'; dot(c, SUN.x, SUN.y, 56); }, '#ff9d2b');
        c.fillStyle = '#ffeb85'; dot(c, SUN.x + 4, SUN.y - 4, 48); c.fillStyle = '#fffbd6'; dot(c, SUN.x + 10, SUN.y - 11, 33);
        for (const [n, x, y, s] of [[1, 260, 402, 1.05], [0, -640, 402, 1.1], [2, -60, 398, 1.1], [0, 660, 404, 0.95], [1, -940, 404, 1.2], [1, 1000, 404, 1.1], [3, 90, 330, 0.8]]) heap(c, n, x, y, s);
      },
      live: (c, v) => {
        // The rays go round, slowly.
        c.save(); c.translate(SUN.x, SUN.y); c.rotate(v.t * 0.0012); c.fillStyle = 'rgba(255,240,170,0.2)';
        for (let i = 0; i < 14; i++) { c.rotate(TAU / 14); const l = (i % 2 ? 250 : 330) + 18 * Math.sin(v.t * 0.02 + i * 2); poly(c, [-9, -74], [-26, -l], [26, -l], [9, -74]); }
        c.restore();
        for (let i = 0; i < 5; i++) { const n = [2, 3, 2, 3, 1][i], span = v.hw * 2 + 700, s = [0.9, 1, 0.62, 0.7, 0.66][i]; heap(c, n, ((hash(i + 2) * span + v.t * (0.07 + 0.05 * i)) % span) - span / 2, [150, 96, 236, 196, 84][i], s); }
      } },
    { depth: 0.03,
      paint: (c, v) => {
        volcano(c, 596, 262, 420, 7);
        volcano(c, -236, 172, 660, 3);
        c.fillStyle = gradient(c, SEA - 90, SEA, 'rgba(190,236,246,0)', 'rgba(200,240,246,0.6)'); c.fillRect(-v.hw, SEA - 90, v.hw * 2, 90);
      },
      live: (c, v) => { for (let i = 0; i < 6; i++) { const k = (v.t * 0.0016 + i / 6) % 1; c.globalAlpha = 0.85 * Math.sin(Math.PI * k) ** 0.6; c.fillStyle = i % 2 ? '#ffffff' : '#d5ecfa'; dot(c, -236 + 44 * k * k + 6 * Math.sin(i * 4 + k * 5), 196 - 78 * k, 7 + 17 * k); } c.globalAlpha = 1; } },
    { depth: 0.045,
      paint: (c, v) => {
        for (let x = -v.hw; x < v.hw; x += 1000) c.drawImage(water(), x, SEA, 1001, v.floor - SEA);
        c.fillStyle = '#0d5cad'; c.fillRect(-v.hw, SEA - 1, v.hw * 2, 2.6); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(-v.hw, SEA + 2.4, v.hw * 2, 1.6);
      },
      live: (c, v) => {
        swell(c, v, SEA + 3, 600, 9, 0.62);
        c.fillStyle = '#fffbd2'; // the sun's road on the water
        for (let i = 0; i < 44; i++) { const k = hash(i + 1), y = SEA + 5 + 250 * k * k, on = Math.sin(v.t * (0.05 + 0.05 * hash(i + 9)) + i * 2.4); if (on > 0.1) { const w = (8 + 34 * k) * on; c.fillRect(SUN.x * 0.98 + (hash(i + 4) - 0.5) * (70 + 190 * k) - w / 2, y, w, 1.4 + 2.2 * k); } }
      } },
    { depth: 0.075,
      paint: (c) => {
        for (const [x, y, w, h, s, haze] of [[-392, 402, 62, 104, 3, 0.34], [250, 401, 48, 74, 8, 0.38], [312, 402, 34, 46, 12, 0.38], [-478, 414, 92, 196, 5, 0.1], [-566, 420, 120, 262, 14, 0], [-690, 424, 108, 184, 21, 0], [-884, 426, 150, 240, 30, 0], [900, 420, 130, 216, 26, 0.05]]) pillar(c, x, y, w, h, s, haze);
        c.fillStyle = '#7d5233'; c.fillRect(-66, 424, 226, 3); for (let x = -60; x < 160; x += 15) c.fillRect(x, 424, 2.4, 13); // the jetty
        hut(c, -72, 430, 0.62, 3); hut(c, 20, 431, 0.7, 8); hut(c, 126, 430, 0.58, 15);
      },
      live: (c, v) => {
        const span = v.hw * 2 + 500;
        [[0.16, 408, 0.44, 0.62], [-0.11, 400, 0.3, 0.1]].forEach(([speed, y, s, at], i) => {
          const x = ((((v.t * speed + at * span) % span) + span) % span) - span / 2;
          c.save(); c.translate(x, y + Math.sin(v.t * 0.03 + i) * 1.4); c.rotate(Math.sin(v.t * 0.024 + i) * 0.035); c.scale(Math.sign(speed) * s, s); c.drawImage(BOATS[i](), -76, -136, 160, 160); c.restore();
          c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(x - 46 * s, y + 6 * s, 96 * s, 2);
        });
        for (let i = 0; i < 6; i++) gull(c, -40 + i * 70 + 190 * Math.sin(v.t * 0.004 + i * 1.7), 190 + i * 13 + 34 * Math.sin(v.t * 0.007 + i * 2.3), 0.5 + 0.14 * (i % 3), v.t + i * 60);
        // Dolphins: now and then two of them, after a knockout everybody.
        const n = Math.floor(v.t / 640), age = (v.t % 640) / 78;
        for (let i = 0; i < 2; i++) leap(c, (hash(n) < 0.5 ? -330 : 190) + i * 52, 452 + i * 8, 0.62, age - 0.2 - i * 0.3, hash(n + 3) < 0.5 ? 1 : -1);
        if (v.cheer > 0) for (let i = 0; i < 7; i++) leap(c, -520 + i * 160, 448 + (i % 3) * 8, 0.8, (CHEER_FRAMES - v.cheer) / 84 - ((i * 5) % 7) * 0.26, i % 2 ? 1 : -1);
      } },
    { depth: 0.17,
      paint: (c, v) => {
        jungle(c, Array.from({ length: 60 }, (_, i) => { const x = 420 + (i * 0.618 % 1) * (v.hw - 380); return [x, dune(x) - 6 - 34 * hash(i) * clamp((x - 420) / 160), 13 + 13 * hash(i + 7)]; }), GREENS, '#0f5a4c', 1.8);
        jungle(c, Array.from({ length: 34 }, (_, i) => { const x = -560 - (i * 0.618 % 1) * (v.hw - 520); return [x, dune2(x) - 5 - 22 * hash(i + 3) * clamp((-x - 560) / 120), 11 + 12 * hash(i + 17)]; }), GREENS, '#0f5a4c', 1.8);
        beach(c, v, 262, 1, tide, dune);
        beach(c, v, -470, -1, tide2, dune2);
        for (const [x, y, x2, y2, w, b] of PALMS) trunk(c, x, y, x2, y2, w, b, undefined, '#3a2230');
        // A net to sleep in, between two of them.
        c.strokeStyle = '#3a2230'; c.lineWidth = 9; c.beginPath(); c.moveTo(-632, 392); c.quadraticCurveTo(-588, 432, -545, 394); c.stroke(); c.strokeStyle = '#ff7f6a'; c.lineWidth = 5.6; c.stroke(); c.strokeStyle = '#fff1cf'; c.lineWidth = 1.6; c.stroke();
        parasol(c, 566, 494, 0.86, 0.16, PAINT.coral, '#fff1cf'); parasol(c, 742, 540, 1.1, -0.12, '#1aa7c9', '#fff1cf'); parasol(c, 420, 462, 0.5, -0.1, PAINT.sun, '#fff1cf');
        for (const [x, y, w, a] of [[592, 497, 60, PAINT.sea], [712, 548, 74, PAINT.sun]] as const) inked(c, 1.8, (c) => { c.fillStyle = a; poly(c, [x, y], [x + w, y - 3], [x + w + 13, y + 10], [x + 9, y + 14]); c.fillStyle = '#fff1cf'; poly(c, [x + w * 0.7, y - 2], [x + w * 0.84, y - 2.6], [x + w * 0.84 + 12, y + 10.6], [x + w * 0.7 + 12, y + 11.6]); });
        surfboard(c, 636, 478, 74, 0.1, '#ff4f9a', '#fff1cf'); surfboard(c, 656, 482, 82, -0.06, '#fff1cf', PAINT.coral); surfboard(c, 676, 484, 70, 0.12, PAINT.sun, PAINT.ocean);
        c.save(); c.translate(842, 556); c.rotate(-0.12); c.scale(0.9, 0.9); inked(c, 2, (c) => { c.fillStyle = '#19b3b1'; c.beginPath(); c.moveTo(-70, -16); c.quadraticCurveTo(0, 0, 74, -20); c.quadraticCurveTo(54, 14, 10, 14); c.lineTo(-40, 14); c.quadraticCurveTo(-62, 8, -70, -16); c.fill(); }); c.fillStyle = '#fff1cf'; c.beginPath(); c.moveTo(-64, -9); c.quadraticCurveTo(0, 6, 68, -13); c.lineTo(64, -7); c.quadraticCurveTo(0, 12, -61, -3); c.fill(); c.restore();
      },
      live: (c, v) => {
        // The waves run up the sand and draw back.
        for (const [from, way, low] of [[250, 1, tide], [-458, -1, tide2]] as const) for (const [late, w, a] of [[0, 5, 0.95], [2.2, 3, 0.6]]) {
          const up = 7 + 8 * Math.sin(v.t * 0.022 + late);
          c.strokeStyle = '#ffffff'; c.globalAlpha = a * (0.55 + 0.45 * Math.cos(v.t * 0.022 + late)); c.lineWidth = w; c.lineCap = 'round'; c.beginPath();
          for (let x = from; way * x < v.hw + 20; x += way * 14) c.lineTo(x, low(x) + up + late * 3 + 2.6 * Math.sin(x * 0.09 + late * 5 + v.t * 0.01)); c.stroke();
        }
        c.globalAlpha = 1;
        PALMS.forEach(([, , x, y, w], i) => crown(c, x, y, w / 31, v.t, i * 3 + 2));
        // Macaws on their way across; a knockout sends them all up.
        const span = v.hw * 2 + 900, lead = ((v.t * 1.7) % span) - span / 2;
        for (let i = 0; i < 3; i++) { const x = lead - i * 44, y = 214 + i * 19 + 12 * Math.sin(v.t * 0.02 + i); c.drawImage(MACAWS[i][Math.sin(v.t * 0.24 + i * 1.9) > 0 ? 0 : 1](), x, y, 46, 46); }
        if (v.cheer > 0) for (let i = 0; i < 9; i++) { const k = (CHEER_FRAMES - v.cheer) / 190 - 0.05 * (i % 4); if (k > 0 && k < 1.2) c.drawImage(MACAWS[i % 3][Math.sin(v.t * 0.3 + i * 1.9) > 0 ? 0 : 1](), 700 + 40 * (i % 3) - (900 + 90 * i) * k, 400 - 330 * k ** 0.8 - 22 * (i % 4), 52, 52); }
      } },
    { depth: 0.42, live: (c, v) => { swell(c, v, 600, 800, 4, 0.4, 1.3, 2.2); } },
  ],
};
const PALMS: [x: number, y: number, x2: number, y2: number, w: number, bow: number][] = [
  [520, 438, 494, 246, 16, -26], [772, 470, 826, 214, 21, 20], [634, 452, 612, 296, 14, 24], [946, 500, 902, 236, 22, -30],
  [-640, 462, -664, 262, 17, 26], [-540, 456, -508, 300, 13, -18], [-820, 486, -868, 236, 21, 10],
];

// ---------- the rock they fight on ----------

const [GROUND, BAR, DECK, NEST] = STAGES.find((s) => s.id === 'lagoon')!.platforms;
const BOX = { x: -600, y: -330, w: 1200, h: 840 };
const CLIFF = stone([176, 104, 66], [246, 202, 138], 7);
const TREES: [x: number, y: number, x2: number, y2: number, w: number, bow: number, s: number][] = [[-428, 8, -524, -206, 23, -44, 0.72], [424, 8, 506, -170, 20, 40, 0.6]];

/** Woven walls for the lookout: calmer to fight in front of than poles with glittering sea between them. */
function mat(c: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  c.fillStyle = '#b98348'; c.fillRect(x, y, w, h);
  for (let j = 0; j * 9 < h; j++) for (let i = 0; i * 13 < w; i++) { c.fillStyle = (i + j) % 2 ? '#c99556' : hash(i * 3.1 + j * 7.7 + seed) < 0.16 ? '#9f6d3a' : '#b98348'; c.fillRect(x + i * 13, y + j * 9, Math.min(12, w - i * 13), Math.min(8, h - j * 9)); }
  c.strokeStyle = '#8a5a30'; c.lineWidth = 1; for (let j = 1; j * 9 < h; j++) { c.beginPath(); c.moveTo(x, y + j * 9 - 0.5); c.lineTo(x + w, y + j * 9 - 0.5); c.stroke(); }
}
function deck(on: Ctx, x: number, w: number, y: number, seed: number) {
  inked(on, 2.2, (c) => { c.fillStyle = '#a5672f'; c.fillRect(x - 3, y, w + 6, 12); });
  for (let i = 0, a = x - 3; a < x + w + 3; i++) { const b = Math.min(x + w + 3 - a, 17 + 5 * hash(seed + i)); on.fillStyle = i % 3 === 1 ? '#d8954a' : '#e7ac5f'; on.fillRect(a, y, b - 1.6, 8); a += b; }
  on.fillStyle = '#ffe0a0'; on.fillRect(x - 3, y, w + 6, 2.2);
}
const isle = once(() => {
  const [cv, c] = canvas(BOX.w * 2, BOX.h * 2);
  c.scale(2, 2); c.translate(-BOX.x, -BOX.y);
  const L = GROUND.x, R = L + GROUND.w, H = GROUND.h;

  // The cliff: straight as far as you can hold on to it, then washed out by the sea.
  const side = (y: number) => (y < H ? 450 - 3 * hash(Math.floor(y / 11)) : 450 - 250 * clamp((y - H) / 110) ** 0.7) - 5 * hash(Math.floor(y / 19));
  const body = (c: Ctx) => { c.beginPath(); for (let y = 6; y <= 334; y += 8) c.lineTo(-side(y), y); for (let y = 334; y >= 6; y -= 8) c.lineTo(side(y + 3), y); c.closePath(); };
  c.save(); c.beginPath(); c.rect(BOX.x, 0, BOX.w, 331); c.clip(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 6; body(c); c.stroke(); c.restore();
  c.save(); body(c); c.clip();
  c.save(); c.scale(0.62, 0.5); c.fillStyle = c.createPattern(CLIFF(), 'repeat')!; c.fillRect(-800, 0, 1600, 1000); c.restore();
  // Layers of old seabed, a flat shade at the left, flat light at the right.
  for (let i = 0; i < 9; i++) { const y = 44 + i * 27; c.fillStyle = i % 3 === 0 ? 'rgba(120,48,44,0.32)' : i % 3 === 1 ? 'rgba(255,226,150,0.26)' : 'rgba(160,70,50,0.2)'; c.beginPath(); c.moveTo(-460, y + 6 * Math.sin(i)); for (let x = -460; x <= 460; x += 20) c.lineTo(x, y + 5 * Math.sin(x * 0.017 + i * 2) + 4 * hash(Math.floor(x / 40) + i)); for (let x = 460; x >= -460; x -= 20) c.lineTo(x, y + 12 + 5 * Math.sin(x * 0.014 + i * 2.4) + 5 * hash(Math.floor(x / 50) + i * 3)); c.fill(); }
  c.fillStyle = 'rgba(90,24,60,0.34)'; c.beginPath(); c.moveTo(-460, 0); for (let y = 0; y < 500; y += 22) c.lineTo(-372 + 40 * hash(Math.floor(y / 22) + 4), y); c.lineTo(-460, 500); c.fill();
  c.fillStyle = 'rgba(255,236,170,0.34)'; c.beginPath(); c.moveTo(460, 0); for (let y = 0; y < 500; y += 22) c.lineTo(410 + 28 * hash(Math.floor(y / 22) + 14), y); c.lineTo(460, 500); c.fill();
  c.fillStyle = gradient(c, 18, 74, 'rgba(70,20,50,0.55)', 'rgba(70,20,50,0)'); c.fillRect(-460, 18, 920, 60);
  c.fillStyle = gradient(c, H - 30, 330, 'rgba(60,16,56,0)', 'rgba(60,16,56,0.6)'); c.fillRect(-460, H - 30, 920, 400);
  c.restore();
  // Below the waterline there is only its shade, in stripes.
  c.clearRect(BOX.x, 331, BOX.w, 200); c.fillStyle = 'rgba(8,96,138,0.5)';
  for (let i = 0; i < 12; i++) { const y = 332 + i * 9, w = 212 - i * 7 + 16 * Math.sin(i * 2.4), x = 9 * Math.sin(i * 1.7); c.beginPath(); c.ellipse(x, y + 3, w, 4.6 - i * 0.24, 0, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 26; i++) { const x = -236 + i * 19; c.beginPath(); c.ellipse(x, 330 + 4 * hash(i), 17, 5 + 3 * hash(i + 4), 0, 0, TAU); c.fill(); }

  // A cave, with a spring in it.
  const mouth: [number, number][] = [[36, 152], [30, 128], [40, 112], [36, 96], [54, 88], [60, 74], [82, 78], [98, 66], [116, 76], [120, 90], [142, 94], [146, 112], [138, 124], [150, 152]];
  c.fillStyle = '#ffe0a4'; poly(c, ...mouth.map(([x, y]) => [x + 3, y + 5] as [number, number]));
  c.fillStyle = '#3d1c2e'; poly(c, ...mouth);
  c.fillStyle = '#5e2f3c'; for (const [x, y, w] of [[48, 104, 13], [66, 92, 10], [122, 104, 12], [104, 88, 9]]) poly(c, [x - w, y], [x + w, y - 4], [x + w * 0.3, y + w * 2.4]); // teeth of stone hanging down
  for (const [x, y, w, h] of [[36, 150, 21, 13], [146, 150, 23, 15], [52, 158, 13, 8], [128, 159, 12, 8]]) { inked(c, 2, (c) => { c.fillStyle = '#c07b4e'; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.fill(); }, '#4a2330'); c.fillStyle = '#eebf82'; c.beginPath(); c.ellipse(x + w * 0.2, y - h * 0.3, w * 0.62, h * 0.5, 0, 0, TAU); c.fill(); }

  // Cut into the stone by whoever fought here first.
  const carve = (pose: keyof typeof POSES, x: number, y: number, s: number, way: number) => { c.save(); c.lineCap = c.lineJoin = 'round'; for (const [color, w, d] of [['rgba(255,236,190,0.85)', 8.5, 1.8], ['#7d3a34', 8, 0]] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); man(c, POSES[pose], x + d, y + d, s, way); c.stroke(); } c.restore(); };
  carve('guard', -230, 172, 1.5, 1); carve('kick', -116, 172, 1.5, -1); carve('guard', 268, 178, 1.2, -1);
  c.lineCap = 'round'; for (const [color, w, d] of [['rgba(255,236,190,0.85)', 7, 1.6], ['#7d3a34', 6.4, 0]] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(330 + d, 112 + d, 20, 0, TAU); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; c.moveTo(330 + d + Math.cos(a) * 29, 112 + d + Math.sin(a) * 29); c.lineTo(330 + d + Math.cos(a) * 41, 112 + d + Math.sin(a) * 41); } for (const y of [118, 140]) for (let x = -360; x < -296; x += 2) c[x > -360 ? 'lineTo' : 'moveTo'](x + d, y + d + 6 * Math.sin(x * 0.2)); c.stroke(); }

  // What stands behind them: trunks, the bar, the lookout.
  for (const [x, y, x2, y2, w, b] of TREES) trunk(c, x, y, x2, y2, w, b);
  const [bl, br] = [BAR.x, BAR.x + BAR.w];
  c.fillStyle = '#a5663f'; c.fillRect(bl + 14, -92, BAR.w - 28, 60); // the shade inside
  for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#a5663f' : '#965a3a'; c.fillRect(bl + 14 + i * 16.5, -92, 16.5, 60); }
  inked(c, 1.6, (c) => { c.fillStyle = '#b77a3e'; c.fillRect(bl + 22, -58, BAR.w - 44, 5); });
  for (let i = 0; i < 13; i++) { const x = bl + 34 + i * 13, color = [PAINT.leaf, PAINT.sea, PAINT.sun, PAINT.coral, PAINT.orchid][i % 5], h = 13 + 8 * hash(i + 3); if (i === 6) continue; inked(c, 1.4, (c) => { c.fillStyle = color; c.fillRect(x - 3.6, -58 - h, 7.2, h); c.fillRect(x - 1.5, -63 - h, 3, 6); }); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(x + 0.6, -56 - h, 1.6, h - 5); }
  for (const x of [bl + 14, br - 14]) bamboo(c, x, 2, x, -104, 10, x);
  c.save(); c.translate(bl + 4, -38); board(c, BAR.w - 8, 38, PAINT.sea, { seed: 71, rows: 2, thick: 0 }); c.restore();
  for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? PAINT.sun : PAINT.cream; poly(c, [bl + 22 + i * 32, -32], [bl + 44 + i * 32, -32], [bl + 33 + i * 32, -10]); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); }
  inked(c, 2, (c) => { c.fillStyle = '#e7ac5f'; c.fillRect(bl - 2, -45, BAR.w + 4, 8); }); c.fillStyle = '#ffdd9c'; c.fillRect(bl - 2, -45, BAR.w + 4, 2.4);
  nut(c, bl + 52, -45); pineapple(c, br - 48, -45);
  inked(c, 1.8, (c) => { c.fillStyle = '#c9762f'; for (const x of [bl + 74, bl + 118, bl + 162]) { c.fillRect(x - 11, -25, 22, 5); c.fillRect(x - 9, -22, 3, 22); c.fillRect(x + 6, -22, 3, 22); c.fillRect(x - 8, -11, 16, 2.6); } });
  thatch(c, bl, br, BAR.y + 2, bl - 20, br + 20, -84, 3, 5);
  bamboo(c, bl - 3, BAR.y + 4, br + 3, BAR.y + 4, 8, 4); // flat enough to stand on
  c.save(); c.translate(bl + 74, -103); c.rotate(-0.03); board(c, 80, 27, PAINT.coral, { seed: 9, thick: 3 }); brush(c, PAINT.cream, (c) => { for (const [x, n] of [[13, 0], [39, 1], [59, 2]]) letters[n](c, x, 7.5); }, 2.8, 1.5); c.restore();

  const [dl, dr] = [DECK.x, DECK.x + DECK.w], [nl, nr] = [NEST.x, NEST.x + NEST.w];
  mat(c, dl + 9, DECK.y + 8, DECK.w - 18, 2 - DECK.y - 10, 5); mat(c, nl + 10, NEST.y + 8, NEST.w - 20, DECK.y - NEST.y - 8, 2);
  bamboo(c, nl + 10, 2, nl + 10, NEST.y + 8, 10, 3); bamboo(c, nr - 10, 2, nr - 10, NEST.y + 8, 10, 7); bamboo(c, dl + 9, 2, dl + 9, DECK.y + 8, 9, 5); bamboo(c, dr - 9, 2, dr - 9, DECK.y + 8, 9, 9);
  bamboo(c, dl + 9, -4, nl + 10, DECK.y + 14, 6, 11); bamboo(c, dr - 9, -4, nr - 10, DECK.y + 14, 6, 12); bamboo(c, nl + 10, DECK.y - 4, nr - 10, NEST.y + 18, 6, 13);
  for (let y = -12; y > DECK.y + 14; y -= 15) bamboo(c, 236, y, 266, y, 5, y); for (const x of [236, 266]) bamboo(c, x, 2, x, DECK.y + 10, 5, x);
  for (let y = DECK.y - 14; y > NEST.y + 14; y -= 15) bamboo(c, 266, y, 292, y, 5, y); for (const x of [266, 292]) bamboo(c, x, DECK.y, x, NEST.y + 10, 5, x);
  deck(c, dl, DECK.w, DECK.y, 4); deck(c, nl, NEST.w, NEST.y, 9);
  for (const [x, y] of [[nl + 10, DECK.y + 7], [nr - 10, DECK.y + 7], [dl + 9, DECK.y + 7], [dr - 9, DECK.y + 7], [nl + 10, NEST.y + 7], [nr - 10, NEST.y + 7]]) lashing(c, x, y, 7, x);
  buoy(c, dl + 30, DECK.y + 34, 17); bamboo(c, nr - 6, NEST.y, nr - 6, NEST.y - 74, 5, 2);
  surfboard(c, 366, 2, 118, 0.13, '#ff4f9a', PAINT.cream); surfboard(c, 388, 2, 104, 0.2, PAINT.sun, PAINT.ocean);
  castle(c, 44, 0);

  // The sand on top, spilling over the edge.
  inked(c, 3, (c) => {
    c.fillStyle = '#ffd98f'; c.beginPath(); c.moveTo(L - 2, 3); c.quadraticCurveTo(L, 0, L + 6, 0); c.lineTo(R - 6, 0); c.quadraticCurveTo(R, 0, R + 2, 3);
    for (let i = 0, x = R + 3; x > L - 3; i++) { const w = 14 + 26 * hash(i + 2), d = 17 + 20 * hash(i * 3 + 1); c.quadraticCurveTo(x - w * 0.1, d, x - w * 0.5, d); c.quadraticCurveTo(x - w * 0.86, d, x - w, 17); x -= w; }
    c.lineTo(L - 3, 12); c.fill();
  });
  c.save(); c.beginPath(); c.rect(L, 0, GROUND.w, 17); c.clip(); c.fillStyle = c.createPattern(grains(), 'repeat')!; c.save(); c.scale(0.7, 0.4); c.fillRect(L / 0.7, 0, GROUND.w / 0.7, 60); c.restore(); c.restore();
  c.fillStyle = '#fff6d2'; c.fillRect(L + 3, 0.4, GROUND.w - 6, 3.4);
  for (let i = 0; i < 20; i++) { const x = L + 24 + hash(i + 31) * (GROUND.w - 48); c.fillStyle = i % 3 ? '#e0a05e' : '#ffffff'; dot(c, x, 9 + 6 * hash(i + 8), 1.2 + 1.2 * hash(i + 3)); }

  // Beach grass, creepers with flowers, and what grows in the cracks.
  const grass = (x: number, y: number, n: number, l: number, seed: number) => inked(c, 1.5, (c) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 1.9, q = l * (0.7 + 0.5 * hash(seed + i)); c.fillStyle = i % 3 ? '#54b944' : '#9be553'; c.beginPath(); c.moveTo(x + i - n / 2 - 1.5, y); c.quadraticCurveTo(x + i - n / 2 + Math.cos(a) * q * 0.3, y - q * 0.6, x + Math.cos(a) * q, y + Math.sin(a) * q); c.quadraticCurveTo(x + i - n / 2 + Math.cos(a) * q * 0.4 + 2, y - q * 0.4, x + i - n / 2 + 1.5, y); c.fill(); } }, '#0c3a2c');
  grass(-404, 3, 9, 26, 3); grass(-386, 3, 7, 17, 8); grass(410, 3, 9, 24, 14); grass(120, 2, 7, 15, 21); grass(-118, 2, 7, 14, 27);
  const creeper = (x: number, y: number, l: number, seed: number) => {
    const at = (k: number): [number, number] => [x + 7 * Math.sin(k * 7 + seed), y + l * k];
    c.strokeStyle = '#0c3a2c'; c.lineWidth = 4; c.beginPath(); for (let k = 0; k <= 1; k += 0.05) c.lineTo(...at(k)); c.stroke(); c.strokeStyle = '#3fa343'; c.lineWidth = 2; c.stroke();
    inked(c, 1.3, (c) => { for (let i = 1; i * 8 < l; i++) { const [a, b] = at((i * 8) / l), w = i % 2 ? 1 : -1; c.fillStyle = i % 3 ? '#4cb043' : '#8fdc4a'; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + w * 7, b - 6, a + w * 12, b + 3); c.quadraticCurveTo(a + w * 5, b + 6, a, b); c.fill(); } }, '#0c3a2c');
  };
  for (const [x, l] of [[-438, 150], [-420, 88], [-396, 118], [-30, 70], [-12, 44], [196, 92], [214, 58], [400, 104], [424, 168], [438, 80]]) creeper(x, 20, l, x);
  for (const [x, y, n, r] of [[-430, 24, 1, 30], [-404, 30, 3, 24], [-446, 58, 0, 22], [-22, 26, 2, 24], [204, 28, 0, 28], [430, 26, 1, 32], [408, 36, 2, 24], [440, 66, 3, 20], [-396, 84, 1, 17], [424, 118, 0, 19]]) sprig(c, FLOWERS[n], x, y, r, x);
  sprig(c, MONSTERA, -444, 12, 56, -1.9, true); sprig(c, MONSTERA, 446, 12, 60, 1.9, true); sprig(c, MONSTERA, 436, 14, 48, 2.5, true); sprig(c, MONSTERA, -436, 14, 44, -2.6, true);
  return cv;
});
/** The three letters over the bar. */
const letters: ((c: Ctx, x: number, y: number) => void)[] = [
  (c, x, y) => { c.moveTo(x, y); c.lineTo(x, y + 12); c.lineTo(x + 6, y + 12); c.quadraticCurveTo(x + 11, y + 9, x + 5, y + 6); c.lineTo(x, y + 6); c.moveTo(x + 5, y + 6); c.quadraticCurveTo(x + 10, y + 3, x + 5, y); c.lineTo(x, y); },
  (c, x, y) => { c.moveTo(x - 6, y + 12); c.lineTo(x, y); c.lineTo(x + 6, y + 12); c.moveTo(x - 4, y + 8); c.lineTo(x + 4, y + 8); },
  (c, x, y) => { c.moveTo(x, y + 12); c.lineTo(x, y); c.lineTo(x + 5, y); c.quadraticCurveTo(x + 11, y + 3, x + 5, y + 7); c.lineTo(x, y + 7); c.lineTo(x + 8, y + 12); },
];
function nut(on: Ctx, x: number, y: number) {
  inked(on, 1.6, (c) => { c.strokeStyle = PAINT.coral; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x + 2, y - 12); c.lineTo(x + 9, y - 27); c.stroke(); c.fillStyle = '#7cc142'; dot(c, x, y - 8, 9); c.fillStyle = '#fff8e2'; c.beginPath(); c.ellipse(x, y - 14, 6.4, 2.8, 0, 0, TAU); c.fill(); });
  on.fillStyle = '#b9e86a'; dot(on, x + 3, y - 8, 3.6);
}
function pineapple(on: Ctx, x: number, y: number) {
  inked(on, 1.6, (c) => { c.fillStyle = '#4cb043'; for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) { c.beginPath(); c.moveTo(x - 3, y - 18); c.quadraticCurveTo(x + a * 6, y - 26, x + a * 14, y - 33 + Math.abs(a) * 7); c.quadraticCurveTo(x + a * 8 + 2, y - 22, x + 3, y - 18); c.fill(); } c.fillStyle = '#ffb51f'; c.beginPath(); c.ellipse(x, y - 9, 8, 10.4, 0, 0, TAU); c.fill(); });
  on.strokeStyle = '#c9761a'; on.lineWidth = 1.1; on.beginPath(); for (const k of [-6, -1, 4]) { on.moveTo(x - 7, y - 9 + k); on.lineTo(x + 7, y - 14 + k); on.moveTo(x - 7, y - 14 + k); on.lineTo(x + 7, y - 9 + k); } on.stroke();
}
function buoy(on: Ctx, x: number, y: number, r: number) {
  inked(on, 2, (c) => { c.lineWidth = r * 0.52; c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(x, y, r * 0.74, 0, TAU); c.stroke(); });
  on.strokeStyle = PAINT.coral; on.lineWidth = r * 0.52; on.lineCap = 'butt'; for (let i = 0; i < 4; i++) { on.beginPath(); on.arc(x, y, r * 0.74, (i / 4) * TAU + 0.35, (i / 4) * TAU + 1.2); on.stroke(); }
}
function castle(on: Ctx, x: number, y: number) {
  inked(on, 1.8, (c) => { c.fillStyle = '#edb869'; c.fillRect(x - 28, y - 15, 56, 17); for (const [a, h] of [[-26, 28], [0, 38], [26, 28]]) { c.fillRect(x + a - 8, y - h, 16, h); for (const k of [-7, -1.6, 4]) c.fillRect(x + a + k, y - h - 4, 3.4, 5); } }, '#7a4b2c');
  on.fillStyle = '#ffdf9f'; for (const [a, h] of [[-26, 28], [0, 38], [26, 28]]) on.fillRect(x + a + 1, y - h + 1, 6, h - 2);
  on.fillStyle = '#8d5835'; on.beginPath(); on.arc(x, y - 4, 4.6, Math.PI, 0); on.lineTo(x + 4.6, y); on.lineTo(x - 4.6, y); on.fill();
}

const FLAGS = [PAINT.coral, PAINT.cream, PAINT.sea, PAINT.sun, PAINT.orchid];
const CRAB = once(() => {
  const [cv, c] = canvas(96, 64);
  c.scale(2, 2); c.translate(24, 22);
  inked(c, 1.5, (c) => {
    c.strokeStyle = '#d8382e'; c.lineWidth = 2; c.beginPath(); for (const w of [-1, 1]) for (const k of [0, 1, 2]) { c.moveTo(w * 6, 1); c.lineTo(w * (12 + k * 1.5), -1 + k * 2); c.lineTo(w * (13 + k * 1.5), 8 - k * 0.6); } c.stroke();
    c.fillStyle = '#ff5a45'; c.beginPath(); c.ellipse(0, 1, 10, 6.6, 0, 0, TAU); c.fill();
    for (const w of [-1, 1]) { c.beginPath(); c.arc(w * 14, -8, 5, 0.6, TAU - 0.4); c.lineTo(w * 14, -8); c.fill(); }
  });
  c.fillStyle = '#ff9a7e'; c.beginPath(); c.ellipse(1.6, -1.4, 6, 2.6, 0, 0, TAU); c.fill();
  c.fillStyle = INK; for (const w of [-1, 1]) dot(c, w * 3, -6.4, 1.5);
  return cv;
});
/** Low detail: the rock and its palms as one picture, `WIDE` big. */
const WIDE = { x: -750, y: -450, w: 1480, h: 900 };
const resting = once(() => {
  const [cv, c] = canvas(WIDE.w * 1.25, WIDE.h * 1.25);
  c.scale(1.25, 1.25); c.translate(-WIDE.x, -WIDE.y);
  c.drawImage(isle(), BOX.x, BOX.y, BOX.w, BOX.h);
  TREES.forEach(([, , x, y, , , s], i) => crown(c, x, y, s, 0, i * 5 + 1));
  return cv;
});

export function drawIsle(c: Ctx, _frame: number, t: number, low: boolean) {
  if (low) { c.drawImage(resting(), WIDE.x, WIDE.y, WIDE.w, WIDE.h); return; }
  c.drawImage(isle(), BOX.x, BOX.y, BOX.w, BOX.h);
  TREES.forEach(([, , x, y, , , s], i) => crown(c, x, y, s, t, i * 5 + 1));

  // The flag on the lookout, and a string of little ones over to the bar.
  const [fx, fy] = [NEST.x + NEST.w - 4, NEST.y - 72], wave = (k: number) => 5 * k * Math.sin(t * 0.09 - k * 4);
  for (const [color, w] of [[INK, 5], [PAINT.orchid, 0]] as const) { c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(fx + i * 8, fy + wave(i / 6)); for (let i = 6; i >= 0; i--) c.lineTo(fx + i * 8 - (i === 6 ? 10 : 0), fy + 27 + wave(i / 6)); c.closePath(); if (w) { c.strokeStyle = color; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); } else { c.fillStyle = color; c.fill(); } }
  c.fillStyle = PAINT.sun; dot(c, fx + 22, fy + 13.5 + wave(0.46), 7.6);
  const [ax, ay, bx, by] = [BAR.x + BAR.w - 6, BAR.y - 34, NEST.x + 4, NEST.y + 14], n = 15, at = (k: number): [number, number] => [ax + (bx - ax) * k, ay + (by - ay) * k + 120 * k * (1 - k) + 3 * Math.sin(t * 0.03 + k * 9)];
  c.strokeStyle = '#4a2a3a'; c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(...at(i / n)); c.stroke();
  for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.2) / n), [x2, y2] = at((i + 0.8) / n), s = 3 * Math.sin(t * 0.07 + i); c.fillStyle = FLAGS[i % 5]; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.lineTo((x + x2) / 2 + s, (y + y2) / 2 + 13); c.closePath(); c.fill(); c.strokeStyle = '#4a2a3a'; c.lineWidth = 1.3; c.stroke(); }
  c.fillStyle = INK; c.fillRect(ax - 3, ay - 2, 6, BAR.y - ay + 4); c.fillStyle = '#d8b04a'; c.fillRect(ax - 1.6, ay - 1, 3.2, BAR.y - ay + 2);

  // Torches.
  for (const x of [-124, 136]) {
    c.fillStyle = INK; c.fillRect(x - 3.4, -64, 6.8, 64); c.fillStyle = '#c98f4e'; c.fillRect(x - 1.8, -64, 3.6, 64); c.fillStyle = INK; poly(c, [x - 8, -78], [x + 8, -78], [x + 5, -60], [x - 5, -60]); c.fillStyle = '#8a5a35'; poly(c, [x - 6, -76], [x + 6, -76], [x + 3.4, -62], [x - 3.4, -62]);
    glow(c, FIRE, x, -88, 44, 0.34 + 0.08 * Math.sin(t * 0.3 + x));
    for (const [color, r, h] of [['#d8341c', 9.6, 29], ['#ff8a1f', 7.4, 24], ['#ffe27a', 4, 14]] as const) { const lean = 4 * Math.sin(t * 0.14 + x), up = h * (1 + 0.16 * Math.sin(t * 0.33 + x)); c.fillStyle = color; c.beginPath(); c.moveTo(x - r, -80); c.quadraticCurveTo(x - r, -80 - up * 0.5, x + lean, -78 - up); c.quadraticCurveTo(x + r, -80 - up * 0.45, x + r, -80); c.quadraticCurveTo(x, -72, x - r, -80); c.fill(); }
  }
  // A crab goes about its business.
  const go = t * 0.006, walk = Math.sin(go) + 0.35 * Math.sin(go * 2.7), moving = Math.abs(Math.cos(go) + 0.945 * Math.cos(go * 2.7)) > 0.3;
  c.drawImage(CRAB(), 66 + 34 * walk, -15 + (moving ? Math.abs(Math.sin(t * 0.4)) * -1.6 : 0), 34, 22.6);
  // The spring that comes out of the cave.
  c.fillStyle = '#2f9fd0'; c.beginPath(); c.moveTo(66, 150); c.quadraticCurveTo(70, 132, 80, 122); c.lineTo(106, 122); c.quadraticCurveTo(114, 134, 116, 150); c.quadraticCurveTo(124, 210, 126, 330); c.lineTo(54, 330); c.quadraticCurveTo(58, 210, 66, 150); c.fill();
  for (let i = 0; i < 26; i++) { const k = (t * 0.012 * (0.8 + 0.4 * hash(i)) + hash(i + 5)) % 1, dx = (hash(i + 2) - 0.5) * 42; c.fillStyle = ['#8fe0f2', '#d6f7fb', '#5cc4e4'][i % 3]; c.beginPath(); c.ellipse(91 + dx * (0.7 + 0.6 * k), 132 + k * k * 190, 1.4 + 2.4 * hash(i + 7), 9 + 22 * k, 0, 0, TAU); c.fill(); }
  c.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { const k = (t * 0.026 + i / 9) % 1; dot(c, 90 + (i - 4) * 10 * (1 + 0.3 * k), 330 - 15 * Math.sin(k * Math.PI), 8 * (1 - k * 0.6)); }
}

// ---------- in front of the fighters ----------

const PETAL = [PAINT.coral, '#ff6fb0', '#ffffff'].map((color) => once(() => { const [cv, c] = canvas(32, 32); inked(c, 1.6, (c) => { c.fillStyle = color; c.beginPath(); c.moveTo(4, 18); c.quadraticCurveTo(10, 4, 28, 9); c.quadraticCurveTo(25, 27, 4, 18); c.fill(); }); return cv; }));
/** Petals on the wind, a few at a time. */
export function drawFrontPetals(c: Ctx, W: number, H: number, u: number, t: number) {
  const [hw, h] = [W / u / 2, H / u];
  for (let i = 0; i < 9; i++) {
    const k = t * 0.0021 * (0.8 + 0.5 * hash(i)) + hash(i + 4), n = Math.floor(k), q = k - n, a = t * 0.03 * (0.6 + hash(i + 6)) + i, s = 9 + 7 * hash(i + 8);
    c.setTransform(u, 0, 0, u, W / 2 + ((hash(i + n * 3) * 2.4 - 0.9) * hw - 300 * q + 26 * Math.sin(k * 9 + i)) * u, h * (q * 1.2 - 0.1) * u);
    c.rotate(a); c.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(a * 0.9 + i)));
    c.drawImage(PETAL[i % 3](), -s / 2, -s / 2, s, s);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
}
