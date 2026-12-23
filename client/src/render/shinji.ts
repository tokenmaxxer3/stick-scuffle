// Shinji: how he looks from near and far, and the light he fights with.
// His moves (moves.ts, effects.ts), his portrait and the cutscene of his ultimate (scenes/shinji.ts) are built from these.
import { glow, halo } from './downpour';
import type { Mood } from './motion';
import { hash, poly, type Ctx } from './paint';

/** He is always this gold; his player's color runs around him as a rim. */
export const GOLD_SKIN = '#f2a91c', GOLD_SHADE = '#7d4505', GOLD_LIT = '#ffd55e';
/** The light in his fist, and the lightning he moves with. */
export const FIRE = '#ffbf1f', PALE = '#fff3bf', CYAN = '#4fe3ff', ICE = '#e4fcff', NIGHT = '#04070d';
export const SPARK = halo('70,215,255'), HEAT = halo('255,176,40');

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
