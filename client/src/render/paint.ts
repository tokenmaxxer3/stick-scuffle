// What the drawn backgrounds share: their layers, and a few drawing helpers.

export type Ctx = CanvasRenderingContext2D;
/** Layers use screen units (1/720 of a normal screen's height), x = 0 at the middle, y = 0 at the top. */
export interface View { hw: number; h: number; floor: number; t: number; cheer: number }
export interface Layer {
  depth: number; // how much it follows the camera: 0 not at all, 1 like the stage
  paint?: (c: Ctx, v: View) => void; // still scenery, painted once per screen size
  live?: (c: Ctx, v: View) => void; // what moves, drawn every frame
}
/** How long the scenery reacts to a KO. */
export const CHEER_FRAMES = 260;
export interface Theme { sky: string[]; layers: Layer[] }
/** For a layer that has to stay in line with the stage, which is always halfway up: in a tall window it moves down with it. */
export const level = (draw: (c: Ctx, v: View) => void) => (c: Ctx, v: View) => { const down = v.h / 2 - 360; c.save(); c.translate(0, down); draw(c, { ...v, floor: v.floor - down }); c.restore(); };

export const TAU = Math.PI * 2;
/** The computer is set to show less motion. */
export const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export function gradient(c: Ctx, y0: number, y1: number, ...stops: string[]) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  return g;
}
export function dot(c: Ctx, x: number, y: number, r: number) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
export function poly(c: Ctx, ...pts: [number, number][]) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}

export const canvas = (w: number, h: number) => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return [cv, cv.getContext('2d')!] as const;
};
/** Made the first time it is needed, then kept. */
export const once = <T>(make: () => T) => { let v: T | undefined; return () => (v ??= make()); };

/** '#rrggbb' or 'rgb(r,g,b)' in numbers. */
export function rgbOf(color: string): number[] {
  if (color[0] !== '#') return color.slice(4, -1).split(',').map(Number);
  const n = parseInt(color.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const darken = (color: string, k = 0.45): string => `rgb(${rgbOf(color).map((v) => (v * k) | 0).join(',')})`;

/** What everything is outlined with. */
export const INK = '#150d22';
/**
 * A cartoon's outline: whatever `draw` fills or strokes is first laid down `w` wider all around in ink, and then drawn over it.
 * Light, haze and shading (see-through colors, blending) get none. Lines inside come from calling this once per part.
 * With 'own' for ink, each part gets a line in a darker tone of itself: for what is far away and must not compete with the fighters.
 */
export function inked(c: Ctx, w: number, draw: (c: Ctx) => void, ink = INK) {
  let line = c.lineWidth, solid = true, bare = true, own = INK;
  const clear = (v: unknown) => typeof v === 'string' && v.startsWith('rgba');
  const stroke = (wide: number, path: () => void) => {
    if (c.globalCompositeOperation !== 'source-over' || c.globalAlpha < 0.6) return;
    c.strokeStyle = ink === 'own' ? own : ink; c.lineWidth = wide; c.lineJoin = 'round';
    path();
  };
  const pen = new Proxy(c, {
    get(_, k) {
      if (k === 'fill') return () => { if (solid) stroke(w * 2, () => c.stroke()); };
      if (k === 'fillRect') return (x: number, y: number, a: number, b: number) => { if (solid) stroke(w * 2, () => c.strokeRect(x, y, a, b)); };
      if (k === 'stroke') return () => { if (bare) stroke(line + w * 2, () => c.stroke()); };
      if (k === 'drawImage') return () => {};
      const v = c[k as keyof Ctx] as unknown;
      return typeof v === 'function' ? v.bind(c) : v;
    },
    set(_, k, v) {
      if (k === 'fillStyle') { solid = !clear(v); if (typeof v === 'string' && v[0] === '#') own = darken(v, 0.5); }
      else if (k === 'strokeStyle') bare = !clear(v);
      else if (k === 'lineWidth') line = v as number;
      else (c as unknown as Record<PropertyKey, unknown>)[k] = v;
      return true;
    },
  });
  c.save(); draw(pen); c.restore();
  c.save(); draw(c); c.restore();
}
/** The same around the edge of a finished picture, `w` of its pixels wide; it needs that much room at its sides. */
export function rimmed(img: HTMLCanvasElement, w: number, ink = INK): HTMLCanvasElement {
  const [W, H] = [img.width, img.height], [mask, m] = canvas(W, H), [out, c] = canvas(W, H);
  m.drawImage(img, 0, 0);
  const d = m.getImageData(0, 0, W, H), [r, g, b] = rgbOf(ink);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; d.data[i + 3] = Math.max(0, Math.min(255, (d.data[i + 3] - 150) * 4)); }
  m.putImageData(d, 0, 0);
  for (let i = 0; i < 16; i++) c.drawImage(mask, Math.cos((i / 16) * TAU) * w, Math.sin((i / 16) * TAU) * w);
  c.drawImage(img, 0, 0);
  return out;
}
