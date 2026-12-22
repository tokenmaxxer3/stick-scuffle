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
