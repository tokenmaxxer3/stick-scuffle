// What each winner does with the victory screen (finish.ts plays it): the little act on the stage, then their poster with its colors, words and backdrop.
// Everything is seen from the winner's side: they stand right of the middle and look left, at whoever they have beaten. `left` turns all of it around.
import type { Arm, Held } from './armory';
import { flatArm } from './armory';
import { DOTS } from './bust';
import type { Figure } from './figure';
import { flat, star } from './heroes';
import { glyph, puff } from './jun';
import { blob, tube, type Pt } from './kj';
import { ring } from './lake';
import { burst, INK, swift } from './lettering';
import type { Stand } from './life';
import type { Mood } from './motion';
import { hash, poly, TAU, type Ctx } from './paint';
import { bolt, flame, thread } from './powers';
import { surge } from './shinji';
import { clockface } from './noon';
import { hourHand, rope } from './vesper';

/** What an act can move around: one unit is a pixel of a fight, the winner's feet are at (0, 0), and those they have beaten lie at x > 0. */
export interface Stage {
  /** Draws the winner, in the pose their keys give, and returns the figure for whatever belongs on its joints. */
  me(o?: { x?: number; y?: number; rot?: number; held?: Held[]; mood?: Mood; blade?: Figure['blade']; flat?: string; alpha?: number }): Figure;
  /** The beaten, as black shapes. Those an act doesn't draw itself lie on the ground. */
  foes: number;
  foe(i: number, stand: Stand | null, x: number, y?: number): Figure;
}
export interface Poster {
  /** What they say, or what somebody has to say about it: one slab for each part. */
  line: string[];
  /** Drifts by behind them, over and over. */
  words: string | ((c: Ctx, size: number) => number);
  field: string; tone: string; accent: string;
  /** What the beaten turn into, if black would not be seen. */
  ink?: string;
  /** The stage of the act, if it isn't in the color of the poster. */
  stage?: string;
  left?: boolean;
  /** How large, and where the head is. */
  at?: [x: number, y: number, zoom: number];
  back(c: Ctx, X: number, Y: number, head: Pt, shadow: (color: string, dx: number, dy: number, k?: number) => void): void;
  /** Something small that floats through the picture, about 20 px large. */
  bit(c: Ctx, i: number): void;
  keys: [number, Stand][];
  /** What stands behind them during the act: the ground is at y = 0, they are at (0, 0), and one unit is a pixel of the poster. */
  set(c: Ctx, X: number, t: number): void;
  act(c: Ctx, t: number, s: Stage): void;
}

const path = (c: Ctx, color: string, ...pts: Pt[]) => { c.fillStyle = color; poly(c, ...pts); };
const disc = (c: Ctx, color: string, x: number, y: number, r: number) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
/** Comic dots that thin out from the lower edge up to `y`. */
export function dots(c: Ctx, color: string, X: number, Y: number, y: number, step = 26) {
  c.fillStyle = color; c.beginPath();
  for (let j = 0, v = Y; v > y; v -= step * 0.5, j++) for (let x = -X + (j % 2) * step * 0.5; x < X + step; x += step) { const r = step * 0.42 * ((v - y) / (Y - y)); c.moveTo(x + r, v); c.arc(x, v, r, 0, TAU); }
  c.fill();
}
/** A wall of fire, cut out of paper: tongues of different heights that all lean the same way. */
function blaze(c: Ctx, color: string, X: number, Y: number, tall: number, seed: number, wide = 150) {
  c.fillStyle = color; c.beginPath(); c.moveTo(-X - 200, Y + 10);
  for (let x = -X - 200, i = 0; x < X + 200; i++) {
    const w = wide * (0.6 + 0.8 * hash(seed + i)), h = tall * (0.35 + 0.75 * hash(seed + i + 40)) * (0.72 + 0.5 * ((x + X) / (2 * X)));
    c.bezierCurveTo(x + w * 0.1, Y - h * 0.4, x + w * 0.75, Y - h * 0.5, x + w * 0.36, Y - h);
    c.bezierCurveTo(x + w * 1.15, Y - h * 0.7, x + w * 0.8, Y - h * 0.3, x + w, Y - h * 0.16);
    x += w;
  }
  c.lineTo(X + 200, Y + 10); c.fill();
}
/** A bolt cut out of paper, from corner to corner. */
const jag = (c: Ctx, color: string, w: number, ...pts: Pt[]) => { const L: Pt[] = [], R: Pt[] = []; pts.forEach(([x, y], i) => { const k = w * (1 - i / (pts.length - 0.7)); L.push([x - k, y + k * 0.2]); R.unshift([x + k, y - k * 0.2]); }); path(c, color, ...L, ...R); };
const mid = (f: Figure, j: number): Pt => [f.pts[j].x, f.pts[j].y];
const HAND = 6, BACK = 4;
/** A light from above. */
const beam = (c: Ctx, color: string, x = 0) => path(c, color, [x - 40, -900], [x + 90, -900], [x + 250, 40], [x - 250, 40]);
/** Rain, or anything else that falls fast. */
function streak(c: Ctx, color: string, X: number, t: number) { c.fillStyle = color; for (let i = 0; i < 46; i++) { const x = (hash(i + 5) * 2 - 1) * X, y = ((hash(i + 50) * 900 + t * 30) % 900) - 880; poly(c, [x, y], [x + 3, y], [x - 14, y + 62]); } }
/** Pines, black against the sky. */
function pines(c: Ctx, color: string, X: number, foot: number, seed: number, k: number, n = 17) {
  for (let i = 0; i < n; i++) {
    const x = -X + ((i + 0.5 * hash(seed + i)) / (n - 1)) * 2 * X, h = (170 + 190 * hash(seed + i + 30)) * k;
    for (let j = 0; j < 4; j++) { const q = foot - h * (0.2 + j * 0.22), w = h * (0.26 - j * 0.052); path(c, color, [x - w, q], [x, q - h * 0.34], [x + w, q]); }
    c.fillStyle = color; c.fillRect(x - 5, foot - h * 0.4, 10, h * 0.4 + 30);
  }
}

export const POSTERS: Record<string, Poster> = {
  ace: {
    line: ['OUT', 'COLD.'], words: 'BURN', field: '#ff4310', tone: '#ff6a1c', accent: '#ffd21f',
    back: (c, X, Y) => { blaze(c, '#c51d0c', X, Y, 640, 3, 210); blaze(c, '#ffb01c', X, Y, 430, 17, 170); blaze(c, '#fff0b0', X, Y, 210, 31, 130); },
    bit: (c, i) => path(c, i % 2 ? '#ffd21f' : '#fff0b0', [0, -16], [7, 2], [2, 12], [-7, 4]),
    keys: [[0, [0, 0.9, -13, 0, 13, 0, 12, -10, -20, 90, 118, 40]], [24, [0, 0.95, -10, 0, 12, 0, 4, 4, -34, 100, 64, 116]], [40, [-1, 0.99, -10, 0, 11, 0, -6, -10, -36, 104, 62, 118]], [52, [2, 0.95, -10, 0, 12, 0, 10, 10, -34, 100, 62, 116]], [80, [0, 0.98, -10, 0, 11, 0, 0, 0, -36, 104, 58, 118]]],
    set: (c, X) => { disc(c, '#ffd21f', 0, -250, 250); for (const [col, h, n] of [['#c51d0c', 230, 3], ['#ff8a1c', 130, 17]] as const) blaze(c, col, X, 30, h, n, 120); },
    act: (c, t, s) => { // blows it out
      const [x, y] = mid(s.me(), HAND), k = (t - 48) / 9;
      if (k < 1) for (const a of [-0.3, 0.3, 0]) flame(c, x + Math.max(0, k) * 10, y - 3, 8 - 5 * Math.max(0, k), -Math.PI / 2 + a + 1.2 * Math.max(0, k), t * 0.9 + a * 9);
      else for (let i = 0; i < 4; i++) { const q = (t - 56 - i * 5) / 40; if (q > 0) disc(c, `rgba(255,246,230,${0.9 * (1 - q)})`, x + Math.sin(q * 7 + i) * 4, y - 8 - q * 40, 2 + q * 7); }
    },
  },
  brick: {
    line: ['YOU HIT', 'A WALL.'], words: 'HEAVY', field: '#f2a516', tone: '#ffc23d', accent: '#ffffff', left: true, at: [352, -96, 1.02],
    back: (c, X, Y) => { // the ground gives way under him
      for (let i = 0; i < 26; i++) { const a = -Math.PI * (0.02 + 0.96 * hash(i + 4)), d = 200 + 620 * hash(i + 60), r = 26 + 80 * hash(i + 90), x = 230 + Math.cos(a) * d * 1.1, y = Y + Math.sin(a) * d * 0.8, n = 5 + (i % 3); const at = (k: number, o = 0): Pt => [x + Math.cos((k / n) * TAU + i) * r * (0.7 + 0.4 * hash(i * 9 + k)) + o, y + Math.sin((k / n) * TAU + i) * r * (0.6 + 0.4 * hash(i * 9 + k)) + o]; path(c, '#7a4a08', ...Array.from({ length: n }, (_, k) => at(k, 7))); path(c, i % 3 ? '#c97c0c' : '#ffd878', ...Array.from({ length: n }, (_, k) => at(k))); }
      for (let i = 0; i < 13; i++) { const a = -Math.PI * (i + 0.5) / 13; let [x, y] = [230, Y + 30], w = 26; for (let k = 0; k < 6; k++) { const q = a + (hash(i * 7 + k) - 0.5) * 0.9, l = 120 + 60 * hash(i + k), nx = x + Math.cos(q) * l, ny = y + Math.sin(q) * l * 0.8, z = w * 0.62; path(c, INK, [x - w * Math.sin(q), y + w * Math.cos(q)], [nx - z * Math.sin(q), ny + z * Math.cos(q)], [nx, ny], [x + w * 0.3, y]); [x, y, w] = [nx, ny, z]; } }
    },
    bit: (c, i) => path(c, i % 2 ? '#7a4a08' : '#ffd878', [-12, 4], [-6, -10], [8, -8], [13, 5], [0, 11]),
    keys: [[0, [0, 0.8, -17, 0, 17, 0, 6, -10, 30, 60, 164, 40]], [22, [-3, 0.92, -17, 0, 17, 0, -12, 2, 50, 66, 176, 60]], [30, [4, 0.76, -17, 0, 19, 0, 24, -14, 62, 60, 62, 64]], [46, [3, 0.78, -17, 0, 19, 0, 20, -12, 60, 62, 60, 66]], [66, [0, 0.9, -18, 0, 18, 0, -8, -6, -92, 118, 44, 96]], [80, [0, 0.9, -18, 0, 18, 0, -8, -6, -94, 120, 44, 98]]],
    set: (c, X) => { for (const [col, n, h] of [['#ffd878', 5, 420], ['#b8700a', 23, 250]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(-X, 40); for (let i = 0; i <= 14; i++) c.lineTo(-X + (i / 14) * 2 * X, i % 2 ? -h * (0.4 + 0.6 * hash(n + i)) : -h * 0.3 * hash(n + i)); c.lineTo(X, 40); c.fill(); } }, // mountains, and he is one of them
    act: (c, t, s) => { // his fist into his palm, and the ground jumps
      const f = s.me(), [x, y] = mid(f, HAND), k = (t - 28) / 22;
      if (k > 0 && k < 1) { c.globalAlpha = 1 - k * k; c.fillStyle = '#fff6d8'; burst(c, x + 4, y, 14 + 44 * swift(k), 5, 11, 0.45); c.globalAlpha = 1; for (let i = 0; i < 12; i++) { const a = -Math.PI * hash(i + 3), d = 20 + 90 * hash(i + 30); path(c, '#fff6d8', ...([[-5, 3], [-2, -5], [5, -3], [4, 4]] as Pt[]).map(([p, q]): Pt => [Math.cos(a) * d * swift(k) * 1.4 + p, Math.sin(a) * d * swift(k) + 90 * k * k + q])); } }
    },
  },
  zip: {
    line: ['BEHIND', 'YOU.'], words: 'HUSH', field: '#0fcf9b', tone: '#36e8b8', accent: '#ffffff',
    back: (c, X, Y, [hx, hy], shadow) => {
      for (const [i, col] of ['#0bb487', '#0a9a78', '#0a7f6b', '#0b6460'].entries()) { const k = 1.34 - i * 0.07; shadow(col, 560 - i * 130, 40 - i * 16, k); shadow(col, -790 + i * 176, -150 + i * 26, k); }
      for (let i = 0; i < 3; i++) { const x = hx - 790 + i * 176 - 40, y = hy - 164 + i * 26; for (const d of [-1, 1]) path(c, '#c9fff0', [x + d * 14, y + 6], [x + d * 62, y - 14], [x + d * 58, y + 10], [x + d * 22, y + 18]); } dots(c, '#0b6460', X, Y, 60);
    },
    bit: (c, i) => { c.rotate(i); for (let k = 0; k < 4; k++) { c.rotate(TAU / 4); path(c, '#0b2a3a', [0, 0], [5, 4], [0, 17], [-3, 5]); } },
    keys: [[0, [0, 0.62, -20, 0, 17, 0, 40, -30, -60, 40, 30, 60]], [30, [0, 0.72, -14, 0, 12, 0, 18, -16, -44, 40, 40, 90]], [46, [0, 0.95, -7, 0, 9, 0, 4, 2, -28, 60, 66, 126]], [80, [0, 0.97, -7, 0, 9, 0, 2, 6, -26, 62, 66, 128]]],
    set: (c, X) => { disc(c, '#d8fff0', 60, -330, 190); disc(c, '#0fcf9b', -10, -370, 176); for (let i = 0; i < 12; i++) { const x = -X + ((i + 0.4 * hash(i)) / 11) * 2 * X, w = 9 + 10 * hash(i + 9), b = 14 * (hash(i + 3) - 0.5); for (let j = 0; j < 9; j++) path(c, i % 3 ? '#0a9a78' : '#0a6f62', [x + b * j, 30 - j * 104], [x + w + b * j, 30 - j * 104], [x + w + b * (j + 1), -68 - j * 104], [x + b * (j + 1), -68 - j * 104]); } }, // bamboo
    act: (_c, t, s) => { // eight shadows, one after the other, go back to where they came from
      for (let i = 0; i < 8; i++) { const q = Math.min(1, Math.max(0, (t - i * 2.4) / 22)), k = 1 - q * q * (3 - 2 * q); if (k > 0) s.me({ x: (i % 2 ? 1 : -1) * (30 + 24 * i) * k, flat: '#0b6460', alpha: 0.35 + 0.65 * (1 - k) }); }
      if (t > 16) s.me(); else s.me({ flat: '#0b2a3a' });
    },
  },
  volt: {
    line: ['THUNDER', 'COMES', 'SECOND.'], words: 'STORM', field: '#149bf5', tone: '#43b9ff', accent: '#ffe93b', at: [356, -30, 1.12],
    back: (c, X, Y, [hx, hy]) => {
      jag(c, '#0b4fa8', 150, [hx - 330, -Y - 60], [hx - 60, -Y * 0.42], [hx - 330, -10], [hx + 60, 130], [hx - 120, Y + 200]);
      jag(c, '#ffe93b', 96, [hx - 300, -Y - 60], [hx - 90, -Y * 0.46], [hx - 296, -30], [hx + 30, 120], [hx - 120, Y + 200]); jag(c, '#fffce0', 44, [hx - 296, -Y - 60], [hx - 100, -Y * 0.47], [hx - 288, -38], [hx + 14, 118], [hx - 120, Y + 200]);
      for (const [col, up, r, seed] of [['#0b4fa8', 60, 120, 3], ['#0a2150', 0, 96, 9]] as const) { c.fillStyle = col; c.beginPath(); for (let x = -X - 60, i = 0; x < X + 100; x += r * 1.05, i++) { const q = r * (0.7 + 0.6 * hash(seed + i)); c.moveTo(x + q, -Y + up - 40); c.arc(x, -Y + up - 40, q, 0, TAU); } c.fill(); }
      dots(c, '#0b4fa8', X, Y, 80);
    },
    bit: (c, i) => path(c, i % 3 ? '#ffe93b' : '#ffffff', [2, -18], [-8, 3], [-1, 3], [-5, 17], [9, -4], [2, -4], [7, -18]),
    keys: [[0, [0, 0.96, -6, 2, 5, 0, 0, -4, -40, 96, 40, 50]], [30, [0, 1.06, -6, 6, 5, 3, -8, -16, -42, 100, 150, 30]], [40, [0, 1.1, -6, 9, 5, 5, -10, -14, -42, 100, 174, 4]], [80, [0, 1.16, -7, 12, 5, 8, -8, -8, -42, 100, 172, 4]]],
    set: (c, X, t) => { for (const [col, y, r, n] of [['#0b4fa8', -520, 150, 3], ['#0a2150', -590, 130, 9]] as const) { c.fillStyle = col; c.beginPath(); for (let x = -X, i = 0; x < X + 100; x += r, i++) { const q = r * (0.7 + 0.6 * hash(n + i)); c.moveTo(x + q, y); c.arc(x, y, q, 0, TAU); } c.fill(); c.fillRect(-X, y - 600, 2 * X, 600); } streak(c, '#8fd4ff', X, t); }, // rain
    act: (c, t, s) => { // one finger, and the sky answers
      const live = t > 42 && t < 72;
      const [x, y] = mid(s.me({ mood: live ? 'angry' : 'calm' }), HAND);
      if (live) { const n = Math.floor(t / 4); bolt(c, x - 40 + 30 * hash(n), y - 190, x, y - 4, t < 48 ? 9 : 4.5, n); for (let i = 0; i < s.foes; i++) bolt(c, x, y, 78 + i * 26, 2, 2, n + i * 9 + 3); }
      if (live) { c.fillStyle = '#ffffff'; burst(c, x, y - 4, t < 50 ? 26 : 12, Math.floor(t / 4), 9, 0.3); }
    },
  },
  comet: {
    line: ['MAKE', 'A WISH.'], words: 'SHINE', field: '#ff3c98', tone: '#ff6fb6', accent: '#ffe14a', left: true,
    back: (c, X, Y, [hx, hy]) => { // the way it came down
      const to: Pt = [hx - 420, hy + 90];
      for (const [col, w, o] of [['#7a2be0', 230, 0], ['#b44cff', 160, 14], ['#ffe14a', 84, 26], ['#fff8d0', 30, 36]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(to[0], to[1] - w * 0.5); c.quadraticCurveTo(hx - 60, hy - 190 - w * 0.5 + o, X + 80, -Y - 120 + o); c.lineTo(X + 80, -Y - 120 + o + w * 1.9); c.quadraticCurveTo(hx - 40, hy - 60 + w * 0.5 + o, to[0], to[1] + w * 0.5); c.fill(); }
      for (let i = 0; i < 26; i++) { c.fillStyle = i % 3 ? '#ffd0e6' : '#ffe14a'; c.fill(star((hash(i + 2) * 2 - 1) * X, (hash(i + 42) * 2 - 1) * Y, 6 + 26 * hash(i + 82) ** 3, hash(i) * 2, 0.42)); }
      dots(c, '#c21a78', X, Y, 40);
    },
    bit: (c, i) => { c.fillStyle = i % 2 ? '#ffe14a' : '#ffffff'; c.fill(star(0, 0, 15, 0, 0.44)); },
    keys: [[0, [0, 0.96, -11, 0, 12, 0, -6, -34, -36, 96, 30, 40]], [26, [0, 0.98, -11, 0, 12, 0, -10, -40, -38, 98, 70, 50]], [40, [1, 0.9, -11, 0, 13, 0, 2, -18, -36, 96, 62, 58]], [54, [0, 0.98, -11, 0, 12, 0, -4, -4, -38, 100, 78, 52]], [80, [0, 0.99, -11, 0, 12, 0, -6, 0, -38, 100, 80, 52]]],
    set: (c, X, t) => { path(c, '#7a2be0', [-X, 40], [-X, -120], [-X * 0.4, -40], [0, -160], [X * 0.5, -30], [X, -150], [X, 40]); for (let i = 0; i < 40; i++) { c.fillStyle = i % 3 ? '#ffd0e6' : '#ffe14a'; c.fill(star((hash(i + 2) * 2 - 1) * X, -120 - 560 * hash(i + 42), (5 + 20 * hash(i + 82) ** 3) * (0.8 + 0.2 * Math.sin(t * 0.1 + i)), hash(i) * 2, 0.42)); } },
    act: (c, t, s) => { // catches one
      const [x, y] = mid(s.me(), HAND), k = Math.min(1, t / 38), px = x + 6 + (1 - k) * 150, py = y - 14 - (1 - k) * 230 - (t > 38 ? 3 * Math.sin((t - 38) * 0.18) : 0);
      if (k < 1) for (const [col, w] of [['#7a2be0', 9], ['#ffe14a', 5]] as const) path(c, col, [px - w * 0.8, py + w * 0.4], [px + w * 0.8, py - w * 0.4], [px + 74, py - 116]);
      flat(c, star(px, py, 13, t * (k < 1 ? 0.3 : 0.05)), '#ffe14a', 1.6);
      const q = (t - 38) / 16; if (q > 0 && q < 1) for (let i = 0; i < 8; i++) { c.fillStyle = '#fff8d0'; c.fill(star(px + Math.cos(i * 0.785) * (12 + 34 * swift(q)), py + Math.sin(i * 0.785) * (12 + 34 * swift(q)), 5 * (1 - q), i)); }
    },
  },
  twine: {
    line: ['TAKE', 'A BOW.'], words: 'ENCORE', field: '#0b8f54', tone: '#15b069', accent: '#fff0c8', at: [452, -96, 1.14],
    back: (c, X, Y, _h, _s) => { // the curtain is his, too
      const n = 9, w = (2 * X + 60) / n;
      for (let i = 0; i <= n; i++) { const x = -X - 30 + i * w; path(c, '#07683e', [x, -Y - 10], [x + w * 0.5, -Y - 10], [x + w * 0.5 + 90, Y + 10], [x + 90, Y + 10]); }
      for (const [col, r, o] of [['#05301f', 150, 26], ['#e0283c', 128, 0], ['#ff5a5f', 60, -26]] as const) { c.fillStyle = col; c.beginPath(); for (let x = -X; x < X + 200; x += 200) { c.moveTo(x + r, -Y + o); c.ellipse(x, -Y + o - 20, r, r * 0.92, 0, 0, TAU); } c.fill(); }
      c.fillStyle = '#ffd25e'; for (let x = -X + 100; x < X + 200; x += 200) { c.beginPath(); c.roundRect(x - 9, -Y - 10, 18, 96, 9); c.fill(); }
      dots(c, '#05301f', X, Y, 60);
    },
    bit: (c, i) => { c.rotate(i * 1.3); c.fillStyle = '#05301f'; c.fillRect(-1.5, 0, 3, 26); path(c, '#07683e', [0, 14], [12, 8], [6, 17]); disc(c, '#e0283c', 0, 0, 9); disc(c, '#ff7a80', -1, -2, 4.5); }, // roses
    keys: [[0, [0, 0.99, -7, 0, 9, 0, -6, -4, -60, 40, 96, 60]], [24, [0, 1.0, -7, 0, 9, 0, -10, -8, -96, 20, 150, 40]], [48, [2, 0.86, -10, 0, 14, 0, 58, 4, -112, 26, 58, 96]], [80, [2, 0.86, -10, 0, 14, 0, 62, -2, -114, 26, 60, 98]]],
    set: (c, X) => { const w = X / 5; for (let i = 0; i <= 10; i++) { const x = -X + i * w; path(c, '#07683e', [x, -900], [x + w * 0.5, -900], [x + w * 0.5, 40], [x, 40]); } beam(c, '#fff0c8'); beam(c, 'rgba(255,240,200,0.35)', 330); },
    act: (c, t, s) => { // he bows, and so does everybody else
      const f = s.me(), up = swift((t - 6) / 16), to = ((k) => k * k * (3 - 2 * k))(Math.min(1, Math.max(0, (t - 26) / 24)));
      for (let i = 0; i < s.foes; i++) {
        const x = 72 + i * 34, g = s.foe(i, [0, 0.5 + 0.44 * up - 0.06 * to, -8, 0, 9, 0, 30 - 36 * up + 66 * to, 50 - 60 * up + 40 * to, 20 + 90 * up - 130 * to, 20, 60 + 60 * up - 50 * to, 30 + 50 * to], x);
        for (const j of [0, BACK, HAND]) { const [gx, gy] = mid(g, j), [hx, hy] = mid(f, j === HAND ? HAND : BACK); thread(c, hx, hy, gx, gy, -6 - 14 * to, 0.9, ['rgba(5,48,31,0.6)', '#bfffd9', '#ffffff']); }
      }
    },
  },
  kj: {
    line: ['NEXT.'], words: '21', field: '#f1e8dc', tone: '#e4d8c8', accent: '#e0202c', at: [352, -124, 1.1],
    back: (c, X, Y, [hx, hy]) => { disc(c, '#e0202c', hx + 10, hy + 20, 330); c.save(); c.beginPath(); c.arc(hx + 10, hy + 20, 330, 0, TAU); c.clip(); dots(c, '#8d0d18', X, hy + 360, hy - 180, 30); c.restore(); path(c, INK, [-X - 10, Y + 10], [-X - 10, Y - 54], [X + 10, Y - 150], [X + 10, Y + 10]); },
    bit: (c, i) => path(c, i % 3 ? '#e0202c' : INK, [-14, 5], [10, -8], [15, -4], [-6, 9]),
    keys: [[0, [0, 0.985, -6, 0, 7, 0, -4, 4, 6, 104, -16, 118]], [18, [0, 0.985, -6, 0, 7, 0, -2, 30, 6, 104, -16, 118]], [32, [0, 0.985, -6, 0, 7, 0, -4, -26, 4, 106, -18, 120]], [48, [-1, 0.985, -6, 0, 7, 0, -6, -4, 8, 100, 10, 128]], [62, [-1, 0.98, -6, 0, 7, 0, 4, 16, 22, 92, 40, 146]], [80, [-1, 0.98, -6, 0, 7, 0, 5, 18, 22, 92, 40, 147]]],
    set: (c) => { disc(c, '#e0202c', 0, -220, 270); },
    act: (_c, _t, s) => { s.me(); }, // cracks his neck, and waits
  },
  jun: {
    line: ['THE HUNT', 'IS OVER.'], words: (c, z) => { glyph(c, '狼', z * 0.56, z * 0.5, z * 0.92, c.fillStyle as string); glyph(c, '牙', z * 1.76, z * 0.5, z * 0.92, c.fillStyle as string); return z * 2.4; },
    field: '#7d0a1c', tone: '#9c1730', accent: '#ff9a3a', at: [350, -90, 1.16],
    back: (c, X, Y, [hx, hy]) => { // the moon, and what is left of the pack
      disc(c, '#ff7a1a', hx - 40, hy + 10, 300); disc(c, '#ffb04a', hx - 50, hy, 262); for (const [x, y, r] of [[-190, -90, 34], [90, -170, 24], [-120, 110, 46], [150, 60, 30]]) disc(c, '#ff9430', hx - 50 + x, hy + y, r);
      pines(c, '#4d0512', X, Y - 6, 5, 1.2); pines(c, '#1d0308', X, Y - 20, 19, 1);
      c.fillStyle = '#1d0308'; c.fillRect(-X, Y - 60, X * 2, 70);
      const W = (p: number, q: number): Pt => [-120 + p * 1.5, Y - 120 + q * 1.5]; // one of them, howling
      c.fill(blob([W(-64, 60), W(-58, 10), W(-34, -18), W(-14, -56), W(-4, -84), W(-10, -112), W(4, -100), W(20, -134), W(34, -150), W(30, -118), W(26, -92), W(20, -50), W(28, 0), W(30, 60)], 4));
    },
    bit: (c, i) => { c.rotate(i); path(c, i % 2 ? '#ff9a3a' : '#e02438', [-18, 0], [0, -4], [18, 1], [0, 3]); },
    keys: [[0, [0, 0.96, -8, 0, 9, 0, 2, 12, 52, 86, 40, 84]], [40, [0, 0.96, -9, 0, 10, 0, 4, 14, 54, 88, 42, 86]], [54, [2, 0.8, -15, 0, 16, 0, 16, -8, -70, 60, 66, 112]], [80, [2, 0.8, -15, 0, 16, 0, 14, -6, -74, 62, 66, 116]]],
    set: (c, X) => { disc(c, '#ff7a1a', 30, -330, 230); disc(c, '#ffb04a', 24, -336, 200); pines(c, '#4d0512', X, 20, 5, 1.15); pines(c, '#2b040c', X, 30, 19, 0.7, 13); },
    act: (c, t, s) => { // sends the others home
      for (let i = 0; i < 4; i++) { const x = [-46, 44, -88, 84][i], gone = (t - 18 - i * 7) / 20; if (gone < 0.15) s.me({ x, flat: i > 1 ? '#4d0512' : '#5f0818' }); puff(c, x, -34, 34, gone, i * 13 + 5); }
      const f = s.me({ blade: t > 46 ? 'front' : 'sheathed', mood: t > 46 ? 'angry' : 'calm' });
      if (t > 48 && t < 60) { const [x, y] = mid(f, 0), k = (t - 48) / 12; path(c, `rgba(255,190,90,${1 - k})`, [x - 60 * swift(k), y], [x, y - 2], [x + 90 * swift(k), y - 1], [x, y + 2]); }
    },
  },
  shinji: {
    line: ['YOU', 'BLINKED.'], words: 'FASTER', field: '#17130d', tone: '#30271a', accent: '#ffd21f', ink: '#0f84b4', stage: '#0f84b4', left: true, at: [400, -90, 1.12],
    back: (c, X, Y, [hx, hy], shadow) => {
      for (const [col, y, h] of [['#0d6f96', -40, 250], ['#2fd8ff', -10, 130], ['#ffffff', 6, 34]] as const) path(c, col, [X + 40, hy + y + 60 - h * 0.7], [X + 40, hy + y + 60 + h * 0.5], [-X - 40, hy + y + 190], [-X - 40, hy + y + 186]); // where he has just been
      for (const [i, col] of ['#6b4a0c', '#a87411', '#e0a01a'].entries()) shadow(col, 320 - i * 105, -8 + i * 2, 1);
      dots(c, '#6b4a0c', X, Y, 130);
    },
    bit: (c, i) => path(c, i % 3 ? '#2fd8ff' : '#ffd21f', [-20, 3], [2, -5], [22, -3], [0, 4]),
    keys: [[0, [6, 0.7, -24, 6, 20, 0, 34, -20, -70, 60, 50, 60]], [18, [-2, 0.8, -16, 0, 14, 0, -6, 6, -20, 30, 20, 40]], [30, [0, 0.95, -10, 0, 9, 0, 10, 10, -10, 14, 24, 60]], [48, [0, 0.95, -10, 0, 9, 0, 12, 26, -12, 16, 56, 92]], [80, [0, 0.96, -10, 0, 9, 0, 10, 28, -12, 16, 58, 94]]],
    set: (c, X, t) => { for (let i = 0; i < 16; i++) { const y = -40 - 700 * hash(i + 3), h = 3 + 30 * hash(i + 40) ** 2, x = ((hash(i + 80) * 2 * X + t * 9 * (0.5 + hash(i))) % (2 * X)) - X, l = 300 + 500 * hash(i + 11); path(c, i % 3 ? '#2fb4dc' : '#7fe9ff', [x - l, y], [x, y - h], [x + l, y], [x, y + h]); } }, // everything else is a streak
    act: (c, t, s) => { // they haven't noticed yet
      for (let i = 0; i < s.foes; i++) { const k = Math.max(0, t - 40 - i * 6), y = Math.min(1, k / 12); s.foe(i, y >= 1 ? null : [0, 0.95 - 0.5 * y * y, -9, 0, 10, 0, -10 - 40 * y, -10 - 40 * y, 40 + 60 * y, 40, 70 + 60 * y, 40], 78 + i * 40); }
      if (t < 8) return;
      if (t < 26) { const k = (t - 8) / 18; for (const [col, w] of [['#0d6f96', 26], ['#2fd8ff', 13], ['#ffffff', 4]] as const) path(c, col, [240 * (1 - k * k), -36], [120 * (1 - k), -36 - w * (1 - k)], [-4, -38], [120 * (1 - k), -36 + w * (1 - k)]); }
      const [x, y] = mid(s.me(), HAND);
      if (t > 50) { const n = Math.floor(t / 3); for (let i = 0; i < 3; i++) surge(c, x + (hash(n + i) - 0.5) * 22, y + (hash(n + i + 5) - 0.5) * 22, x + (hash(n + i + 9) - 0.5) * 22, y + (hash(n + i + 14) - 0.5) * 22, n + i, 3); }
    },
  },
  arsen: {
    line: ['ONE WAS', 'ENOUGH.'], words: (c, z) => { let x = 0; for (const a of ['katana', 'trident', 'scythe', 'longsword', 'claws', 'staff', 'pistol'] as Arm[]) { c.save(); c.translate(x + z * 0.6, z * 0.56); c.rotate(-0.5); c.scale(z / 74, z / 74); flatArm(c, a, c.fillStyle as string); c.restore(); x += z * (a === 'pistol' || a === 'claws' ? 1.1 : 1.9); } return x; },
    field: '#2231c4', tone: '#3a4dec', accent: '#ffd25e', left: true, at: [404, -96, 1.06],
    back: (c, X, Y, [hx, hy]) => { // everything he left in the rack
      disc(c, '#131c82', hx, hy + 20, 356); c.strokeStyle = '#ffd25e'; c.lineWidth = 14; c.beginPath(); c.arc(hx, hy + 20, 330, 0, TAU); c.stroke(); c.lineWidth = 4; c.beginPath(); c.arc(hx, hy + 20, 306, 0, TAU); c.stroke();
      const all: Arm[] = ['staff', 'katana', 'scythe', 'longsword', 'trident', 'katana', 'longsword', 'scythe', 'staff'];
      all.forEach((a, i) => { c.save(); c.translate(hx, hy + 60); c.rotate(-Math.PI * (0.06 + 0.88 * (i / (all.length - 1)))); c.translate(130, 0); c.scale(2.9, i > 4 ? -2.9 : 2.9); flatArm(c, a, INK); c.translate(-1.6, -1.6); flatArm(c, a, i % 2 ? '#ffd25e' : '#fff3c8'); c.restore(); });
      dots(c, '#131c82', X, Y, 70);
    },
    bit: (c, i) => { c.rotate(i * 0.9); c.scale(0.7, 0.7); flatArm(c, i % 2 ? 'dagger' : 'pistol', '#ffd25e'); },
    keys: [[0, [0, 0.9, -14, 0, 14, 0, 6, 4, -40, 60, 90, 30]], [14, [0, 0.9, -14, 0, 14, 0, 2, 4, -50, 60, 120, 40]], [28, [0, 0.9, -14, 0, 14, 0, 6, 4, -40, 60, 90, 30]], [42, [-4, 0.92, -14, 0, 14, 0, -10, 2, -60, 60, 176, 40]], [52, [6, 0.8, -20, 0, 20, 0, 16, -6, -80, 40, 96, 4]], [80, [5, 0.82, -20, 0, 20, 0, 12, -2, -84, 40, 98, 4]]],
    set: (c, X) => { disc(c, '#ffd25e', 0, -230, 210); (['longsword', 'katana', 'trident', 'staff', 'scythe', 'greatsword', 'katana', 'longsword', 'trident', 'scythe', 'katana', 'staff', 'greatsword'] as Arm[]).forEach((a, i, all) => { const x = -X + ((i + 0.5) / all.length) * 2 * X; if (Math.abs(x) < 90) return; c.save(); c.translate(x, -118 - 100 * hash(i + 4)); c.rotate(Math.PI / 2 + (hash(i + 20) - 0.5) * 0.7); c.scale(2.6, 2.6); flatArm(c, a, i % 2 ? '#131c82' : '#0d1258'); c.restore(); }); }, // a field of them
    act: (c, t, s) => { // looks for the right one
      const i = Math.min(3, Math.floor(t / 14)), arm = (['katana', 'trident', 'scythe', 'greatsword'] as const)[i], q = (t % 14) / 14;
      const h: Held = i < 3 ? { arm, at: HAND, ang: 40 + 360 * swift(q), alpha: Math.min(1, q * 5) } : { arm, at: HAND, ang: 150 - 144 * swift((t - 44) / 8) };
      const f = s.me({ held: [h] }), [x, y] = mid(f, HAND);
      if (i < 3 && t > 3) { c.strokeStyle = '#ffd25e'; c.lineWidth = 2.4 * (1 - q); c.beginPath(); c.arc(x, y, 44 + 20 * q, 0, TAU); c.stroke(); }
      if (t > 46 && t < 58) { c.globalAlpha = (58 - t) / 12; c.fillStyle = '#ffffff'; burst(c, x + 96, y - 8, 30, 4, 9, 0.25); c.globalAlpha = 1; }
    },
  },
  vesper: {
    line: ['TIME TO', 'GO HOME.'], words: 'EVENING', field: '#17463f', tone: '#1f5a50', accent: '#ffd27a', at: [350, -84, 1.1],
    back: (c, X, Y, [hx, hy]) => { // the clock has its hand back, and the town has understood
      disc(c, '#0c2a28', hx - 10, hy + 20, 352); clockface(c, hx - 10, hy + 10, 296, 0.02, ['#ffe9b4', '#16302e']);
      c.save(); c.translate(hx - 10, hy + 10); c.rotate(Math.PI * 1.12); c.scale(2.3, 2.3); c.fillStyle = '#16302e'; c.beginPath(); for (const p of hourHand) c.lineTo(...p); c.fill(); c.restore();
      for (const [col, y, s, seed] of [['#123733', 40, 1.1, 5], ['#0a2220', -6, 1.4, 31]] as const) for (let x = -X - 40, i = 0; x < X + 60; i++) { const w = (70 + 60 * hash(seed + i)) * s, h = (90 + 90 * hash(seed + i * 3)) * s, top = Y - h + y; path(c, col, [x, Y + 10], [x, top], [x + w * 0.5, top - w * 0.52], [x + w, top], [x + w, Y + 10]); if (hash(seed + i * 7) > 0.4) for (const q of [0.24, 0.6]) if (hash(seed + i * 11 + q) > 0.35) path(c, '#ffd27a', [x + w * q, top + 16], [x + w * (q + 0.16), top + 16], [x + w * (q + 0.16), top + 44], [x + w * q, top + 44]); x += w + 4; }
    },
    bit: (c, i) => { const f = 5 * Math.sin(i * 2.3); path(c, i % 3 ? '#0a2220' : '#ffd27a', [-20, -8 - f], [-7, -7], [0, 0], [8, -8], [21, -4 - f], [7, -2], [0, 5], [-7, -2]); },
    keys: [[0, [0, 0.96, -8, 0, 9, 0, -4, -10, 40, 100, 150, 20]], [16, [0, 1, -7, 0, 8, 0, -10, -26, 150, 24, 176, 6]], [26, [0, 1, -7, 0, 8, 0, -10, -26, 152, 24, 178, 6]], [33, [2, 0.72, -16, 0, 15, 0, 18, -14, 74, 80, 66, 88]], [50, [1, 0.86, -12, 0, 12, 0, 6, -20, 120, 50, 120, 50]], [66, [0, 0.96, -8, 0, 9, 0, -6, -22, 60, 90, 158, 16]], [80, [0, 0.96, -8, 0, 9, 0, -6, -24, 60, 90, 160, 16]]],
    set: (c, X) => { disc(c, '#ffd27a', 0, -250, 240); for (let i = 0; i < 9; i++) { const x = -X + (i + hash(i)) * (X / 4), h = 60 + 90 * hash(i + 4), w = 70 + 50 * hash(i + 9); path(c, '#0f3531', [x, 40], [x, -h], [x + w / 2, -h - w * 0.55], [x + w, -h], [x + w, 40]); } },
    act: (c, t, s) => { // one more time, for whoever is still out
      const n = Math.max(0, t - 31), swing = n ? 0.62 * Math.sin(n * 0.17) * Math.exp(-n * 0.012) : 0;
      c.save(); c.translate(58, -122); c.rotate(swing); c.scale(0.66, 0.66); c.fillStyle = INK; c.beginPath(); c.moveTo(-9, 0); c.bezierCurveTo(-26, 8, -17, 44, -38, 62); c.lineTo(38, 62); c.bezierCurveTo(17, 44, 26, 8, 9, 0); c.fill(); disc(c, INK, -swing * 26, 66, 8); path(c, '#ffd27a', [-14, 12], [-9, 10], [-14, 40], [-24, 56], [-29, 56], [-18, 38]); c.restore();
      const f = s.me(), [x, y] = mid(f, HAND); rope(c, [x + 5, -190], [x, y], 0, t, 0, 1.8); rope(c, [x, y], [x + 6, -4], 5, t, 0, 1.8);
      for (let i = 0; i < 3; i++) { const k = ((t - 33 - i * 9) / 30); if (k > 0 && k < 1) { c.strokeStyle = i % 2 ? INK : '#fff3cf'; for (const [d, w] of [[0, 5], [9, 2]]) { c.lineWidth = w * (1 - k); c.beginPath(); c.arc(58, -96, 40 + 190 * swift(k) + d, 0, TAU); c.stroke(); } } }
    },
  },
  sen: {
    line: ['EXHALE.'], words: '', field: '#a9d3cb', tone: '#c4e5dc', accent: '#8dff45', at: [350, -80, 1.12],
    back: (c, X, Y, [hx, hy]) => { // the lake, and nobody in it
      disc(c, '#fbfff6', hx - 20, hy + 10, 316); disc(c, '#e4f3ea', hx - 20, hy + 10, 296); disc(c, '#fbfff6', hx - 34, hy, 272);
      for (const [col, y, seed] of [['#7fb3ae', 40, 4], ['#5c939a', 110, 11]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(-X - 10, Y); for (let x = -X - 10, i = 0; x <= X + 160; x += 160, i++) c.quadraticCurveTo(x + 80, y - 90 * hash(seed + i), x + 160, y + 20); c.lineTo(X + 160, Y); c.fill(); }
      c.fillStyle = '#1f4a63'; c.fillRect(-X, 150, 2 * X, Y); for (let i = 0; i < 46; i++) { const y = 154 + (Y - 150) * hash(i) ** 1.4, l = 30 + 190 * hash(i + 60); c.fillStyle = i % 3 ? '#3f7486' : '#d9f0e8'; c.fillRect((hash(i + 99) * 2 - 1) * X, y, l, 2 + (y - 150) * 0.018); }
      c.fillStyle = '#0c1238'; for (let i = 0; i < 24; i++) { const x = -X + 330 * hash(i + 5) ** 1.3, h = 180 + 320 * hash(i + 31), lean = 20 + 60 * hash(i + 57); c.fill(tube([[x, Y + 10, 8], [x + lean * 0.3, Y - h * 0.6, 7], [x + lean, Y - h, 2]], 6)); if (i % 3 === 0) c.fill(tube([[x + lean * 0.62, Y - h * 0.82, 14], [x + lean * 0.86, Y - h * 0.95, 15]], 3)); }
    },
    bit: (c, i) => { c.rotate(i * 1.7); c.fillStyle = '#fbfff6'; c.beginPath(); c.ellipse(0, 0, 12, 5, 0, 0, TAU); c.fill(); },
    keys: [[0, [0, 0.95, -8, 0, 9, 0, 4, 8, -20, 60, 120, 20]], [18, [4, 0.84, -18, 0, 16, 0, 12, 0, -30, 60, 40, 6]], [44, [2, 0.9, -12, 0, 11, 0, 6, 6, -20, 66, 44, 30]], [62, [0, 0.97, -7, 0, 8, 0, 0, 2, 40, 96, 52, 96]], [80, [0, 0.98, -7, 0, 8, 0, -2, 0, 42, 98, 54, 98]]],
    set: (c, X) => { disc(c, '#fbfff6', 40, -300, 210); for (const [col, h, n] of [['#8fbfb8', 150, 4], ['#6a9fa3', 80, 11]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(-X, 40); for (let x = -X, i = 0; x < X; x += 170, i++) c.quadraticCurveTo(x + 85, -h * 2 * hash(n + i), x + 170, -h * 0.3); c.lineTo(X, 40); c.fill(); } },
    act: (c, t, s) => { // shakes the blade dry, and lets go of his breath
      for (const [at, x] of [[0, 0], [16, 60], [34, 10], [56, 0]]) { const k = (t - at) / 50; if (k > 0 && k < 1) ring(c, x, 2, 20 + 130 * k, 0.9 * (1 - k), 1.6, '#f1fff6', 'rgba(12,44,58,0)', 0.12); }
      const down = swift((t - 8) / 9), up = swift((t - 44) / 18), f = s.me({ held: [{ arm: 'tachi', at: HAND, ang: 118 - 150 * down + 122 * up }] }), [x, y] = mid(f, 0);
      if (t > 10 && t < 30) for (let i = 0; i < 7; i++) { const k = (t - 10) / 20; path(c, INK, [40 + (30 + 60 * hash(i)) * k, -20 - 30 * hash(i + 9) * k + 44 * k * k], [44 + (30 + 60 * hash(i)) * k, -21 - 30 * hash(i + 9) * k + 44 * k * k], [41 + (30 + 60 * hash(i)) * k, -17 - 30 * hash(i + 9) * k + 44 * k * k]); }
      for (let i = 0; i < 5; i++) { const k = (t - 58 - i * 3) / 26; if (k > 0 && k < 1) disc(c, `rgba(251,255,246,${0.75 * (1 - k)})`, x + 14 + 34 * swift(k) + i * 2, y + 4 - 8 * k * (i % 2 ? 1 : 0.4), 3 + 7 * k); }
    },
  },
};
