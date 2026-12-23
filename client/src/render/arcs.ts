// What a fist or a foot leaves in the air, for everybody something else: fire, stone and dust, wind, lightning, stardust, thread.
// Each is painted once as a ring; a swing cuts its piece out of it.
import { crescent } from './cinema';
import { field, glow, halo, texture } from './downpour';
import { burn, bursts, hoops, stream } from './fire';
import { canvas, hash, once, poly, TAU, type Ctx } from './paint';
import { ELEMENT, GRAVITY, thread, twinkle } from './powers';
import { boulder, fork } from './sets';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** The rings are this large from the middle to the outer edge. */
const R = 118, SIZE = 240;
const ring = (paint: (c: Ctx) => void) => once(() => { const [cv, c] = canvas(SIZE, SIZE); c.translate(SIZE / 2, SIZE / 2); c.lineCap = c.lineJoin = 'round'; paint(c); return cv; });
/** Soft light in the ring, strongest at `at` of the way out. */
const band = (c: Ctx, rgb: string, a: number, at = 0.86) => {
  const g = c.createRadialGradient(0, 0, R * 0.45, 0, 0, R);
  g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop((at - 0.45) / 0.55, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
};
/** A stroke along the ring, pointed at both ends. */
const streak = (c: Ctx, r: number, a: number, len: number, w: number) => {
  c.beginPath();
  for (let i = 0; i <= 14; i++) { const q = a + (len * i) / 14, d = r + w * Math.sin((i / 14) * Math.PI); c.lineTo(Math.cos(q) * d, Math.sin(q) * d); }
  for (let i = 14; i >= 0; i--) { const q = a + (len * i) / 14, d = r - w * Math.sin((i / 14) * Math.PI); c.lineTo(Math.cos(q) * d, Math.sin(q) * d); }
  c.fill();
};

const WIND = [0, 1].map((n) => ring((c) => {
  band(c, '53,214,180', 0.42, 0.88);
  for (let i = 0; i < 44; i++) { const s = i + n * 50, far = 0.5 + 0.48 * hash(s) ** 0.6; c.fillStyle = i % 5 === 0 ? ELEMENT.zip[0] : i % 3 ? ELEMENT.zip[1] : '#ffffff'; c.globalAlpha = 0.45 + 0.5 * hash(s + 9); streak(c, R * far, hash(s + 20) * TAU, 0.5 + 1.7 * hash(s + 30), 0.6 + 2.6 * hash(s + 40) ** 2); }
}));
const ARC = [0, 1, 2].map((n) => ring((c) => {
  band(c, '60,140,255', 0.5, 0.84);
  for (let j = 0; j < 4; j++) {
    const r = R * (0.88 - j * 0.09), pts = Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * TAU + hash(i + j * 40 + n * 90) * 0.1, d = r + (hash(i * 3 + j * 17 + n * 31) - 0.5) * R * 0.17; return [Math.cos(a) * d, Math.sin(a) * d]; });
    for (const [color, w] of [['rgba(47,123,255,0.5)', 9 - j * 1.6], [ELEMENT.volt[1], 3.6 - j * 0.7], ['#ffffff', 1.5 - j * 0.28]] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.stroke(); }
  }
}));
const GRAVEL = [0, 1].map((n) => ring((c) => {
  const w = 160, a = field(w, w, 8, 1, true), b = field(w, w, 5, 1);
  const dirt = texture(w, w, (x, y) => {
    const i = ((y + n * 37) % w) * w + x, d = Math.hypot(x - 80, y - 80) / 79, k = clamp(1 - Math.abs(d - 0.8) / 0.24), lit = clamp(0.35 + (0.45 - a[i]) * 1.5 + (80 - y) / 320);
    return [74 + lit * 150, 56 + lit * 126, 44 + lit * 96, clamp((k * 1.5 - 0.45 + (b[i] - 0.5) * 1.9 - a[i] * 0.6) * 3) * 235];
  });
  c.drawImage(dirt, -R, -R, R * 2, R * 2);
  for (let i = 0; i < 34; i++) {
    const q = (i / 34) * TAU + hash(i + n * 40) * 0.2, d = R * (0.66 + 0.28 * hash(i + 7 + n)), s = 2 + 6 * hash(i + 15 + n * 5) ** 2, t = hash(i + 25) * TAU;
    const P = (k: number, m: number): [number, number] => [Math.cos(q) * d + Math.cos(t + k) * s * m, Math.sin(q) * d + Math.sin(t + k) * s * m];
    c.fillStyle = '#1b1216'; poly(c, P(0, 1.35), P(1.7, 1.2), P(3.2, 1.35), P(4.6, 1.15)); c.fillStyle = '#7b6354'; poly(c, P(0, 1), P(1.7, 0.85), P(3.2, 1), P(4.6, 0.8)); c.fillStyle = '#cbb294'; poly(c, P(0, 0.8), P(1.7, 0.6), P(3.2, 0.2));
  }
  c.fillStyle = GRAVITY[1]; for (let i = 0; i < 9; i++) { c.globalAlpha = 0.75; streak(c, R * (0.93 + 0.04 * hash(i)), hash(i + 60 + n) * TAU, 0.7 + hash(i + 70), 1.5); }
}));
const DUSTED = [0, 1].map((n) => ring((c) => {
  band(c, '255,63,164', 0.8, 0.76); band(c, '255,190,92', 0.75, 0.88);
  for (let i = 0; i < 30; i++) { c.fillStyle = i % 3 ? '#ffd9ec' : '#ffffff'; c.globalAlpha = 0.7; streak(c, R * (0.74 + 0.22 * hash(i + n * 9)), hash(i + 20 + n) * TAU, 0.3 + 0.9 * hash(i + 30), 0.5 + 1.2 * hash(i + 40)); }
  c.globalAlpha = 1;
  for (let i = 0; i < 46; i++) { const a = hash(i + n * 60) * TAU, d = R * (0.6 + 0.36 * hash(i + 100)); twinkle(c, Math.cos(a) * d, Math.sin(a) * d, 2.5 + 9 * hash(i + 200) ** 3, hash(i) * 2, i % 4 ? '#ffffff' : '#ffe08a'); }
}));
const STRANDS = [0, 1].map((n) => ring((c) => {
  band(c, '40,200,120', 0.45, 0.84);
  for (let j = 0; j < 7; j++) for (const [color, w] of [['#0a3a25', 3.2], [j % 3 ? ELEMENT.twine[1] : '#ffffff', 1.4]] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 80; i++) { const a = (i / 80) * TAU, d = R * (0.62 + j * 0.055) + Math.sin(a * (3 + j) + n * 2 + j * 1.7) * R * 0.03; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.stroke(); }
}));
const LIGHT: Record<string, () => HTMLCanvasElement> = { ace: halo('255,110,30'), brick: halo('176,107,255'), zip: halo('53,214,180'), volt: halo('90,190,255'), comet: halo('255,120,190'), twine: halo('94,255,160') };
/** What it is made of, and how fast that turns inside it. */
const MADE_OF: Record<string, { of: (time: number) => () => HTMLCanvasElement; spin: number; fat: number }> = {
  ace: { of: (t) => hoops()[Math.floor(t / 2) % 14], spin: 0.05, fat: 1.9 }, brick: { of: (t) => GRAVEL[Math.floor(t / 9) & 1], spin: 0.02, fat: 1.35 }, zip: { of: (t) => WIND[Math.floor(t / 7) & 1], spin: 0.3, fat: 1.35 },
  volt: { of: (t) => ARC[Math.floor(t / 5) % 3], spin: 0.13, fat: 1.5 }, comet: { of: (t) => DUSTED[Math.floor(t / 9) & 1], spin: 0.07, fat: 1.35 }, twine: { of: (t) => STRANDS[Math.floor(t / 9) & 1], spin: 0.04, fat: 1.35 },
};
/** The pictures of somebody's swings, to be painted ahead of time. */
export const arcsOf = (id: string): (() => unknown)[] => ({ ace: hoops(), brick: GRAVEL, zip: WIND, volt: ARC, comet: DUSTED, twine: STRANDS } as Record<string, (() => unknown)[]>)[id] ?? [];

/** The path of a blow around (x, y): from one angle to the other, `w` thick. `k` 0..1 how much of it is there, `gone` 0..1 how much has gone again. */
export function sweep(c: Ctx, id: string, x: number, y: number, r: number, from: number, to: number, w: number, k: number, gone: number, time: number) {
  const made = MADE_OF[id];
  if (!made) return crescent(c, x, y, r, from, to, w, k, gone, ELEMENT[id]);
  const a0 = lerp(from, to, gone), a1 = lerp(from, to, k), way = to < from ? -1 : 1, th = w * made.fat * (1 - gone * 0.6), out = r * 1.08;
  if (Math.abs(a1 - a0) < 0.06) return;
  c.save();
  const mid = lerp(a0, a1, 0.62);
  glow(c, LIGHT[id], x + Math.cos(mid) * r * 0.8, y + Math.sin(mid) * r * 0.8, r * 1.1, 0.55 * (1 - gone));
  c.beginPath();
  for (let j = 0; j <= 22; j++) { const a = lerp(a0, a1, j / 22), d = out - out * 0.1 * (1 - Math.sin((j / 22) ** 1.4 * Math.PI)); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  for (let j = 22; j >= 0; j--) { const a = lerp(a0, a1, j / 22), d = out - out * 0.1 - th * Math.sin((j / 22) ** 1.7 * Math.PI) ** 0.8; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  c.clip();
  c.translate(x, y); c.scale(1, way); c.rotate(a1 * way + time * made.spin);
  c.globalAlpha *= Math.min(1, (1 - gone) * 1.8);
  const s = (out * SIZE) / (R * 2);
  c.drawImage(made.of(Math.max(0, time))(), -s, -s, s * 2, s * 2);
  c.restore();
}

const SPLASH = bursts([[0, 60, 40, 30, 0], [0.3, 120, 92, 74, 0.5], [0.7, 190, 160, 130, 0.9], [1, 240, 222, 196, 1]], [88, 70, 62]);
/** A straight blow as far as `far` at height `y`: `k` 1 when it is new, 0 when it is gone; `seed` makes no two alike. */
export function poke(c: Ctx, id: string, y: number, far: number, w: number, k: number, time: number, seed: number) {
  if (k <= 0) return;
  c.save();
  if (LIGHT[id]) glow(c, LIGHT[id], far, y, 34 + w * 2, 0.8 * k);
  if (id === 'ace') { burn(c, far * 0.2, y + 1, w * 0.95 * (0.5 + 0.5 * k), 0.02, time * 1.6 + seed * 9, (far * 1.35) / (w * 0.95)); burn(c, far * 0.7, y, w * 0.9 * k, -0.5, time * 1.6 + seed * 5, 4.4); burn(c, far * 0.7, y, w * 0.9 * k, 0.45, time * 1.6 + seed * 3, 4); }
  else if (id === 'brick') {
    const g = clamp(1 - k), n = Math.min(13, 3 + Math.floor(g * 9)), r = w * 2.7;
    c.globalAlpha *= Math.min(1, k * 1.6); c.drawImage(SPLASH[n](), far - r, y - r, r * 2, r * 2);
    c.globalAlpha *= 0.9; c.strokeStyle = GRAVITY[1]; c.lineWidth = 3.4 * k; c.beginPath(); c.ellipse(far + 6 * g, y, 5 + 8 * g, 14 + 22 * g, 0, 0, TAU); c.stroke();
  } else if (id === 'zip') for (const [i, d] of [-7, 0, 6].entries()) { c.globalAlpha = k; c.fillStyle = i === 1 ? '#ffffff' : ELEMENT.zip[1]; const l = far * (i === 1 ? 1.5 : 1.1), h = w * (i === 1 ? 0.34 : 0.22) * k, x = far * 0.1 + i * 5; poly(c, [x, y + d], [x + l * 0.72, y + d * 0.6 - h], [x + l, y + d * 0.3], [x + l * 0.72, y + d * 0.6 + h]); }
  else if (id === 'volt') { for (let i = 0; i < 2; i++) fork(c, far * 0.24, y + 3, far + 14, y + (i ? 9 : -8), w * 0.9 * k + 1, seed * 7 + i + Math.floor(time / 5)); }
  else if (id === 'comet') { stream(c, far * 0.1, y, far * 1.15, w * 0.95 * k, time + seed * 7, ['#ff3fa4', '#ffab5c', '#fff3c8']); twinkle(c, far + 4, y, (16 + w * 1.6) * k, seed + time * 0.03, '#ffffff'); }
  else thread(c, 12, y, far + 16, y, 5 * k, 2 * k);
  c.restore();
}

/** Something that flies up along the ground from `from` to `to`: `k` 0..1 how far it has come, `a` how strong it is. */
export function trail(c: Ctx, id: string, from: number, to: number, k: number, a: number, time: number, seed = 0) {
  if (a <= 0 || k <= 0) return;
  const n = 7, end = lerp(from, to, k);
  c.save();
  if (LIGHT[id]) glow(c, LIGHT[id], (from + end) / 2, -8, Math.abs(end - from) * 0.7 + 20, 0.7 * a);
  for (let i = 0; i < n; i++) {
    const q = (i + 0.5) / n, x = lerp(from, end, q), rise = a * (0.55 + 0.45 * hash(i + seed)) * (0.55 + 0.45 * q);
    if (id === 'ace') burn(c, x, 3, 7.5 * rise, -Math.PI / 2 + (from - end) * 0.002, time + i * 9 + seed, 5.4);
    else if (id === 'brick') boulder(c, i + seed, x, 5 - 15 * rise, 9 * rise, i + seed);
  }
  if (id === 'volt') for (let i = 0; i < 3; i++) fork(c, from, -4, end, -5 - i * 3, 9 * a, Math.floor(time / 5) * 3 + i + seed);
  c.restore();
}
