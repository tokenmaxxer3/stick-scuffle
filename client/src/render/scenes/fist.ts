// His fist, up close: split and scarred, and once more made of nothing but light. And what it does to the picture itself when the scene is over.
import { knuckles } from '../bust';
import { clamp, out } from '../cinema';
import { blob, ink, type Pt } from '../kj';
import { canvas, hash, once, poly, TAU, type Ctx } from '../paint';
import { shadowOf, type Paint } from '../portrait';
import { CYAN, ICE, NIGHT, surge } from '../shinji';

/** His fist once it is lit, and the arm it lights. */
export const LIT: Paint = { color: '#ffc21c', shade: '#c46a04', light: '#fffbe0', rim: '#ffffff' };

/** That fist: scarred, split over the knuckles, and in one piece with the arm behind it. 100 pixels to a unit, its middle at (210, 125). */
export const FIST = once(() => {
  const [cv, c] = canvas(884, 650), r = 100;
  c.scale(2.6, 2.6); c.translate(210, 125); knuckles(c, LIT, 0, 0, r, 0);
  const S = (...pts: Pt[]) => pts.map(([a, b]) => [a * r, b * r] as Pt), wrist = blob(S([-1.9, -0.28], [-1.2, -0.37], [-0.7, -0.62], [-0.42, -0.5], [-0.4, 0.4], [-0.7, 0.5], [-1.2, 0.36], [-1.9, 0.3]), 5);
  const g = c.createLinearGradient(-1.7 * r, 0, -0.4 * r, 0); g.addColorStop(0, 'rgba(238,160,28,0)'); g.addColorStop(0.45, '#eda01c'); g.addColorStop(0.8, 'rgba(250,184,32,0.8)'); g.addColorStop(1, 'rgba(255,194,40,0)');
  c.fillStyle = g; c.fill(wrist);
  c.save(); c.clip(wrist); const v = c.createLinearGradient(0, -0.4 * r, 0, 0.5 * r); v.addColorStop(0, 'rgba(255,246,200,0.5)'); v.addColorStop(0.4, 'rgba(255,246,200,0)'); v.addColorStop(0.6, 'rgba(110,44,0,0)'); v.addColorStop(1, 'rgba(110,44,0,0.75)'); c.fillStyle = v; for (let i = 0; i < 40; i++) { c.globalAlpha = Math.sin((Math.PI * (i + 0.5)) / 40); c.fillRect((-1.75 + i * 0.035) * r, -r, r * 0.036, 2 * r); } c.restore();
  for (const [i, k] of [-0.72, -0.27, 0.17, 0.58].entries()) { // sinews, standing out
    c.fillStyle = 'rgba(92,34,0,0.85)'; ink(c, S([-1.75, k * 0.3], [-1, k * 0.42 + 0.03], [-0.3, k * 0.86], [0.12, k + 0.06]), r * 0.052, 0.6);
    c.fillStyle = 'rgba(255,248,214,0.75)'; ink(c, S([-1.3, k * 0.32 - 0.05], [-0.8, k * 0.5 - 0.05], [-0.2, k * 0.88 - 0.05]), r * 0.03, 0.6);
    c.fillStyle = '#7a0a10'; ink(c, S([0.4 + 0.1 * hash(i), k - 0.16], [0.52, k - 0.04], [0.46, k + 0.12]), r * 0.08, 0.5); c.fillStyle = '#d8303a'; ink(c, S([0.43 + 0.1 * hash(i), k - 0.1], [0.52, k - 0.02], [0.48, k + 0.06]), r * 0.03, 0.5); // split skin
  }
  c.fillStyle = 'rgba(92,34,0,0.8)'; for (const [a, b] of [[[-0.5, -0.34], [-0.16, -0.62]], [[-0.62, 0.12], [-0.34, -0.12]], [[-0.2, 0.18], [0.02, 0.34]], [[0.3, 0.5], [0.5, 0.66]]] as [Pt, Pt][]) ink(c, S(a, [(a[0] + b[0]) / 2 + 0.03, (a[1] + b[1]) / 2], b), r * 0.03); // old ones
  c.fillStyle = '#8e0b19'; for (let i = 0; i < 26; i++) { const px = 0.95 - 1.5 * hash(i + 2) ** 2, py = -0.75 + 1.5 * hash(i + 30), q = r * (0.012 + 0.05 * hash(i + 60) ** 3); c.beginPath(); c.ellipse(px * r, py * r, q * (1 + 2.5 * hash(i)), q, Math.PI + (hash(i + 4) - 0.5), 0, TAU); c.fill(); }
  return cv;
});
export const fist = (c: Ctx, x: number, y: number, r: number, ang: number, flip = 1) => { c.save(); c.translate(x, y); c.rotate(ang); c.scale(r / 100, (r / 100) * flip); c.drawImage(FIST(), -210, -125, 340, 250); c.restore(); };

/** His fist again, made of nothing but light. */
export const GHOST = once(() => {
  const img = FIST(), [cv, c] = canvas(img.width, img.height);
  c.drawImage(img, 0, 0);
  for (const [how, color] of [['color', '#25c4ff'], ['multiply', '#d9f6ff'], ['screen', '#0c5f8c']] as [GlobalCompositeOperation, string][]) { c.globalCompositeOperation = how; c.fillStyle = color; c.fillRect(0, 0, cv.width, cv.height); }
  c.globalCompositeOperation = 'destination-in'; c.drawImage(img, 0, 0);
  return cv;
}), GHOST_C = once(() => shadowOf(FIST(), ICE));
export const ghost = (c: Ctx, x: number, y: number, r: number, ang: number, a: number) => { c.save(); c.globalAlpha = clamp(a); c.translate(x, y); c.rotate(ang); c.scale(r / 100, (r / 100) * (Math.cos(ang) < 0 ? -1 : 1)); c.drawImage(GHOST_C(), -219, -131, 354, 262); c.drawImage(GHOST(), -210, -125, 340, 250); c.restore(); };

/** The picture gets what they got: hit after hit from nobody, straight through it, until there is none left. */
const DENTS: [at: number, x: number, y: number, r: number][] = [[0, 0.64, 0.38, 0.17], [5, 0.27, 0.6, 0.16], [9, 0.8, 0.72, 0.19], [12, 0.44, 0.2, 0.18], [14, 0.12, 0.24, 0.17], [16, 0.52, 0.56, 2.2]];
const paper = once(() => canvas(1, 1));
export function pummel(ctx: Ctx, w: number, h: number, age: number, last: HTMLCanvasElement) {
  if (age < 0 || age > 34) return;
  const [cv, c] = paper(), hits = DENTS.filter(([at]) => at <= age);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const star = (i: number, m: number, d = 0) => { const [at, x, y, size] = DENTS[i], r = h * size * out((age - at + 1) / (size > 1 ? 17 : 6)) * m + d; c.beginPath(); for (let j = 0; j < 30; j++) { const a = (j / 30) * TAU + i, q = r * (j % 2 ? 0.66 : 0.92 + 0.34 * hash(i * 30 + j)); c.lineTo(x * w + Math.cos(a) * q, y * h + Math.sin(a) * q); } c.fill(); };
  c.globalCompositeOperation = 'copy'; c.drawImage(last, 0, 0); c.globalCompositeOperation = 'source-over';
  const since = age - hits[hits.length - 1][0], u = h / 390;
  for (const [m, d, color] of [[1.28, 9 * u, 'rgba(4,7,13,0.85)'], [1.12, 5 * u, CYAN], [1.05, 2 * u, '#ffffff']] as const) { c.fillStyle = color; hits.forEach((_, i) => star(i, m, d)); }
  hits.forEach(([at, x, y], i) => { for (let j = 0; j < 5; j++) { const a = j * 1.26 + i, l = h * (0.2 + 0.24 * hash(i * 5 + j)); surge(c, x * w, y * h, x * w + Math.cos(a) * l, y * h + Math.sin(a) * l, i * 9 + j + ((age - at) >> 2), 9 * u); } });
  c.globalCompositeOperation = 'destination-out'; hits.forEach((_, i) => star(i, 1)); c.globalCompositeOperation = 'source-over';
  const push = Math.max(0, 1 - since / 4) * h * 0.022;
  ctx.drawImage(cv, Math.cos(age * 2.4) * push, Math.sin(age * 2.4) * push);
  DENTS.forEach(([at, x, y, size], i) => { // and the hand that made it, for as long as you can see one
    const q = age - at, a = i * 2.4 + 0.7; if (q < -2 || q > 5) return;
    const d = q < 0 ? h * 0.3 : 0; ghost(ctx, x * w - Math.cos(a) * d, y * h - Math.sin(a) * d, h * (size > 1 ? 0.3 : 0.12), a, q < 0 ? 0.6 : 1 - q / 6);
    for (let j = 0; q >= 0 && j < 9; j++) { const b = hash(i * 9 + j) * TAU, e = h * (0.08 + 0.09 * q) * (0.6 + hash(j + 4)), r = h * 0.018 * (1 + hash(i + j)); ctx.fillStyle = j % 3 ? '#ffffff' : NIGHT; ctx.globalAlpha = 1 - q / 6; poly(ctx, [x * w + Math.cos(b) * e - r, y * h + Math.sin(b) * e], [x * w + Math.cos(b) * e + r * 0.4, y * h + Math.sin(b) * e - r], [x * w + Math.cos(b) * e + r, y * h + Math.sin(b) * e + r * 0.7]); }
    ctx.globalAlpha = 1;
  });
}
