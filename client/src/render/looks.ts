// The first six up close, in what they are made of and what they wear: the same as on the stage (outfits.ts), only near enough to see the seams.
// Heads are drawn around (0, 0) at radius `r`; bodies in the portrait's own space, with the pit of the throat at (322, 392).
import * as body from './bust';
import { DEEP, mass, skullPath, trunk, type Face, type Paint } from './bust';
import { glow, halo } from './downpour';
import { burn } from './fire';
import { blob, ink, type Pt } from './kj';
import { darken, hash, rgbOf, TAU, type Ctx } from './paint';

/** `on` is off while only the outline of somebody is wanted: what shines has none. `out`: they are beaten, and nothing in them burns. */
export const lamp = { on: true, out: false, arms: true };
const arm: typeof body.arm = (...a) => { if (lamp.arms) body.arm(...a); }, palm: typeof body.palm = (...a) => { if (lamp.arms) body.palm(...a); }, knuckles: typeof body.knuckles = (...a) => { if (lamp.arms) body.knuckles(...a); };
const shine = (c: Ctx, img: () => HTMLCanvasElement, x: number, y: number, r: number, a: number) => { if (lamp.on && !lamp.out) glow(c, img, x, y, r, a); };
const HEAT = halo('255,120,30'), DUSK = halo('168,96,255'), WIRE = halo('80,200,255'), NEBULA = halo('255,96,190'), DEEPER = halo('96,60,255'), LEAF = halo('94,255,160');

const lighter = (color: string, k: number) => `rgb(${rgbOf(color).map((v) => Math.round(v + (255 - v) * k)).join(',')})`;
/** Cloth, leather or metal in some color. */
const stuff = (color: string, rim = lighter(color, 0.6)): Paint => ({ color, shade: darken(color, 0.3), light: lighter(color, 0.42), rim });
const between = (a: string, b: string, k: number) => { const [p, q] = [rgbOf(a), rgbOf(b)]; return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join(',')})`; };

// ---------- tools ----------

const sharp = (pts: Pt[]) => { const p = new Path2D(); for (const q of pts) p.lineTo(...q); p.closePath(); return p; };
/** Something cut from one piece, lit from the front and above. */
function plate(c: Ctx, k: Paint, pts: Pt[], o: { soft?: number; line?: number; rim?: number } = {}) {
  const X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]);
  mass(c, o.soft ? blob(pts, o.soft) : sharp(pts), k, [Math.min(...X), Math.max(...Y), Math.max(...X), Math.min(...Y)], o.line ?? 3.4, o.rim ?? 4);
}
/** A block of stone: every edge has a face of its own, and one looks at you. */
export function hewn(c: Ctx, k: Paint, pts: Pt[], seed = 0, line = 4) {
  const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n, wide = Math.max(...pts.map((p) => Math.abs(p[0] - mx)));
  const m: Pt = [mx - wide * 0.1, my + wide * 0.08], inner = pts.map(([x, y], i): Pt => { const q = 0.52 + 0.14 * hash(seed + i * 3); return [m[0] + (x - m[0]) * q, m[1] + (y - m[1]) * q]; });
  const tone = (l: number) => (l < 0.5 ? between(k.shade, k.color, Math.max(0, l) * 2) : between(k.color, k.light, Math.min(1, l * 2 - 1)));
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = DEEP; c.lineWidth = line * 2; c.stroke(sharp(pts));
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
    if (nx * (a[0] - mx) + ny * (a[1] - my) < 0) { nx = -nx; ny = -ny; }
    const col = tone(0.44 + 0.3 * nx - 0.42 * ny + (hash(seed + i) - 0.5) * 0.18), q = sharp([a, b, inner[(i + 1) % n], inner[i]]);
    c.fillStyle = c.strokeStyle = col; c.lineWidth = 1; c.fill(q); c.stroke(q);
  }
  c.fillStyle = tone(0.56 + (hash(seed + 31) - 0.5) * 0.12); c.fill(sharp(inner));
  c.fillStyle = k.light; c.globalAlpha *= 0.7;
  for (let i = 0; i < n; i++) { const a = inner[i], b = inner[(i + 1) % n]; if ((a[1] + b[1]) / 2 < m[1] && (a[0] + b[0]) / 2 > m[0] - wide * 0.3) ink(c, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], line * 0.8, 0.5); }
  c.fillStyle = DEEP; c.globalAlpha *= 0.8;
  for (let i = 0; i < 3; i++) { const a = hash(seed + i * 5) * TAU, d = wide * (0.2 + 0.4 * hash(seed + i)); const x = m[0] + Math.cos(a) * d, y = m[1] + Math.sin(a) * d * 0.7; ink(c, [[x, y], [x + wide * 0.12, y + wide * 0.05], [x + wide * 0.2 * hash(seed + i + 2), y + wide * 0.18]], line * 0.6, 0.4); }
  c.restore();
}
/** Light through a crack. */
function fissure(c: Ctx, w: number, color: string, hot: string, ...pts: Pt[]) {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  for (const [col, k, a] of lamp.out ? ([[DEEP, 1, 0.8]] as const) : ([[color, 3.4, 0.22], [color, 1.5, 1], [hot, 0.6, 1]] as const)) { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); for (const p of pts) c.lineTo(...p); c.stroke(); }
  c.restore();
}
/** Wound around an arm from `a` to `b`, `w0` and `w1` wide there. */
function bind(c: Ctx, k: Paint, a: Pt, b: Pt, w0: number, w1: number, n: number, tilt = 0.18) {
  if (!lamp.arms) return;
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, step = l / n;
  for (let i = 0; i < n; i++) {
    const at = i * step, q = i / n, w = (w0 + (w1 - w0) * q) / 2, e = tilt * w * (0.6 + 0.8 * hash(i * 3 + n)), P = (t: number, u: number): Pt => [a[0] + ux * t - uy * u, a[1] + uy * t + ux * u];
    mass(c, sharp([P(at - e, -w), P(at + step * 1.12 - e, -w * 0.99), P(at + step * 1.12 + e, w * 0.99), P(at + e, w)]), k, [a[0] - uy * w * 1.4, a[1] + ux * w * 1.4, a[0] + uy * w * 1.2, a[1] - ux * w * 1.2], 1.8, 0);
  }
}
/** What the night sky is full of. */
function heavens(c: Ctx, box: [number, number, number, number], n: number, seed: number, big = 6) {
  for (let i = 0; i < n; i++) {
    const x = box[0] + hash(seed + i) * box[2], y = box[1] + hash(seed + i + 90) * box[3], r = 0.8 + big * hash(seed + i + 40) ** 5;
    c.fillStyle = i % 5 ? '#ffffff' : i % 2 ? '#ffc6ea' : '#c9d6ff'; c.globalAlpha = 0.5 + 0.5 * hash(i + 3);
    c.beginPath(); c.moveTo(x, y - r * 2.4); c.quadraticCurveTo(x, y, x + r * 2.4, y); c.quadraticCurveTo(x, y, x, y + r * 2.4); c.quadraticCurveTo(x, y, x - r * 2.4, y); c.quadraticCurveTo(x, y, x, y - r * 2.4); c.fill();
  }
  c.globalAlpha = 1;
}
/** A blade of hair from its root to its tip. */
function lock(c: Ctx, k: Paint, x: number, y: number, tx: number, ty: number, w: number, lift: number, line = 3) {
  const a = Math.atan2(ty - y, tx - x), nx = -Math.sin(a) * w * 0.5, ny = Math.cos(a) * w * 0.5, mx = x + (tx - x) * 0.55, my = y + (ty - y) * 0.55 - lift, p = new Path2D();
  p.moveTo(x + nx, y + ny); p.quadraticCurveTo(mx + nx * 0.9, my + ny * 0.9, tx, ty); p.quadraticCurveTo(mx - nx * 0.9, my - ny * 0.9, x - nx, y - ny); p.quadraticCurveTo(x - Math.cos(a) * w * 0.5, y - Math.sin(a) * w * 0.5, x + nx, y + ny); p.closePath();
  mass(c, p, k, [x + nx * 1.4, y + ny * 1.4 + w * 0.2, tx - nx * 1.4, ty - ny * 1.4], line, line);
  c.fillStyle = DEEP; ink(c, [[x + nx * 0.3, y + ny * 0.3], [mx + nx * 0.2, my + ny * 0.2], [tx * 0.9 + x * 0.1, ty * 0.9 + y * 0.1]], line * 0.8, 0.4);
}

// ---------- heads ----------

const HOT = ['#ff6a14', '#ffe9a6'] as const, VIOLET = ['#8a3df0', '#f0dcff'] as const, SPARK = ['#39b8ff', '#ffffff'] as const;
type Wear = (c: Ctx, r: number, k: Paint, mood: Face, front: boolean) => void;
export const HEADWEAR: Record<string, Wear> = {
  ace: (c, r, k, mood, front) => {
    const S = (...pts: Pt[]) => pts.map(([x, y]) => [x * r, y * r] as Pt), u = r / 100, band = stuff(k.rim), out = mood === 'out', coal = stuff(out ? '#4a4650' : '#33191a', '#ff7a2a');
    if (!front) {
      for (const [dy, l, w] of [[0.16, 1.5, 0.2], [-0.04, 1.9, 0.24]]) { // the ends of it burn, and never burn away
        const X = (q: number) => -0.86 - l * q, pts: Pt[] = S([X(0), -0.6 + dy], [X(0.3), -0.86 + dy], [X(0.6), -0.7 + dy], [X(0.86), -0.96 + dy], [X(1), -0.9 + dy], [X(0.92), -0.9 + dy + w * 0.9], [X(0.6), -0.7 + dy + w * 1.3], [X(0.3), -0.84 + dy + w * 1.1], [X(0), -0.6 + dy + w]);
        mass(c, blob(pts, 5), dy > 0 ? stuff(darken(k.rim, 0.6)) : band, [X(1) * r, 0, X(0) * r, -r], 3 * u, 4 * u);
        if (lamp.on && !out) { shine(c, HEAT, X(0.96) * r, (-0.86 + dy) * r, r * 0.8, 0.9); for (const [q, s, a] of [[0.84, 0.13, -2.2], [0.96, 0.19, -2.45], [1, 0.12, -2.9]]) burn(c, X(q) * r, (-0.8 + dy + w * 0.4) * r, s * r, a, 11 + q * 40 + dy * 90, 4.6); }
      }
      for (const [x, y, tx, ty, w] of [[-0.66, -0.7, -1.24, -1.36, 0.42], [-0.3, -0.86, -0.7, -1.74, 0.44], [0.06, -0.9, -0.08, -1.86, 0.42], [0.4, -0.86, 0.5, -1.7, 0.4], [0.66, -0.74, 1.02, -1.34, 0.32]]) lock(c, coal, x * r, y * r, tx * r, ty * r, w * r, 0, 3 * u);
      if (!out) for (const [x, y, tx, ty] of [[-0.9, -0.96, -1.24, -1.36], [-0.52, -1.3, -0.7, -1.74], [0, -1.36, -0.08, -1.86], [0.44, -1.3, 0.5, -1.7], [0.84, -1.06, 1.02, -1.34]]) fissure(c, 4 * u, ...HOT, ...S([x, y], [tx, ty])); // glowing at the tips
      return;
    }
    if (!out) {
      c.save(); c.clip(skullPath(r));
      shine(c, HEAT, -0.5 * r, 0.5 * r, r * 0.9, 0.5);
      fissure(c, 5 * u, ...HOT, ...S([-1, 0.02], [-0.66, 0.16], [-0.56, 0.4], [-0.22, 0.5], [-0.16, 0.74])); fissure(c, 3.4 * u, ...HOT, ...S([-0.56, 0.4], [-0.76, 0.56])); fissure(c, 3 * u, ...HOT, ...S([-0.22, 0.5], [0, 0.4]));
      fissure(c, 3.6 * u, ...HOT, ...S([0.98, 0.1], [0.84, 0.24], [0.88, 0.4])); fissure(c, 3 * u, ...HOT, ...S([0.32, -0.36], [0.26, -0.22], [0.34, -0.12]));
      if (mood !== 'calm') shine(c, HEAT, 0.42 * r, 0.64 * r, r * 0.5, 0.95); // it is hot in there
      c.restore();
    }
    mass(c, blob(S([-1.06, -0.66], [-0.5, -0.86], [0.2, -0.84], [0.88, -0.76], [0.98, -0.42], [0.5, -0.36], [0.2, -0.4], [-0.4, -0.44], [-1.08, -0.24]), 5), band, [-0.9 * r, 0, 0.8 * r, -0.8 * r], 3.6 * u, 4 * u);
    c.fillStyle = DEEP; ink(c, S([-0.96, -0.46], [-0.2, -0.62], [0.5, -0.6], [0.9, -0.54]), 4 * u, 0.4); ink(c, S([-0.9, -0.36], [-0.3, -0.52], [0.3, -0.5]), 3 * u, 0.4);
    hewn(c, coal, S([-1.18, -0.68], [-0.96, -0.78], [-0.82, -0.5], [-0.94, -0.24], [-1.16, -0.32]), 3, 2.6 * u); // the knot
  },
  brick: (c, r, k, mood, front) => {
    if (!front) return;
    const S = (...pts: Pt[]) => pts.map(([x, y]) => [x * r, y * r] as Pt), u = r / 100, out = mood === 'out', steel = stuff(out ? '#4c4a52' : '#46525f', '#9fb4c8'), dyed = stuff(k.rim);
    // A face like a rock face: it broke along these lines.
    for (const [i, p] of [[[0.02, 0.5], [0.3, 0.44], [0.86, 0.46], [0.94, 0.72], [0.66, 1.1], [0.1, 1.12], [-0.16, 0.86]], [[-0.42, 0.34], [0.02, 0.5], [-0.16, 0.86], [0.1, 1.12], [-0.3, 1], [-0.7, 0.62]], [[0.42, 0.16], [0.62, 0.1], [0.66, 0.36], [0.44, 0.42], [0.3, 0.34]], [[0.74, 0.14], [0.98, 0.1], [0.92, 0.44], [0.72, 0.42]]].entries()) hewn(c, k, S(...(p as Pt[])), i * 7 + 2, 2.6 * u);
    c.fillStyle = DEEP; ink(c, mood === 'calm' || mood === 'out' ? S([0.12, 0.74], [0.44, 0.7], [0.82, 0.73]) : S([0.1, 0.76], [0.44, 0.68], [0.84, 0.7]), 8 * u, 0.4);
    if (mood === 'roar' || mood === 'hurt') { const m = sharp(S([0.14, 0.64], [0.82, 0.6], [0.76, 0.86], [0.2, 0.9])); c.fillStyle = '#1a0630'; c.fill(m); shine(c, DUSK, 0.48 * r, 0.76 * r, r * 0.5, 1); for (let i = 0; i < 5; i++) hewn(c, k, S([0.18 + i * 0.13, 0.62], [0.29 + i * 0.13, 0.62], [0.26 + i * 0.13, 0.72 + 0.03 * hash(i)]), i, 1.4 * u); }
    if (!out) { shine(c, DUSK, 0, 0.5 * r, r * 0.8, 0.7); fissure(c, 5 * u, ...VIOLET, ...S([-0.06, 0.14], [0.06, 0.3], [-0.04, 0.5], [-0.14, 0.86], [0, 1.08])); fissure(c, 3.4 * u, ...VIOLET, ...S([0.68, 0.12], [0.68, 0.4], [0.62, 0.5])); fissure(c, 3 * u, ...VIOLET, ...S([-0.04, 0.5], [0.3, 0.44])); }
    hewn(c, steel, S([-1.2, 0.04], [-1.24, -0.62], [-0.84, -1.26], [-0.1, -1.5], [0.58, -1.32], [1.02, -0.78], [1.04, -0.4], [0.4, -0.46], [-0.24, -0.5], [-0.5, -0.4]), 11, 4 * u);
    c.fillStyle = '#c9dcec'; ink(c, S([-0.5, -1.22], [0.02, -1.34], [0.56, -1.14], [0.84, -0.86]), 9 * u, 0.4);
    hewn(c, steel, S([-1.16, -0.1], [-0.56, -0.42], [-0.34, -0.1], [-0.38, 0.4], [-0.14, 0.7], [-0.3, 1.02], [-0.76, 0.74], [-1, 0.3]), 17, 4 * u); // the cheek guard
    hewn(c, dyed, S([-0.24, -1.42], [-0.44, -1.98], [0.04, -2.3], [0.34, -1.86], [0.24, -1.4]), 23, 4 * u);
    mass(c, blob(S([-1.28, -0.28], [-0.6, -0.68], [0.3, -0.7], [1.12, -0.64], [1.18, -0.32], [0.4, -0.34], [-0.4, -0.32], [-1.22, 0.04]), 5), dyed, [-r, 0.1 * r, 0.8 * r, -0.8 * r], 4 * u, 4 * u);
    for (const x of [-0.94, -0.5, -0.06, 0.38, 0.82]) { const y = -0.51 + (x < -0.6 ? 0.18 : x < -0.4 ? 0.04 : 0); c.fillStyle = DEEP; c.beginPath(); c.arc(x * r, y * r, 8 * u, 0, TAU); c.fill(); c.fillStyle = '#e8d6a6'; c.beginPath(); c.arc((x + 0.012) * r, (y - 0.012) * r, 5.4 * u, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc((x + 0.03) * r, (y - 0.03) * r, 2 * u, 0, TAU); c.fill(); }
    c.fillStyle = DEEP; for (let i = 0; i < 8; i++) { const x = -0.8 + hash(i) * 1.4, y = -1.12 + hash(i + 9) * 0.4; ink(c, S([x, y], [x + 0.1, y + 0.05], [x + 0.2 * hash(i + 4), y + 0.16]), 3.6 * u, 0.4); }
  },
  zip: (c, r, k, mood, front) => {
    const S = (...pts: Pt[]) => pts.map(([x, y]) => [x * r, y * r] as Pt), u = r / 100, out = mood === 'out', hair = stuff(out ? '#8b8894' : '#cfe3e6', '#ffffff'), cloth = stuff(k.rim), white: Paint = out ? hair : { color: '#cfe3e6', shade: '#4f7480', light: '#ffffff', rim: '#ffffff' };
    if (!front) { for (const [x, y, tx, ty, w, l] of [[-0.6, -0.36, -2.3, -0.28, 0.46, 0.2], [-0.5, -0.66, -2.5, -0.86, 0.5, 0.18], [-0.3, -0.86, -2.2, -1.4, 0.5, 0.14], [0, -0.96, -1.6, -1.78, 0.46, 0.1]]) lock(c, { ...white, color: darken('#cfe3e6', out ? 0.5 : 0.72), light: white.color }, x * r, y * r, tx * r, ty * r, w * r, l * r, 3 * u); return; }
    mass(c, blob(S([-1.06, 0.06], [-0.4, 0.2], [0.3, 0.14], [0.76, 0.02], [1.04, 0.06], [1, 0.5], [0.74, 0.96], [0.4, 1.18], [-0.1, 1.16], [-0.66, 0.86], [-1.08, 0.5]), 5), cloth, [-r, r, 0.9 * r, 0], 4 * u, 5 * u); // up over his nose
    c.fillStyle = DEEP; for (const [a, b, d, w] of [[0.34, 0.42, 0.26, 5], [0.56, 0.7, 0.5, 6], [0.8, 0.96, 0.78, 5]]) ink(c, S([-0.96, a], [0.06, b], [0.94, d]), w * u, 0.4);
    c.fillStyle = cloth.light; ink(c, S([0.2, 0.24], [0.6, 0.16], [0.92, 0.18]), 5 * u, 0.4); ink(c, S([0.24, 0.52], [0.62, 0.46], [0.9, 0.38]), 4 * u, 0.4);
    for (const [x, y, tx, ty, w, l] of [[-0.62, -0.5, -1.7, -0.6, 0.42, 0.12], [-0.4, -0.72, -1.64, -1.14, 0.44, 0.12], [-0.1, -0.86, -1.26, -1.5, 0.44, 0.1], [0.24, -0.9, -0.66, -1.7, 0.42, 0.06], [0.52, -0.82, -0.06, -1.6, 0.36, 0]]) lock(c, white, x * r, y * r, tx * r, ty * r, w * r, l * r, 3 * u);
    for (const [x, y, tx, ty, w] of [[0.3, -0.9, 0.98, -0.3, 0.3], [0.06, -0.9, 0.44, -0.2, 0.26], [-0.3, -0.84, -0.12, -0.24, 0.24]]) lock(c, white, x * r, y * r, tx * r, ty * r, w * r, 0.16 * r, 2.6 * u); // into his face
  },
  volt: (c, r, k, mood, front) => {
    const S = (...pts: Pt[]) => pts.map(([x, y]) => [x * r, y * r] as Pt), u = r / 100, out = mood === 'out', iron = stuff(out ? '#5a5862' : '#66727e', '#dff6ff'), pale: Paint = out ? stuff('#807d8c') : { color: '#b9def2', shade: '#2f5d86', light: '#ffffff', rim: '#7fe4ff' };
    if (!front) {
      const T = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1.02 + i * 0.066), l = [1.9, 1.5, 2.3, 1.6, 2.1, 1.7, 2.4, 1.6, 2.2, 1.6, 2, 1.5, 1.7][i]; return [Math.cos(a), Math.sin(a), l] as const; }); // it stood up that day and never lay down again
      for (const [x, y, l] of T) lock(c, pale, x * 0.8 * r, y * 0.78 * r, x * l * r * 0.92, y * l * r * 0.88, 0.36 * r, 0, 3 * u);
      return;
    }
    if (!out) shine(c, WIRE, -0.46 * r, -1.96 * r, r * 1.1, 1);
    hewn(c, iron, S([-0.42, -0.86], [-0.54, -1.42], [-0.7, -1.46], [-0.68, -1.6], [-0.56, -1.62], [-0.52, -2.3], [-0.4, -1.62], [-0.26, -1.6], [-0.24, -1.44], [-0.38, -1.42], [-0.16, -0.84]), 5, 3.4 * u); // the spike that did it
    c.save(); c.clip(skullPath(r)); // where it went in, it is still under the skin
    if (!out) shine(c, WIRE, -0.3 * r, -0.5 * r, r * 1.1, 0.6);
    const grow = (x: number, y: number, a: number, l: number, n: number, seed: number) => { if (!n) return; const [tx, ty] = [x + Math.cos(a) * l, y + Math.sin(a) * l]; fissure(c, n * 1.15 * u, ...SPARK, ...S([x, y], [tx, ty])); grow(tx, ty, a - 0.3 - hash(seed) * 0.4, l * 0.76, n - 1, seed + 1); if (n < 5) grow(tx, ty, a + 0.3 + hash(seed + 5) * 0.4, l * 0.72, n - 1, seed + 2); };
    if (out) c.globalAlpha = 0.25; grow(-0.3, -1.06, 1.72, 0.36, 5, 2); grow(-0.3, -1.06, 0.7, 0.28, 3, 8);
    c.restore();
    hewn(c, iron, S([-0.56, -1], [-0.1, -1.06], [-0.04, -0.86], [-0.3, -0.76], [-0.56, -0.8]), 9, 3 * u);
    if (lamp.on && !out) for (const [a, l] of [[-1.2, 0.8], [-2.7, 0.9], [0.1, 0.7]]) { const [x, y] = [-0.5, -2.28], [ca, sa] = [Math.cos(a), Math.sin(a)]; fissure(c, 3.4 * u, ...SPARK, ...S([x, y], [x + ca * l * 0.4 - sa * 0.12, y + sa * l * 0.4 + ca * 0.12], [x + ca * l * 0.66 + sa * 0.08, y + sa * l * 0.66 - ca * 0.08], [x + ca * l, y + sa * l])); }
  },
  comet: (c, r, k, mood, front) => {
    const S = (...pts: Pt[]) => pts.map(([x, y]) => [x * r, y * r] as Pt), u = r / 100, out = mood === 'out', hair = { ...stuff(k.rim), rim: out ? k.rim : '#ffe6a6' };
    if (!front) {
      if (lamp.on && !out) { shine(c, NEBULA, -1.1 * r, -0.9 * r, r * 2.6, 0.9); for (const [x, y, a, s, l] of [[-0.9, -0.1, 2.96, 0.36, 5], [-0.9, -0.7, 3.4, 0.46, 5.6], [-0.4, -1.1, 3.95, 0.42, 4.8]]) burn(c, x * r, y * r, s * r, a, 13 + x * 60 + y * 20, l, ['#d4349a', '#ff9a6a', '#fff0c8']); }
      for (const [x, y, tx, ty, w] of [[-0.62, 0, -1.9, 0.34, 0.5], [-0.68, -0.3, -2.5, -0.34, 0.6], [-0.6, -0.6, -2.4, -1.24, 0.66], [-0.4, -0.8, -1.76, -2.06, 0.64], [-0.06, -0.9, -0.86, -2.5, 0.6], [0.26, -0.9, 0.16, -2.36, 0.5]]) lock(c, { ...hair, color: darken(k.rim, 0.62), light: hair.color }, x * r, y * r, tx * r, ty * r, w * r, 0.14 * r, 3.4 * u);
      return;
    }
    if (!out) { c.save(); c.clip(skullPath(r)); shine(c, NEBULA, -0.5 * r, 0.6 * r, r * 1.1, 0.9); shine(c, DEEPER, 0.7 * r, -0.5 * r, r, 0.8); heavens(c, [-r, -0.3 * r, 1.9 * r, 1.4 * r], 26, 5, 4.4 * u); c.restore(); }
    for (const [x, y, tx, ty, w] of [[-0.66, -0.36, -1.76, -0.56, 0.46], [-0.54, -0.62, -1.66, -1.3, 0.5], [-0.26, -0.82, -1.1, -1.9, 0.5], [0.08, -0.9, -0.34, -1.96, 0.46], [0.4, -0.86, 0.5, -1.8, 0.4], [0.64, -0.74, 1.12, -1.36, 0.32]]) lock(c, hair, x * r, y * r, tx * r, ty * r, w * r, 0.1 * r, 3.2 * u);
    lock(c, hair, 0.3 * r, -0.84 * r, 1.02 * r, -0.26 * r, 0.3 * r, 0.2 * r, 3 * u); lock(c, hair, 0, -0.9 * r, 0.3 * r, -0.3 * r, 0.26 * r, 0.1 * r, 3 * u);
  },
  twine: (c, r, k, mood, front) => {
    const S = (...pts: Pt[]) => pts.map(([x, y]) => [x * r, y * r] as Pt), u = r / 100, out = mood === 'out', felt = stuff(out ? '#3c3a44' : '#2b2536', '#8f82b8'), line = (w: number, ...pts: Pt[]) => { c.fillStyle = DEEP; ink(c, S(...pts), w * u, 0.4); };
    if (!front) return;
    c.save(); c.clip(skullPath(r)); // carved from one block, and the grain runs through all of it
    c.globalAlpha = 0.45; c.strokeStyle = k.shade; c.lineWidth = 2.2 * u;
    for (let i = 0; i < 9; i++) { c.beginPath(); for (let j = 0; j <= 12; j++) { const y = -1.1 + j * 0.19, x = -0.96 + i * 0.24 + 0.05 * Math.sin(j * 0.9 + i) - (Math.abs(y - 0.2) < 0.36 && i < 3 ? 0.07 : 0); c.lineTo(x * r, y * r); } c.stroke(); }
    c.beginPath(); c.ellipse(-0.56 * r, 0.24 * r, r * 0.09, r * 0.15, 0.1, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(-0.56 * r, 0.24 * r, r * 0.17, r * 0.27, 0.1, 0, TAU); c.stroke(); c.globalAlpha = 1;
    line(6, [-0.5, -0.5], [-0.66, -0.1], [-0.5, 0.1], [-0.72, 0.44]); line(4, [-0.5, 0.1], [-0.34, 0.24]); // it split once
    line(6, [0.12, 0.66], [0.08, 0.88], [0.16, 1.1]); line(6, [0.78, 0.5], [0.72, 0.76], [0.6, 1.04]); // the jaw can drop
    for (const [x, y, q] of [[0.72, 0.28, 0.13], [-0.14, 0.34, 0.15]]) { c.globalAlpha = 0.75; c.fillStyle = k.rim; c.beginPath(); c.arc(x * r, y * r, q * r, 0, TAU); c.fill(); c.globalAlpha = 1; } // somebody painted him cheeks
    c.restore();
    if (mood === 'roar' || mood === 'hurt') { c.fillStyle = '#0b1a10'; c.fill(blob(S([0.12, 0.62], [0.42, 0.7], [0.78, 0.5], [0.74, 0.86], [0.46, 1.02], [0.16, 0.92]), 5)); shine(c, LEAF, 0.45 * r, 0.8 * r, r * 0.5, 1); }
    line(9, [-0.34, 0.3], [0.1, 0.66], [0.48, 0.68], [0.86, 0.36]);
    c.strokeStyle = out ? '#8f8c98' : '#5dff9d'; c.lineWidth = 4.4 * u; c.lineCap = 'round';
    for (let i = 0; i < 10; i++) { const q = i / 9, x = -0.28 + q * 1.08, y = 0.36 + Math.sin(q * Math.PI) * 0.32 - (q > 0.8 ? 0.03 : 0); c.beginPath(); c.moveTo((x - 0.035) * r, (y - 0.13) * r); c.lineTo((x + 0.035) * r, (y + 0.13) * r); c.stroke(); }
    mass(c, blob(S([-0.94, -0.6], [-0.98, -1.2], [-1.24, -1.72], [-1.5, -2.36], [-1.12, -2.72], [-0.3, -2.74], [0.4, -2.52], [0.36, -1.94], [0.64, -1.4], [0.84, -0.72], [0, -0.6]), 5), felt, [-1.2 * r, -r, 0.6 * r, -2.3 * r], 4 * u, 6 * u);
    line(7, [-1.16, -1.7], [-0.4, -1.5], [0.5, -1.62]); line(5, [-1.1, -1.94], [-0.5, -1.7], [0.3, -1.84]); line(5, [-0.7, -2.6], [-0.62, -2.1], [-0.72, -1.76]);
    c.fillStyle = felt.light; ink(c, S([0.12, -2.44], [0.16, -2], [0.4, -1.5], [0.58, -1.12]), 9 * u, 0.4);
    mass(c, blob(S([-1, -0.74], [-0.98, -1.18], [0, -1.06], [0.74, -1.16], [0.86, -0.76], [0, -0.68]), 5), stuff(k.rim), [-r, -0.6 * r, 0.6 * r, -r], 3 * u, 0);
    hewn(c, stuff('#f0e2bc'), S([0.24, -1.16], [0.52, -1.18], [0.56, -0.82], [0.28, -0.78]), 4, 2.4 * u); c.fillStyle = '#7a1210'; ink(c, S([0.33, -1.06], [0.4, -0.96], [0.36, -0.88]), 6 * u, 0.4); ink(c, S([0.44, -1.08], [0.45, -0.98], [0.46, -0.88]), 6 * u, 0.4); // his price is still on it
    mass(c, blob(S([-1.66, -0.38], [-1.14, -0.8], [0, -0.76], [1.02, -0.8], [1.6, -0.62], [1.24, -0.4], [0.2, -0.46], [-0.7, -0.36]), 5), felt, [-1.3 * r, -0.4 * r, 0.9 * r, -0.8 * r], 4 * u, 5 * u);
  },
};

// ---------- stone ----------

/** Brick's fist: `r` pixels from its middle to about the knuckles, thrown along `ang`. */
export function stoneFist(c: Ctx, k: Paint, x: number, y: number, r: number, ang: number, flip = 1, seed = 70) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(r / 100, (r / 100) * flip);
  hewn(c, k, [[-74, -20], [-40, -84], [40, -92], [88, -50], [94, 34], [50, 88], [-40, 84], [-80, 40]], seed, 5);
  for (let i = 0; i < 4; i++) hewn(c, k, [[6 + i * 2, -84 + i * 42], [74, -88 + i * 43], [104 - Math.abs(i - 1.5) * 8, -66 + i * 42], [76, -48 + i * 42], [4 + i * 2, -46 + i * 42]], seed + 5 + i, 5);
  fissure(c, 5, ...VIOLET, [-60, 0], [-30, -20], [-6, 10], [-22, 60]);
  c.restore();
}
/** His open hand, reaching along `ang`. `curl` bends the fingers. */
export function stoneHand(c: Ctx, k: Paint, x: number, y: number, r: number, ang: number, curl = 0.2, flip = 1, seed = 40) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(r / 100, (r / 100) * flip);
  const digit = (px: number, py: number, a: number, l: number, w: number, bend: number, n: number) => {
    for (let i = 0; i < 3; i++) {
      const q = a + bend * (i + 0.4), len = l * [0.42, 0.34, 0.28][i], [ux, uy] = [Math.cos(q), Math.sin(q)], h = w * [0.56, 0.52, 0.44][i], P = (t: number, u: number): Pt => [px + ux * len * t - uy * u, py + uy * len * t + ux * u];
      hewn(c, k, [P(-0.06, -h * 0.8), P(0.2, -h), P(0.84, -h * 0.94), P(1.04, -h * 0.4), P(1.04, h * 0.5), P(0.8, h), P(0.16, h), P(-0.08, h * 0.7)], seed + n * 5 + i, 4.4);
      px += ux * len; py += uy * len;
    }
  };
  digit(-30, 62, 0.95, 116, 46, -0.36, 0);
  hewn(c, k, [[-96, -44], [-40, -76], [40, -78], [70, -50], [72, 40], [36, 78], [-44, 74], [-98, 40]], seed + 31, 5);
  fissure(c, 6, ...VIOLET, [-70, 8], [-26, -14], [4, 14], [44, 0]); fissure(c, 4, ...VIOLET, [4, 14], [-6, 50]);
  for (const [i, a] of [-0.3, -0.1, 0.1, 0.32].entries()) digit(62, -58 + i * 38, a, [126, 146, 138, 108][i], 38, curl, i + 1);
  c.restore();
}
/** An arm of his from `a` to `b`: blocks, and what holds them together. */
export function stoneLimb(c: Ctx, k: Paint, a: Pt, b: Pt, w0: number, w1: number, n = 3, seed = 3) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, [ux, uy] = [dx / l, dy / l], P = (t: number, u: number): Pt => [a[0] + dx * t - uy * u, a[1] + dy * t + ux * u];
  fissure(c, (w0 + w1) * 0.05, ...VIOLET, P(-0.05, 0), P(0.5, 0), P(1.02, 0));
  for (let i = 0; i < n; i++) { const [t0, t1] = [i / n + 0.012, (i + 1) / n - 0.012], w = (w0 + (w1 - w0) * ((i + 0.5) / n)) / 2, j = (q: number) => 0.82 + 0.3 * hash(seed + i * 9 + q), m = (t0 + t1) / 2; hewn(c, k, [P(t0, -w * j(0) * 0.8), P(m, -w * j(1) * 1.06), P(t1, -w * j(2) * 0.84), P(t1 + 0.02, 0), P(t1, w * j(3) * 0.84), P(m, w * j(4) * 1.06), P(t0, w * j(5) * 0.8), P(t0 - 0.02, 0)], seed + i * 7, Math.max(2, w * 0.05)); }
}

// ---------- everything below the head ----------

type Build = (c: Ctx, k: Paint, front: boolean) => void;
export const BUILDS: Record<string, Build> = {
  ace: (c, k, front) => { // guard up, and he has been hit before
    const tape = stuff('#d9ccb2', '#fff4dc'), old = stuff('#8d8068');
    if (!front) {
      arm(c, k, [140, 440], [104, 604], [204, 500], 120, -1); bind(c, old, [128, 574], [206, 494], 88, 62, 6); knuckles(c, k, 214, 436, 64, -1.1); bind(c, old, [190, 488], [204, 456], 92, 116, 2, 0.05);
      trunk(c, k, 0.98);
      shine(c, HEAT, 322, 520, 260, 0.75);
      const F = (w: number, ...p: Pt[]) => fissure(c, w, ...HOT, ...p);
      F(8, [322, 396], [334, 440], [308, 478], [330, 526], [310, 570], [326, 640]); F(5.4, [308, 478], [256, 470], [220, 496], [186, 484]); F(5.4, [330, 526], [392, 520], [424, 548], [474, 536]); F(4.4, [334, 440], [386, 446], [414, 424]); F(4, [256, 470], [246, 430]); F(4, [310, 570], [262, 596], [240, 588]); F(4, [392, 520], [404, 490]); F(4, [300, 300], [312, 340], [300, 366]);
      return;
    }
    arm(c, k, [506, 446], [566, 622], [524, 500], 136);
    fissure(c, 5.4, ...HOT, [492, 420], [530, 470], [512, 510], [548, 566]); fissure(c, 4, ...HOT, [530, 470], [560, 486]);
    bind(c, tape, [560, 590], [522, 486], 104, 70, 7);
    knuckles(c, k, 512, 424, 82, -1.25);
    bind(c, tape, [489, 494], [505, 446], 118, 150, 3, 0.05);
    shine(c, HEAT, 514, 380, 150, 0.7);
  },
  brick: (c, k, front) => { // shoulders like a wall, because they are one
    const block = (seed: number, ...pts: Pt[]) => hewn(c, k, pts, seed, 5), V = (w: number, ...p: Pt[]) => fissure(c, w, ...VIOLET, ...p);
    const fist = (x: number, y: number, s: number, way: number, seed: number) => {
      const P = (px: number, py: number): Pt => [x + px * s * way, y + py * s];
      block(seed, P(-74, -20), P(-40, -84), P(40, -92), P(88, -50), P(94, 34), P(50, 88), P(-40, 84), P(-80, 40));
      for (let i = 0; i < 4; i++) block(seed + 5 + i, P(6 + i * 2, -84 + i * 42), P(74, -88 + i * 43), P(104 - Math.abs(i - 1.5) * 8, -66 + i * 42), P(76, -48 + i * 42), P(4 + i * 2, -46 + i * 42));
      V(5, P(-60, 0), P(-30, -20), P(-6, 10), P(-22, 60));
    };
    if (!front) {
      trunk(c, { ...k, color: k.shade, light: k.color }, 1.24);
      shine(c, DUSK, 322, 500, 330, 1);
      V(12, [322, 396], [318, 470], [330, 540], [322, 660]); V(10, [130, 500], [230, 566], [330, 540], [430, 570], [540, 500]); V(8, [230, 566], [220, 660]); V(8, [430, 570], [440, 660]);
      block(3, [312, 408], [304, 520], [226, 552], [130, 500], [104, 430], [190, 396]); block(9, [334, 408], [420, 392], [530, 430], [520, 502], [430, 554], [340, 524]);
      block(15, [310, 552], [306, 650], [230, 690], [150, 640], [150, 526], [222, 570]); block(21, [342, 556], [430, 574], [510, 526], [512, 640], [430, 690], [340, 650]);
      block(27, [252, 300], [306, 360], [312, 396], [200, 392], [226, 330]); block(33, [396, 300], [350, 360], [336, 396], [452, 390], [430, 330]);
      return;
    }
    for (const [way, x, seed] of [[-1, 90, 40], [1, 560, 60]]) {
      const P = (px: number, py: number): Pt => [x + px * way, py];
      block(seed + 3, P(-50, 470), P(40, 450), P(96, 520), P(98, 640), P(20, 690), P(-40, 600)); V(7, P(-30, 520), P(30, 560), P(40, 640));
      block(seed, P(-92, 430), P(-60, 372), P(10, 346), P(84, 380), P(110, 450), P(70, 520), P(-20, 530), P(-80, 490)); block(seed + 1, P(-16, 338), P(30, 300), P(70, 330), P(66, 384), P(10, 380));
    }
    const P = (px: number, py: number): Pt => [px, py]; // one of them raised
    block(90, P(500, 560), P(548, 640), P(650, 640), P(664, 540), P(630, 440), P(548, 420), P(506, 470)); block(93, P(522, 470), P(528, 404), P(580, 380), P(636, 410), P(642, 470), P(586, 500));
    V(7, P(540, 600), P(580, 560), P(566, 510), P(610, 460)); V(5, P(580, 560), P(640, 540));
    shine(c, DUSK, 590, 330, 170, 1);
    c.save(); c.translate(578, 332); c.rotate(-Math.PI / 2 + 0.06); c.scale(1, -1); c.translate(-578, -332); fist(578, 332, 0.88, 1, 70); c.restore();
  },
  zip: (c, k, front) => { // low, one hand already behind him
    const wrap = stuff('#dfe6ec', '#ffffff'), dull = stuff('#8b96a4'), cloth = stuff(k.rim), dim = stuff(darken(k.rim, 0.62)), T = (w: number, ...p: Pt[]) => fissure(c, w, '#1f9c88', '#7dffe2', ...p);
    if (!front) {
      for (const [p, y, d, w] of [[dim, 372, 34, 62], [cloth, 330, 0, 76]] as [Paint, number, number, number][]) mass(c, blob([[320, y - w * 0.4], [220, y + 6 + d - w * 0.6], [130, y - 54 + d - w * 0.6], [30, y - 20 + d - w * 0.7], [-60, y - 90 + d - w * 0.5], [-130, y - 70 + d], [-60, y - 60 + d + w * 0.5], [30, y + 14 + d + w * 0.4], [130, y - 14 + d + w * 0.5], [220, y + 40 + d + w * 0.5], [320, y + w * 0.6]], 5), p, [-60, y + 60, 200, y - 80], 4, 6);
      c.fillStyle = DEEP; ink(c, [[300, 340], [200, 356], [110, 302], [10, 340], [-90, 270]], 7, 0.4);
      arm(c, k, [170, 440], [70, 500], [66, 380], 88, -1); bind(c, dull, [70, 480], [66, 372], 66, 46, 7); palm(c, dull, 64, 330, 40, -1.7, -0.2);
      trunk(c, k, 0.82);
      T(4.4, [236, 402], [262, 470], [236, 540], [262, 640]); T(4.4, [412, 402], [388, 470], [410, 540], [386, 640]); T(3.4, [262, 470], [322, 500], [388, 470]);
      return;
    }
    arm(c, k, [466, 446], [520, 590], [526, 460], 94); T(4, [470, 430], [500, 500], [512, 570]);
    bind(c, wrap, [520, 578], [526, 448], 74, 50, 8);
    palm(c, wrap, 530, 404, 44, -1.4, 0.2);
    mass(c, blob([[214, 330], [262, 296], [330, 330], [410, 292], [446, 320], [452, 380], [410, 430], [312, 446], [228, 416]], 5), cloth, [230, 440, 430, 290], 4, 6); // it goes around his neck twice
    c.fillStyle = DEEP; ink(c, [[226, 366], [320, 390], [440, 340]], 8, 0.4); ink(c, [[250, 414], [330, 424], [412, 396]], 6, 0.4);
  },
  volt: (c, k, front) => { // a storm in one hand
    const copper = stuff('#c57a3a', '#ffd9a0'), leather = stuff('#3a2a22'), E = (w: number, ...p: Pt[]) => fissure(c, w, ...SPARK, ...p), rag = stuff(k.rim);
    const coil = (a: Pt, b: Pt, w0: number, w1: number) => { bind(c, leather, a, b, w0, w1, 1, 0.06); bind(c, copper, [a[0] + (b[0] - a[0]) * 0.1, a[1] + (b[1] - a[1]) * 0.1], [a[0] + (b[0] - a[0]) * 0.86, a[1] + (b[1] - a[1]) * 0.86], w0 * 1.1, w1 * 1.14, 7, 0.1); };
    if (!front) {
      arm(c, k, [156, 440], [60, 560], [120, 690], 108, -1); coil([70, 590], [112, 672], 86, 74);
      trunk(c, k, 0.92);
      shine(c, WIRE, 330, 480, 260, 0.9);
      E(9, [306, 330], [318, 392], [300, 430], [328, 476], [312, 520], [334, 580], [320, 650]); E(6, [300, 430], [250, 440], [226, 420], [180, 446]); E(6, [328, 476], [380, 468], [400, 500], [448, 484], [480, 506]); E(5, [312, 520], [262, 530], [240, 566], [206, 562]); E(4.4, [380, 468], [396, 430], [436, 424]); E(4.4, [250, 440], [236, 480], [204, 492]); E(4.4, [334, 580], [386, 590], [410, 624]); E(3.4, [400, 500], [404, 540]); E(3.4, [240, 566], [252, 604]);
      mass(c, blob([[120, 414], [190, 384], [252, 380], [240, 420], [170, 470], [120, 520], [100, 470]], 5), rag, [100, 520, 240, 390], 4, 5); mass(c, blob([[400, 378], [470, 384], [536, 414], [540, 480], [500, 470], [440, 424]], 5), rag, [400, 480, 530, 380], 4, 5); // what is left of a shirt
      return;
    }
    arm(c, k, [494, 446], [560, 606], [566, 470], 118);
    E(5, [500, 430], [520, 480], [506, 520], [540, 576]);
    coil([562, 588], [566, 482], 92, 70);
    palm(c, k, 566, 400, 54, -1.55, 0.34);
  },
  comet: (c, k, front) => { // everything he has, pulled in at his sides
    const gold = stuff('#e9b24a', '#fff3c4'), old = stuff('#a8743a'), night = (box: [number, number, number, number], n: number, seed: number) => heavens(c, box, n, seed, 7), dyed = stuff(k.rim);
    const bracer = (p: Paint, a: Pt, b: Pt, w0: number, w1: number) => { bind(c, p, a, b, w0, w1, 1, 0.04); const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; bind(c, dyed, [m[0] - (b[0] - a[0]) * 0.1, m[1] - (b[1] - a[1]) * 0.1], [m[0] + (b[0] - a[0]) * 0.1, m[1] + (b[1] - a[1]) * 0.1], (w0 + w1) * 0.54, (w0 + w1) * 0.53, 1, 0.02); };
    if (!front) {
      arm(c, k, [110, 444], [20, 590], [110, 664], 150, -1); bracer(old, [34, 610], [104, 660], 116, 88); knuckles(c, k, 150, 650, 62, -0.2);
      trunk(c, k, 1.14);
      shine(c, NEBULA, 270, 520, 230, 1); shine(c, DEEPER, 420, 470, 230, 1); shine(c, NEBULA, 440, 640, 160, 0.8);
      night([110, 400, 430, 260], 90, 3);
      if (lamp.on) { c.strokeStyle = 'rgba(255,240,200,0.75)'; c.lineWidth = 2.4; const s: Pt[] = [[190, 440], [246, 470], [300, 448], [322, 506], [392, 520], [446, 468], [492, 486]]; c.beginPath(); for (const p of s) c.lineTo(...p); c.stroke(); for (const [x, y] of s) { shine(c, NEBULA, x, y, 34, 1); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); } } // a constellation of his own
      plate(c, gold, [[84, 470], [92, 398], [150, 366], [210, 384], [190, 430], [120, 480]], { soft: 5 }); plate(c, gold, [[70, 420], [30, 340], [120, 384]]);
      plate(c, gold, [[566, 470], [560, 398], [500, 366], [440, 384], [462, 430], [530, 480]], { soft: 5 }); plate(c, gold, [[580, 420], [628, 340], [534, 384]]);
      return;
    }
    arm(c, k, [538, 448], [640, 520], [596, 356], 150); shine(c, NEBULA, 600, 480, 110, 0.8); night([560, 430, 90, 90], 12, 50);
    bracer(gold, [626, 470], [602, 376], 118, 90); plate(c, gold, [[668, 440], [730, 372], [656, 388]]);
    palm(c, k, 590, 306, 56, -1.5, 0.3);
    shine(c, NEBULA, 590, 260, 120, 0.9);
  },
  twine: (c, k, front) => { // bent over his own fingers
    const armless = !lamp.arms, coat = stuff('#2b2536', '#8f82b8'), shirt = stuff('#e9dfc6', '#ffffff'), vest = stuff(k.rim), peg = (x: number, y: number, r: number) => { if (armless) return; for (const [col, m] of [[DEEP, 1.12], [k.shade, 1], [k.color, 0.86], [k.light, 0.44]] as const) { c.fillStyle = col; c.beginPath(); c.arc(x + (1 - m) * r * 0.3, y - (1 - m) * r * 0.3, r * m, 0, TAU); c.fill(); } c.fillStyle = DEEP; c.beginPath(); c.arc(x, y, r * 0.2, 0, TAU); c.fill(); };
    const sleeve = (a: Pt, b: Pt, w0: number, w1: number) => { if (armless) return; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, P = (t: number, u: number): Pt => [a[0] + dx * t + nx * u, a[1] + dy * t + ny * u]; mass(c, blob([P(-0.1, -w0), P(0.4, -w0 * 0.96), P(1, -w1), P(1.04, 0), P(1, w1), P(0.4, w0 * 0.96), P(-0.1, w0)], 5), coat, [a[0] - w0, a[1] + w0, a[0] + w0, a[1] - w0], 4, 5); c.fillStyle = DEEP; ink(c, [P(0.2, w0 * 0.3), P(0.5, -w0 * 0.1), P(0.9, w1 * 0.4)], 5, 0.4); };
    if (!front) {
      sleeve([176, 430], [80, 428], 44, 36); arm(c, k, [96, 430], [76, 420], [96, 270], 70, -1); peg(78, 420, 34); bind(c, shirt, [90, 316], [96, 274], 58, 54, 1); palm(c, k, 98, 222, 40, -1.5, 0.5);
      trunk(c, k, 0.76);
      mass(c, blob([[276, 384], [208, 392], [150, 420], [142, 500], [166, 600], [170, 760], [474, 760], [478, 600], [502, 500], [492, 420], [436, 392], [372, 384], [324, 470]], 4), coat, [150, 700, 500, 390], 4.5, 7);
      plate(c, vest, [[286, 440], [324, 480], [362, 440], [388, 560], [368, 760], [280, 760], [258, 560]], { soft: 4 }); c.fillStyle = DEEP; ink(c, [[324, 486], [326, 600], [322, 740]], 5, 0.4);
      for (const y of [520, 572, 624]) { c.fillStyle = DEEP; c.beginPath(); c.arc(340, y, 8.6, 0, TAU); c.fill(); c.fillStyle = '#f4d98c'; c.beginPath(); c.arc(341, y - 1, 6, 0, TAU); c.fill(); }
      plate(c, coat, [[262, 388], [290, 436], [250, 520], [262, 560], [214, 500], [226, 400]]); plate(c, coat, [[388, 388], [360, 436], [400, 520], [386, 560], [438, 500], [426, 400]]); // lapels
      plate(c, shirt, [[270, 366], [322, 414], [286, 442], [250, 392]]); plate(c, shirt, [[380, 366], [326, 414], [364, 442], [402, 392]]);
      hewn(c, vest, [[322, 414], [270, 386], [262, 446]], 5, 3.4); hewn(c, vest, [[328, 414], [382, 386], [388, 446]], 8, 3.4); hewn(c, vest, [[308, 402], [342, 402], [344, 430], [306, 430]], 11, 3.4);
      return;
    }
    sleeve([458, 440], [552, 516], 48, 40); arm(c, k, [530, 496], [560, 520], [540, 372], 76); peg(562, 520, 38); bind(c, shirt, [546, 424], [541, 378], 64, 58, 1);
    palm(c, k, 546, 326, 46, 0.2, 0.62);
    shine(c, LEAF, 590, 330, 130, 0.9);
  },
};
/** Skin of their own; the player's color is in the light behind them and in what they wear. */
export const HIDES: Record<string, (rim: string) => Paint> = {
  ace: (rim) => ({ color: '#6e3526', shade: '#1c0b09', light: '#c87446', rim }),
  brick: (rim) => ({ color: '#81766a', shade: '#2a2426', light: '#cdc1ab', rim }),
  zip: (rim) => ({ color: '#2f3b58', shade: '#0b0f1c', light: '#6c86b6', rim }),
  volt: (rim) => ({ color: '#34457a', shade: '#0d1230', light: '#7ea6ea', rim }),
  comet: (rim) => ({ color: '#43217a', shade: '#140830', light: '#a868f0', rim }),
  twine: (rim) => ({ color: '#b98f5e', shade: '#4a2f1c', light: '#f2dcae', rim }),
};
/** Neck, shoulders and chest in what they wear, without arms; nothing for those who fight bare. */
export function torso(c: Ctx, id: string, k: Paint, wide = 1): boolean {
  const build = BUILDS[id];
  if (!build) return false;
  lamp.arms = false; c.save(); c.translate(322, 0); c.scale(wide, 1); c.translate(-322, 0); build(c, k, false); c.restore(); lamp.arms = true;
  return true;
}
/** One arm in what they wear on it, from shoulder over elbow to wrist, with a fist (or an open hand) thrown along `ang`. */
export function dressedArm(c: Ctx, id: string, k: Paint, s: Pt, e: Pt, h: Pt, w: number, ang: number, o: { open?: boolean; curl?: number; flip?: number; bend?: number } = {}) {
  const at = (q: number): Pt => [e[0] + (h[0] - e[0]) * q, e[1] + (h[1] - e[1]) * q], up = (q: number): Pt => [s[0] + (e[0] - s[0]) * q, s[1] + (e[1] - s[1]) * q], r = w * 0.56, flip = o.flip ?? 1;
  const hand = (p: Paint = k) => { if (o.open) palm(c, p, h[0] + Math.cos(ang) * r * 0.7, h[1] + Math.sin(ang) * r * 0.7, r * 0.72, ang, o.curl ?? 0.3, flip); else knuckles(c, p, h[0] + Math.cos(ang) * r * 0.7, h[1] + Math.sin(ang) * r * 0.7, r, ang, flip); };
  if (id === 'brick') { stoneLimb(c, k, s, e, w * 1.2, w, 3, 5); stoneLimb(c, k, e, h, w, w * 0.8, 3, 9); if (o.open) stoneHand(c, k, h[0] + Math.cos(ang) * r, h[1] + Math.sin(ang) * r, r * 1.1, ang, o.curl ?? 0.2, flip); else stoneFist(c, k, h[0] + Math.cos(ang) * r, h[1] + Math.sin(ang) * r, r * 1.2, ang, flip); return; }
  arm(c, k, s, e, h, w, o.bend ?? 1);
  const wrap = (p: Paint, a: number, b: number, n: number, wide = 1, tilt = 0.18) => bind(c, p, at(a), at(b), w * (0.86 - a * 0.36) * wide, w * (0.86 - b * 0.36) * wide, n, tilt);
  if (id === 'ace') { for (const [p, q] of [[0.15, 0.75], [0.3, 0.55]]) { const [a, b] = [up(p), up(q)]; fissure(c, w * 0.036, ...HOT, a, [(a[0] + b[0]) / 2 + w * 0.12, (a[1] + b[1]) / 2 - w * 0.1], [(a[0] * 0.3 + b[0] * 0.7) - w * 0.06, a[1] * 0.3 + b[1] * 0.7], b); } wrap(stuff('#d9ccb2', '#fff4dc'), 0.46, 1.02, 6); hand(); bind(c, stuff('#d9ccb2', '#fff4dc'), [h[0] + Math.cos(ang) * r * 0.05, h[1] + Math.sin(ang) * r * 0.05], [h[0] + Math.cos(ang) * r * 0.62, h[1] + Math.sin(ang) * r * 0.62], r * 1.5, r * 1.86, 3, 0.05); }
  else if (id === 'zip') { fissure(c, w * 0.03, '#1f9c88', '#7dffe2', up(0.1), up(0.6), up(0.95)); wrap(stuff('#dfe6ec', '#ffffff'), 0.14, 1.02, 9); hand(stuff('#dfe6ec', '#ffffff')); }
  else if (id === 'volt') { for (const q of [0.1, 0.4]) { const [a, b] = [up(q), up(q + 0.45)]; fissure(c, w * 0.036, ...SPARK, a, [(a[0] + b[0]) / 2 - w * 0.12, (a[1] + b[1]) / 2 + w * 0.12], b); } wrap(stuff('#3a2a22'), 0.1, 0.94, 1, 1.02, 0.05); wrap(stuff('#c57a3a', '#ffd9a0'), 0.18, 0.86, 7, 1.12, 0.1); hand(); }
  else if (id === 'comet') { c.save(); heavens(c, [Math.min(s[0], e[0]), Math.min(s[1], e[1]) - w * 0.2, Math.abs(e[0] - s[0]) + 10, Math.abs(e[1] - s[1]) + w * 0.4], 14, 5, w * 0.04); c.restore(); const gold = stuff('#e9b24a', '#fff3c4'); wrap(gold, 0.2, 0.92, 1, 1.12, 0.04); wrap(stuff(k.rim), 0.46, 0.64, 1, 1.2, 0.03); hand(); }
  else if (id === 'twine') { const coat = stuff('#2b2536', '#8f82b8'); bind(c, coat, up(-0.1), up(0.94), w * 1.16, w * 1.02, 1, 0.05); for (const [col, m] of [[DEEP, 0.36], [k.shade, 0.32], [k.color, 0.27], [k.light, 0.13], [DEEP, 0.06]] as const) { c.fillStyle = col; c.beginPath(); c.arc(e[0], e[1], w * m, 0, TAU); c.fill(); } wrap(stuff('#e9dfc6', '#ffffff'), 0.7, 0.98, 1, 1.3, 0.05); hand(); }
  else hand();
}
