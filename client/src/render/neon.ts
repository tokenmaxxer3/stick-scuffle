// Bent glass and painted steel: letters, stick figures and boxes for everything that glows in this city, on the roofs and in the menu.
import { canvas, hash, once, TAU, type Ctx } from './paint';

export const NEON = { red: '#ff4a33', teal: '#46e8c6', amber: '#ffb046', cream: '#fff0c8', violet: '#b98cff' };

/** A glass tube: a wide halo, the colored glass, then a white-hot core. */
export function tube(c: Ctx, color: string, path: () => void, width = 3.4) {
  c.lineCap = c.lineJoin = 'round';
  c.shadowColor = color;
  for (const [w, stroke, blur] of [[width, color, 26], [width, color, 9], [width * 0.36, '#fff6ea', 0]] as const) {
    c.shadowBlur = blur;
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.beginPath();
    path();
    c.stroke();
  }
}

/** The same tube with the power off: smoky glass, one thin reflection. */
export function glass(c: Ctx, color: string, path: () => void, width = 3.4, a = 0.34) {
  c.lineCap = c.lineJoin = 'round';
  c.shadowBlur = 0;
  for (const [w, stroke, alpha] of [[width * 1.5, '#05090a', 0.85], [width, color, a], [width * 0.22, '#ffffff', a * 0.7]] as const) {
    c.strokeStyle = stroke; c.lineWidth = w; c.globalAlpha = alpha;
    c.beginPath(); path(); c.stroke();
  }
  c.globalAlpha = 1;
}

/** Letters bent out of tube, on a 10 by 14 grid. */
export const GLYPHS: Record<string, number[][]> = {
  A: [[0, 14, 5, 0, 10, 14], [2, 9, 8, 9]], B: [[0, 0, 7, 0, 9, 2, 9, 5, 7, 7, 0, 7, 0, 0], [7, 7, 10, 9, 10, 12, 8, 14, 0, 14, 0, 7]],
  C: [[10, 2, 8, 0, 2, 0, 0, 3, 0, 11, 2, 14, 8, 14, 10, 12]], D: [[0, 0, 6, 0, 10, 4, 10, 10, 6, 14, 0, 14, 0, 0]],
  E: [[10, 0, 0, 0, 0, 14, 10, 14], [0, 7, 7, 7]], F: [[10, 0, 0, 0, 0, 14], [0, 7, 7, 7]],
  G: [[10, 2, 8, 0, 2, 0, 0, 3, 0, 11, 2, 14, 8, 14, 10, 11, 10, 8, 6, 8]], H: [[0, 0, 0, 14], [10, 0, 10, 14], [0, 7, 10, 7]],
  I: [[5, 0, 5, 14]], J: [[9, 0, 9, 11, 7, 14, 3, 14, 0, 11]], K: [[0, 0, 0, 14], [10, 0, 0, 8], [3.4, 5.4, 10, 14]], L: [[0, 0, 0, 14, 10, 14]],
  M: [[0, 14, 0, 0, 5, 8, 10, 0, 10, 14]], N: [[0, 14, 0, 0, 10, 14, 10, 0]], O: [[2, 0, 8, 0, 10, 3, 10, 11, 8, 14, 2, 14, 0, 11, 0, 3, 2, 0]],
  P: [[0, 14, 0, 0, 7, 0, 10, 2, 10, 6, 7, 8, 0, 8]], R: [[0, 14, 0, 0, 7, 0, 10, 2, 10, 6, 7, 8, 0, 8], [5, 8, 10, 14]],
  S: [[10, 2, 8, 0, 2, 0, 0, 3, 2, 6, 8, 8, 10, 11, 8, 14, 2, 14, 0, 12]], T: [[0, 0, 10, 0], [5, 0, 5, 14]],
  U: [[0, 0, 0, 11, 2, 14, 8, 14, 10, 11, 10, 0]], V: [[0, 0, 5, 14, 10, 0]], W: [[0, 0, 2, 14, 5, 5, 8, 14, 10, 0]], Y: [[0, 0, 5, 7, 10, 0], [5, 7, 5, 14]],
  0: [[2, 0, 8, 0, 10, 3, 10, 11, 8, 14, 2, 14, 0, 11, 0, 3, 2, 0]], 1: [[2, 3, 6, 0, 6, 14]], 2: [[0, 3, 2, 0, 8, 0, 10, 3, 9, 6, 0, 14, 10, 14]],
  3: [[0, 1, 3, 0, 8, 0, 10, 3, 8, 7, 4, 7], [8, 7, 10, 11, 8, 14, 2, 14, 0, 12]], 4: [[8, 14, 8, 0, 0, 10, 10, 10]], 5: [[10, 0, 1, 0, 0, 6, 7, 6, 10, 8, 10, 12, 8, 14, 0, 14]],
  6: [[9, 0, 3, 0, 0, 5, 0, 11, 2, 14, 8, 14, 10, 11, 10, 8, 8, 6, 0, 7]], 7: [[0, 0, 10, 0, 4, 14]],
  8: [[2, 7, 0, 4, 2, 0, 8, 0, 10, 4, 8, 7, 2, 7, 0, 10, 2, 14, 8, 14, 10, 10, 8, 7]], 9: [[1, 14, 7, 14, 10, 9, 10, 3, 8, 0, 2, 0, 0, 3, 0, 6, 2, 8, 10, 7]],
};
/** Traces `text` with its first letter's corner at (x, y), each letter `dx`, `dy` further on. A space is just the step. */
export function word(c: Ctx, text: string, x: number, y: number, s: number, dx: number, dy: number) {
  [...text].forEach((ch, i) => GLYPHS[ch]?.forEach((line) => {
    for (let k = 0; k < line.length; k += 2) c[k ? 'lineTo' : 'moveTo'](x + i * dx + line[k] * s, y + i * dy + line[k + 1] * s);
  }));
}

/** A stick figure bent out of tube: head, neck, hip, then elbow and hand twice, knee and foot twice. Feet at y = 0, x is forward. */
export type Bent = [hx: number, hy: number, nx: number, ny: number, px: number, py: number, ...limbs: number[]];
export const POSES = {
  guard: [4, -58, 2, -47, 0, -27, 9, -37, 18, -47, 6, -35, 13, -41, 9, -14, 8, 0, -7, -14, -12, 0],
  bob: [4, -55, 2, -44, 0, -25, 10, -35, 18, -45, 6, -33, 13, -38, 11, -13, 8, 0, -8, -13, -12, 0],
  back: [-6, -56, -5, -45, -1, -26, -14, -37, -2, -40, 6, -38, 14, -43, 9, -14, 11, 0, -9, -13, -14, 0],
  jab: [12, -55, 9, -45, 1, -27, 22, -46, 37, -48, 4, -36, 12, -42, 14, -14, 15, 0, -9, -13, -18, 0],
  kick: [-12, -52, -8, -43, 0, -28, -15, -33, -7, -27, -17, -40, -25, -34, 17, -36, 35, -48, -2, -14, -4, 0],
  duck: [6, -37, 3, -28, -4, -15, 11, -20, 17, -31, 7, -18, 14, -26, 8, -14, 9, 0, -14, -10, -13, 0],
  hurt: [-15, -52, -9, -44, -1, -27, 3, -41, 13, -36, -16, -36, -22, -27, 7, -15, 12, -2, -7, -14, -9, 0],
  upper: [2, -60, 1, -49, 0, -29, 11, -52, 13, -70, -8, -40, -12, -30, 7, -15, 6, 0, -6, -15, -10, -2],
  arms: [0, -59, 0, -48, 0, -28, 11, -52, 15, -67, -11, -52, -15, -67, 5, -14, 8, 0, -5, -14, -8, 0],
  flex: [0, -59, 0, -48, 0, -28, 13, -47, 11, -60, -13, -47, -11, -60, 5, -14, 9, 0, -5, -14, -9, 0],
  hips: [0, -59, 0, -48, 0, -28, 11, -39, 3, -29, -11, -39, -3, -29, 5, -14, 9, 0, -5, -14, -9, 0],
} satisfies Record<string, Bent>;
/** Traces a figure standing at (x, y), looking `way` (1 or -1). */
export function man(c: Ctx, p: readonly number[], x: number, y: number, s: number, way: number) {
  const at = (i: number) => [x + p[i] * s * way, y + p[i + 1] * s] as const, r = 8 * s, [hx, hy] = at(0);
  c.moveTo(hx + r, hy); c.arc(hx, hy, r, 0, TAU);
  c.moveTo(...at(2)); c.lineTo(...at(4));
  for (const [from, to] of [[2, 6], [2, 10], [4, 14], [4, 18]]) { c.moveTo(...at(from)); c.lineTo(...at(to)); c.lineTo(...at(to + 2)); }
}

/** A picture painted once, twice as sharp as it is large. */
export const sign = (w: number, h: number, draw: (c: Ctx) => void, k = 2) => once(() => {
  const [cv, c] = canvas(w * k, h * k);
  c.scale(k, k);
  draw(c);
  return cv;
});

/** The steel box behind the tubes: ribbed, riveted, rusty where the water runs. */
export function box(c: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  c.save();
  c.lineWidth = 7; c.strokeStyle = '#05080b'; c.beginPath(); c.roundRect(x, y, w, h, 5); c.stroke();
  c.shadowColor = 'rgba(0,4,6,0.8)'; c.shadowBlur = 16; c.shadowOffsetY = 6;
  c.fillStyle = '#0c1416';
  c.beginPath(); c.roundRect(x, y, w, h, 5); c.fill();
  c.restore();
  c.save();
  c.beginPath(); c.roundRect(x, y, w, h, 5); c.clip();
  const g = c.createLinearGradient(x, y, x + w * 0.25, y + h);
  g.addColorStop(0, '#1b292b'); g.addColorStop(0.45, '#111a1c'); g.addColorStop(1, '#090f11');
  c.fillStyle = g; c.fillRect(x, y, w, h);
  for (let i = x + 12; i < x + w; i += 12) { c.fillStyle = 'rgba(0,0,0,0.26)'; c.fillRect(i, y, 1.5, h); c.fillStyle = 'rgba(190,230,220,0.045)'; c.fillRect(i + 1.5, y, 1, h); }
  for (let i = 0; i < w / 14; i++) { // rust runs down from the rivets and the top edge
    const rx = x + hash(seed + i * 3.1) * w, l = h * (0.12 + 0.55 * hash(seed + i * 5.3) ** 2), rw = 1 + 4 * hash(seed + i * 7.7);
    const r = c.createLinearGradient(0, y, 0, y + l);
    r.addColorStop(0, `rgba(148,74,34,${0.16 + 0.2 * hash(seed + i)})`); r.addColorStop(1, 'rgba(120,58,28,0)');
    c.fillStyle = r; c.fillRect(rx, y, rw, l);
  }
  for (let i = 0; i < w * h / 260; i++) { c.fillStyle = hash(seed + i * 1.7) < 0.5 ? 'rgba(0,0,0,0.2)' : 'rgba(200,235,225,0.06)'; c.fillRect(x + hash(seed + i * 2.3) * w, y + hash(seed + i * 4.9) * h, 1 + 2 * hash(i + seed), 1); }
  c.restore();
  c.lineWidth = 3.4; c.strokeStyle = '#2b3d3c'; c.beginPath(); c.roundRect(x + 1.7, y + 1.7, w - 3.4, h - 3.4, 4); c.stroke();
  c.lineWidth = 1.1; c.strokeStyle = 'rgba(176,214,204,0.62)'; c.beginPath(); c.moveTo(x + 3, y + h - 4); c.lineTo(x + 3, y + 4); c.lineTo(x + 5, y + 1); c.lineTo(x + w - 5, y + 1); c.stroke();
  for (const [px, py] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) {
    c.fillStyle = '#05090a'; c.beginPath(); c.arc(x + px + 0.6, y + py + 0.9, 2.7, 0, TAU); c.fill();
    c.fillStyle = '#6f8781'; c.beginPath(); c.arc(x + px, y + py, 2.1, 0, TAU); c.fill();
    c.fillStyle = '#c6dcd5'; c.beginPath(); c.arc(x + px - 0.6, y + py - 0.7, 0.8, 0, TAU); c.fill();
  }
}
