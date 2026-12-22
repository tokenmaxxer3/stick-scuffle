// Heavy slanted lettering on slabs of ink and color: the look of the fight screen, the versus intro and the knockouts.
import { canvas, hash, once, TAU, type Ctx } from './paint';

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
  if (depth) c.strokeText(s, size * depth, size * depth);
  c.strokeText(s, 0, 0);
  if (edge) { c.strokeStyle = edge; c.lineWidth = size * 0.17; c.strokeText(s, 0, 0); }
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

/** The same from a picture made once, drawn `k` times as large: outlining big letters every frame is slow. */
export function placard(c: Ctx, s: string, x: number, y: number, size: number, o: Lettering = {}, k = 1) {
  c.font = `700 ${size}px ${FONT}`;
  const w = Math.min(o.max ?? Infinity, c.measureText(s).width), cv = sprite(`${s} ${JSON.stringify(o)}`, w + size, size * 1.65, (q) => letter(q, s, size * 0.5, size * 1.15, size, { ...o, align: 'left' }));
  const left = size * 0.5 + (o.align === 'center' ? w / 2 : o.align === 'right' ? w : 0);
  c.drawImage(cv, x - left * k, y - size * 1.15 * k, cv.width * k, cv.height * k);
}

/** A slanted box with its lower left corner at (x, y). */
export function slab(c: Ctx, x: number, y: number, w: number, h: number, lean = LEAN) {
  c.beginPath();
  c.moveTo(x, y); c.lineTo(x + h * lean, y - h); c.lineTo(x + w + h * lean, y - h); c.lineTo(x + w, y);
  c.closePath();
}

/** Dots of ink that thin out toward the top; 256 px high, repeats sideways. */
export const HALFTONE = once(() => {
  const [cv, c] = canvas(256, 256);
  c.fillStyle = INK;
  for (let row = 0; row < 32; row++) for (let i = 0; i < 32; i++) {
    c.beginPath();
    c.arc(i * 8 + (row % 2 ? 4 : 0), row * 8 + 4, 5.2 * (row / 32) ** 1.2, 0, TAU);
    c.fill();
  }
  return cv;
});

/** A burst with uneven points, for hits: `r` is how far the longest reach. */
export function burst(c: Ctx, x: number, y: number, r: number, seed: number, points = 13, inner = 0.5) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * TAU + hash(seed) * 3, d = r * (i % 2 ? inner * (0.85 + hash(seed + i) * 0.3) : 0.7 + hash(seed + i * 3) * 0.3);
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
  if (cv) return cv;
  if (sprites.size > 240) sprites.clear(); // after resizing the window many times
  let c: Ctx;
  [cv, c] = canvas(w, h);
  c.imageSmoothingQuality = 'high';
  paint(c);
  sprites.set(full, cv);
  return cv;
}
