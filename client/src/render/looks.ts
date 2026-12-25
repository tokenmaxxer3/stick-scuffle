// What the first six wear, up close: the same few things as on the stage (outfits.ts), at a size where hands have fingers.
// Bodies are drawn in the portrait's own space, with the head around (330, 230).
import { arm, cut, DEEP, knuckles, limb, mass, palm, trunk, type Paint } from './bust';
import { blob, tube, type Pt } from './kj';
import { HIDE } from './outfits';
import { darken, hash, rgbOf, type Ctx } from './paint';

const lighter = (color: string, k: number) => `rgb(${rgbOf(color).map((v) => Math.round(v + (255 - v) * k)).join(',')})`;
/** Cloth, leather or metal in some color. */
export const stuff = (color: string, shade = darken(color, 0.62)): Paint => ({ color, shade, light: lighter(color, 0.4), rim: shade });
const TAPE = stuff('#ffffff', '#b9b0c4'), THREAD = '#1f9d5a';
const corners = (pts: Pt[]) => { const p = new Path2D(); for (const q of pts) p.lineTo(...q); p.closePath(); return p; };

// ---------- tools ----------

/** Wound around an arm from `a` to `b`, `w` wide. */
function bind(c: Ctx, k: Paint, a: Pt, b: Pt, w: number, n = 3) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, h = w / 2, P = (t: number, u: number): Pt => [a[0] + dx * t - uy * u, a[1] + dy * t + ux * u];
  mass(c, corners([P(0, -h), P(1, -h), P(1, h), P(0, h)]), k, [a[0] - w * 0.6, a[1] + w * 0.6, a[0] + w * 0.5, a[1] - w * 0.6], Math.min(4, w * 0.05), 0);
  for (let i = 1; i < n; i++) cut(c, w * 0.055, P(i / n - 0.05, -h), P(i / n, 0), P(i / n + 0.05, h));
}
/** Something sewn together. */
function seam(c: Ctx, a: Pt, b: Pt, n: number, w: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w, ny = (dx / l) * w;
  c.strokeStyle = THREAD; c.lineWidth = w * 0.24; c.lineCap = 'round'; c.beginPath(); c.moveTo(...a); c.lineTo(...b);
  for (let i = 0; i < n; i++) { const q = (i + 0.5) / n, x = a[0] + dx * q, y = a[1] + dy * q; c.moveTo(x - nx * 0.5, y - ny * 0.5); c.lineTo(x + nx * 0.5, y + ny * 0.5); }
  c.stroke();
}
/** A rock with corners: one face in the light, one in the shade. */
export function hewn(c: Ctx, k: Paint, pts: Pt[], seed = 0, line = 4) {
  const X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]), [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)], w = x1 - x0, h = y1 - y0, p = corners(pts);
  mass(c, p, k, [x0, y1, x1, y0], line, 0);
  c.save(); c.clip(p);
  const side = hash(seed) < 0.5 ? -1 : 1, at = (u: number, v: number): Pt => [(x0 + x1) / 2 + (side * w * u) / 2, y0 + h * v]; // one crack each, in from the edge
  cut(c, line * 0.85, at(1.02, 0.2 + 0.4 * hash(seed + 3)), at(0.7, 0.3 + 0.36 * hash(seed + 3)), at(0.62, 0.42 + 0.3 * hash(seed + 3)), at(0.34, 0.44 + 0.3 * hash(seed + 3)));
  c.restore();
}

// ---------- stone ----------

/** Brick's fist: a block with four fingers. `r` pixels from its middle to about the knuckles, thrown along `ang`. */
export function stoneFist(c: Ctx, k: Paint, x: number, y: number, r: number, ang: number, flip = 1, seed = 70) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(r / 100, (r / 100) * flip);
  hewn(c, k, [[-84, -50], [-50, -90], [44, -96], [80, -60], [84, 50], [50, 92], [-48, 90], [-86, 50]], seed, 4.4);
  for (let i = 0; i < 4; i++) { const y0 = -98 + i * 49, far = 112 - Math.abs(i - 1.5) * 9; mass(c, corners([[4, y0 + 4], [far - 22, y0], [far, y0 + 12], [far, y0 + 36], [far - 20, y0 + 48], [6, y0 + 46]]), k, [10, y0 + 80, 70, y0 - 30], 4, 0); }
  mass(c, corners([[-66, 44], [30, 36], [70, 44], [74, 70], [30, 92], [-60, 92]]), k, [-20, 110, 30, 20], 4.2, 0);
  c.restore();
}
/** His open hand, reaching along `ang`. `curl` bends the fingers. */
export function stoneHand(c: Ctx, k: Paint, x: number, y: number, r: number, ang: number, curl = 0.2, flip = 1, seed = 40) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(r / 100, (r / 100) * flip);
  const digit = (px: number, py: number, a: number, l: number, w: number, bend: number) => {
    const put: Path2D[] = [];
    for (let i = 0; i < 3; i++) {
      const q = a + bend * (i + 0.4), len = l * [0.42, 0.34, 0.3][i], [ux, uy] = [Math.cos(q), Math.sin(q)], h = w * [0.56, 0.54, 0.48][i], P = (t: number, u: number): Pt => [px + ux * len * t - uy * u, py + uy * len * t + ux * u];
      put.push(corners([P(-0.06, -h), P(0.86, -h), P(1.04, -h * 0.6), P(1.04, h * 0.6), P(0.86, h), P(-0.06, h)]));
      px += ux * len; py += uy * len;
    }
    for (const p of put.reverse()) mass(c, p, k, [0, w, w * 0.3, -w], 4, 0);
  };
  digit(-30, 62, 0.95, 118, 50, -0.36);
  for (const [i, a] of [-0.3, -0.1, 0.1, 0.32].entries()) digit(56, -60 + i * 40, a, [128, 148, 140, 110][i], 42, curl);
  hewn(c, k, [[-96, -50], [-46, -80], [48, -82], [76, -56], [78, 46], [42, 82], [-48, 78], [-98, 46]], seed + 31, 4.6);
  c.restore();
}
/** An arm of his from `a` to `b`. */
export const stoneLimb = (c: Ctx, k: Paint, a: Pt, b: Pt, w0: number, w1: number, ..._: number[]) => limb(c, k, [...a, w0], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (w0 + w1) / 2], [...b, w1]);

// ---------- everything below the head ----------

type Build = (c: Ctx, k: Paint, front: boolean, arms?: boolean) => void;
export const BUILDS: Record<string, Build> = {
  ace: (c, k, front, arms = true) => { // guard up, ready to box
    if (!front) {
      if (arms) { limb(c, k, [230, 424, 76], [128, 524, 74], [190, 436, 64]); knuckles(c, k, 214, 390, 62, -0.95); bind(c, TAPE, [172, 466], [200, 424], 78); }
      limb(c, k, [318, 320, 66], [300, 420, 116], [276, 560, 124], [268, 760, 128]);
      return;
    }
    limb(c, k, [342, 430, 86], [430, 568, 88], [500, 506, 84]);
    bind(c, TAPE, [446, 552], [490, 514], 98);
    knuckles(c, k, 526, 452, 108, -0.62);
  },
  brick: (c, k, front, arms = true) => { // shoulders like a wall, knuckles together
    if (!front) {
      const p = blob([[70, 470], [140, 376], [240, 344], [420, 344], [520, 376], [592, 470], [600, 800], [60, 800]]);
      mass(c, p, k, [80, 680, 540, 320], 4.6, 8);
      for (const pts of [[[300, 396], [322, 432], [306, 466], [330, 506]], [[322, 432], [366, 446]], [[160, 470], [196, 492], [188, 528]]] as Pt[][]) cut(c, 8, ...pts);
      return;
    }
    if (!arms) return;
    limb(c, k, [112, 456, 134], [66, 590, 132], [172, 616, 116]);
    limb(c, k, [552, 460, 146], [614, 604, 144], [500, 612, 126]);
    stoneFist(c, k, 208, 584, 96, 0.02, 1, 5);
    c.save(); c.translate(446, 574); c.scale(-1, 1); stoneFist(c, k, 0, 0, 112, 0.06, 1, 9); c.restore();
  },
  zip: (c, k, front, arms = true) => { // low, one hand already behind him
    if (!front) {
      const cloth = stuff(k.rim);
      for (const [y, w, d] of [[336, 46, 0], [364, 38, 28]]) mass(c, tube([[300, y, w], [210, y + 30 + d, w * 1.2], [120, y - 26 + d, w * 1.1], [30, y + 20 + d, w], [-60, y - 30 + d, 18]]), cloth, [100, y + 40, 120, y - 40], 4, 0);
      if (arms) { limb(c, k, [270, 434, 54], [150, 474, 52], [96, 390, 44]); palm(c, k, 82, 346, 32, -1.9, -0.2, -1); }
      limb(c, k, [320, 330, 48], [284, 440, 86], [204, 590, 92], [150, 760, 96]);
      return;
    }
    limb(c, k, [306, 436, 60], [420, 548, 58], [470, 446, 50]);
    palm(c, k, 484, 396, 40, -1.25, 0.12);
  },
  volt: (c, k, front, arms = true) => { // a storm in one hand, the other on his hip
    if (!front) {
      if (arms) limb(c, k, [262, 426, 64], [118, 506, 60], [196, 620, 56]);
      limb(c, k, [322, 330, 56], [310, 430, 108], [302, 560, 108], [302, 760, 110]);
      return;
    }
    limb(c, k, [360, 436, 70], [462, 546, 68], [528, 446, 58]);
    palm(c, k, 542, 394, 48, -1.5, 0.5, -1);
  },
  comet: (c, k, front, arms = true) => { // everything he has, pulled in at his sides
    if (!front) {
      if (arms) { limb(c, k, [230, 424, 78], [80, 476, 82], [120, 594, 74]); knuckles(c, k, 148, 606, 64, 0.7); }
      limb(c, k, [322, 326, 62], [320, 430, 134], [320, 560, 118], [320, 760, 120]);
      return;
    }
    limb(c, k, [414, 424, 88], [562, 486, 94], [504, 602, 84]);
    knuckles(c, k, 470, 606, 82, 2.75, -1);
  },
  twine: (c, k, front, arms = true) => { // bent over his own fingers
    if (!front) {
      if (arms) { limb(c, k, [300, 406, 50], [130, 408, 48], [110, 268, 40]); palm(c, k, 108, 224, 34, -1.6, 0.5); }
      limb(c, k, [310, 330, 46], [292, 420, 84], [244, 560, 80], [206, 760, 80]);
      seam(c, [282, 470], [236, 620], 4, 30);
      return;
    }
    limb(c, k, [314, 430, 54], [452, 478, 52], [536, 344, 44]);
    seam(c, [470, 456], [512, 388], 3, 24);
    palm(c, k, 546, 300, 42, 0.5, 0.95);
    const tie = stuff(k.rim), [x, y] = [318, 408]; // for the occasion
    for (const w of [-1, 1]) mass(c, blob([[x + w * 6, y - 8], [x + w * 50, y - 30], [x + w * 56, y], [x + w * 50, y + 32], [x + w * 6, y + 8]]), tie, [x - 50, y + 50, x + 50, y - 50], 4, 0);
    mass(c, blob([[x - 13, y - 14], [x + 13, y - 14], [x + 13, y + 14], [x - 13, y + 14]]), tie, [x - 20, y + 24, x + 20, y - 24], 4, 0);
  },
};
/** A color of their own; the player's color runs around it, and is in what they wear. */
const own = (item: keyof typeof HIDE) => (rim: string): Paint => ({ color: HIDE[item].color, shade: HIDE[item].dark, light: lighter(HIDE[item].color, 0.4), rim });
export const HIDES: Record<string, (rim: string) => Paint> = { ace: own('headband'), brick: own('helmet'), zip: own('scarf'), volt: own('antenna'), comet: own('spikes'), twine: own('tophat'), arsen: own('arsen'), sen: own('sen'), vesper: own('vesper') };

/** Neck and body in what they wear, with their arms at their sides. */
export function torso(c: Ctx, id: string, k: Paint, wide = 1) {
  c.save(); c.translate(322, 0); c.scale(wide, 1); c.translate(-322, 0);
  if (id === 'kj' || id === 'shinji') trunk(c, k, 1);
  else if (id === 'brick') BUILDS.brick(c, k, false, false);
  else {
    const w = { ace: 1, comet: 1.12, twine: 0.72, zip: 0.78, volt: 0.92, jun: 0.96 }[id] ?? 1;
    limb(c, k, [300, 424, 80 * w], [322 - 122 * w, 512, 80 * w], [322 - 146 * w, 780, 76 * w]);
    limb(c, k, [322, 322, 62 * w], [322, 430, 122 * w], [322, 780, 128 * w]);
    limb(c, k, [352, 424, 82 * w], [322 + 132 * w, 512, 82 * w], [322 + 156 * w, 780, 78 * w]);
    if (id === 'twine') seam(c, [322, 470], [322, 700], 6, 34);
  }
  c.restore();
}
/** One arm in what they wear on it, from shoulder over elbow to wrist, with a fist (or an open hand) thrown along `ang`. */
export function dressedArm(c: Ctx, id: string, k: Paint, s: Pt, e: Pt, h: Pt, w: number, ang: number, o: { open?: boolean; curl?: number; flip?: number } = {}) {
  const at = (q: number): Pt => [e[0] + (h[0] - e[0]) * q, e[1] + (h[1] - e[1]) * q], r = w * 0.56, flip = o.flip ?? 1, [ca, sa] = [Math.cos(ang), Math.sin(ang)], flat = k.color === k.shade;
  if (id === 'brick') { limb(c, k, [...s, w * 1.2], [...e, w * 1.16], [...h, w]); if (o.open) stoneHand(c, k, h[0] + ca * r, h[1] + sa * r, r * 1.1, ang, o.curl ?? 0.2, flip); else stoneFist(c, k, h[0] + ca * r, h[1] + sa * r, r * 1.2, ang, flip); return; }
  arm(c, k, s, e, h, w);
  if (id === 'twine' && !flat) seam(c, at(0.2), at(0.86), 4, w * 0.3);
  if (id === 'ace' && !flat) bind(c, TAPE, at(0.56), at(1), w * 0.82);
  if (o.open) palm(c, k, h[0] + ca * r * 0.7, h[1] + sa * r * 0.7, r * 0.72, ang, o.curl ?? 0.3, flip); else knuckles(c, k, h[0] + ca * r * 0.7, h[1] + sa * r * 0.7, r, ang, flip);
}
export { DEEP };
