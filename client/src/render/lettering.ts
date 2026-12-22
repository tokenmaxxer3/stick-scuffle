// Heavy slanted lettering on slabs of ink and color: the look of the fight screen, the versus intro and the knockouts.
import { canvas, hash, once, poly, TAU, type Ctx } from './paint';

export const FONT = 'Bahnschrift, "DIN Alternate", "Roboto Condensed", "Arial Narrow", system-ui, sans-serif';
export const INK = '#0b0714';
/** How far everything leans: x per y, going up. */
export const LEAN = 0.2;

export interface Lettering {
  /** One color, or the top and the bottom of each letter. */
  fill?: string | readonly [string, string];
  align?: CanvasTextAlign;
  /** A second outline between the letters and the ink. */
  edge?: string;
  /** How far the ink reaches down and to the right, in letter heights. */
  depth?: number;
  lean?: number;
  /** Squeezes the text if it would be wider than this. */
  max?: number;
  /** Only the outline, or only what is inside it. */
  only?: 'ink' | 'face';
}
/** Text standing on (x, y), `size` px high. */
export function letter(c: Ctx, s: string, x: number, y: number, size: number, o: Lettering = {}) {
  const { fill = '#ffffff', edge, depth = 0.07, lean = LEAN } = o;
  c.save();
  c.font = `700 ${size}px ${FONT}`;
  c.textAlign = o.align ?? 'left';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  const squeeze = o.max ? Math.min(1, o.max / (c.measureText(s).width || 1)) : 1;
  c.translate(x, y);
  c.transform(squeeze, 0, -lean, 1, 0, 0);
  const wide = size * (edge ? 0.3 : 0.17);
  c.strokeStyle = INK;
  c.lineWidth = wide;
  if (o.only !== 'face') {
    if (depth) c.strokeText(s, size * depth, size * depth);
    c.strokeText(s, 0, 0);
    if (edge) { c.strokeStyle = edge; c.lineWidth = size * 0.17; c.strokeText(s, 0, 0); }
  }
  if (o.only === 'ink') { c.restore(); return; }
  let style: string | CanvasGradient = fill as string;
  if (typeof fill !== 'string') {
    style = c.createLinearGradient(0, -size * 0.72, 0, 0);
    style.addColorStop(0.1, fill[0]); style.addColorStop(0.95, fill[1]);
  }
  c.fillStyle = c.strokeStyle = style;
  c.lineWidth = size * 0.035; // heavier than the font itself goes
  c.strokeText(s, 0, 0);
  c.fillText(s, 0, 0);
  c.restore();
}

/** Dirt and scratches on whatever has been written: nothing here has been washed. */
function wear(q: Ctx, w: number, size: number) {
  q.globalCompositeOperation = 'source-atop';
  q.fillStyle = INK;
  const far = size * 1.65, n = Math.min(900, w * 2.2);
  for (let i = 0; i < n; i++) { const d = 0.5 + size * 0.02 * hash(i + 4) ** 4; q.globalAlpha = 0.1 + 0.4 * hash(i + 9); q.fillRect(hash(i + 100) * w, hash(i + 1100) * far, d * (1 + 2 * hash(i + 8)), d); }
  q.globalAlpha = 0.8;
  for (let i = 0; i < w / size * 5; i++) { const x = hash(i + 50) * w, y = size * (0.35 + 0.9 * hash(i + 70)), l = size * (0.15 + 0.5 * hash(i + 90)), b = size * (0.006 + 0.01 * hash(i + 30)); poly(q, [x, y], [x + l * 0.5, y - l * 0.35 - b], [x + l, y - l * 0.7], [x + l * 0.5, y - l * 0.35 + b]); }
  q.globalAlpha = 1;
  q.globalCompositeOperation = 'source-over';
}

/** The same from a picture made once, drawn `k` times as large: outlining big letters every frame is slow. */
export function placard(c: Ctx, s: string, x: number, y: number, size: number, o: Lettering = {}, k = 1) {
  c.font = `700 ${size}px ${FONT}`;
  const w = Math.min(o.max ?? Infinity, c.measureText(s).width), cv = sprite(`${s} ${JSON.stringify(o)}`, w + size, size * 1.65, (q) => { letter(q, s, size * 0.5, size * 1.15, size, { ...o, align: 'left' }); if (size > 30) wear(q, w + size, size); });
  const left = size * 0.5 + (o.align === 'center' ? w / 2 : o.align === 'right' ? w : 0);
  c.drawImage(cv, x - left * k, y - size * 1.15 * k, cv.width * k, cv.height * k);
}

const widths = new Map<string, number>();
/** How wide a letter is, for text 1 px high. */
function wide(c: Ctx, ch: string) {
  let w = widths.get(ch);
  if (w === undefined) { c.font = `700 100px ${FONT}`; widths.set(ch, (w = c.measureText(ch).width / 100)); }
  return w;
}
/** The same for numbers, which are different all the time: put together from pictures of their digits. */
export function count(c: Ctx, s: string, x: number, y: number, size: number, o: Lettering = {}, k = 1) {
  const z = Math.ceil(size), f = (size / z) * k, look = JSON.stringify([o.fill, o.edge]);
  let all = 0;
  for (const ch of s) all += wide(c, ch) * size * k;
  const left = x - (o.align === 'center' ? all / 2 : o.align === 'right' ? all : 0);
  for (const only of ['ink', 'face'] as const) { // no digit's outline lies over its neighbor
    let at = left;
    for (const ch of s) {
      const cv = sprite(`${only} ${ch} ${only === 'ink' ? `${o.edge} ${o.depth}` : look}`, wide(c, ch) * z + z, z * 1.65, (q) => letter(q, ch, z * 0.5, z * 1.15, z, { ...o, align: 'left', only }));
      c.drawImage(cv, at - z * 0.5 * f, y - z * 1.15 * f, cv.width * f, cv.height * f);
      at += wide(c, ch) * size * k;
    }
  }
}

/** A slanted box with its lower left corner at (x, y). */
export function slab(c: Ctx, x: number, y: number, w: number, h: number, lean = LEAN) {
  c.beginPath();
  c.moveTo(x, y); c.lineTo(x + h * lean, y - h); c.lineTo(x + w + h * lean, y - h); c.lineTo(x + w, y);
  c.closePath();
}

/** Soot and scratches that thin out toward the top; 256 px high, repeats sideways. */
export const SOOT = once(() => {
  const [cv, c] = canvas(256, 256);
  c.fillStyle = c.strokeStyle = INK;
  for (let i = 0; i < 3400; i++) { const y = 256 * hash(i) ** 0.55, r = 0.5 + 2.6 * hash(i + 11) ** 4; c.globalAlpha = (0.2 + 0.7 * hash(i + 7)) * (y / 256); c.fillRect(256 * hash(i + 5000), y, r, r); }
  for (let i = 0; i < 90; i++) { const x = 256 * hash(i + 60), y = 256 * hash(i + 160) ** 0.6, l = 20 + 80 * hash(i + 260); c.globalAlpha = 0.75 * (y / 256); for (const o of [-256, 0, 256]) poly(c, [x + o, y], [x + o + l * 0.5, y - l * 0.24 - 0.9], [x + o + l, y - l * 0.5], [x + o + l * 0.5, y - l * 0.24 + 0.9]); }
  return cv;
});

/** Splinters all around a point, for hits: `r` is how far the longest reach. */
export function burst(c: Ctx, x: number, y: number, r: number, seed: number, points = 13, inner = 0.5) {
  const n = Math.round(points * 2.3);
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = ((i + 0.7 * hash(seed + i * 7)) / (n * 2)) * TAU + hash(seed) * 3, d = r * (i % 2 ? inner * (0.62 + hash(seed + i) * 0.3) : inner + (1.08 - inner) * hash(seed + i * 3) ** 2.2);
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath();
  c.fill();
}

/** Lands with a little overshoot: 0 to 1 for t in 0 to 1. */
export const land = (t: number) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + u * u * (2.4 * u + 1.4); };
/** Fast at first. */
export const swift = (t: number) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3;

const sprites = new Map<string, HTMLCanvasElement>();
/** A picture of w x h px, painted the first time it is asked for. */
export function sprite(key: string, w: number, h: number, paint: (c: Ctx) => void): HTMLCanvasElement {
  const full = `${key} ${(w = Math.max(1, Math.ceil(w)))}x${(h = Math.max(1, Math.ceil(h)))}`;
  let cv = sprites.get(full);
  if (cv) { sprites.delete(full); sprites.set(full, cv); return cv; } // the last one used is the last one thrown away
  if (sprites.size > 400) sprites.delete(sprites.keys().next().value!);
  let c: Ctx;
  [cv, c] = canvas(w, h);
  c.imageSmoothingQuality = 'high';
  paint(c);
  sprites.set(full, cv);
  return cv;
}
