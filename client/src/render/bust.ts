// A stickman up close: tubes for arms, a smooth trunk, and hands with fingers. Flat colors, one edge of shade, and thick ink around it.
// Portraits and the close-ups of the cutscenes are made of these. Everyone looks to the right, and the light comes from ahead and above.
import { drip, gash } from './gore';
import { blob, ink, tube, type Pt } from './kj';
import { canvas, hash, once, poly, type Ctx } from './paint';

/** Their color, the same in the shade and in the light, and the color that runs around them. */
export interface Paint { color: string; shade: string; light: string; rim: string }
export type Face = 'angry' | 'hurt' | 'out' | 'calm' | 'roar';
export const DEEP = '#120a1c';

/** A piece of a body: ink around it, `rim` of the player's color inside that, the shade toward (x0, y0) and the light toward (x1, y1). */
export function mass(c: Ctx, p: Path2D, k: Paint, [x0, y0, x1, y1]: number[], line = 4, rim = 5) {
  const dx = x1 - x0, dy = y1 - y0;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = DEEP; c.lineWidth = line * 3; c.stroke(p);
  c.clip(p);
  if (rim) { c.fillStyle = k.rim; c.fill(p); c.translate(rim, rim * 0.35); }
  c.fillStyle = k.shade; c.fill(p);
  c.translate(dx * 0.1, dy * 0.1);
  c.fillStyle = k.light; c.fill(p); c.clip(p);
  c.translate(dx * -0.145, dy * -0.145);
  c.fillStyle = k.color; c.fill(p);
  c.restore();
}
/** A line somewhere on a body. */
export const cut = (c: Ctx, w: number, ...pts: Pt[]) => { c.fillStyle = DEEP; ink(c, pts, w, 0.4); };

// ---------- limbs ----------

/** An arm, a leg, a cloth: anything soft through [x, y, width] points. */
export function limb(c: Ctx, k: Paint, ...pts: number[][]) {
  const [a, b] = [pts[0], pts[pts.length - 1]], w = Math.max(...pts.map((p) => p[2])), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  mass(c, tube(pts), k, [mx - w * 0.6, my + w * 0.6, mx + w * 0.5, my - w * 0.6], Math.min(4.4, w * 0.055), w * 0.06);
}
/** Shoulder, elbow, wrist, for a body `w` strong. */
export const arm = (c: Ctx, k: Paint, s: Pt, e: Pt, h: Pt, w: number) => limb(c, k, [...s, w * 0.76], [...e, w * 0.74], [...h, w * 0.64]);

/** A fist, one unit from its middle to the knuckles, `r` pixels to a unit, thrown along `ang`. */
export function knuckles(c: Ctx, k: Paint, x: number, y: number, r: number, ang: number, flip = 1) {
  c.save();
  c.translate(x, y); c.rotate(ang); c.scale(1, flip);
  const S = (pts: Pt[]) => blob(pts.map(([a, b]) => [a * r, b * r] as Pt), 5), line = Math.max(1, r * 0.036), up = flip * (Math.cos(ang) < 0 ? -1 : 1);
  const box = (h: number, b: number, t: number) => (up > 0 ? [r * -0.2 * h, b * r, r * 0.4 * h, t * r] : [r * -0.2 * h, t * r, r * 0.4 * h, b * r]);
  mass(c, S([[-1.1, -0.42], [-0.6, -0.86], [0.2, -1], [0.66, -0.86], [0.8, 0], [0.62, 0.8], [0, 0.94], [-0.7, 0.74], [-1.1, 0.42]]), k, box(1, 0.9, -0.8), line, r * 0.05);
  for (const [t, b, out] of [[-1, -0.5, 1], [-0.54, -0.02, 1.16], [-0.06, 0.44, 1.14], [0.38, 0.86, 0.98]]) mass(c, S([[0.1, t + 0.06], [out - 0.24, t + 0.01], [out, (t + b) / 2 - 0.06], [out - 0.1, b - 0.04], [0.18, b]]), k, box(0.6, b + 0.2, t - 0.2), line * 0.9, 0);
  mass(c, S([[-0.8, 0.46], [-0.2, 0.36], [0.4, 0.36], [0.8, 0.28], [0.9, 0.5], [0.62, 0.78], [0, 0.9], [-0.7, 0.88]]), k, box(0.6, 1, 0.3), line, 0); // the thumb across them
  c.restore();
}
/** An open hand reaching along `ang`; `curl` bends the fingers. */
export function palm(c: Ctx, k: Paint, x: number, y: number, r: number, ang: number, curl = 0.3, flip = 1) {
  c.save();
  c.translate(x, y); c.rotate(ang); c.scale(1, flip);
  const line = Math.max(1, r * 0.036), S = (pts: Pt[]) => blob(pts.map(([a, b]) => [a * r, b * r] as Pt), 5);
  const digit = (px: number, py: number, a: number, l: number, w: number, bend: number) => {
    const pts: number[][] = [[px * r, py * r, w * r]];
    let q = a;
    for (const [i, part] of [0.44, 0.32, 0.26].entries()) { q += i ? bend : bend * 0.3; px += Math.cos(q) * l * part; py += Math.sin(q) * l * part; pts.push([px * r, py * r, w * r * [1, 0.94, 0.8][i]]); }
    mass(c, tube(pts, 4), k, [0, w * r * 0.8, w * r * 0.3, w * r * -0.8], line, 0);
  };
  digit(-0.2, 0.5, 0.95, 1.1, 0.46, -0.36);
  for (const [i, a] of [-0.36, -0.1, 0.14, 0.4].entries()) digit(0.4, -0.52 + i * 0.32, a, [1.2, 1.38, 1.3, 1.06][i], 0.38, curl);
  mass(c, S([[-1.2, -0.38], [-0.5, -0.66], [0.3, -0.76], [0.62, -0.5], [0.66, 0.36], [0.3, 0.68], [-0.4, 0.64], [-1.2, 0.38]]), k, [-r * 0.2, r * 0.8, r * 0.1, -r * 0.7], line, r * 0.05);
  c.restore();
}

// ---------- the trunk ----------

/** Neck and shoulders around x = 322, the pit of the throat at y = 392, for those who are built like KJ. `wide` is how much of it there is. */
export function trunk(c: Ctx, k: Paint, wide = 1) {
  const X = (x: number) => 322 + (x - 322) * wide, S = (...pts: Pt[]) => pts.map(([x, y]) => [X(x), y] as Pt);
  const p = blob(S([142, 700], [146, 486], [172, 414], [252, 376], [284, 344], [288, 262], [356, 262], [360, 344], [392, 376], [472, 414], [498, 486], [502, 700], [498, 800], [146, 800]), 5);
  mass(c, p, k, [X(130), 640, X(500), 330], 4.4, 7);
  c.save(); c.clip(p); c.globalAlpha *= 0.3; c.fillStyle = DEEP; c.fill(blob(S([270, 240], [274, 330], [310, 374], [372, 366], [384, 320], [380, 240]), 5)); c.restore(); // what the head keeps from the light
}

// ---------- the head ----------

export const skullPath = (r: number) => { const p = new Path2D(); p.arc(0, 0, r, 0, Math.PI * 2); return p; };
/** Two slits of light and nothing else, for somebody who is only a shadow. */
export function slits(c: Ctx, r: number, color: string, open: number, glowing: (x: number, y: number, r: number) => void) {
  for (const [x0, x1, tilt] of [[0.5, 0.86, -0.15], [0.3, -0.3, -0.16]]) {
    const y = 0.0, mid = (x0 + x1) / 2, h = 0.105 * open;
    if (open > 0.3) glowing(mid * r, (y - 0.04) * r, r * 0.42);
    for (const [ink, k] of [[color, 1], ['#ffffff', 0.62]] as const) {
      c.fillStyle = ink;
      poly(c, [x0 * r, (y + 0.045 * k) * r], [(mid + (x1 - mid) * k) * r, (y + tilt * 0.62 - h * 0.4 * k) * r], [(mid + (x1 - mid) * k * 0.86) * r, (y + tilt * 0.2 + h * 0.62 * k) * r], [mid * r, (y + h * 0.9 * k) * r]);
    }
  }
}

// ---------- damage ----------

/** Blood that has run down over a face or a chest: from (x, y), `l` long. */
export const run = (c: Ctx, x: number, y: number, w: number, l: number, seed: number) => gash(c, x, y, w, l, seed);
/** What a beating leaves on a head of radius `r` around (0, 0). */
export function battered(c: Ctx, r: number, mood: Face) {
  if (mood !== 'hurt' && mood !== 'out') return;
  c.save(); c.clip(skullPath(r * 1.02));
  run(c, -0.3 * r, -0.44 * r, r * 0.2, r * 0.96, 3); run(c, 0.66 * r, 0.66 * r, r * 0.13, r * 0.4, 9);
  if (mood === 'out') run(c, 0.3 * r, -0.6 * r, r * 0.22, r * 1.2, 25);
  c.restore();
}
/** Dots like in a cheap comic, to shade with: laid over the lower part of a finished picture. */
export const DOTS = once(() => {
  const [cv, c] = canvas(12, 12);
  c.fillStyle = DEEP;
  for (const [x, y] of [[3, 3], [9, 9]]) { c.beginPath(); c.arc(x, y, 2.1, 0, Math.PI * 2); c.fill(); }
  return cv;
});
export { drip, hash };
