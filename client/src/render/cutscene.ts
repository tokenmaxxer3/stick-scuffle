// KJ's 21 Series: the cutscene of his ultimate, redrawn in code after the scene in "KJ's Final Ride" by Stealth & King.
// Shots follow each other on the clip's own clock, so its sound fits; from END on it is ours: one more punch.
// Everything is placed on an 800x390 picture. Purely visual.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import { SCENE } from '../sim/characters/kj';
import { glow, halo } from './downpour';
import { Figure, solvePose } from './figure';
import { ball, blend, blob, claw, curve, face, fist, flare, flesh, galaxy, ink, letters, LINE, LOOK, outline, PINK_SPACE, RED, SHADE, SPEED, tube, type Look, type Pt, type Skin } from './kj';
import { canvas, darken, hash, once, poly, TAU, type Ctx } from './paint';
import type { Pose } from './poses';

const W = 800, H = 390;
/** Seconds into the clip where they would say "Surprise". */
export const END = 16.9;
export interface Foe { char: number; color: number }

// ---------- timing ----------

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (k: number) => { k = clamp(k); return k * k * (3 - 2 * k); };
const out = (k: number) => 1 - (1 - clamp(k)) ** 3;
/** Values between [time, ...values] keys, slowing down into each. */
function track(t: number, ...keys: number[][]): number[] {
  const i = keys.findIndex((k) => k[0] > t);
  if (i === 0) return keys[0].slice(1);
  if (i < 0) return keys[keys.length - 1].slice(1);
  const [a, b] = [keys[i - 1], keys[i]], k = ease((t - a[0]) / (b[0] - a[0]));
  return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
}
function act(t: number, ...keys: [number, Partial<Look>][]): Look {
  const i = keys.findIndex((k) => k[0] > t), full = (k: [number, Partial<Look>]) => ({ ...LOOK, ...k[1] });
  if (i === 0) return full(keys[0]);
  if (i < 0) return full(keys[keys.length - 1]);
  return blend(full(keys[i - 1]), full(keys[i]), ease((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
}
/** Drawings are held for two or three frames, as in the clip: which one it is now. */
const held = (t: number, perSecond = 12) => Math.floor(t * perSecond + 1e-6);

// ---------- shared pieces ----------

const EYE = halo('255,72,92'), COLD = halo('90,240,205'), HOT = halo('255,60,110'), LIGHT = halo('255,255,255'), GOLD = halo('255,205,90');
const fill = (c: Ctx, color: string | CanvasGradient) => { c.fillStyle = color; c.fillRect(0, 0, W, H); };
function ramp(c: Ctx, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}
const mix = (a: string, b: string, k: number) => {
  const p = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return `rgb(${[1, 3, 5].map((i) => Math.round(lerp(p(a, i), p(b, i), k))).join(',')})`;
};
/** A closed outline, points every few pixels, for tearing into spikes. */
function edge(pts: number[][], step = 5): number[][] {
  const loop = [...pts, pts[0]], o: number[][] = [];
  for (let i = 0; i < loop.length - 1; i++) {
    const [a, b] = [loop[i], loop[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  return o;
}
const smooth = (pts: number[][]) => curve([pts[pts.length - 1], ...pts, pts[0], pts[1]], 6).slice(6, -6);
/** The outline torn into ink spikes, thrown out along `lean` (or away from the middle). */
function torn(c: Ctx, pts: number[][], amp: number, seed: number, lean?: Pt, step = 5) {
  const e = edge(pts, step), n = e.length, mx = e.reduce((s, p) => s + p[0], 0) / n, my = e.reduce((s, p) => s + p[1], 0) / n;
  c.beginPath();
  e.forEach(([x, y], i) => {
    const k = i % 2 ? hash(seed + i * 1.7) ** 1.8 * amp : -hash(seed + i) * amp * 0.1, d = Math.hypot(x - mx, y - my) || 1;
    const [dx, dy] = lean ? [lean[0] * Math.sign(x - mx || 1), lean[1] * Math.sign(y - my || 1)] : [(x - mx) / d, (y - my) / d];
    c.lineTo(x + dx * k, y + dy * k);
  });
  c.closePath();
  c.fill();
}
/** Thin wedges of ink or light lying in one direction. */
function streaks(c: Ctx, n: number, seed: number, box: [number, number, number, number], len: number, w: number, color: string, ang = 0) {
  c.fillStyle = color;
  c.save();
  c.beginPath();
  const [ca, sa] = [Math.cos(ang), Math.sin(ang)];
  for (let i = 0; i < n; i++) {
    const x = box[0] + hash(seed + i) * box[2], y = box[1] + hash(seed + i + 300) * box[3], l = len * (0.3 + hash(seed + i + 600) * 0.9), h = w * (0.2 + hash(seed + i + 900) ** 2);
    c.moveTo(x - ca * l, y - sa * l); c.lineTo(x - sa * h, y + ca * h); c.lineTo(x + ca * l, y + sa * l); c.lineTo(x + sa * h, y - ca * h); c.closePath();
  }
  c.fill();
  c.restore();
}
const say = (c: Ctx, text: string) => {
  c.font = '600 19px "Segoe UI", Tahoma, Verdana, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  c.strokeStyle = '#000000'; c.lineWidth = 4.5; c.strokeText(text, 400, 379);
  c.fillStyle = '#ffffff'; c.fillText(text, 400, 379);
};
/** His head in space: all white, a red rim, and the light of the stars around it. */
function moon(c: Ctx, x: number, y: number, r: number) {
  for (const [w, a] of [[16, 0.14], [9, 0.24]]) { c.fillStyle = `rgba(110,232,226,${a})`; c.beginPath(); c.arc(x, y, r + w * 0.75, 0, TAU); c.fill(); }
  c.fillStyle = '#e8351f'; c.beginPath(); c.arc(x, y, r * 1.02, 0, TAU); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, r * 0.955, 0, TAU); c.fill();
}
const limb = (c: Ctx, pts: number[][], skin: Skin, color: string | CanvasGradient = RED, k = 0.5) => flesh(c, tube(pts), skin, color, k);
/** A hand closed at the end of an arm. */
function knuckles(c: Ctx, x: number, y: number, r: number, ang: number, skin: Skin, base = RED, shade = SHADE) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(r, r);
  fist(c, skin, base, shade, '#5a100a', true);
  c.restore();
}

/** All of him, small: joints from a pose like the ones he fights in, `s` pixels to a unit, standing at (x, y). */
function small(c: Ctx, x: number, y: number, s: number, pose: Pose, o: { front?: string | CanvasGradient; back?: string | CanvasGradient; head?: string; rim?: string; way?: number; lift?: boolean } = {}) {
  const b = ROSTER.find((r) => r.id === 'kj')!.body, w = b.line * 1.4 * s, way = o.way ?? 1;
  const P = solvePose(pose, b, !o.lift).map(([px, py]) => [x + px * s * way, y - py * s]);
  const line = (ids: number[], color: string | CanvasGradient) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (const i of ids) c.lineTo(P[i][0], P[i][1]); c.stroke(); };
  const front = o.front ?? RED, back = o.back ?? front;
  c.lineCap = c.lineJoin = 'round';
  line([1, 3, 4], back); line([2, 7, 8], back);
  c.fillStyle = o.rim ?? '#ffd9e2'; c.beginPath(); c.arc(P[0][0], P[0][1], b.headR * s, 0, TAU); c.fill();
  c.fillStyle = o.head ?? '#ffffff'; c.beginPath(); c.arc(P[0][0], P[0][1], b.headR * s * 0.93, 0, TAU); c.fill();
  line([1, 2], front); line([2, 9, 10], front); line([1, 5, 6], front);
  return P;
}
/** Whoever was grabbed. */
function victim(c: Ctx, foe: Foe, x: number, y: number, s: number, pose: Pose, way: number, rot = 0, flat?: string) {
  const fig = new Figure(ROSTER[foe.char].body), color = flat ?? COLORS[foe.color % COLORS.length];
  c.save();
  c.translate(x, y); c.rotate(rot); c.scale(s, s);
  fig.update(0, 30, way, { pose, rot: 0, turn: 0, limp: 0, strike: -1 }, true);
  fig.draw(c, color, flat ?? darken(color), way, 1);
  c.restore();
}

// ---------- skies and still drawings, painted once ----------

const space = (seed: number, clouds: Parameters<typeof galaxy>[2], suns: Pt[]) => galaxy(seed, '#05040d', clouds, suns);
/** Under his feet: blue on one side, purple on the other. */
const ROAD = space(60, [[300, 470, 520, '44,72,205', 0.95], [990, 470, 500, '140,46,150', 0.9], [640, 360, 300, '126,178,214', 0.5], [1250, 260, 260, '165,34,74', 0.55]], [[80, 590], [945, 330], [820, 640]]);
/** Where he winds up. */
const DEEP = space(90, [[220, 220, 480, '122,50,132', 0.95], [640, 60, 460, '240,72,144', 1], [1100, 250, 440, '40,78,225', 1], [760, 360, 330, '152,172,226', 0.6], [40, 380, 280, '160,26,84', 0.55]], [[490, 46], [1262, 92], [344, 344], [850, 520]]);
const sky = (c: Ctx, img: () => HTMLCanvasElement, zoom = 1, dx = 0, flip = false) => {
  c.save();
  c.translate(W / 2 + dx, H / 2); c.scale(flip ? -zoom : zoom, zoom);
  c.drawImage(img(), -W / 2 - 8, -W * 0.28125 - 5, W + 16, W * 0.5625 + 10);
  c.restore();
};

const K = 1.6; // stills are kept at the clip's own size
const still = (paint: (c: Ctx) => void) => once(() => { const [cv, c] = canvas(W * K, H * K); c.scale(K, K); paint(c); return cv; });
const show = (c: Ctx, img: () => HTMLCanvasElement) => c.drawImage(img(), 0, 0, W, H);

/** Lightning or cracks between jittered points on rings around (x, y). */
function net(x: number, y: number, rings: number[], spokes: number, seed: number, squash = 1): Pt[][] {
  const at = (r: number, s: number): Pt => { const n = r * 50 + (s % spokes), a = ((s + hash(seed + n) * 0.75) / spokes) * TAU, d = rings[r] * (0.82 + hash(seed + n + 7) * 0.36); return [x + Math.cos(a) * d, y + Math.sin(a) * d * squash]; };
  const jag = ([ax, ay]: Pt, [bx, by]: Pt, n: number): Pt[] => { const l = Math.hypot(bx - ax, by - ay), o: Pt[] = [[ax, ay]]; for (let i = 1; i < 4; i++) { const k = i / 4, j = (hash(seed + n * 3 + i) - 0.5) * l * 0.5; o.push([lerp(ax, bx, k) - ((by - ay) / l) * j, lerp(ay, by, k) + ((bx - ax) / l) * j]); } o.push([bx, by]); return o; };
  const o: Pt[][] = [];
  rings.forEach((_, r) => { for (let s = 0; s < spokes; s++) { if (hash(seed + r * 9 + s) > 0.12) o.push(jag(at(r, s), at(r, s + 1), r * 31 + s)); if (r && hash(seed + r * 5 + s * 3) > 0.3) o.push(jag(at(r - 1, s), at(r, s), r * 57 + s + 500)); } });
  return o;
}
const wire = (c: Ctx, lines: Pt[][], passes: [string, number][]) => {
  c.lineJoin = c.lineCap = 'round';
  for (const [color, w] of passes) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (const l of lines) l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
};
/** Lightning in a still: thick white lines with a blurred glow. */
const volts = (c: Ctx, lines: Pt[][], w: number, glows: number[]) => {
  c.save();
  c.shadowColor = '#46e6be';
  for (const blur of glows) { c.shadowBlur = blur * K; wire(c, lines, [['rgba(120,250,215,0.9)', w * 1.5]]); }
  c.restore();
  wire(c, lines, [['#f6fffd', w]]);
};
const WEB = still((c) => {
  fill(c, '#000000');
  glow(c, COLD, 412, 200, 230, 0.8);
  volts(c, net(412, 200, [30, 74, 128, 196, 280, 384, 520], 12, 5, 0.8), 6, [30, 14]);
  c.fillStyle = '#ffffff';
  for (const [x, y, w, h] of [[410, 176, 28, 14], [388, 236, 46, 11], [538, 252, 14, 14]]) { c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.fill(); }
});
/** Black cracks running through white, coming in from the right. */
const CRACKS = still((c) => {
  fill(c, '#ffffff');
  wire(c, net(700, 190, [70, 190, 330, 460], 9, 40, 0.85), [['rgba(0,0,0,0.05)', 48], ['rgba(0,0,0,0.08)', 40], ['rgba(0,0,0,0.12)', 32], ['rgba(0,0,0,0.25)', 24], ['#000000', 15]]);
  fill(c, ramp(c, 300, 0, 620, 0, '#000000', 'rgba(0,0,0,0.75)', 'rgba(0,0,0,0)'));
});
const CLASH_INK = still((c) => { // the moment the palms meet, in reverse
  fill(c, ramp(c, 0, 60, 0, H, '#000000', '#180201', '#4a0603', '#8c0d06'));
  c.fillStyle = '#ffffff';
  for (const [x, y, w, h, s] of [[-12, 200, 46, 210, 1], [160, 200, 60, 230, 2], [690, 200, 62, 230, 3], [812, 210, 40, 210, 4]]) torn(c, edge([[x - w, y - h], [x + w, y - h], [x + w * 0.7, y], [x + w, y + h], [x - w, y + h], [x - w * 0.7, y]], 30), 70, s * 9, [1, 0.06], 3.4);
  torn(c, smooth([[330, 60], [400, 30], [480, 60], [520, 130], [480, 170], [330, 170], [285, 130]]), 62, 8, undefined, 4);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) torn(c, smooth([[401 + s * 14, 178 + i * 38], [401 + s * 90, 160 + i * 40], [401 + s * 165, 172 + i * 40], [401 + s * 90, 194 + i * 40]]), 34, i * 7 + s, [1, 0.12], 3.6);
  c.fillStyle = '#2a0402';
  c.fill(blob([[401, 110], [414, 190], [410, 300], [414, 400], [388, 400], [392, 300], [388, 190]]));
  c.strokeStyle = '#4b4b4b'; c.lineWidth = 15; c.lineCap = 'round';
  c.beginPath(); c.moveTo(360, 128); c.quadraticCurveTo(402, 74, 474, 130); c.stroke();
});
const CLASH_INK2 = still((c) => {
  fill(c, '#ffffff');
  c.fillStyle = '#b81408';
  torn(c, [...smooth([[262, 170], [282, 90], [340, 40], [402, 26], [466, 40], [520, 92], [540, 170]]).slice(0, 34), [512, 170], [488, 112], [440, 74], [402, 64], [356, 76], [312, 116], [292, 172]], 46, 3, undefined, 4);
  c.fillStyle = '#080304';
  torn(c, smooth([[398, 92], [440, 170], [520, 230], [560, 330], [540, 420], [260, 420], [240, 330], [280, 230], [358, 170]]), 74, 12, [1, 0.15], 3.6);
  c.fillStyle = '#b81408';
  for (let i = 0; i < 7; i++) torn(c, [[270 + i * 6, 232 + i * 26], [390, 214 + i * 27], [530 - i * 5, 236 + i * 26], [392, 228 + i * 27]], 16, i * 3, [1, 0], 5);
  streaks(c, 34, 4, [0, 0, 150, H], 120, 7, '#080304'); streaks(c, 34, 9, [650, 0, 150, H], 120, 7, '#080304');
  streaks(c, 16, 14, [0, 0, 130, H], 90, 5, '#b81408'); streaks(c, 16, 19, [670, 0, 130, H], 90, 5, '#b81408');
});
/** A man of ink throwing a punch at (590, 118). */
const inked = (seed: number) => still((c) => {
  fill(c, '#ffffff');
  c.fillStyle = '#000000';
  if (seed % 2) { torn(c, [[92, 14], [330, 62], [352, 200], [300, 320], [96, 326]], 70, seed, [1, 0.05], 3.4); torn(c, [[800, 240], [742, 300], [770, 400], [810, 400]], 60, seed + 4, undefined, 4); }
  else torn(c, [[560, -10], [810, -10], [810, 400], [600, 400], [640, 250], [596, 120]], 90, seed, [1, 0.05], 3.4);
  c.fillStyle = '#ffffff';
  torn(c, smooth([[340, 70], [430, 40], [570, 40], [650, 110], [600, 190], [500, 230], [520, 330], [400, 340], [330, 210]]), 100, seed + 2, [1, 0.3], 4);
  c.fillStyle = '#060304';
  const part = (pts: number[][], amp: number, n: number) => torn(c, outline(pts), amp, seed + n * 7, [1, 0.4], 3.2);
  part([[462, 178, 40], [446, 236, 36], [424, 300, 30]], 34, 1); part([[466, 180, 36], [492, 236, 32], [496, 306, 28]], 20, 2);
  part([[476, 118, 40], [462, 150, 46], [462, 192, 44]], 40, 3); part([[472, 128, 34], [430, 152, 28], [414, 190, 24]], 34, 4);
  part([[470, 128, 34], [530, 118, 34], [596, 112, 40]], 24, 5);
  torn(c, outline([[500, 82, 62], [502, 84, 62]]), 30, seed + 60, undefined, 4);
  c.fillStyle = '#ffffff'; torn(c, outline([[498, 84, 40], [506, 84, 40]]), 7, seed + 61, undefined, 4);
  torn(c, outline([[598, 112, 44], [606, 112, 44]]), 66, seed + 62, undefined, 3.6);
  c.fillStyle = '#060304'; torn(c, outline([[598, 114, 20], [606, 114, 20]]), 16, seed + 63, undefined, 4);
  streaks(c, 26, seed + 30, [640, 300, 170, 100], 90, 7, seed % 2 ? '#060304' : '#ffffff', 0.7);
});
const INK_A = inked(31), INK_B = inked(44);
const SWIRL = still((c) => { // ink going round a drain
  fill(c, '#ffffff');
  c.fillStyle = '#000000';
  for (let i = 0; i < 26; i++) {
    const a = i * 0.83, r = 40 + i * 17, b = (n: number, k: number): Pt => [400 + Math.cos(a + n) * r * k * 1.35, 195 + Math.sin(a + n) * r * k];
    ink(c, [b(0, 0.8), b(0.35, 0.92), b(0.7, 1.02), b(1.1, 1.14)], 14 + hash(i) * 26, 0.6);
  }
});
const BURST = still((c) => {
  fill(c, '#ffffff');
  c.fillStyle = '#000000'; torn(c, smooth([[400, 50], [540, 90], [580, 200], [520, 320], [400, 350], [270, 310], [215, 195], [270, 90]]), 130, 3, undefined, 3.4);
  c.fillStyle = '#ffffff'; torn(c, smooth([[400, 105], [490, 130], [512, 200], [470, 275], [400, 292], [320, 270], [285, 195], [320, 125]]), 60, 8, undefined, 4);
  c.fillStyle = '#b81408'; torn(c, smooth([[400, 160], [440, 175], [446, 205], [400, 232], [356, 212], [356, 176]]), 50, 5);
});
const CONTACT = still((c) => { // black and white behind the fist, red ahead of it
  fill(c, '#ffffff');
  c.fillStyle = '#000000';
  streaks(c, 46, 3, [0, 0, 260, H], 190, 13, '#000000');
  torn(c, smooth([[-60, 160], [120, 150], [300, 96], [470, 92], [540, 130], [548, 240], [500, 320], [420, 330], [300, 290], [120, 250], [-60, 250]]), 60, 7, [1, 0.25], 3.4);
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) torn(c, [[60 + i * 36, 190 + (i % 3) * 34], [210 + i * 34, 176 + (i % 4) * 32], [220 + i * 34, 186 + (i % 4) * 32]], 14, i * 5, [1, 0], 5);
  c.fillStyle = ramp(c, 200, 0, 560, 0, 'rgba(150,12,6,0)', '#8c0d06');
  c.fill(blob([[250, 140], [430, 110], [500, 140], [500, 220], [420, 240], [300, 210]]));
  c.fillStyle = '#b81408';
  torn(c, [[602, -20], [700, -20], [660, 90], [650, 195], [662, 300], [710, 420], [600, 420], [572, 300], [566, 195], [574, 90]], 66, 11, undefined, 4);
  torn(c, [[770, -20], [830, -20], [830, 420], [770, 420], [748, 300], [742, 190], [750, 80]], 60, 23, undefined, 4);
});
const RINGS = still((c) => { // what the blow leaves in the air
  fill(c, '#ffffff');
  for (const [r, color, w] of [[380, '#000000', 60], [300, '#b81408', 44], [212, '#000000', 40], [130, '#b81408', 34]] as const) {
    c.fillStyle = color; torn(c, Array.from({ length: 26 }, (_, i) => [800 + Math.cos((i / 26) * TAU) * r, 195 + Math.sin((i / 26) * TAU) * r]), 46, r, undefined, 4);
    c.fillStyle = '#ffffff'; torn(c, Array.from({ length: 26 }, (_, i) => [812 + Math.cos((i / 26) * TAU) * (r - w), 195 + Math.sin((i / 26) * TAU) * (r - w)]), 18, r + 3, undefined, 5);
  }
});
const TITLE = still((c) => {
  fill(c, '#050203');
  fill(c, ramp(c, 380, 0, 700, 0, 'rgba(14,60,52,0)', 'rgba(20,84,72,0.95)', 'rgba(8,40,34,0.9)'));
  c.fillStyle = '#ffffff';
  c.fill(blob([[-30, 320], [30, 350], [90, 392], [120, 430], [-40, 430]]));
  c.fillStyle = ramp(c, 0, 0, 300, 0, '#1c0303', '#260404', '#0c0202');
  c.fill(blob([[-60, 40], [50, 50], [130, 98], [200, 160], [258, 214], [282, 300], [250, 400], [110, 400], [40, 356], [-60, 300]]));
  c.fillStyle = '#ffffff'; poly(c, [0, 0], [238, 0], [247, 207], [196, 158], [140, 104], [80, 66], [0, 46]);
  wire(c, net(424, 190, [20, 46, 74], 7, 71, 5), [['rgba(80,235,200,0.25)', 6], ['rgba(225,255,248,0.85)', 1.4]]); // a thin tower of sparks
  const bolts: Pt[][] = [[[510, 0], [500, 40], [512, 70], [492, 130]], [[628, 0], [592, 30], [590, 60], [556, 128], [560, 170]], [[800, 34], [716, 44], [712, 80], [768, 114], [738, 140], [786, 176]], [[580, 236], [622, 288], [668, 262], [686, 310], [750, 320], [800, 366]], [[622, 288], [618, 340], [580, 352], [566, 390]], [[668, 262], [660, 220]], [[520, 300], [506, 330], [540, 352], [530, 390]]];
  volts(c, bolts, 6, [40, 18]);
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 90; i++) { const [x, y, r] = [hash(i + 3) * 660, hash(i + 90) * H, 1 + hash(i + 40) ** 3 * 9]; glow(c, COLD, x, y, r * 3.4, 0.5); c.fill(blob([[x - r, y], [x, y - r * (0.7 + hash(i))], [x + r * 0.8, y - r * 0.2], [x + r * 0.2, y + r]])); }
  const word = (text: string, x: number, y: number, font: string, edges: [string, number][], ink: string | CanvasGradient) => { c.font = font; c.textAlign = 'center'; c.lineJoin = 'miter'; c.miterLimit = 3; for (const [s, w] of edges) { c.strokeStyle = s; c.lineWidth = w; c.strokeText(text, x, y); } c.fillStyle = ink; c.fillText(text, x, y); };
  [...'無限柔軟作品'].forEach((s, i) => word(s, 113 + i * 121, 240, '900 108px "Yu Gothic", "Hiragino Sans", "Noto Sans CJK JP", "Microsoft YaHei", "Meiryo", sans-serif', [['rgba(80,235,200,0.55)', 15], ['#050505', 12], ['rgba(255,226,210,0.95)', 3.4]], ramp(c, 0, 140, 0, 252, '#ff2010', '#f01a0c', i > 3 ? '#ff9a80' : '#ff2a16')));
  word('"Unlimited Flex Works"', 415, 296, '700 25px Arial, sans-serif', [['#050505', 6]], ramp(c, 256, 0, 574, 0, '#ff5a44', '#c4483c', '#ffb0a0'));
  c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = RED;
  c.beginPath(); c.moveTo(414, 346); c.lineTo(372, 348); c.quadraticCurveTo(352, 352, 354, 392); c.stroke();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(373, 340, 12, 0, TAU); c.fill();
  glow(c, COLD, 424, 366, 90, 0.9);
});

/** Two fists, held against each other. */
const FISTS = still((c) => {
  fill(c, '#000000');
  c.save(); c.translate(706, 212); c.scale(-124, 124); fist(c, 'space', '#5c130b', '#2a0705', '#0a0202'); c.restore();
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(560, 0, 240, H);
  c.save(); c.translate(430, 208); c.scale(124, 124); fist(c, 'space', '#d42a16'); c.restore();
});
/** The last blow: what bursts out behind it, three ways, and the fist. */
const BLOW = [0, 1, 2].map((q) => still((c) => {
  fill(c, ramp(c, 0, 0, W, 0, '#2c0305', '#a3140b', '#ff3a3a', '#ffd0d8'));
  for (const [r, s] of [[330, '#12060a'], [262, '#ffffff'], [196, '#c3142a'], [138, '#ffffff']] as const) { c.fillStyle = s; torn(c, Array.from({ length: 30 }, (_, i) => [508 + Math.cos((i / 30) * TAU) * r, 190 + Math.sin((i / 30) * TAU) * r]), 90, r + q * 3, undefined, 11); }
  c.drawImage(SPEED[q](), 508 - 620, 190 - 620, 1240, 1240);
  streaks(c, 36, q * 5, [-40, 40, 420, 300], 260, 8, '#12060a'); streaks(c, 26, q * 7 + 3, [520, 60, 320, 270], 260, 9, '#ffffff');
  glow(c, LIGHT, 520, 190, 250, 1);
}));
const LAST_FIST = still((c) => { c.translate(424, 200); c.rotate(-0.03); c.scale(108, 108); fist(c, 'plain', '#d42a16'); });

/** Everything above, to be painted before it is needed. */
export const CUTSCENE_PARTS = [FISTS, ...BLOW, LAST_FIST, ROAD, DEEP, PINK_SPACE, WEB, CRACKS, CLASH_INK, CLASH_INK2, INK_A, INK_B, SWIRL, BURST, CONTACT, RINGS, TITLE, ...SPEED];

// ---------- the shots ----------

const SHUT: Partial<Look> = { eye: [0.27, 0.31] };

/** White: his face, eyes shut. */
function calmFace(c: Ctx, t: number) {
  fill(c, '#ffffff');
  const [y, d] = track(t, [0, 177, 0], [0.2, 178, 0], [0.32, 191, 1]);
  flesh(c, blob([[300, 420], [330, 366], [420, 340], [515, 366], [546, 420]]), 'paper', RED, 0.9);
  ball(c, 418, y, 198);
  face(c, 418, y, 198, act(d, [0, SHUT], [1, { ...SHUT, frown: 1, pitch: 9, brow: [0.2, -0.12, 0.03], mouth: [-0.02, 0.6, 0.5, 0.02, 0] }]), LINE, held(t, 8));
}

/** Black: his eyes light up, and the room follows. */
function wake(c: Ctx, t: number) {
  const [lum] = track(t, [0.33, 0], [0.5, 0.055], [0.75, 0.1], [0.95, 0.24], [1.3, 0.5], [1.45, 0.66]), g = Math.round(lum * 255), e = Math.round(lum * 205);
  const sh = c.createRadialGradient(430, 190, 120, 430, 190, 520);
  sh.addColorStop(0, `rgb(${g},${g},${g})`); sh.addColorStop(1, `rgb(${e},${e},${e})`);
  fill(c, sh);
  const [x, y] = track(t, [0.33, 430, 178], [1.3, 430, 178], [1.45, 426, 182]);
  flesh(c, blob([[330, 420], [350, 366], [440, 344], [530, 362], [566, 420]]), 'paper', mix('#0a0000', '#c82814', lum * 1.4), 0.9);
  ball(c, x, y, 195, 0.05 + lum * 0.98);
  const talk = t > 0.62 ? [0.02, 0.1, 0.05, 0.14, 0.08][held(t, 9) % 5] : 0;
  const L = act(t, [0.33, { pitch: -9, brow: [0.02, -0.1, -0.02], eye: [-0.06, 0.38], frown: 0 }], [0.5, { pitch: -9, brow: [0.13, -0.16, 0.05], eye: [-0.03, 0.36], frown: 0.4 }], [1.45, { pitch: -4, brow: [0.15, -0.16, 0.05], eye: [-0.03, 0.36], frown: 0.4 }]);
  L.mouth = [0.02, 0.62, 0.4 + talk * 0.5, talk, 0.01]; L.teeth = 1;
  const lit = t < 0.4 ? clamp((t - 0.33) / 0.05) : 1, big = 1 + Math.max(0, 0.6 - t) * 1.6;
  for (const s of [-1, 1]) for (const [r, a] of [[104, 0.85], [58, 0.6]]) glow(c, EYE, x + s * 92, y + 12, r * big, a * lit);
  if (lit > 0.5) face(c, x, y, 195, L, mix('#ff2f2f', '#e8261f', lum), held(t, 8), 1.25, mix('#230504', '#5c0f0a', lum));
  if (t < 0.45) for (const s of [-1, 1]) glow(c, EYE, x + s * 92, y + 12, 84, 1); // too bright to see into yet
  if (t > 0.41 && t < 0.62) { // two beams cross over him
    const k = 1 - clamp((t - 0.42) / 0.2), w = 1.4 + 9 * k * k, up = 74 + (1 - k) * 8;
    c.lineCap = 'butt';
    for (const [a, wide] of [[0.28, 3], [1, 1]]) { c.strokeStyle = `rgba(255,58,82,${a * (0.35 + 0.65 * k)})`; c.lineWidth = w * wide; c.beginPath(); c.moveTo(212, 392); c.lineTo(424, up); c.lineTo(470, -4); c.moveTo(704, 392); c.lineTo(424, up); c.lineTo(362, -4); c.stroke(); }
    glow(c, EYE, 424, up, 40 * k + 16, 1);
  }
}

/** "It's over!": the head sinks to one side, an arm comes up. */
function tilt(c: Ctx, t: number) {
  const [lum, x, y, arm] = track(t, [1.46, 0.7, 421, 184, 0], [1.62, 0.9, 372, 193, 0.35], [1.8, 1, 410, 234, 0.7], [2.0, 1, 424, 238, 1], [2.14, 1, 426, 238, 1]), g = Math.round(lum * 255);
  fill(c, `rgb(${g},${g},${g})`);
  limb(c, [[x + 70, 430, 170], [x + 62, 372, 120], [x + 40, 330, 110]], 'paper', RED, 0.8);
  ball(c, x, y, 187, lum);
  const L = act(t, [1.46, { yaw: -14, pitch: 12, roll: -13, brow: [0.16, -0.18, 0.06], eye: [-0.06, 0.34], mouth: [0.04, 0.6, 0.4, 0.1, 0.02], teeth: 1 }], [1.62, { yaw: -12, pitch: 25, roll: -17, brow: [0.17, -0.2, 0.08], eye: [-0.07, 0.36], mouth: [0.04, 0.56, 0.36, 0.08, 0.02], teeth: 1 }], [1.8, { yaw: -12, pitch: 23, roll: -16, brow: [0.17, -0.22, 0.09], eye: [-0.08, 0.36], mouth: [0.04, 0.62, 0.34, 0.03, 0], teeth: 1 }], [2.0, { yaw: -8, pitch: 20, roll: -9, brow: [0.12, -0.2, 0.07], eye: [-0.12, 0.4], mouth: [0.1, 0.66, 0.42, 0.15, 0], teeth: 1 }]);
  const red = 1 - clamp((t - 1.5) / 0.35);
  for (const [u, v] of [[-0.42, 0.42], [0.38, 0.22]]) glow(c, EYE, x + u * 187, y + v * 187, 108, 0.75 * red);
  face(c, x, y, 187, L, mix('#b3190f', '#f0302a', red), held(t, 9), 1.15);
  const a = out(arm); // the shoulder, then the upper arm, swinging out past his chin
  if (arm < 0.6) limb(c, [[x + 60 + 40 * a, 430, 120], [x + 84 + 20 * a, 372 - 20 * a, 96], [x + 96 + 24 * a, 352 - 14 * a, 74]], 'paper', '#d32c18', 0.8);
  else limb(c, [[lerp(480, 520, a), 420, 130], [lerp(470, 562, a), 374, 116], [lerp(540, 650, a), 366, 96], [lerp(620, 716, a), 400, 104], [760, 470, 110]], 'paper', RED, 0.8);
}

/** Head thrown back; he looks down at them. */
function lookDown(c: Ctx, t: number) {
  fill(c, '#ffffff');
  const [x, y] = track(t, [2.13, 500, 112], [2.2, 509, 130], [2.43, 506, 126]);
  flesh(c, blob([[402, 262], [470, 240], [548, 262], [574, 330], [612, 430], [280, 430], [340, 340]]), 'paper', RED, 0.8);
  c.fillStyle = 'rgba(96,18,10,0.75)'; c.fill(blob([[404, 264], [398, 330], [402, 420], [286, 430], [342, 340]]));
  ball(c, x, y, 167);
  const say1 = [0.1, 0.2, 0.13, 0.24][held(t, 10) % 4];
  face(c, x, y, 167, { ...LOOK, yaw: -5, pitch: -24, roll: 14, brow: [0.12, -0.12, 0.05], eye: [-0.06, 0.32], wink: 0.05, look: [0.06, 0.1], under: 0.7, frown: 1, mouth: [-0.12, 0.62, 0.62, say1, -0.02], teeth: 0.7 }, LINE, held(t, 9), 1.15);
  limb(c, [[500, 292, 70], [512, 284, 74], [528, 292, 66]], 'plain', RED, 0.5);
  const grip = [0.2, 0.9, 1.5, 0.6][held(t, 9) % 4]; // the hand opens and closes
  limb(c, [[800, 420, 80], [780, 380, 66], [768, 350, 58]], 'paper', RED, 0.6);
  claw(c, 768, 336, 30, -2.5, -grip, 'soft');
}

const shoulders = (c: Ctx, s: number) => { // hunched, seen from in front
  flesh(c, blob([[342, 262], [420, 250], [500, 262], [600, 296], [660, 340], [720, 430], [250, 430], [300, 340]]), 'paper', RED, s);
  c.fillStyle = 'rgba(96,18,10,0.7)'; c.fill(blob([[346, 270], [362, 330], [366, 430], [262, 430], [306, 340]]));
};
/** The shout, and the arms with it. */
function shout(c: Ctx, t: number) {
  fill(c, '#ffffff');
  if (t < 2.62) { // through his teeth, eyes squeezed shut
    shoulders(c, 0.8);
    ball(c, 418, 109, 167);
    face(c, 418, 109, 167, { ...LOOK, pitch: -6, roll: 4, brow: [0.1, -0.24, 0], eye: [-0.02, 0.09], under: 0.8, frown: 1, mouth: [-0.12, 0.5, 0.62, 0.3, -0.12], teeth: 0.5 }, LINE, held(t, 10), 1.2);
    limb(c, [[452, 282, 40], [474, 276, 46], [500, 284, 40]], 'plain', RED, 0.5);
    return;
  }
  if (t < 2.79) { // the arm sweeps across
    const k = clamp((t - 2.63) / 0.15);
    limb(c, [[400, 430, 130], [400, 330, 110], [402, 290, 100]], 'paper', RED, 0.7);
    ball(c, 392, 173, 165);
    face(c, 392, 173, 165, { ...LOOK, pitch: 24, brow: [0.24, -0.16, 0.05], eye: [0.06, 0.2], frown: 1, mouth: [0, 0.9, 0.2, 0, 0] }, LINE, held(t, 12), 1.2);
    for (let g = 3; g >= 0; g--) {
      const q = clamp(k - g * 0.09), a = lerp(0, 1, q);
      c.globalAlpha = g ? 0.28 : 1;
      limb(c, [[lerp(240, 330, a), lerp(388, 330, a), 90], [lerp(300, 420, a), lerp(330, 296, a), 104], [lerp(470, 560, a), lerp(270, 288, a), 108], [lerp(600, 720, a), lerp(310, 270, a), 100], [lerp(700, 840, a), lerp(420, 250, a), 96]], 'paper', RED, 1.2);
    }
    c.globalAlpha = 1;
    return;
  }
  if (t < 2.92) { // arms out, and quite calm
    ball(c, 429, 113, 165);
    face(c, 429, 113, 165, { ...LOOK, brow: [0.13, -0.16, 0.06], eye: [0, 0.25], look: [0, 0.03], under: 1, frown: 0.9, mouth: [0.02, 0.62, 0.66, 0.1, 0.02], teeth: 1 }, LINE, held(t, 10), 1.15);
        limb(c, [[60, 430, 90], [130, 340, 84], [210, 300, 80], [330, 286, 78], [438, 284, 80], [560, 278, 82], [700, 278, 84], [840, 300, 90]], 'paper', RED, 0.8);
    limb(c, [[438, 262, 78], [440, 330, 94], [440, 430, 98]], 'plain');
    return;
  }
  const loud = t < 3.02, k = clamp((t - 2.92) / 0.05), q = held(t, 15) % 2;
  if (t < 3.16) {
    const y = 98 + (loud ? 0 : q * 1.5);
    ball(c, 421, y, 191);
    face(c, 421, y, 191, loud
      ? { ...LOOK, pitch: -12, brow: [0.1, -0.12, 0.02], eye: [-0.03, 0.26], look: [0.05, 0.02], under: 1, frown: 1, mouth: [0.02, 0.62, 0.86 * k, 0.46 * k, 0.05], teeth: 0.1 }
      : { ...LOOK, pitch: -14, brow: [-0.08, -0.3, 0], eye: [-0.12, 0.4], look: [0.05, 0.1], under: 0.8, frown: 1, mouth: [0.04, 0.7, 0.78, 0.4, 0.07], teeth: 1 }, LINE, held(t, 15), 1.25);
    flesh(c, blob([[322, 268], [350, 262], [372, 268], [398, 256], [430, 256], [458, 262], [490, 280], [530, 306], [600, 318], [660, 306], [716, 280], [742, 300], [738, 330], [690, 352], [620, 384], [560, 430], [330, 430], [250, 384], [120, 388], [60, 362], [46, 310], [110, 306], [200, 330], [250, 330]]), 'paper', RED, 0.8);
    claw(c, 722, 296, 21, -0.75, 0.15, 'soft'); claw(c, 56, 330, 26, -1.9, 0.2, 'soft');
    return;
  }
  if (t < 3.19) { // they come together
    ball(c, 402, 120, 150);
    for (let g = 0; g < 5; g++) for (const s of [-1, 1]) { c.globalAlpha = 0.45; limb(c, [[400 + s * (330 - g * 50), 380 - g * 20, 80], [400 + s * (230 - g * 30), 300, 90], [400 + s * (90 - g * 8), 250 - g * 20, 90]], 'paper', RED, 1.6); }
    c.globalAlpha = 1;
    return;
  }
  palms(c, t);
}
/** Hands together. */
function palms(c: Ctx, t: number) {
  const s = 1 + (t - 3.19) * 0.35;
  c.save();
  c.translate(398, 230); c.scale(s, s); c.translate(-398, -230);
  ball(c, 398, 131, 133);
  face(c, 398, 131, 133, { ...LOOK, pitch: 4, brow: [0.1, -0.2, 0.04], eye: [-0.02, 0.22], frown: 0.2, mouth: [0, 0.6, 0.1, 0, 0] }, LINE, 1, 1.3);
  for (const m of [1, -1]) {
    c.save();
    c.translate(398, 0); c.scale(m, 1);
    flesh(c, blob([[0, 92], [18, 66], [36, 104], [62, 148], [104, 188], [138, 236], [152, 300], [148, 360], [120, 430], [0, 430], [0, 300], [0, 200]]), 'paper', RED, 0.6);
    c.fillStyle = SHADE;
    for (const [a, b, d, w] of [[[4, 206], [30, 172], [20, 122], 7], [[8, 214], [52, 218], [96, 194], 8], [[26, 130], [34, 172], [56, 214], 5], [[2, 290], [60, 286], [120, 296], 7], [[34, 232], [36, 262], [30, 286], 4], [[2, 350], [70, 344], [140, 352], 7], [[56, 290], [50, 322], [58, 348], 4], [[2, 356], [40, 372], [60, 392], 9], [[96, 250], [118, 262], [134, 252], 4]] as [Pt, Pt, Pt, number][]) ink(c, [a, b, d], w);
    c.restore();
  }
  c.fillStyle = '#4a0f08';
  c.fill(tube([[398, 84, 3], [399, 150, 6], [396, 210, 9], [400, 290, 7], [397, 360, 10], [399, 430, 8]]));
  c.restore();
}

/** In the dark, behind his own hands. */
function reach(c: Ctx, t: number) {
  const z = 1 + (t - 3.43) * 0.13;
  fill(c, ramp(c, 0, 0, 0, H, '#5e4a57', '#4a3a46', '#241c24', '#121a22', '#0a0d12'));
  c.save();
  c.translate(396, 190); c.scale(z, z); c.translate(-396, -190);
  const side = c.createLinearGradient(0, 0, W, 0);
  side.addColorStop(0, 'rgba(60,4,4,0.75)'); side.addColorStop(0.25, 'rgba(60,4,4,0)'); side.addColorStop(0.75, 'rgba(60,4,4,0)'); side.addColorStop(1, 'rgba(60,4,4,0.75)');
  c.fillStyle = 'rgba(40,28,36,0.5)'; c.beginPath(); c.arc(396, 132, 104, 0, TAU); c.fill();
  c.fillStyle = 'rgba(64,18,20,0.85)'; // shoulders and chest, barely there
  c.fill(tube([[120, 214, 60], [230, 236, 48], [396, 246, 52], [560, 236, 48], [680, 214, 60]])); c.fill(tube([[396, 240, 60], [396, 330, 58], [396, 440, 60]]));
  c.strokeStyle = 'rgba(126,112,122,0.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(364, 420); c.lineTo(366, 268); c.quadraticCurveTo(250, 262, 150, 240); c.moveTo(428, 420); c.lineTo(426, 268); c.quadraticCurveTo(540, 262, 640, 240); c.stroke();
  fill(c, side);
  for (const m of [-1, 1]) { // eyes
    const e = (pts: Pt[]) => blob(pts.map(([x, y]) => [396 + m * x, y]), 4);
    glow(c, LIGHT, 396 + m * 56, 168, 74, 0.55);
    c.fillStyle = '#ffffff'; c.fill(e([[90, 145], [62, 150], [34, 170], [22, 196], [46, 194], [74, 178]]));
  }
  for (const m of [1, -1]) { // four fingers of each hand, coming in from the corners
    c.save();
    c.translate(396, 0); c.scale(m, 1); c.translate(-396, 0);
    const finger = (pts: Pt[], light: [number, number, number, number], rim: Pt[]) => {
      c.fillStyle = ramp(c, ...light, '#d8301f', '#8e1a12', '#2c0505');
      const p = new Path2D(); pts.forEach(([x, y]) => p.lineTo(x, y)); p.closePath();
      c.fill(p); c.strokeStyle = '#1a0304'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke(p);
      c.strokeStyle = '#ff4a70'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); for (const [x, y] of rim) c.lineTo(x, y); c.stroke();
    };
    finger([[-20, 60], [30, 96], [84, 150], [142, 226], [134, 256], [104, 262], [40, 204], [-20, 186]], [0, 100, 130, 240], [[24, 94], [54, 92]]);
    finger([[-20, 10], [70, 0], [128, 52], [168, 104], [216, 170], [210, 192], [176, 198], [140, 180], [92, 118], [34, 60], [-20, 50]], [60, 20, 190, 180], [[124, 50], [150, 92], [196, 150]]);
    finger([[60, -20], [230, -20], [262, 34], [298, 90], [276, 110], [246, 116], [240, 130], [214, 128], [190, 96], [150, 60], [80, 24]], [90, 0, 270, 110], [[228, 0], [262, 52], [297, 88]]);
    c.fillStyle = 'rgba(30,4,5,0.75)'; poly(c, [70, 30], [120, 16], [180, 40], [226, 92], [186, 92], [130, 60]);
    c.strokeStyle = '#ff4a70'; c.lineWidth = 6; c.beginPath(); c.moveTo(192, 124); c.lineTo(214, 132); c.lineTo(240, 128); c.lineTo(244, 116); c.stroke();
    c.restore();
  }
  c.restore();
}

/** Clouds torn like paper: [points, how light, 0 to 1]. */
type Cloud = [number[][], number];
const LANDS: Cloud[][] = [
  [[[[-20, -20], [820, -20], [820, 40], [560, 52], [300, 40], [-20, 34]], 0.32], [[[-20, 34], [300, 42], [540, 60], [760, 40], [820, 60], [820, 190], [-20, 190]], 0.02], [[[-20, 110], [60, 104], [130, 118], [260, 116], [390, 128], [480, 118], [560, 128], [640, 150], [724, 158], [690, 172], [742, 186], [820, 190], [820, 236], [-20, 216]], 0.72], [[[-20, 190], [250, 188], [520, 200], [820, 226], [820, 330], [-20, 330]], 0.16], [[[-20, 288], [220, 302], [500, 314], [820, 314], [820, 420], [-20, 420]], 0.78], [[[618, 380], [650, 366], [820, 364], [820, 420], [620, 420]], 0.42]],
  [[[[-20, -20], [330, -20], [560, 26], [700, 104], [540, 88], [300, 60], [-20, 30]], 0.04], [[[-20, 100], [160, 150], [380, 168], [560, 150], [712, 170], [560, 196], [-20, 210]], 0.1], [[[-20, 200], [170, 180], [270, 160], [320, 128], [420, 122], [560, 130], [640, 122], [820, 140], [820, 260], [-20, 260]], 0.7], [[[540, 152], [620, 160], [712, 172], [640, 184], [580, 176]], 0.3], [[[-20, 226], [240, 214], [480, 216], [700, 244], [820, 270], [820, 300], [-20, 300]], 0.14], [[[-20, 280], [200, 246], [420, 230], [600, 242], [820, 282], [820, 420], [-20, 420]], 0.76], [[[-20, 292], [160, 290], [60, 312], [-20, 318]], 0.2]],
  [[[[-20, -20], [420, -20], [560, 34], [624, 60], [400, 56], [200, 44], [-20, 50]], 0.02], [[[-20, 74], [110, 84], [210, 104], [270, 128], [430, 138], [560, 140], [640, 156], [640, 176], [690, 200], [820, 230], [820, 270], [-20, 260]], 0.66], [[[100, 116], [150, 144], [232, 154], [150, 160], [118, 140]], 0.03], [[[-20, 218], [230, 206], [480, 208], [700, 232], [820, 250], [820, 380], [-20, 330]], 0.16], [[[-20, 250], [280, 236], [470, 240], [620, 268], [520, 272], [640, 310], [820, 340], [820, 420], [-20, 420]], 0.78], [[[-20, 344], [200, 338], [360, 352], [500, 390], [-20, 420]], 0.3]],
];
const between = (a: string, b: string) => { const p = (s: string) => s.match(/\d+/g)!.map(Number); return `rgb(${p(a).map((v, i) => Math.round(v * 0.62 + p(b)[i] * 0.38)).join(',')})`; };
/** Small and far away he runs, lands, squares up and punches, while the color comes into the world. */
function distance(c: Ctx, t: number) {
  const pink = ease((t - 3.9) / 1.6), land = t < 4.05 ? 0 : t < 4.42 ? 1 : t < 5.1 ? 2 : 0, slide = (t - [3.9, 4.05, 4.42, 0][t < 4.05 ? 0 : t < 4.42 ? 1 : 2]) * (land ? -26 : -60);
  fill(c, ramp(c, 0, 0, W, 60, '#16191b', mix('#3a3438', '#8a3a50', pink), mix('#5c4a54', '#ff8c7c', pink)));
  for (const [i, [pts, l]] of LANDS[land].entries()) {
    const g = Math.round(150 * l), left = `rgb(${g * 0.92 | 0},${g},${g * 1.06 | 0})`;
    const right = mix(mix('#000000', '#a79fc0', l).replace(/rgb\((\d+),(\d+),(\d+)\)/, (_, a, b, d) => '#' + [a, b, d].map((v) => (+v).toString(16).padStart(2, '0')).join('')), l > 0.5 ? '#ffaeff' : l > 0.12 ? '#f04fae' : '#8a2848', pink * (l > 0.5 ? 1 : 0.85));
    c.fillStyle = ramp(c, -60, 0, 760, 0, left, between(left, right), right);
    c.beginPath();
    const s = slide * (0.3 + i * 0.16);
    for (const [k, [x, y]] of (l > 0.6 && i < 4 ? edge(pts, 26) : curve(pts, 4)).entries()) c.lineTo(x + s, y + (l > 0.6 && i < 4 ? (hash(k * 3 + i) - 0.5) * 7 : 0));
    c.fill();
  }
  const run = held(t, 14);
  const [x, y, pose]: [number, number, Pose] =
    t < 3.97 ? [496 + (t - 3.9) * 200, 292, [36, 58, 44, 98, 14, -24, 3, 104, 150]]
    : t < 4.05 ? [512, 262, [30, 40, 60, 104, 10, -40, 60, 60, 40]]
    : t < 4.3 ? [508, 234, [18, 98, 10, 88, 12, -4, 4, 58, 116]]
    : t < 4.42 ? [506, 232, [12, 30, 100, 24, 110, -16, 46, 46, 78]]
    : t < 4.56 ? [510, 236, [10, 44, 104, 20, 112, -12, 12, 22, 36]]
    : t < 4.78 ? [502 + run % 2 * 3, 248, [8, 62, 40, 68, 34, -28, 6, 30, 34]]
    : t < 5.08 ? [486, 242, [4, 38, 120, 52, 108, -8, 4, 92, 94]]
    : t < 5.26 ? [476, 290, [-8, -46, 4, 94, -14, -16, 8, 18, 6]]
    : t < 5.4 ? [476, 288, [-14, 62, 60, -62, 96, -14, 10, 22, 24]]
    : [476, 284, [4, 14, 12, 86, 8, -5, 4, 7, 12]];
  const near = clamp((t - 4.0) / 1.4), red = ramp(c, x, y - 150, x + 30, y, mix('#d8301c', '#f0556a', near), '#e03020', mix('#e8402c', '#ff5a80', near));
  glow(c, HOT, x + 4, y - 160, 90, 0.35 * near);
  small(c, x, y, 2.98, pose, { front: red, back: mix('#a82416', '#e24a5c', near) });
  if (t > 4.1) { c.save(); c.globalAlpha = 0.3; c.translate(0, 2 * y); c.scale(1, -1); c.beginPath(); c.rect(0, y - 46, W, 46); c.clip(); small(c, x, y, 2.98, pose, { front: '#ff8a9a' }); c.restore(); }
}

/** Crosses of light, new ones every other frame. */
function crosses(c: Ctx, t: number, seed: number, n = 2) {
  const q = held(t, 15);
  for (let i = 0; i < n; i++) flare(c, 60 + hash(seed + q * 7 + i * 3) * 680, 20 + hash(seed + q * 5 + i * 11) * 340, 9 + hash(seed + q + i) * 22, 560, '255,70,110');
}
const ember = (c: Ctx, way = 1) => fill(c, way > 0 ? ramp(c, 200, 0, W, 60, '#030000', '#2a0506', '#560d0f') : ramp(c, 0, 0, 600, 60, '#560d0f', '#2a0506', '#030000'));
function flash1(c: Ctx, t: number) {
  if (t < 5.683) return show(c, INK_A);
  if (t < 5.717) return show(c, INK_B);
  if (t > 5.94) { // it all goes white, crossed out
    fill(c, '#ffffff');
    c.fillStyle = '#000000'; torn(c, [[380, -20], [430, -20], [436, 170], [820, 176], [820, 214], [436, 220], [428, 410], [384, 410], [376, 220], [-20, 214], [-20, 176], [376, 170]], 30, 5, undefined, 5);
    glow(c, LIGHT, 405, 195, 260, 1);
    return;
  }
  ember(c);
  for (const [x, w] of [[446, 9], [500, 11]]) { c.fillStyle = 'rgba(255,120,150,0.4)'; poly(c, [x, 296], [x - 470, 420], [x - 400, 440], [x + 6, 308]); c.fillStyle = '#ffffff'; poly(c, [x, 299], [x - 460, 396 + w], [x - 420, 408 + w], [x + 4, 305]); }
  small(c, 476, 306, 2.98, [4, 14, 12, 86, 8, -5, 4, 7, 12], { front: '#e8462e', back: '#8c1a12', head: '#fff6e8', rim: '#ff9a8a' });
  crosses(c, t, 3);
}

/** Faster than anything: one arm over his face, his back coming apart, light pouring off him. */
function hyper(c: Ctx, t: number) {
  const q = held(t, 15), go = (t - 5.98) * 40;
  sky(c, PINK_SPACE, 1.08, -20 - go * 0.5);
  const bob = Math.sin(t * 38) * 1.6, x = 470, foot = 306 + bob, top = 88 + bob;
  streaks(c, 30, q, [0, 0, W, 88], 90, 0.9, 'rgba(255,255,255,0.35)');
  // the floor, all light
  c.fillStyle = 'rgba(70,6,14,0.5)'; c.fillRect(0, 262, W, 130);
  for (let i = 0; i < 12; i++) { const y = 262 + i * 11, l = 260 + hash(i + q * 3) * 700, at = ((hash(i + 5) * 1600 - t * 2600) % 1600 + 1600) % 1600 - 500; c.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * hash(i + q)})`; poly(c, [at, y], [at + l, y + 1 + i * 0.3], [at + l * 1.2, y + 5 + i * 0.4], [at, y + 7 + i * 0.6]); }
  c.fillStyle = '#ffffff'; poly(c, [-10, 268], [x, 262], [840, 300], [840, 338], [-10, 330 + (q % 2) * 6]);
  // the trail
  c.fillStyle = ramp(c, 0, 0, x + 40, 0, 'rgba(255,150,170,0.72)', 'rgba(255,190,245,0.86)', '#ffffff', '#ffffff');
  c.fillRect(-10, top, x + 10, foot - top);
  c.fillStyle = '#ffffff'; c.fillRect(-10, top - 1.5, x + 90, 2.6);
  glow(c, LIGHT, 380, 200, 190, 0.7);
  for (let i = 0; i < 90; i++) { const px = hash(i + q * 13) * 330, py = top + hash(i + 60) * 170; c.fillStyle = i % 3 ? 'rgba(255,120,220,0.5)' : 'rgba(255,255,255,0.9)'; c.fillRect(px, py, 2 + hash(i) * 5, 1.4); }
  // his far leg, then the rest of him
  limb(c, [[470, 190, 20], [496, 228, 19], [472, 266, 16]], 'plain', '#8a4a44');
  c.fillStyle = ramp(c, 420, 0, 500, 0, '#ff6a50', '#f23c22');
  const back: number[][] = curve([[566, 94], [520, 92], [484, 100], [468, 130], [446, 178], [436, 220], [424, 262], [404, 300]], 8), front = curve([[440, 306], [452, 262], [478, 214], [476, 170], [498, 142], [548, 124], [574, 102]], 6);
  c.beginPath();
  back.forEach(([px, py], i) => c.lineTo(px - (i > 5 && i % 2 ? 6 + hash(i + q * 3) * 38 : 0), py + bob));
  front.forEach(([px, py]) => c.lineTo(px, py + bob));
  c.closePath(); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(514, 126 + bob, 32, 0, TAU); c.fill();
  c.strokeStyle = '#ffd0d8'; c.lineWidth = 2; c.stroke();
  limb(c, [[482, 142 + bob, 20], [522, 126 + bob, 17], [566, 98 + bob, 15]], 'plain', '#ff5238');
  c.fillStyle = '#ffffff'; c.fillRect(300, foot + 1, 170, 3);
}

/** Straight ahead over a road of stars. The road's lines rush at us from (400, 20). */
function road(c: Ctx, t: number, seed: number) {
  sky(c, ROAD, 1.04 + ((t * 0.35) % 0.05));
  for (let i = 0; i < 4; i++) {
    const k = (t * 2.6 + i / 4 + hash(seed + i)) % 1, lane = [-1.5, -0.75, 0.8, 1.6][(i + Math.floor(t * 2.6 + i / 4)) % 4], z0 = k * k, z1 = Math.min(1.3, z0 + 0.25 + k * 0.7);
    const at = (z: number, w: number): Pt => [400 + lane * (40 + z * 470) + w, 26 + z * 400], w = 2 + z1 * 46;
    c.fillStyle = 'rgba(150,140,255,0.35)'; poly(c, at(z0, -4), at(z1, -w * 1.3), at(z1, w * 1.3), at(z0, 4));
    c.fillStyle = '#ffffff';
    poly(c, at(z0, -1), at(z1, -w * 0.62), at(z1, w * 0.62), at(z0, 1));
    for (let b = 0; b < 5; b++) { const o = (b - 2) * w * 0.44; poly(c, at(z0 + hash(b + i) * 0.06, o * 0.1), at(z1 - hash(b * 3 + i) * 0.1 + 0.06, o - w * 0.17), at(z1 + 0.06, o + w * 0.17)); }
  }
}
function legs(c: Ctx, t: number) {
  road(c, t, 3);
  if (t > 8.22) { // too fast: they smear sideways
    const q = held(t, 15);
    for (const [grow, color] of [[1.22, 'rgba(120,226,216,0.75)'], [1, RED]] as const) {
      c.fillStyle = color;
      c.beginPath();
      const row = (s: number, i: number) => { const y = -10 + i * 6.4, spread = Math.sin(clamp(y / 360) * Math.PI) ** 0.7; return [410 + s * (52 + 22 * spread + hash(i * 3 + s + q * 17) ** 2.4 * 170 * spread) * grow, y]; };
      for (let i = 0; i < 56; i++) c.lineTo(...(row(1, i) as Pt));
      for (let i = 55; i >= 0; i--) c.lineTo(...(row(-1, i) as Pt));
      c.fill();
    }
    streaks(c, 26, q * 5, [250, 60, 320, 250], 90, 5, SHADE);
    return;
  }
  const s = t * 7.6; // steps
  for (const [m, color] of [[0, SHADE], [1, RED]] as const) {
    const a = s + m * Math.PI, fx = 400 + (m ? 62 : -58) + Math.sin(a) * 58, up = Math.max(0, Math.cos(a)), fy = 330 - up * 130, bend = 46 * Math.sin(a + 0.7), hx = 400 + (m ? 74 : -50);
    c.save(); c.globalAlpha = 0.3; c.beginPath(); c.rect(0, fy + 20, W, H); c.clip(); limb(c, [[fx, 2 * fy - 40, 100], [fx, fy + 60, 96]], 'plain', '#7a2a3a'); c.restore();
    limb(c, [[hx, -60, 104], [lerp(hx, fx, 0.5) + bend, fy * 0.45, 102], [fx + bend * 0.5, fy - 34, 98], [fx + (m ? -1 : 1) * 26 * up, fy + 6, 92]], 'space', color, 0.95);
  }
}

/** He spins; the last thing to be seen is the fist. */
function spin(c: Ctx, t: number) {
  const q = held(t, 15);
  if (t > 8.92) return t < 8.98 ? show(c, SWIRL) : show(c, BURST);
  ember(c, q % 3 ? 1 : -1);
  if (t < 8.72) {
    const a = t * 21, x = 418 + Math.cos(a * 0.4) * 26, y = 128 + (t - 8.5) * 190;
    for (let i = 0; i < 4; i++) { // arms so fast they are rings
      c.strokeStyle = `rgba(${230 - i * 26},${44 - i * 7},${26 - i * 4},${0.85 - i * 0.18})`; c.lineWidth = 24 - i * 5; c.lineCap = 'round';
      c.beginPath(); c.ellipse(x - 14, y + 34, 168 - i * 15, 76 + i * 16, 0.5 + Math.sin(a) * 0.35, a + i * 0.3, a + 3.9 - i * 0.4); c.stroke();
    }
    glow(c, HOT, x, y, 150, 0.8);
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x + 10, y, 82, 88, a * 0.3, 0, TAU); c.fill();
    glow(c, LIGHT, x + 10, y, 130, 0.7);
    c.fillStyle = 'rgba(20,0,0,0.85)'; c.beginPath(); c.arc(x - 74 * Math.cos(a), y - 34, 70, 0, TAU); c.fill();
  } else {
    const k = clamp((t - 8.73) / 0.18), arm = blob([[165, 20], [230, 14], [360, 8], [500, -6], [640, 40], [714, 130], [690, 220], [590, 280], [500, 268], [420, 236], [340, 200], [240, 130]]);
    c.save(); // color runs into it
    c.clip(arm);
    c.fillStyle = ramp(c, 200, 0, 700, 0, '#ff3a20', '#e02812', '#c41e0c');
    torn(c, [[140, 60 - k * 70], [420, 120 - k * 150], [720 * (0.7 + k * 0.4), 40 - k * 60], [760 * (0.7 + k * 0.4), 300], [140, 300]], 60, q * 5, [1, 0.6], 9);
    c.restore();
    c.strokeStyle = '#6a2230'; c.lineWidth = 8; c.lineJoin = 'round'; c.stroke(arm);
    limb(c, [[300, 190, 44], [236, 268, 40], [300, 356, 44], [430, 340, 40]], 'plain', '#d42a16');
    c.fillStyle = 'rgba(255,220,200,0.9)'; ink(c, [[396, 196], [440, 200], [480, 200]], 6);
  }
  crosses(c, t, 21);
}

/** The arm in front of everything. */
function foreground(c: Ctx, t: number) {
  const [dx, dy, s] = track(t, [9.05, 0, 0, 1], [9.35, 74, 44, 1.02], [9.8, 104, 56, 1.06], [10.28, 176, 92, 1.12]), slow = t - 9.05;
  sky(c, DEEP, 1.06, -14 + slow * 18, true);
  for (const [i, x] of [0, 1, 2].map((n) => [n, ((n * 330 + slow * (560 + n * 90)) % 1100) - 160])) { // pillars of light go by
    for (const g of [26, 16, 8]) { c.fillStyle = 'rgba(170,150,255,0.13)'; poly(c, [x + 100 - g, -10], [x + 124 + g, -10], [x + 36 - i * 8 + g, 410], [x - 38 - i * 8 - g, 410]); }
    c.fillStyle = '#ffffff';
    poly(c, [x + 106, -10], [x + 120, -10], [x + 30 - i * 8, 410], [x - 30 - i * 8, 410]);
    for (let b = 0; b < 5; b++) poly(c, [x + 104 + b * 4, -10 + hash(b + i) * 120], [x - 34 + b * 15, 410], [x - 25 + b * 15, 410]);
  }
  c.fillStyle = '#ffffff'; poly(c, [-10, 276], [-10, 282], [330, 392], [350, 384]); poly(c, [430, 392], [620, 322], [790, 262], [660, 330], [520, 392]);
  const hx = 410 + dx * 0.04, hy = 66 + dy * 0.62, r = 114;
  // the head is in his arm's shadow
  c.fillStyle = 'rgba(60,110,90,0.35)'; c.beginPath(); c.arc(hx, hy, r + 6, 0, TAU); c.fill();
  c.fillStyle = ramp(c, hx + 40, hy - r, hx - 30, hy + r, '#050505', '#1c1615', '#4c3d3a', '#7d6d68'); c.beginPath(); c.arc(hx, hy, r, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(96,30,22,0.8)'; c.lineWidth = 5; c.beginPath(); c.arc(hx, hy, r - 2, -0.7, 2.6); c.stroke();
  if (dx > 60) { const k = clamp((dx - 60) / 90); glow(c, LIGHT, hx - 62, hy + 74, 66 * k, 0.8); c.fillStyle = '#ffffff'; c.fill(tube([[hx - 100, hy + 34, 4], [hx - 82, hy + 66, 24 * k], [hx - 44, hy + 94, 4]])); }
  limb(c, [[330, 214, 60], [262, 268, 56], [264, 332, 58], [350, 366, 62], [446, 346, 60], [470, 300, 50]], 'space', ramp(c, 260, 220, 480, 330, '#a8200f', '#7a160c', '#2a0705'), 0.4);
  c.save();
  c.translate(dx, dy); c.scale(s, s);
  const arm = blob([[196, 44], [270, 56], [350, 50], [460, 32], [580, 34], [676, 74], [732, 146], [736, 204], [690, 242], [640, 286], [560, 300], [470, 282], [390, 262], [346, 232], [336, 204], [270, 172], [220, 120]]);
  c.strokeStyle = 'rgba(128,140,96,0.35)'; c.lineWidth = 16; c.stroke(arm); c.lineWidth = 8; c.stroke(arm);
  c.fillStyle = ramp(c, 200, 200, 720, 90, '#b81a0a', '#d9230f', '#ff2c14', '#ff3018'); c.fill(arm);
  c.fillStyle = '#6a120a'; ink(c, [[354, 104], [400, 98], [448, 92]], 6); ink(c, [[430, 224], [462, 224], [492, 228]], 7);
  c.fillStyle = 'rgba(150,20,8,0.5)'; c.fill(blob([[340, 210], [420, 226], [520, 244], [600, 290], [500, 296], [400, 268]]));
  c.restore();
}

/** Seen from the front: he swings all the way around and draws back. */
const SWINGS: [number, (c: Ctx) => void][] = [
  [10.3, (c) => { limb(c, [[640, 230, 62], [664, 320, 66], [690, 430, 70]], 'space', '#a82010'); limb(c, [[690, 40, 40], [600, 20, 54], [510, 60, 62], [470, 100, 62], [530, 170, 62], [610, 226, 62]], 'space'); moon(c, 628, 155, 97); limb(c, [[610, 226, 60], [700, 280, 62], [830, 350, 60]], 'space', '#b32312'); }],
  [10.38, (c) => { limb(c, [[322, 168, 40], [306, 216, 56], [330, 280, 60], [410, 306, 62], [500, 296, 60]], 'space', ramp(c, 300, 160, 460, 330, '#e2321c', '#6e150b')); limb(c, [[566, 262, 58], [690, 244, 58], [672, 320, 58], [636, 430, 58]], 'space'); limb(c, [[544, 300, 60], [548, 430, 62]], 'space'); moon(c, 476, 208, 98); face(c, 476, 208, 98, { ...LOOK, yaw: -12, pitch: 32, roll: -14, brow: [0.14, -0.2, 0.08], eye: [-0.08, 0.34], frown: 0.4, mouth: [0.06, 0.62, 0.3, 0.07, 0], teeth: 1 }, '#7a1a14', 3, 1); }],
  [10.53, (c) => { limb(c, [[74, 146, 52], [140, 160, 70], [214, 206, 66]], 'space', ramp(c, 60, 140, 220, 200, '#6e150b', '#c02412')); limb(c, [[212, 208, 58], [240, 300, 60], [276, 430, 62]], 'space'); moon(c, 261, 118, 97); limb(c, [[206, 212, 54], [300, 212, 60], [420, 256, 56], [512, 306, 50]], 'space', '#e02e18'); knuckles(c, 516, 312, 25, 0.5, 'plain'); }],
  [10.67, (c) => { limb(c, [[-20, 224, 76], [90, 214, 72], [236, 212, 60]], 'space'); limb(c, [[232, 214, 58], [230, 430, 62]], 'space'); moon(c, 200, 109, 97); limb(c, [[232, 222, 56], [310, 180, 60], [386, 146, 58], [426, 214, 60], [434, 286, 56]], 'space', '#e63019'); knuckles(c, 434, 292, 27, 1.7, 'plain'); }],
  [10.8, (c) => { limb(c, [[150, 230, 70], [150, 330, 74]], 'space', SHADE); limb(c, [[240, 200, 56], [276, 112, 58]], 'space', '#e63019'); moon(c, 161, 156, 98); face(c, 161, 156, 98, { ...LOOK, yaw: -10, pitch: 26, roll: -18, brow: [0.12, -0.24, 0.1], eye: [-0.06, 0.36], frown: 0.3, mouth: [0.2, 0.62, 0.2, 0.02, 0] }, '#7a1a14', 5, 1); flesh(c, blob([[-20, 400], [120, 320], [210, 282], [206, 224], [262, 196], [330, 146], [400, 116], [440, 132], [438, 190], [400, 290], [366, 430], [-20, 430]]), 'space', ramp(c, 200, 120, 260, 400, '#f03620', '#c42412'), 0.5); c.fillStyle = SHADE; ink(c, [[264, 234], [278, 238], [292, 226]], 5); }],
];
function swing(c: Ctx, t: number) {
  const i = SWINGS.filter(([at]) => t >= at).length - 1, since = t - SWINGS[Math.max(0, i)][0];
  sky(c, DEEP, 1.02 + (t - 10.3) * 0.03);
  if (since < 0.05 && i > 0) { // a smear between one drawing and the next
    c.globalAlpha = 0.4;
    c.save(); c.translate(30, 0); SWINGS[i - 1][1](c); c.restore();
    c.globalAlpha = 1;
  }
  c.save(); c.translate(-since * 34, since * 10); SWINGS[Math.max(0, i)][1](c); c.restore();
}

/** One look, and a shout. */
function square(c: Ctx, t: number) {
  sky(c, DEEP, 1.05, (t - 11) * -20);
  if (t < 11.1) {
    limb(c, [[240, 270, 60], [240, 430, 64]], 'space');
    limb(c, [[250, 306, 54], [150, 340, 56], [70, 356, 54]], 'space', '#b32312'); knuckles(c, 60, 356, 42, Math.PI - 0.1, 'space');
    limb(c, [[250, 300, 56], [350, 282, 58], [470, 262, 80]], 'space');
    moon(c, 235, 176, 123);
    face(c, 235, 176, 123, { ...LOOK, pitch: 22, brow: [0.2, -0.18, 0.08], eye: [-0.04, 0.38], frown: 0.6, mouth: [-0.02, 0.62, 0.34, 0.06, 0], teeth: 1 }, '#96201a', 2, 1.05);
    knuckles(c, 586, 288, 100 * (1 + (t - 11) * 0.8), 0.05, 'space', '#b82112');
    return;
  }
  const q = held(t, 14), k = out((t - 11.1) / 0.1), y = 168 - k * 6;
  limb(c, [[600, 280, 90], [680, 246, 46], [736, 230, 30]], 'space'); claw(c, 738, 228, 15, -0.2, 0.2, 'space');
  flesh(c, blob([[-20, 430], [20, 380], [110, 362], [210, 300], [290, 240], [560, 280], [600, 330], [540, 430]]), 'space', RED, 0.6);
  knuckles(c, 30, 360, 38, Math.PI + 0.2, 'plain');
  moon(c, 470, y, 197);
  const yell = t < 11.22;
  face(c, 470, y, 197, { ...LOOK, yaw: 4, pitch: -4, roll: 14, brow: [0.16, -0.32, 0.1], eye: [-0.12, 0.36], wink: 0.08, look: [0.04, 0.06], frown: 1, mouth: yell ? [-0.02, 0.6, 0.46, 0.2, 0] : [-0.02, 0.58, 0.54, 0.15, 0.02], teeth: yell ? 0.25 : 1 }, LINE, q, 1.25);
}

/** The punch leaves. */
function thrown(c: Ctx, t: number) {
  const q = held(t, 15), k = clamp((t - 11.463) / 0.34);
  sky(c, DEEP, 1.05, -10 - k * 14);
  limb(c, [[24, 178, 40], [70, 196, 58], [150, 226, 62]], 'space', ramp(c, 10, 180, 150, 220, '#6e150b', '#a81f10'), 0.5);
  limb(c, [[150, 214, 62], [146, 300, 60], [142, 430, 62]], 'space');
  moon(c, 222 - k * 4, 130, 97);
  face(c, 222 - k * 4, 130, 97, { ...LOOK, yaw: 34, pitch: 28, roll: 4, brow: [0.12, -0.24, 0.06], eye: [-0.08, 0.36], frown: 0.4, mouth: [0.2, 0.9, 0.1, 0, 0] }, '#96201a', q, 1.05);
  const arm = blob([[128, 200], [170, 186], [300, 194], [470, 198], [640, 206], [686, 212], [700, 250], [712, 296], [692, 336], [650, 376], [590, 392], [520, 392], [512, 350], [440, 346], [340, 314], [250, 266], [170, 240]]);
  flesh(c, arm, 'space', ramp(c, 130, 200, 700, 300, '#c42412', '#f0341c', '#d02a16', '#b82112'), 0.55);
  c.save();
  c.clip(arm);
  c.strokeStyle = '#5c0f08'; c.lineWidth = 3.4; c.lineCap = c.lineJoin = 'round'; // knuckles
  for (const l of [[[622, 392], [636, 330], [622, 290], [590, 278]], [[680, 372], [692, 310], [676, 262]], [[560, 300], [604, 306], [640, 300]], [[566, 240], [620, 236], [668, 244]], [[540, 344], [580, 352], [616, 346]]]) { c.beginPath(); for (const [x, y] of l) c.lineTo(x, y); c.stroke(); }
  for (let i = 0; i < 12 + 74 * k; i++) { // ink spreads over it
    const x = 700 - hash(i + 7) ** 1.3 * (180 + 330 * k), y = 200 + hash(i + 31) * 190, l = 24 + hash(i + 3 + q) * 74, w = 1.5 + hash(i + 11) * 6.5 * k;
    c.fillStyle = '#0c0303'; poly(c, [x - l, y - l * 0.16], [x, y - w], [x + l * 0.25, y + 2], [x - 4, y + w]);
  }
  c.restore();
  c.fillStyle = 'rgba(255,240,255,0.42)'; // the air it pushed out of the way
  c.beginPath(); c.ellipse(548 - k * 24, 330, 236 + k * 6, 372, 0, 0, TAU); c.ellipse(606 - k * 60, 366, 152 + k * 58, 268 + k * 74, 0, 0, TAU, true); c.fill('evenodd');
  for (let i = 0; i < 6; i++) { const y0 = 178 + i * 9, sag = i % 2 ? 90 : 20 + i * 14, x = 40 + hash(i + q * 3) * 60; c.fillStyle = i % 3 ? 'rgba(255,255,255,0.8)' : 'rgba(150,255,244,0.7)'; c.fill(tube([[x - 60, y0 - 10, 1], [x + 160, y0 + 8 + sag * 0.3, 7 + hash(i + q) * 9], [x + 420, y0 + sag * 1.5, 1]])); }
}
/** Nothing but speed. */
function smear(c: Ctx, t: number) {
  const q = held(t, 15), k = clamp((t - 11.83) / 0.12);
  fill(c, RED);
  streaks(c, 60, q * 7, [-100, 0, 1000, H], 420, 11, '#080202'); streaks(c, 40, q * 11 + 5, [-100, 0, 1000, H], 360, 7, '#d8361f'); streaks(c, 14, q * 3 + 2, [-100, 0, 1000, H], 500, 1.6, '#ffb09a');
  if (k < 1) { c.save(); c.beginPath(); c.rect(0, 0, W, 56 * (1 - k)); c.rect(0, H - 34 * (1 - k), W, 40); c.clip(); sky(c, DEEP, 1.4, -60); c.restore(); }
}
const sparks = (c: Ctx, x: number, y0: number, y1: number, seed: number, wide: number) => {
  const l = (n: number, from: number, to: number): Pt[] => { let off = (hash(seed + n) - 0.5) * wide * 0.5; return Array.from({ length: to - from }, (_, k) => { const i = k + from; off += (hash(seed + n * 13 + i) - 0.5) * wide * 0.55 - off * 0.25; return [x + off, lerp(y0, y1, (i + hash(seed + i + n) * 0.7) / 19)]; }); };
  wire(c, [l(1, 0, 20), l(2, 0, 20), l(3, 3, 13), l(4, 9, 20)], [['rgba(70,230,190,0.08)', 30], ['rgba(70,230,190,0.14)', 20], ['rgba(100,245,210,0.5)', 9], ['#f2fffb', 3]]);
  wire(c, [l(5, 5, 12).map(([px, py]) => [px + wide * 0.55, py - 20]), l(6, 0, 6)], [['rgba(100,245,210,0.35)', 6], ['#f2fffb', 1.8]]);
};
/** Fist against fist. */
function meet(c: Ctx, t: number) {
  if (t > 12.35 && t < 12.42) return fill(c, '#ffffff');
  const q = held(t, 15), k = clamp((t - 12.42) / 0.2), push = Math.sin(t * 90) * 1.6;
  c.drawImage(FISTS(), -4 + push, 0, W + 8, H);
  sparks(c, 562, -10, 400, q * 3, 90 + 40 * k);
  glow(c, COLD, 562, 200, 170 + 40 * hash(q), 0.7);
  for (let i = 0; i < 8; i++) { const [x, y] = [250 + hash(i + 3) * 330, 90 + hash(i + 9) * 260]; glow(c, COLD, x, y, 26, 0.9); glow(c, LIGHT, x, y, 13, 1); }
}
/** Two of them, very small, and what they let loose. */
function tiny(c: Ctx, t: number) {
  if (t > 12.82) return show(c, CRACKS);
  fill(c, '#000000');
  c.lineCap = 'round';
  for (const [m, body, head] of [[-1, RED, '#ffffff'], [1, '#6a150d', '#8a8a8a']] as const) {
    c.strokeStyle = body; c.lineWidth = 8;
    c.beginPath(); c.moveTo(396, 348); c.lineTo(396 + m * 46, 348); c.quadraticCurveTo(396 + m * 66, 350, 396 + m * 64, 400); c.moveTo(396 + m * 58, 372); c.lineTo(396 + m * 34, 392); c.stroke();
    c.fillStyle = head; c.beginPath(); c.arc(396 + m * 45, 341, 13, 0, TAU); c.fill();
  }
  glow(c, COLD, 396, 346, 26, 1);
  if (t > 12.78) { sparks(c, 408, 250, 400, 5, 60); glow(c, COLD, 408, 330, 70, 0.8); }
}
function title(c: Ctx, t: number) {
  const k = 1 + (t - 12.9) * 0.022;
  c.save(); c.translate(400, 195); c.scale(k, k); c.translate(-400 - (t - 12.9) * 2, -195); show(c, TITLE); c.restore();
  const q = held(t, 12); // it never quite holds still
  if (q % 5 === 0) sparks(c, 424, 0, 390, q, 60);
  if (t < 12.97) { c.globalAlpha = 1 - (t - 12.9) / 0.07; fill(c, '#ffffff'); c.globalAlpha = 1; }
}

/** The whole of him behind one fist: ink, and a coat of black flames. `near` brings it closer. */
function coat(c: Ctx, t: number, near = 1) {
  const q = held(t, 12), n = q % 4;
  fill(c, '#ffffff');
  c.save();
  c.translate(400, 300); c.scale(near, near); c.translate(-400, -300);
  c.drawImage(SPEED[q % 3](), 470 - 640, 210 - 640, 1280, 1280);
  c.fillStyle = '#8e1c0e'; c.fill(tube([[352, 168, 62], [420, 206, 62]]));
  const [x, y, r] = [523 + (n % 2) * 2, 190 - (n > 1 ? 2 : 0), 105];
  c.fillStyle = '#a5180b'; c.beginPath(); c.arc(x + 4, y, r, 0, TAU); c.fill();
  c.fillStyle = ramp(c, x - 20, y - r, x + 10, y + r, '#000000', '#0c0c0c', '#4c4c4c', '#8e8e8e'); c.beginPath(); c.arc(x - 1, y, r - 3, 0, TAU); c.fill();
  c.fillStyle = '#ffffff'; c.fill(blob([[x - 58, y + 16], [x - 26, y + 26], [x - 10, y + 52], [x - 12, y + 72], [x - 40, y + 60]], 4)); c.fill(blob([[x + 80, y + 42], [x + 54, y + 48], [x + 36, y + 64], [x + 34, y + 76], [x + 66, y + 78], [x + 78, y + 64]], 4));
  const sway = [-24, 0, -14, 4][n], arm = smooth([[208, 420], [232, 330], [272, 258], [318, 210], [372, 182], [424, 178], [470, 208], [512, 282], [540, 350], [566, 420]].map(([ax, ay]) => [ax + sway * clamp((420 - ay) / 200), ay]));
  c.fillStyle = '#000000'; torn(c, arm, 34, n * 17 + 1, undefined, 3.6); torn(c, arm, 22, n * 29 + 5, undefined, 5);
  const shift = [[22, 28], [8, 4], [4, 14], [34, 22]][n];
  c.fillStyle = ramp(c, 470, 190, 260, 400, '#d42a14', '#c02410', '#6e1409', '#250503');
  c.fill(blob([[232 + shift[0], 420], [258 + shift[0], 320 + shift[1] * 0.5], [300 + shift[0], 250 + shift[1]], [366, 206 + shift[1]], [420, 190 + shift[1]], [452, 218 + shift[1]], [494, 292], [512, 344], [530, 420]]));
  c.fillStyle = '#7d160a';
  ink(c, [[424, 268], [452, 300], [464, 344], [460, 392]], 15); ink(c, [[330, 326], [350, 352], [366, 392]], 12); ink(c, [[476, 366], [498, 352], [516, 350]], 10); ink(c, [[318, 292], [330, 296], [342, 304]], 6);
  if (n > 1) { c.fillStyle = '#1a0402'; for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; ink(c, [[392 + Math.cos(a) * 34, 322 + Math.sin(a) * 28], [392 + Math.cos(a + 0.2) * 38, 322 + Math.sin(a + 0.2) * 32], [392 + Math.cos(a + 0.42) * 34, 322 + Math.sin(a + 0.42) * 28]], 8); } }
  c.restore();
  if (t < 15.24) for (let i = 0; i < 14; i++) { // what is left of the web flies off
    const a = hash(i + 4) * TAU, d = 110 + (t - 15.13) * 2600 * (0.6 + hash(i) * 0.7), s = 20 + hash(i + 8) * 70, px = 400 + Math.cos(a) * d, py = 195 + Math.sin(a) * d * 0.7;
    const p = new Path2D(); for (let n = 0; n < 5; n++) { const b = (n / 5) * TAU + hash(i + n) * 0.8, l = s * (0.45 + hash(i * 3 + n) * 1.1); p.lineTo(px + Math.cos(b) * l * 1.3, py + Math.sin(b) * l); } p.closePath();
    c.lineJoin = 'round'; for (const [w, alpha] of [[14, 0.2], [8, 0.4], [4, 0.9]]) { c.strokeStyle = `rgba(70,200,165,${alpha})`; c.lineWidth = w; c.stroke(p); } c.fillStyle = '#050b0a'; c.fill(p);
  }
}

// ---------- our ending: the twenty-first ----------

const LIMP: Pose = [-34, -72, 26, 58, 34, 26, 30, 52, 44];
const BENT: Pose = [40, 108, -14, 78, 16, 36, 22, 54, 8]; // folded around a fist
/** Everything rushing into, or out of, one point. */
function tunnel(c: Ctx, t: number, x: number, y: number, hot: number) {
  fill(c, '#120104');
  const q = t * 1.7;
  for (let i = 0; i < 120; i++) {
    const a = hash(i + 2) * TAU + Math.sin(i) * 0.1 + q * 0.18, k = (q * (0.7 + hash(i + 9) * 0.6) + hash(i + 20)) % 1, z = k * k, r0 = 26 + z * 560, r1 = r0 + 40 + z * 420, w = 0.012 + hash(i + 31) * 0.075;
    c.fillStyle = i % 7 === 0 ? '#ffffff' : i % 3 === 0 ? '#050001' : ['#e02412', '#a3140b', '#ff4a5e'][i % 3];
    c.globalAlpha = Math.min(1, k * 4) * (i % 7 === 0 ? 0.85 : 0.9);
    poly(c, [x + Math.cos(a) * r0, y + Math.sin(a) * r0 * 0.8], [x + Math.cos(a - w) * r1, y + Math.sin(a - w) * r1 * 0.8], [x + Math.cos(a + w) * r1, y + Math.sin(a + w) * r1 * 0.8]);
  }
  c.globalAlpha = 1;
  glow(c, HOT, x, y, 260 + hot * 120, 0.9); glow(c, LIGHT, x, y, 70 + hot * 60, 0.9);
  for (let i = 0; i < 22; i++) { // his name goes around and around
    const k = (q * 0.42 + i / 22) % 1, a = i * 2.4 + k * 5.2, r = 40 + k * k * 520;
    c.save();
    c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8); c.rotate(a + 1.57 + k * 2);
    c.globalAlpha = Math.sin(k * Math.PI) ** 0.6;
    letters(c, 0, 0, 14 + k * 62, i % 3 ? '#ffffff' : '#000000', 0.16);
    c.restore();
  }
  c.globalAlpha = 1;
}
/** The blow itself, in color: `k` 0 to 1 is how far it has gone in, `beam` how wide the light behind it has grown. */
function impact(c: Ctx, foe: Foe, k: number, t: number, shake: number, beam = 0) {
  const q = held(t, 15), color = COLORS[foe.color % COLORS.length], [jx, jy] = [(hash(q * 3) - 0.5) * shake, (hash(q * 3 + 1) - 0.5) * shake];
  c.save();
  c.translate(400 + jx, 195 + jy); c.scale(1.04 + k * 0.16, 1.04 + k * 0.16); c.translate(-400, -195);
  show(c, BLOW[q % 3]);
  const at: [number, number, number] = [664 + k * 22, 206, 4.9];
  victim(c, foe, ...at, BENT, -1, 0.06);
  if (beam) { // everything goes through them at once
    const wide = 26 + beam * 250;
    for (const [s, w] of [['rgba(255,60,100,0.55)', 1.35], ['rgba(255,150,170,0.8)', 1.12], ['#ffffff', 1]] as const) { c.fillStyle = s; torn(c, [[470, 195 - wide * w * 0.25], [830, 195 - wide * w], [830, 195 + wide * w], [470, 195 + wide * w * 0.25]], 26, held(t, 15) + w * 9, undefined, 8); }
    victim(c, foe, ...at, BENT, -1, 0.06, '#3a0509');
  }
  c.drawImage(LAST_FIST(), k * 34, 0, W, H);
  for (let i = 0; i < 26; i++) { // blood, and light in their color
    const a = (hash(i + 3) - 0.5) * 2.3, d = 60 + (0.3 + k) * hash(i + 8) * 420, r = 3 + hash(i + 5) * 9;
    c.fillStyle = i % 3 ? ['#d3122a', '#7e0716'][i % 2] : color; c.beginPath(); c.ellipse(560 + Math.cos(a) * d, 190 + Math.sin(a) * d, r * 2.4, r, a, 0, TAU); c.fill();
  }
  if (k < 0.8) flare(c, 584, 190, 26 * (1 - k) ** 2, 620, '255,70,110');
  c.restore();
}
let frozen: { key: string; cv: HTMLCanvasElement } | null = null;
function ending(c: Ctx, t: number, foe: Foe) {
  const e = t - END;
  if (e < 0.2) return coat(c, t, 1 + (e / 0.2) ** 2 * 9); // it comes at us, until there is nothing else
  if (e < 0.9) { // black. No sound.
    fill(c, '#000000');
    const k = clamp((e - 0.24) / 0.6);
    glow(c, GOLD, 400, 184, 14 + 90 * k ** 3, 1); flare(c, 400, 184, 1.2 + 4 * k ** 2, 30 + 330 * k ** 3, '255,190,70');
    c.save(); c.globalAlpha = 0.25 + 0.75 * k; victim(c, foe, 566 - k * 14, 226, 1.7, LIMP, -1, -0.3 + k * 0.12); c.restore();
    if (e > 0.42) for (const m of [-1, 1]) { // he is there too
      const o = out((e - 0.42) / 0.12), at = (x: number, y: number): Pt => [206 + m * x, 176 + (y - 166) * o];
      glow(c, LIGHT, 206 + m * 34, 176, 50, 0.5 * o); c.fillStyle = '#ffffff'; poly(c, at(56, 150), at(36, 154), at(18, 170), at(12, 186), at(32, 182), at(50, 170));
    }
    if (e > 0.82) { c.globalAlpha = (e - 0.82) / 0.08; fill(c, '#ffffff'); c.globalAlpha = 1; }
    return;
  }
  if (e < 1.62) { // the wind-up
    const k = clamp((e - 0.9) / 0.72), q = held(t, 15), shake = 2 + k * k * 12, z = 1 + k * k * 0.32;
    c.save();
    c.translate(400 + (hash(q) - 0.5) * shake, 195 + (hash(q + 5) - 0.5) * shake); c.scale(z, z); c.translate(-400, -195);
    c.save(); c.translate(-60, -30); c.scale(1.15, 1.15); tunnel(c, t, 560, 180, k); c.restore();
    victim(c, foe, 612 - k * 18, 214, 2.5, LIMP, -1, -0.36 + Math.sin(t * 7) * 0.08);
    const [bx, by] = track(k, [0, 150, 236], [0.5, 96, 210], [1, 62, 196]); // the fist goes back
    limb(c, [[214, 196, 62], [150 - k * 20, 170, 66], [bx + 24, by, 60]], 'space', SHADE);
    limb(c, [[250, 200, 66], [214, 300, 70], [170, 430, 76]], 'space');
    limb(c, [[250, 214, 54], [350, 226, 52], [416, 180, 44]], 'space', '#e02e18'); claw(c, 420, 176, 22, -0.5, 0.25, 'space');
    moon(c, 268, 118, 92);
    face(c, 268, 118, 92, { ...LOOK, yaw: 26, pitch: 14, brow: [0.2, -0.24, 0.06], eye: [-0.05, 0.36], frown: 1, under: k, mouth: [0.06, 0.62, 0.5, 0.1 + 0.14 * k, 0.03], teeth: 1 }, LINE, q, 1.4);
    knuckles(c, bx, by, 60 + k * 16, Math.PI * 0.94, 'space');
    for (let i = 0; i < 26; i++) { const p = 1 - ((t * 2.4 + hash(i)) % 1), a = hash(i + 6) * TAU, d = 30 + p * 230; c.fillStyle = i % 3 ? '#ffffff' : '#ff8aa0'; c.save(); c.translate(bx + Math.cos(a) * d, by + Math.sin(a) * d); c.rotate(a); c.fillRect(0, -1.2, 14 + 60 * p, 2.4); c.restore(); }
    glow(c, HOT, bx, by, 90 + 130 * k, 0.9); glow(c, LIGHT, bx, by, 24 + 90 * k * k, 1);
    if (k > 0.55) flare(c, bx, by, 26 * (k - 0.55), 900 * (k - 0.4), '255,70,110');
    c.restore();
    if (e < 0.98) { c.globalAlpha = 1 - (e - 0.9) / 0.08; fill(c, '#ffffff'); c.globalAlpha = 1; }
    return;
  }
  if (e < 1.74) return smear(c, t); // it leaves
  if (e < 1.9) { // it lands: ink, held
    show(c, CONTACT);
    victim(c, foe, 640, 206, 4.9, BENT, -1, 0.02, '#050203');
    return;
  }
  if (e < 2.02) { fill(c, '#000000'); c.fillStyle = '#c3142a'; torn(c, Array.from({ length: 34 }, (_, i) => [560 + Math.cos((i / 34) * TAU) * 190, 195 + Math.sin((i / 34) * TAU) * 170]), 230, 6, undefined, 4); victim(c, foe, 660, 206, 4.9, BENT, -1, 0.04, '#ffffff'); c.save(); c.translate(430, 204); c.scale(106, 106); fist(c, 'plain', '#ffffff', '#d9d9d9', '#000000'); c.restore(); return; }
  if (e < 2.72) return impact(c, foe, clamp((e - 2.02) / 0.7), t, 16 - 10 * clamp((e - 2.02) / 0.7));
  if (e < 2.95) return impact(c, foe, 1, t, 0, out((e - 2.72) / 0.2));
  const key = `${foe.char} ${foe.color}`;
  if (frozen?.key !== key) { const [cv, p] = canvas(W * K, H * K); p.scale(K, K); impact(p, foe, 1, END + 2.95, 0, 1); frozen = { key, cv }; }
  c.drawImage(frozen.cv, 0, 0, W, H);
  const step = e < 3.13 ? 1 : e < 3.35 ? 2 : 3; // and the picture itself starts to go
  wire(c, net(548, 190, [36, 96, 176, 280, 400, 540].slice(0, step * 2), 10, 17, 0.8), [['rgba(20,4,8,0.55)', 7], ['#ffffff', 3.4]]);
}

// ---------- putting it together ----------

/** [until, shot, said meanwhile]. */
const SHOTS: [number, (c: Ctx, t: number, foe: Foe) => void][] = [
  [0.33, calmFace], [1.46, wake], [2.13, tilt], [2.45, lookDown], [3.225, shout],
  [3.283, (c) => show(c, CLASH_INK2)], [3.325, (c) => show(c, CLASH_INK)], [3.366, (c, t) => { fill(c, '#ffffff'); palms(c, t); }], [3.43, (c) => fill(c, '#ffffff')],
  [3.886, reach], [5.645, distance], [5.98, flash1], [7.18, hyper], [8.485, legs], [9.02, spin], [9.05, (c) => fill(c, '#ffffff')], [10.29, foreground], [10.99, swing], [11.455, square], [11.82, thrown], [12.215, smear],
  [12.28, (c) => show(c, CONTACT)], [12.315, (c) => show(c, RINGS)], [12.65, meet], [12.89, tiny], [14.655, title], [15.12, (c) => show(c, WEB)], [END, (c, t) => coat(c, t)], [Infinity, ending],
];
const LINES: [number, number, string][] = [[0.53, 1.46, 'Because with this...'], [1.73, 3.16, "It's over!"], [4.1, 5.53, "KJ's..."], [5.55, 7.15, '21 Series.']];
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let reel: { cv: HTMLCanvasElement; c: Ctx; shown: string } | null = null;
/** One frame of it, over the whole screen. Like the clip it has 30 pictures a second, so each is drawn once, at a sensible size, and shown twice. */
export function drawCutscene(ctx: Ctx, w: number, h: number, fr: number, foe: Foe, low = false) {
  const k = Math.min(w / W, h / H), size = Math.min(k, low ? 1.6 : 2.4), t = Math.floor((fr - 1) / 2) / 30, want = `${t} ${size} ${foe.char} ${foe.color}`;
  if (!reel) { const [cv, c] = canvas(1, 1); reel = { cv, c, shown: '' }; }
  if (reel.shown !== want) {
    const { cv, c } = reel;
    if (cv.width !== Math.round(W * size)) { cv.width = Math.round(W * size); cv.height = Math.round(H * size); }
    c.setTransform(size, 0, 0, size, 0, 0);
    c.globalAlpha = 1;
    c.save();
    SHOTS.find(([until]) => t < until)![1](c, t, foe);
    c.restore();
    c.globalAlpha = 1;
    if (calm) fill(c, 'rgba(0,0,0,0.45)'); // softer flashes for those who asked for less motion
    const line = LINES.find(([a, b]) => t >= a && t < b);
    if (line) say(c, line[2]);
    reel.shown = want;
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(reel.cv, (w - W * k) / 2, (h - H * k) / 2, W * k, H * k);
}

// ---------- the picture breaks ----------

const COLS = 9, ROWS = 5;
const corner = (i: number, j: number): Pt => [(i + (i % COLS ? (hash(i * 7 + j * 3) - 0.5) * 0.7 : 0)) / COLS, (j + (j % ROWS ? (hash(i * 5 + j * 11 + 2) - 0.5) * 0.7 : 0)) / ROWS];
/** Triangles, in parts of the screen. */
const SHARDS = Array.from({ length: COLS * ROWS * 2 }, (_, k) => {
  const half = k % 2, j = (k >> 1) % ROWS, i = Math.floor(k / 2 / ROWS);
  return { n: i * 40 + j * 4 + half, pts: half ? [corner(i, j), corner(i + 1, j + 1), corner(i, j + 1)] : [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1)] };
});
let glass: { key: string; paint: CanvasPattern } | null = null;
/** The last picture in pieces, falling off the screen; `age` is frames since the blow. Before it (below 0) this only gets the glass ready. */
export function drawShatter(ctx: Ctx, w: number, h: number, age: number, foe: Foe, low = false) {
  if (age > 46) return;
  const key = `${foe.char} ${foe.color} ${w} ${h} ${low}`;
  if (glass?.key !== key) {
    const [cv, c] = canvas(w, h);
    drawCutscene(c, w, h, SCENE, foe, low);
    c.strokeStyle = '#ffffff'; c.lineWidth = w / 500; // the edges are painted on: stroking ninety shards a frame is slow
    c.beginPath();
    for (const { pts } of SHARDS) { pts.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h))); c.closePath(); }
    c.stroke();
    glass = { key, paint: ctx.createPattern(cv, 'no-repeat')! };
  }
  if (age < 0) { ctx.fillStyle = glass.paint; ctx.fillRect(0, 0, 1, 1); return; }
  for (const { n, pts: unit } of SHARDS) {
    const pts = unit.map(([x, y]) => [x * w, y * h]), mx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, my = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    const [ax, ay] = [mx - w * 0.68, my - h * 0.49], d = Math.hypot(ax, ay) / w + 0.05, f = Math.max(0, age - d * 7), push = (f * (9 + hash(n) * 16) * w) / 1600;
    const x = mx + (ax / (d * w)) * push, y = my + (ay / (d * w)) * push + (f * f * 0.42 * h) / 900, s = Math.max(0, 1 + f * 0.012 * (hash(n + 3) - 0.3));
    if (y - my > h * 1.2 || x < -w * 0.3 || x > w * 1.3) continue;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(f * (hash(n + 5) - 0.5) * 0.16); ctx.scale(s * Math.cos(f * 0.1 * hash(n + 8)), s); ctx.translate(-mx, -my);
    ctx.beginPath(); for (const [px, py] of pts) ctx.lineTo(px, py); ctx.closePath();
    ctx.globalAlpha = Math.min(1, (46 - age) / 14);
    ctx.fillStyle = glass.paint; ctx.fill(); // the picture moves with the shard
    ctx.restore();
  }
}
