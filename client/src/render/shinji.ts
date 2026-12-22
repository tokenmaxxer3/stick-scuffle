// Shinji: how he looks from near and far, and the light he fights with.
// His moves (moves.ts, effects.ts), his portrait and the cutscene of his ultimate (scenes/shinji.ts) are built from these.
import { clamp, field, glow, halo, texture } from './downpour';
import type { Mood } from './motion';
import { hash, once, poly, TAU, type Ctx } from './paint';

/** He is always this gold; his player's color runs around him as a rim. */
export const GOLD_SKIN = '#cf8a12', GOLD_SHADE = '#4d2c04', GOLD_LIT = '#ffc94a';
/** The light in his fist, and the lightning he moves with. */
export const FIRE = '#ffbf1f', PALE = '#fff3bf', CYAN = '#4fe3ff', ICE = '#e4fcff', NIGHT = '#04070d';
export const SPARK = halo('70,215,255'), SUN = halo('255,176,40');

/** Two cold slits in a blank face. For a head of radius `r` around (0, 0), looking `way`. */
export function stare(c: Ctx, r: number, way: number, mood: Mood = 'calm', wake = 1) {
  if (wake <= 0) return;
  c.save();
  c.scale(way, 1);
  const spent = mood === 'dizzy', open = spent ? 0.35 : mood === 'hurt' ? 0.6 : mood === 'angry' ? 1.25 : 1, was = c.globalAlpha;
  c.globalAlpha = was * 0.85;
  c.fillStyle = GOLD_SHADE;
  poly(c, [-r * 0.44, -r * 0.42], [r * 0.3, -r * 0.14], [r, -r * 0.44], [r * 0.94, r * 0.12], [r * 0.34, r * 0.02], [-r * 0.32, r * 0.14]);
  c.globalAlpha = was * (spent ? 0.45 : 1);
  for (const [x0, x1, y] of [[0.38, 0.94, -0.13], [0.16, -0.36, -0.12]]) {
    const mid = ((x0 + x1) / 2) * r;
    glow(c, SPARK, mid, -r * 0.05, r * 0.75 * wake, spent ? 0.25 : 0.8);
    for (const [color, k] of [[CYAN, 1.3], [ICE, 0.8]] as const) {
      c.fillStyle = color;
      poly(c, [x0 * r, r * 0.05 * k], [x1 * r, (y - 0.1 * open * k) * r], [(x1 * 0.92 + x0 * 0.08) * r, r * 0.07 * open * k], [(x0 + x1) * 0.5 * r, r * 0.12 * open * k]);
    }
  }
  c.restore();
}

/** Lightning from here to there, the cold kind he leaves behind him: hard corners, no branches, thin where it ends. */
export function surge(c: Ctx, x0: number, y0: number, x1: number, y1: number, seed: number, w = 11, colors: readonly string[] = ['rgba(20,120,190,0.55)', CYAN, '#ffffff']) {
  const n = Math.max(3, Math.min(9, Math.round(Math.hypot(x1 - x0, y1 - y0) / (w * 4)))), l = Math.hypot(x1 - x0, y1 - y0) || 1, [nx, ny] = [-(y1 - y0) / l, (x1 - x0) / l];
  const pts = Array.from({ length: n + 1 }, (_, i) => { const q = i / n, j = i && i < n ? (hash(seed * 3.1 + i) - 0.5) * (l / n) * 1.15 : 0; return [x0 + (x1 - x0) * q + nx * j, y0 + (y1 - y0) * q + ny * j]; });
  colors.forEach((color, k) => {
    const h = w * [1, 0.52, 0.22][k] * 0.5;
    c.fillStyle = color;
    c.beginPath();
    for (const s of [1, -1]) for (let q = 0; q <= n; q++) { const i = s > 0 ? q : n - q, thick = h * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.76 * (i / n)))) * s; c.lineTo(pts[i][0] + nx * thick, pts[i][1] + ny * thick); }
    c.fill();
  });
}

/** Heat: how a fire looks at this temperature, 0 to 1. */
const HEATS = [[14, 3, 2], [92, 14, 4], [206, 60, 4], [255, 142, 16], [255, 208, 74], [255, 246, 214]];
const heat = (t: number): [number, number, number] => { const k = clamp(t) * (HEATS.length - 1.001), i = Math.floor(k), [a, b] = [HEATS[i], HEATS[i + 1]], q = k - i; return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; };
/** The sun he brings with him: a boiling surface, black where it has cooled, and fire standing off its edge. */
export const SUNRISE = once(() => {
  const S = 480, R = 168, boil = field(256, 256, 12, 1, true), slow = field(256, 256, 4, 1), fire = field(512, 128, 28, 0.5);
  const at = (f: Float32Array, w: number, h: number, x: number, y: number) => f[((Math.floor(y) % h) + h) % h * w + ((Math.floor(x) % w) + w) % w];
  return texture(S, S, (px, py) => {
    const x = (px - S / 2) / R, y = (py - S / 2) / R, d = Math.hypot(x, y);
    if (d > 1.43) return [0, 0, 0, 0];
    const a = (Math.atan2(y, x) / TAU + 0.5) * 512, tongue = at(fire, 512, 128, a + d * 26, d * 70);
    if (d < 1) {
      const bulge = 1 / (0.35 + 0.65 * Math.sqrt(1 - d * d)), u = 128 + x * 70 * bulge, v = 128 + y * 70 * bulge; // it is round
      const cells = at(boil, 256, 256, u, v), spots = at(slow, 256, 256, u + 90, v);
      return [...heat(1.02 - d ** 2.4 * 0.42 - clamp((0.36 - cells) * 3.4) * 0.34 - clamp((0.44 - spots) * 5) * 0.4 + (cells - 0.4) * 0.5), 255];
    }
    const reach = (d - 1) / 0.42, k = clamp((tongue - 0.3 - reach * 0.42) * 4.5);
    return [...heat(0.74 - reach * 0.5 + (tongue - 0.5) * 0.5), 255 * k];
  });
});
