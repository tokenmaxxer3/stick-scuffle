// Where Ace boxes: a ring on top of a rock that stands above the clouds. It is night there until he brings the morning down with him.
import { lerp, ramp } from './cinema';
import { halo } from './downpour';
import { ink, tube, type Pt } from './kj';
import { canvas, hash, once, poly, TAU, type Ctx } from './paint';

/** The picture is wider than the screen: a camera moves over it. Feet in the middle of the ring stand on `FL`. */
export const WIDE = 1200, HIGH = 585, FL = 432;
const RES = 1.6, BACK = 386, FRONT = 480, SEA = 322;
/** The four posts: where they stand and how tall they are. The two at the back first. */
export const POSTS: [x: number, y: number, tall: number][] = [[300, BACK, 104], [900, BACK, 104], [128, FRONT, 144], [1072, FRONT, 144]];

/** The same place in another light. */
interface Light { sky: string[]; stars: number; sun: [color: string, glow: string, a: number]; far: string[][]; near: string[]; rock: [lit: string, body: string, deep: string]; mat: [far: string, near: string]; worn: string; print: string; rope: [light: string, dark: string]; post: [lit: string, body: string]; skirt: [top: string, low: string] }
const COLD: Light = {
  sky: ['#050720', '#0c1140', '#262a6a', '#564a8c'], stars: 1, sun: ['#ffffff', '120,130,220', 0.3], far: [['#6f74b8', '#454a92', '#30336f'], ['#5a62ab', '#353a7e', '#242759']], near: ['#4b539c', '#292d69', '#191b46'],
  rock: ['#3d4178', '#1d1f45', '#10112b'], mat: ['#39406f', '#5a6394'], worn: 'rgba(18,20,54,0.4)', print: 'rgba(28,24,66,0.62)', rope: ['#8d97cf', '#14163a'], post: ['#6a72b0', '#1a1c45'], skirt: ['#20234f', '#0c0d26'],
};
/** With four fires burning on its posts. */
const WARM: Light = {
  sky: ['#0a0620', '#1d0e3c', '#4a1f52', '#93415a'], stars: 0.5, sun: ['#ffffff', '255,120,60', 0.16], far: [['#a8657e', '#653b6a', '#43285a'], ['#8f4a63', '#4d2a56', '#331d47']], near: ['#c06a4c', '#592a45', '#2f1734'],
  rock: ['#a4563a', '#3d1b30', '#1b0c1e'], mat: ['#8f553f', '#d08a52'], worn: 'rgba(60,18,20,0.4)', print: 'rgba(110,26,22,0.62)', rope: ['#ffc27a', '#3a121c'], post: ['#e78a4c', '#3c1626'], skirt: ['#5a2030', '#210c18'],
};
const DAY: Light = {
  sky: ['#4f8fc4', '#8fc3d6', '#ffe3a6', '#ffc06a'], stars: 0, sun: ['#fffdf0', '255,214,120', 1], far: [['#fff3cf', '#f3b98a', '#c98a86'], ['#ffeec2', '#eca577', '#b5757a']], near: ['#fff6dc', '#efb083', '#b77a80'],
  rock: ['#ffc07c', '#9a5648', '#54303c'], mat: ['#f3cf9c', '#ffe9c4'], worn: 'rgba(150,80,50,0.28)', print: 'rgba(40,10,10,0.86)', rope: ['#fff0c8', '#7a3040'], post: ['#ffd08c', '#7a3a3e'], skirt: ['#a8413a', '#5e2430'],
};

/** A row of clouds seen from above: light on their heads, shade between them. Everything below them is cloud too. */
function heap(c: Ctx, y: number, size: number, seed: number, colors: readonly string[], wide = WIDE, high = HIGH) {
  const balls: number[][] = [];
  for (let i = -1; i <= wide / size + 1; i++) for (let j = 0; j < 6; j++) { const k = hash(seed + i * 7 + j * 1.3); const x = (i + hash(seed + i * 11 + j * 3)) * size * 1.05, q = y - size * 0.34 * hash(seed + i * 5) - size * 0.2 * k, r = size * (0.2 + 0.26 * hash(seed + i * 13 + j * 5)); balls.push([x, q, r], [x + size * 0.3, q + size * 0.34, size * 0.4], [x + size * 0.75, y + size * 0.3, size * 0.4]); }
  for (const [n, [dx, dy, m]] of [[0, 0, 1], [size * -0.015, size * 0.055, 0.98], [size * -0.03, size * 0.24, 0.9]].entries()) {
    c.fillStyle = colors[n]; c.beginPath();
    for (const [x, q, r] of balls) { c.moveTo(x + dx + r * m, q + dy); c.arc(x + dx, q + dy, r * m, 0, TAU); }
    c.fill(); c.fillRect(-20, y + dy + size * 0.28, wide + 40, high);
  }
}
/** A pillar of rock standing in the clouds: `top` its flat head, light on one side. */
function pillar(c: Ctx, x: number, top: number, w: number, low: number, seed: number, [lit, body, deep]: Light['rock']) {
  const side = (s: number, k: number): Pt => [x + s * w * (0.5 - 0.1 * Math.sin(k * 3) + 0.05 * hash(seed + k * 9 + s)) * (1 - 0.16 * k), lerp(top, low, k)], ks = [0, 0.14, 0.3, 0.48, 0.66, 0.84, 1];
  c.fillStyle = body; poly(c, ...ks.map((k) => side(-1, k)), ...[...ks].reverse().map((k) => side(1, k)));
  c.fillStyle = deep; poly(c, ...ks.map((k, i): Pt => { const [px, py] = side(-1, k); return [px + w * (0.3 + 0.12 * (i % 2)), py]; }), ...[...ks].reverse().map((k) => side(-1, k)));
  c.fillStyle = lit; for (let i = 0; i < 6; i++) { const k = 0.05 + 0.8 * hash(seed + i * 3), px = x + w * (0.08 + 0.32 * hash(seed + i * 5)), h = (low - top) * (0.1 + 0.16 * hash(seed + i * 7)); ink(c, [[px, lerp(top, low, k)], [px - w * 0.02, lerp(top, low, k) + h * 0.5], [px - w * 0.05, lerp(top, low, k) + h]], w * 0.05, 0.4); }
}
function heaven(c: Ctx, L: Light, wide: number, sea: number, sx: number, sy: number, r: number) {
  c.fillStyle = ramp(c, 0, 0, 0, sea, ...L.sky); c.fillRect(0, 0, wide, sea + 60);
  for (let i = 0; i < 260 * L.stars; i++) { c.globalAlpha = 0.2 + 0.75 * hash(i + 4) ** 2; c.fillStyle = i % 6 ? '#dfe6ff' : '#ffdcc4'; c.beginPath(); c.arc(hash(i) * wide, sea * 0.9 * hash(i + 60) ** 1.1, 0.5 + 1.3 * hash(i + 9) ** 4, 0, TAU); c.fill(); } c.globalAlpha = 1;
  const light = halo(L.sun[1]); for (const [m, a] of [[9, 0.8], [3.4, 1]]) { c.globalAlpha = L.sun[2] * a; c.drawImage(light(), sx - r * m, sy - r * m, r * m * 2, r * m * 2); } c.globalAlpha = 1;
  if (L.sun[2] >= 1) { c.fillStyle = L.sun[0]; c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.fill(); }
}

/** The bone of a wing on side `s`, `t` 0..1 from the shoulder out. Around the neck of whoever has it, 1 for a unit; `o` is how far it is open. */
export const bone = (s: number, t: number, o = 1): Pt => [s * (6 + 134 * t * lerp(0.3, 1, o)), -4 - 70 * Math.sin(t * 2.1) * lerp(0.55, 1, o)];
/** The feathers that hang on it: number `i` of 8. The bird on the floor has the same ones as he does. */
export const FEATHERS = 8;
export function feather(s: number, i: number, o = 1, sway = 0): Pt[] {
  const t = (i + 0.5) / FEATHERS, [x, y] = bone(1, t, o), a = lerp(1.5, lerp(1.3, -0.32, o), t ** 0.9) + sway, l = 62 + 62 * Math.sin(t * 2.5);
  return [[0, 0], [0.4, 0.05], [0.75, 0], [1, -0.07]].map(([k, bow]): Pt => [s * (x + Math.cos(a) * l * k + Math.sin(a) * l * bow), y + Math.sin(a) * l * k - Math.cos(a) * l * bow]);
}
/** The whole bird, flat, in one color. */
export function bird(c: Ctx, x: number, y: number, k: number, color: string, squash = 1) {
  c.save(); c.translate(x, y); c.scale(k, k * squash); c.fillStyle = color;
  for (const s of [-1, 1]) {
    for (let i = 0; i < FEATHERS; i++) { const p = feather(s, i); c.fill(tube(p.map(([px, py], j) => [px, py, [9, 14, 12, 1][j]]), 5)); }
    c.fill(tube([0, 0.3, 0.65, 1].map((t, j) => [...bone(s, t), [9, 12, 10, 4][j]]), 5));
  }
  for (const a of [-0.34, 0, 0.34]) c.fill(tube([[0, 34, 8], [Math.sin(a) * 40, 34 + Math.cos(a) * 40, 13], [Math.sin(a) * 86, 34 + Math.cos(a) * 82, 2]], 5)); // its tail
  c.restore();
}

/** Where the ropes run: from post `a` to post `b`, `n` of 3 from below. */
const rope = (a: number, b: number, n: number, sag = 3): [Pt, Pt, Pt] => { const [p, q] = [POSTS[a], POSTS[b]], k = 0.32 + 0.28 * n, l: Pt = [p[0], p[1] - p[2] * k], r: Pt = [q[0], q[1] - q[2] * k]; return [l, [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 + sag], r]; };
const cord = (c: Ctx, [a, m, b]: [Pt, Pt, Pt], w: number, [light, dark]: readonly [string, string]) => { c.lineCap = 'round'; for (const [color, lw, dy] of [[dark, w * 1.7, w * 0.25], [light, w * 0.7, -w * 0.2]] as const) { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); c.moveTo(a[0], a[1] + dy); c.quadraticCurveTo(m[0], m[1] * 2 - (a[1] + b[1]) / 2 + dy, b[0], b[1] + dy); c.stroke(); } };
function post(c: Ctx, n: number, [lit, body]: Light['post']) {
  const [x, y, h] = POSTS[n], w = h * 0.12;
  c.fillStyle = '#0c0716'; c.fillRect(x - w * 0.62, y - h * 1.02, w * 1.24, h * 1.04);
  c.fillStyle = body; c.fillRect(x - w * 0.5, y - h, w, h); c.fillStyle = lit; c.fillRect(x + w * 0.12, y - h, w * 0.24, h);
  c.fillStyle = '#0c0716'; poly(c, [x - w * 1.35, y - h * 1.17], [x + w * 1.35, y - h * 1.17], [x + w * 0.7, y - h * 0.99], [x - w * 0.7, y - h * 0.99]); // the bowl on top of it
  c.fillStyle = body; poly(c, [x - w * 1.1, y - h * 1.15], [x + w * 1.1, y - h * 1.15], [x + w * 0.6, y - h * 1.01], [x - w * 0.6, y - h * 1.01]); c.fillStyle = lit; poly(c, [x + w * 0.4, y - h * 1.15], [x + w * 1.1, y - h * 1.15], [x + w * 0.6, y - h * 1.01], [x + w * 0.3, y - h * 1.01]);
}
/** The top of the bowl on post `n`, where the fire sits. */
export const bowl = (n: number): Pt => [POSTS[n][0], POSTS[n][1] - POSTS[n][2] * 1.14];

const ring = (L: Light, burnt = false) => once(() => {
  const [cv, c] = canvas(WIDE * RES, HIGH * RES); c.scale(RES, RES);
  heaven(c, L, WIDE, SEA, 690, SEA - 30, 44);
  heap(c, SEA + 4, 62, 3, L.far[0]);
  pillar(c, 206, SEA - 46, 58, SEA + 60, 4, L.rock); pillar(c, 1010, SEA - 74, 74, SEA + 60, 9, L.rock); pillar(c, 1096, SEA - 22, 40, SEA + 60, 14, L.rock);
  heap(c, SEA + 34, 104, 21, L.far[1]);
  c.fillStyle = L.rock[1]; poly(c, [52, HIGH], [70, FRONT + 14], [250, BACK - 1], [950, BACK - 1], [1130, FRONT + 14], [1148, HIGH]); // the rock it stands on
  for (const n of [0, 1, 2]) cord(c, rope(0, 1, n), 2.6, L.rope);
  post(c, 0, L.post); post(c, 1, L.post);
  // The floor, and the bird on it that hardly anybody ever sees.
  const [bl, br, fl, fr] = [POSTS[0][0], POSTS[1][0], POSTS[2][0], POSTS[3][0]];
  c.fillStyle = '#0c0716'; poly(c, [bl - 5, BACK - 2.5], [br + 5, BACK - 2.5], [fr + 9, FRONT + 4], [fl - 9, FRONT + 4]);
  c.save(); c.beginPath(); for (const p of [[bl, BACK], [br, BACK], [fr, FRONT], [fl, FRONT]] as Pt[]) c.lineTo(...p); c.closePath(); c.fillStyle = ramp(c, 0, BACK, 0, FRONT, ...L.mat); c.fill(); c.clip();
  c.strokeStyle = L.worn; c.lineWidth = 1.4; for (const k of [-0.6, -0.2, 0.2, 0.6]) { c.beginPath(); c.moveTo(600 + k * 300, BACK); c.lineTo(600 + k * 472, FRONT); c.stroke(); }
  c.strokeStyle = L.print; c.lineWidth = 4; c.beginPath(); c.ellipse(600, FL + 4, 236, 34, 0, 0, TAU); c.stroke(); bird(c, 600, FL - 1, 1.45, L.print, 0.17);
  if (burnt) { for (let i = 0; i < 40; i++) { const a = hash(i) * TAU, d = 0.3 + 0.7 * hash(i + 40); c.fillStyle = 'rgba(46,14,12,0.6)'; ink(c, [[600 + Math.cos(a) * 60 * d, FL + 2 + Math.sin(a) * 9 * d], [600 + Math.cos(a) * 150 * d, FL + 2 + Math.sin(a) * 22 * d], [600 + Math.cos(a) * 250 * d, FL + 2 + Math.sin(a) * 37 * d]], 3.4, 0.3); } }
  for (let i = 0; i < 90; i++) { const k = hash(i + 30), y = lerp(BACK + 4, FRONT - 3, k), l = (8 + 44 * hash(i + 60)) * (0.6 + 0.6 * k), x = 140 + 920 * hash(i + 90); c.fillStyle = L.worn; ink(c, [[x - l, y], [x, y - 1.4 + 2.8 * hash(i)], [x + l, y]], 0.8 + 2 * hash(i + 120) ** 2, 0.4); }
  c.restore();
  c.fillStyle = L.rope[0]; c.globalAlpha = 0.8; c.fillRect(fl, FRONT - 0.5, fr - fl, 2); c.globalAlpha = 1;
  c.fillStyle = ramp(c, 0, FRONT + 3, 0, FRONT + 66, ...L.skirt); c.fillRect(fl - 4, FRONT + 3, fr - fl + 8, 66); for (let i = 0; i < 34; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.05)'; const x = lerp(fl, fr, (i + 0.5 * hash(i)) / 34); poly(c, [x, FRONT + 4], [x + 9, FRONT + 4], [x + 13, FRONT + 69], [x - 3, FRONT + 69]); }
  for (const [a, b] of [[0, 2], [1, 3]]) for (const n of [0, 1, 2]) cord(c, rope(a, b, n, 2), 3.2, L.rope);
  post(c, 2, L.post); post(c, 3, L.post);
  heap(c, HIGH + 8, 150, 40, L.near);
  return cv;
});
export const NIGHT = ring(COLD), FIRELIT = ring(WARM), MORNING = ring(DAY, true);
/** The three ropes between the camera and the ring; `day` 0 at night, 1 by the fires, 2 in the morning. */
export const ropes = (c: Ctx, day: 0 | 1 | 2) => { for (const n of [0, 1, 2]) cord(c, rope(2, 3, n, 6), 4, [COLD, WARM, DAY][day].rope); };
/** One of these pictures, wherever the camera is looking. */
export const place = (c: Ctx, img: () => HTMLCanvasElement, a = 1) => { if (a <= 0) return; const was = c.globalAlpha; c.globalAlpha = was * a; c.drawImage(img(), 0, 0, WIDE, HIGH); c.globalAlpha = was; };

/** Out of focus, for what stands close by. */
const blurred = (img: () => HTMLCanvasElement) => once(() => {
  const [w, h] = [WIDE / 5, HIGH / 5], [cv, c] = canvas(w, h), [two, d] = canvas(w, h); c.imageSmoothingQuality = 'high'; c.drawImage(img(), 0, 0, w, h);
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 0], [0, 1]]) { d.globalAlpha = 1; d.drawImage(cv, 0, 0); let n = 1; for (let i = -2; i <= 2; i++) if (i) { d.globalAlpha = 1 / ++n; d.drawImage(cv, i * dx, i * dy); } c.drawImage(two, 0, 0); }
  return cv;
});
export const NIGHT_SOFT = blurred(NIGHT), FIRELIT_SOFT = blurred(FIRELIT);

/** One of those rows of clouds by itself, to fly through: at night, and in the sun above them. 800 x 300, and below that it goes on in the color `DEEP`. */
const row = (L: Light, seed: number) => once(() => { const [cv, c] = canvas(800, 300); heap(c, 160, 190, seed, L.near, 800, 300); return cv; });
export const DEEP = [COLD.near[2], DAY.near[2]];
export const DECK = row(COLD, 60), DECK_DAY = row(DAY, 61);

/** The rock from far away, with the ring on it no bigger than a coin. 800 x 390. */
const distance = (L: Light) => once(() => {
  const [w, h] = [800, 390], [cv, c] = canvas(w * RES, h * RES); c.scale(RES, RES);
  heaven(c, L, w, 236, 560, 206, 30);
  heap(c, 238, 34, 7, L.far[0], w, h); pillar(c, 140, 196, 34, 280, 5, L.rock); pillar(c, 690, 176, 44, 280, 8, L.rock); pillar(c, 742, 210, 24, 280, 12, L.rock);
  heap(c, 262, 62, 15, L.far[1], w, h);
  pillar(c, 400, 226, 118, 372, 20, L.rock);
  c.fillStyle = '#0c0716'; poly(c, [352, 224], [448, 224], [458, 233], [342, 233]); c.fillStyle = L.mat[1]; poly(c, [355, 225], [445, 225], [453, 231], [347, 231]);
  for (const [x, y, t] of [[355, 225, 13], [445, 225, 13], [347, 231, 17], [453, 231, 17]]) { c.fillStyle = L.post[1]; c.fillRect(x - 1.2, y - t, 2.4, t); } c.strokeStyle = L.rope[0]; c.lineWidth = 0.7; for (const q of [0.4, 0.68, 0.94]) { c.beginPath(); c.moveTo(347, 231 - 17 * q); c.lineTo(355, 225 - 13 * q); c.lineTo(445, 225 - 13 * q); c.lineTo(453, 231 - 17 * q); c.stroke(); }
  heap(c, 340, 112, 33, L.near, w, h);
  return cv;
});
export const AFAR = distance(COLD), AFAR_DAY = distance(DAY);

/** The floor from above, the bird in the middle of it. The camera is over (0, 0), where the neck of whoever lies there is. */
export const MAT_W = 1000, MAT_H = 620;
export const MAT = once(() => {
  const [cv, c] = canvas(MAT_W * RES, MAT_H * RES); c.scale(RES, RES); c.translate(MAT_W / 2, MAT_H / 2);
  c.fillStyle = '#6a719f'; c.fillRect(-MAT_W / 2, -MAT_H / 2, MAT_W, MAT_H);
  for (let i = 0; i < 260; i++) { const x = (hash(i) - 0.5) * MAT_W, y = (hash(i + 300) - 0.5) * MAT_H, a = hash(i + 600) * TAU, l = 6 + 50 * hash(i + 900) ** 2; c.fillStyle = i % 3 ? 'rgba(26,28,70,0.3)' : 'rgba(190,200,240,0.25)'; ink(c, [[x - Math.cos(a) * l, y - Math.sin(a) * l], [x + 3, y - 2], [x + Math.cos(a) * l, y + Math.sin(a) * l]], 0.8 + 3 * hash(i + 1200) ** 3, 0.4); }
  c.strokeStyle = 'rgba(22,24,62,0.55)'; c.lineWidth = 1.6; for (const x of [-330, 330]) { c.beginPath(); c.moveTo(x, -MAT_H / 2); c.lineTo(x, MAT_H / 2); c.stroke(); c.setLineDash([5, 6]); c.beginPath(); c.moveTo(x + 5, -MAT_H / 2); c.lineTo(x + 5, MAT_H / 2); c.stroke(); c.setLineDash([]); }
  c.strokeStyle = 'rgba(44,22,60,0.8)'; for (const [r, w] of [[250, 9], [234, 2.4]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 26, r, 0, TAU); c.stroke(); }
  bird(c, 0, 0, 1.55, 'rgba(52,24,62,0.86)');
  for (let i = 0; i < 420; i++) { c.fillStyle = 'rgba(106,113,159,0.85)'; const x = (hash(i + 77) - 0.5) * 560, y = (hash(i + 377) - 0.5) * 460; c.fillRect(x, y, 1 + 5 * hash(i + 5) ** 4, 1 + 3 * hash(i + 8) ** 4); } // the paint has come off in places
  return cv;
});
