// Palms, flowers, bamboo and boards painted by hand: what the Lagoon and all the menus are made of.
import { canvas, darken, dot, hash, INK, inked, once, rgbOf, TAU, type Ctx } from './paint';

/** The paint they had left over from the boats. */
export const PAINT = { coral: '#ff5747', sea: '#0fb9bf', sun: '#ffbf26', cream: '#fff1cf', orchid: '#e0489b', leaf: '#4fb63c', ocean: '#2186dd' };
export const lighten = (color: string, k = 0.35) => `rgb(${rgbOf(color).map((v) => Math.round(v + (255 - v) * k)).join(',')})`;

type Pt = readonly [number, number];
/** A leaf-shaped blade from `a` to `b`, `w` wide, that bows out to one side. */
function blade(c: Ctx, a: Pt, b: Pt, w: number, bow = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = a[0] + dx * 0.42 + nx * bow, my = a[1] + dy * 0.42 + ny * bow;
  c.moveTo(a[0], a[1]);
  c.quadraticCurveTo(mx + nx * w, my + ny * w, b[0], b[1]);
  c.quadraticCurveTo(mx - nx * w, my - ny * w, a[0], a[1]);
}

// ---------- palms ----------

const FROND = { w: 300, h: 230, x: 12, y: 96 };
/** One palm leaf that points right: a rib bent by its own weight, and a finger for every bit of it. */
const fingers = (bend: number, lit: string, mid: string, low: string, seed: number) => once(() => {
  const [cv, c] = canvas(FROND.w * 1.5, FROND.h * 1.5);
  c.scale(1.5, 1.5);
  const at = (k: number): Pt => [FROND.x + 258 * k * (1 - 0.14 * bend * k), FROND.y - 74 * k + (60 + 100 * bend) * k * k];
  const row = (side: number, color: (i: number) => string) => {
    for (let i = 2; i <= 30; i++) {
      const k = i / 31, p = at(k), q = at(k + 0.02), way = Math.atan2(q[1] - p[1], q[0] - p[0]), a = way + side * (1.12 - 0.74 * k), l = 82 * Math.sin(Math.PI * (0.13 + 0.77 * k)) * (0.82 + 0.3 * hash(seed + i * 1.7));
      const torn = hash(seed + i * 5.1) < 0.1 ? 0.5 : 1;
      c2.fillStyle = color(i);
      c2.beginPath(); blade(c2, p, [p[0] + Math.cos(a) * l * torn, p[1] + Math.sin(a) * l * torn + l * 0.2], 5.6 - 2.6 * k, side * l * 0.05); c2.fill();
    }
  };
  let c2: Ctx = c;
  inked(c, 1.7, (pen) => {
    c2 = pen;
    row(1, (i) => (i % 5 === 2 ? low : mid));
    row(-1, (i) => (i % 4 === 1 ? mid : lit));
  }, '#0c3a2c');
  c.strokeStyle = '#0c3a2c'; c.lineWidth = 5; c.lineCap = 'round';
  for (const [color, w] of [['#0c3a2c', 5.4], ['#cfe07a', 2.4]] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (let k = 0; k <= 0.96; k += 0.06) c.lineTo(...at(k)); c.stroke(); }
  return cv;
});
/** Three in the sun, two in the shade. */
const LEAVES = [fingers(0.55, '#8fdc4a', '#4cb043', '#2b8d46', 3), fingers(0.95, '#7ccf45', '#3fa343', '#247d44', 11), fingers(0.25, '#9be553', '#55b944', '#2f9546', 23), fingers(0.7, '#3f9d49', '#267f45', '#17603f', 5), fingers(0.35, '#378f47', '#207341', '#14573b', 17)];
/** Leaf `n` with its stalk at (x, y), pointing right and turned by `a`. */
export function frond(c: Ctx, n: number, x: number, y: number, s: number, a: number, way = 1) {
  c.save();
  c.translate(x, y); c.scale(way * s, s); c.rotate(a);
  c.drawImage(LEAVES[n](), -FROND.x, -FROND.y, FROND.w, FROND.h);
  c.restore();
}

/** Somebody's palm: every leaf nods for itself. [angle, length, which leaf] from back to front, once for each side. */
const CROWN = [[-1.3, 0.84, 3], [0.5, 0.86, 4], [-0.62, 0.9, 4], [-1.02, 0.94, 2], [0.72, 0.8, 1], [-0.12, 1, 0], [0.32, 0.96, 1], [-0.52, 1.02, 2], [-1.42, 0.78, 2]];
export function crown(c: Ctx, x: number, y: number, s: number, t: number, seed: number) {
  CROWN.forEach(([a, l, n], i) => {
    for (const way of [-1, 1]) {
      const sway = 0.045 * Math.sin(t * 0.021 + seed + i * 1.3 + way) + 0.02 * Math.sin(t * 0.053 + i * 2.1 + seed);
      frond(c, n, x, y, s * l * (0.92 + 0.16 * hash(seed + i + way * 3)), a + 0.35 * (hash(seed * 1.7 + i * 2.3 + way) - 0.5) + sway * way, way);
    }
  });
  c.drawImage(NUTS(), x - 34 * s, y - 16 * s, 68 * s, 56 * s);
}
const NUTS = once(() => {
  const [cv, c] = canvas(136, 112);
  c.scale(2, 2);
  for (const [x, y, r] of [[22, 20, 11], [46, 22, 11], [33, 32, 12]]) {
    inked(c, 2, (c) => { c.fillStyle = '#a4662f'; dot(c, x, y, r); });
    c.fillStyle = '#c98744'; dot(c, x + 2.4, y - 2.8, r * 0.62); c.fillStyle = '#e8b06a'; dot(c, x + 4, y - 5, r * 0.24);
  }
  return cv;
});
/** The trunk from (x, y) up to (x2, y2), bowed by `bow`; ringed, and lit from the right. */
export function trunk(on: Ctx, x: number, y: number, x2: number, y2: number, w: number, bow: number, tones = ['#a8703c', '#cf9550', '#7a4b2c'], ink = INK) {
  const at = (k: number): Pt => { const q = 1 - k, mx = (x + x2) / 2 + bow, my = (y + y2) / 2; return [q * q * x + 2 * q * k * mx + k * k * x2, q * q * y + 2 * q * k * my + k * k * y2]; };
  const wide = (k: number) => w * (1 - 0.42 * k) * (k < 0.1 ? 1.5 - 5 * k : 1), n = Math.max(6, Math.round(Math.hypot(x2 - x, y2 - y) / (w * 0.62)));
  const side = (k: number, d: number): Pt => { const p = at(k), q = at(k + 0.01), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] - ((q[1] - p[1]) / l) * d, p[1] + ((q[0] - p[0]) / l) * d]; };
  inked(on, Math.max(1.4, w * 0.12), (c) => {
    c.fillStyle = tones[0];
    c.beginPath();
    for (let i = 0; i <= n; i++) c.lineTo(...side(i / n, wide(i / n) / 2));
    for (let i = n; i >= 0; i--) c.lineTo(...side(i / n, -wide(i / n) / 2));
    c.fill();
  }, ink);
  for (let i = 0; i < n; i++) {
    const [k, q] = [i / n, (i + 0.86) / n], a = wide(k) / 2, b = wide(q) / 2;
    for (const [color, from, to] of [[tones[1], 0.05, 0.92], [tones[2], -0.96, -0.5]] as const) { // toward the sun and away from it
      on.fillStyle = color;
      on.beginPath(); on.moveTo(...side(k, a * from)); on.lineTo(...side(k, a * to)); on.lineTo(...side(q, b * to * 1.12)); on.lineTo(...side(q, b * from)); on.fill();
    }
    on.strokeStyle = tones[2]; on.lineWidth = Math.max(1, w * 0.07);
    on.beginPath(); on.moveTo(...side(q, -b * 1.05)); on.quadraticCurveTo(...at(q - 0.35 / n), ...side(q, b * 1.05)); on.stroke();
  }
}

// ---------- flowers and leaves ----------

/** A hibiscus, 100 across. */
const hibiscus = (color: string, seed = 1) => once(() => {
  const [cv, c] = canvas(200, 200);
  c.scale(2, 2); c.translate(50, 50);
  const petal = (c: Ctx, r: number, wide: number) => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * 0.3, -wide, r * 0.75, -wide * 1.16, r * 0.92, -wide * 0.62); for (let i = 1; i <= 5; i++) c.lineTo(r * (0.96 + 0.07 * Math.sin(i * 2.6 + seed)), wide * (-0.62 + i * 0.25)); c.bezierCurveTo(r * 0.75, wide * 1.16, r * 0.3, wide, 0, 0); c.fill(); };
  for (let i = 0; i < 5; i++) {
    c.save(); c.rotate((i / 5) * TAU + seed * 0.7);
    inked(c, 2.6, (c) => { c.fillStyle = color; c.lineJoin = 'round'; petal(c, 44, 21); });
    c.fillStyle = lighten(color, 0.3); petal(c, 41, 14);
    c.fillStyle = darken(color, 0.72); c.beginPath(); c.moveTo(0, -5); c.quadraticCurveTo(16, -2, 27, 0); c.quadraticCurveTo(16, 2, 0, 5); c.fill();
    c.restore();
  }
  c.save(); c.rotate(seed * 0.7 - 0.5);
  inked(c, 2, (c) => { c.strokeStyle = '#ffe27a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(14, -6, 25, -3); c.stroke(); });
  c.fillStyle = '#ff9d2e'; for (let i = 0; i < 6; i++) dot(c, 19 + 7 * hash(i + seed), -7 + 8 * hash(i * 3 + seed), 2.1);
  c.restore();
  return cv;
});
export const FLOWERS = [hibiscus(PAINT.coral, 1), hibiscus('#ff4f9a', 2.2), hibiscus('#ffb72b', 3.1), hibiscus('#ffffff', 4.4)];
/** A monstera leaf that points up from (60, 118), on 120 by 120. */
export const MONSTERA = once(() => {
  const [cv, c] = canvas(240, 240);
  c.scale(2, 2);
  const leaf = (c: Ctx) => {
    c.beginPath(); c.moveTo(60, 100);
    const edge = (way: number) => { const q = (x: number, y: number): Pt => [60 + way * x, y]; const out: Pt[][] = [[q(30, 112), q(50, 100), q(52, 80)], [q(40, 80), q(26, 78), q(16, 76)], [q(30, 72), q(44, 66), q(53, 60)], [q(40, 58), q(28, 57), q(15, 56)], [q(28, 50), q(40, 42), q(46, 34)], [q(34, 38), q(24, 38), q(13, 38)], [q(22, 30), q(26, 18), q(0, 4)]]; return out; };
    for (const b of edge(1)) c.bezierCurveTo(...b[0], ...b[1], ...b[2]);
    const left = edge(-1), ends: Pt[] = [[60, 100], ...left.map((b) => b[2])];
    for (let i = left.length - 1; i >= 0; i--) c.bezierCurveTo(...left[i][1], ...left[i][0], ...ends[i]);
    c.fill();
  };
  inked(c, 2.4, (c) => { c.fillStyle = '#2f9a4a'; leaf(c); }, '#0c3a2c');
  c.save(); c.beginPath(); c.rect(60, 0, 60, 120); c.clip(); c.fillStyle = '#5cc04c'; leaf(c); c.restore();
  c.strokeStyle = '#c4e56f'; c.lineCap = 'round'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(60, 118); c.lineTo(60, 14); c.stroke();
  c.lineWidth = 1.4; c.beginPath(); for (const way of [-1, 1]) for (const [y, x, y2] of [[94, 40, 92], [76, 38, 66], [56, 34, 44], [38, 18, 22]]) { c.moveTo(60, y); c.quadraticCurveTo(60 + way * x * 0.5, y - 4, 60 + way * x, y2); } c.stroke();
  return cv;
});
/** Stamps a flower or a leaf with its middle (or its stalk) at (x, y), `r` across. */
export function sprig(c: Ctx, img: () => HTMLCanvasElement, x: number, y: number, r: number, a = 0, stalk = false) {
  c.save(); c.translate(x, y); c.rotate(a); c.drawImage(img(), -r / 2, stalk ? -r * 0.98 : -r / 2, r, r); c.restore();
}

// ---------- bamboo, rope and boards ----------

/** A pole of bamboo between two points, with its knots. */
export function bamboo(on: Ctx, x1: number, y1: number, x2: number, y2: number, w: number, seed = 1, tones = ['#d8b04a', '#f4d977', '#a67b2c']) {
  const l = Math.hypot(x2 - x1, y2 - y1);
  on.save();
  on.translate(x1, y1); on.rotate(Math.atan2(y2 - y1, x2 - x1));
  inked(on, Math.max(1.6, w * 0.16), (c) => { c.fillStyle = tones[0]; c.fillRect(0, -w / 2, l, w); });
  on.fillStyle = tones[1]; on.fillRect(0, -w * 0.32, l, w * 0.26);
  on.fillStyle = tones[2]; on.fillRect(0, w * 0.2, l, w * 0.3);
  for (let x = w * (1.2 + 2 * hash(seed)), i = 0; x < l - 3; x += w * (4.2 + 1.8 * hash(seed + ++i * 1.9))) {
    on.fillStyle = INK; on.fillRect(x - w * 0.1, -w * 0.62, w * 0.34, w * 1.24);
    on.fillStyle = tones[1]; on.fillRect(x - w * 0.02, -w * 0.52, w * 0.14, w * 0.9);
    on.strokeStyle = 'rgba(120,80,20,0.35)'; on.lineWidth = 1; on.beginPath(); on.moveTo(x + w * 0.6, w * 0.02); on.lineTo(x + w * (1.4 + 1.6 * hash(seed + i * 4.1)), w * 0.02); on.stroke();
  }
  on.restore();
}
/** Rope wound around a crossing, with an end left hanging. */
export function lashing(on: Ctx, x: number, y: number, r: number, seed = 1) {
  inked(on, 1.8, (c) => {
    c.lineCap = 'round'; c.lineWidth = r * 0.3;
    c.strokeStyle = '#c99a5e'; c.beginPath(); c.moveTo(x + r * 0.4, y + r * 0.6); c.quadraticCurveTo(x + r * (0.9 + 0.5 * hash(seed)), y + r * 1.3, x + r * (0.5 + hash(seed + 2)), y + r * 2.1); c.stroke();
    for (const way of [-1, 1]) for (let i = -1; i <= 1; i++) { c.strokeStyle = way > 0 ? '#f0cd8c' : '#cf9f62'; c.beginPath(); c.moveTo(x - r + i * r * 0.36, y - way * r + i * way * r * 0.36); c.lineTo(x + r + i * r * 0.36, y + way * r + i * way * r * 0.36); c.stroke(); }
  });
}

/** The edge of a board that was sawn by hand, `w` by `h`; a surfboard with its nose to the right if `surf`. */
export function outline(c: Ctx, w: number, h: number, seed: number, surf = false, d = 0) {
  c.beginPath();
  if (surf) {
    c.moveTo(d + h * 0.12, h * 0.2 + d);
    c.bezierCurveTo(w * 0.12, d - 1, w * 0.3, d, w * 0.55, d); c.bezierCurveTo(w * 0.86, d, w - d, h * 0.1 + d, w - d, h * 0.5);
    c.bezierCurveTo(w - d, h * 0.9 - d, w * 0.86, h - d, w * 0.55, h - d); c.bezierCurveTo(w * 0.3, h - d, w * 0.12, h - d + 1, d + h * 0.12, h * 0.8 - d);
    c.quadraticCurveTo(d - h * 0.02, h * 0.5, d + h * 0.12, h * 0.2 + d);
    c.closePath();
    return;
  }
  const j = (i: number, k: number) => (hash(seed + i * 3.7) - 0.5) * k, cut = 5;
  c.moveTo(d + cut + j(1, 3), d + j(2, 3)); c.lineTo(w * 0.35, d + j(3, 3)); c.lineTo(w * 0.7, d + j(4, 3)); c.lineTo(w - d - cut + j(5, 4), d + j(6, 3));
  c.lineTo(w - d + j(7, 3), d + cut); c.lineTo(w - d + j(8, 5), h * 0.5); c.lineTo(w - d + j(9, 3), h - d - cut); c.lineTo(w - d - cut + j(10, 4), h - d + j(11, 3));
  c.lineTo(w * 0.62, h - d + j(12, 3)); c.lineTo(w * 0.28, h - d + j(13, 3)); c.lineTo(d + cut + j(14, 4), h - d + j(15, 3)); c.lineTo(d + j(16, 3), h - d - cut); c.lineTo(d + j(17, 5), h * 0.5); c.lineTo(d + j(18, 3), d + cut);
  c.closePath();
}
export interface Wood { seed: number; surf?: boolean; rows?: number; bare?: boolean; stripes?: string[]; thick?: number }
/** A board with its corner at (0, 0): sawn, painted, and out in the sun for a few years. `bare` leaves the paint off. */
export function board(on: Ctx, w: number, h: number, color: string, { seed, surf = false, rows = 1, bare = false, stripes = [], thick = 6 }: Wood) {
  const shape = (c: Ctx, d = 0) => outline(c, w, h, seed, surf, d);
  on.save();
  on.lineJoin = 'round';
  on.fillStyle = 'rgba(18,10,40,0.3)'; on.save(); on.translate(5, thick + 7); shape(on); on.fill(); on.restore();
  inked(on, 3.2, (c) => { c.save(); c.translate(0, thick); c.fillStyle = darken(color, 0.5); shape(c); c.fill(); c.restore(); shape(c); c.fillStyle = color; c.fill(); });
  shape(on); on.clip();
  const row = h / rows, light = lighten(color, 0.26), dark = darken(color, 0.84);
  for (let r = 0; r < rows; r++) if (r % 2 && !surf) { on.fillStyle = `rgba(40,10,30,0.07)`; on.fillRect(0, r * row, w, row); }
  stripes.forEach((s, i) => { on.fillStyle = s; const x = w * 0.045 + i * w * 0.028; on.beginPath(); on.moveTo(x, 0); on.lineTo(x + w * 0.02, 0); on.lineTo(x + w * 0.02 + h * 0.1, h); on.lineTo(x + h * 0.1, h); on.fill(); });
  // The grain shows through the paint.
  on.lineCap = 'round';
  for (let i = 0; i < (w * h) / 900; i++) {
    const x = hash(seed + i * 1.3) * w, y = hash(seed + i * 2.9) * h, l = 14 + 70 * hash(seed + i * 4.7);
    on.strokeStyle = i % 3 ? dark : light; on.globalAlpha = bare ? 0.6 : 0.34; on.lineWidth = 0.8 + 1.1 * hash(seed + i * 6.1);
    on.beginPath(); on.moveTo(x, y); on.quadraticCurveTo(x + l / 2, y + 3 * (hash(i + seed) - 0.5), x + l, y); on.stroke();
  }
  on.globalAlpha = 1;
  if (bare) for (let i = 0; i < w / 130; i++) { const x = 30 + hash(seed + i * 8.3) * (w - 60), y = 8 + hash(seed + i * 9.1) * (h - 16); on.strokeStyle = dark; on.lineWidth = 1.4; for (const k of [3, 6]) { on.beginPath(); on.ellipse(x, y, k * 1.7, k * 0.7, 0, 0, TAU); on.stroke(); } }
  // One flat edge of light, one of shade.
  on.lineWidth = 6; on.strokeStyle = 'rgba(255,255,255,0.42)'; on.save(); on.translate(0, 2.2); shape(on); on.beginPath(); on.moveTo(h * 0.2, 1); on.lineTo(w - (surf ? h * 0.8 : 6), 1); on.stroke(); on.restore();
  on.fillStyle = 'rgba(40,0,40,0.13)'; on.fillRect(0, h * 0.86, w, h);
  for (let r = 1; r < rows; r++) { on.fillStyle = bare ? darken(color, 0.55) : INK; on.globalAlpha = bare ? 0.5 : 0.75; on.fillRect(0, r * row - 1.2, w, bare ? 1.8 : 2.4); on.globalAlpha = 1; on.fillStyle = 'rgba(255,255,255,0.3)'; on.fillRect(0, r * row + 1.4, w, 1.6); }
  // Where hands, sand and salt have been at it, the wood comes out.
  if (!bare && !surf) for (let i = 0; i < 1 + (w * h) / 2600; i++) {
    const end = hash(seed + i * 7.7), top = hash(seed + i * 3.9) < 0.5, x = end < 0.3 ? 0 : end < 0.6 ? w : hash(seed + i * 5.9) * w, y = end < 0.6 ? hash(seed + i * 2.1) * h : top ? 0 : h, a = 5 + 15 * hash(seed + i * 11.3), b = 3 + 4 * hash(seed + i * 13.1), flat = end >= 0.6;
    on.fillStyle = '#d9a05c'; on.beginPath();
    for (let k = 0; k < 9; k++) { const q = (k / 9) * TAU, r = 0.7 + 0.5 * hash(seed + i * 17 + k); on.lineTo(x + Math.cos(q) * (flat ? a : b) * r, y + Math.sin(q) * (flat ? b : a) * r); }
    on.closePath(); on.fill(); on.strokeStyle = darken(color, 0.62); on.lineWidth = 1.2; on.stroke();
  }
  if (surf) { // wax, and the line of wood down the middle
    on.strokeStyle = darken(color, 0.7); on.globalAlpha = 0.6; on.lineWidth = 1.6; on.beginPath(); on.moveTo(0, h / 2); on.lineTo(w, h / 2); on.stroke(); on.globalAlpha = 1;
    on.fillStyle = 'rgba(255,255,255,0.3)'; on.beginPath(); on.moveTo(w * 0.72, h * 0.1); on.quadraticCurveTo(w * 0.88, h * 0.14, w * 0.94, h * 0.36); on.quadraticCurveTo(w * 0.86, h * 0.22, w * 0.72, h * 0.18); on.fill();
  }
  on.restore();
}
export function nail(on: Ctx, x: number, y: number) {
  on.fillStyle = INK; dot(on, x, y, 3.4); on.fillStyle = '#c9ccd8'; dot(on, x - 0.4, y - 0.4, 2); on.fillStyle = '#ffffff'; dot(on, x - 0.9, y - 1, 0.7);
}
/** A line laid on with a wide brush: ink around it, a shadow under it. `inside` is what gets filled before the line itself. */
export function brush(on: Ctx, color: string, path: (c: Ctx) => void, width = 3.4, ink = 2.1, inside?: readonly [color: string, path: (c: Ctx) => void]) {
  on.lineCap = on.lineJoin = 'round';
  for (const [stroke, w, dy] of [[INK, width + ink * 2, ink * 0.7], [INK, width + ink * 2, 0], [color, width, 0]] as const) {
    if (stroke === color && inside) { on.fillStyle = inside[0]; on.beginPath(); inside[1](on); on.fill(); }
    on.save(); on.translate(0, dy); on.strokeStyle = stroke; on.lineWidth = w; on.beginPath(); path(on); on.stroke(); on.restore();
  }
}
