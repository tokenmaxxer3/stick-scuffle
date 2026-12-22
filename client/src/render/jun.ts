// Jun: how he looks from near and far, his dagger, and the brushwork he leaves behind.
// His moves (moves.ts, effects.ts), his portrait and the cutscene of his ultimate (scenes/jun.ts) are built from these.
import { glow, halo } from './downpour';
import { ink, type Pt } from './kj';
import type { Mood } from './motion';
import { canvas, hash, once, poly, TAU, type Ctx } from './paint';

/** He is always this dark a red; his player's color runs around him as a rim. */
export const SKIN = '#74121f', SHADE = '#38060e', LIT = '#b32a35';
export const AMBER = '#ffb52e', CREAM = '#fff6dc', INK = '#0a0307';
export const EMBER = halo('255,170,40');

// ---------- his eyes ----------

/** Two slits of light, and the thin line they draw through the air. For a head of radius `r` around (0, 0), looking `way`. */
export function eyes(c: Ctx, r: number, way: number, mood: Mood = 'calm', wake = 1) {
  if (wake <= 0) return;
  c.save();
  c.scale(way, 1);
  c.lineCap = c.lineJoin = 'round';
  for (const [x, w] of [[0.56, 0.23], [-0.06, 0.29]]) {
    const cx = x * r, cy = -r * 0.03, l = w * r;
    glow(c, EMBER, cx, cy, r * 0.62 * wake, 0.75);
    if (mood === 'hurt' || mood === 'dizzy' || mood === 'happy') {
      const s = x > 0.2 ? 1 : -1;
      for (const [color, lw] of [[AMBER, 0.15], [CREAM, 0.06]] as const) {
        c.strokeStyle = color; c.lineWidth = r * lw;
        c.beginPath();
        if (mood === 'dizzy') { c.moveTo(cx - l * 0.6, cy - l * 0.6); c.lineTo(cx + l * 0.6, cy + l * 0.6); c.moveTo(cx + l * 0.6, cy - l * 0.6); c.lineTo(cx - l * 0.6, cy + l * 0.6); }
        else if (mood === 'hurt') { c.moveTo(cx + s * l * 0.8, cy - l * 0.6); c.lineTo(cx - s * l * 0.6, cy); c.lineTo(cx + s * l * 0.8, cy + l * 0.5); }
        else { c.moveTo(cx - l * 0.8, cy + l * 0.25); c.lineTo(cx, cy - l * 0.35); c.lineTo(cx + l * 0.8, cy + l * 0.25); }
        c.stroke();
      }
      continue;
    }
    const tall = r * (mood === 'angry' ? 0.17 : 0.125) * wake, low = x > 0.2 ? -1 : 1; // the inner corners are the lowest
    for (const [color, k] of [['#ff7a14', 1.25], [AMBER, 1], [CREAM, 0.55]] as const) {
      c.fillStyle = color;
      poly(c, [cx - l * k, cy - tall * (low > 0 ? 1.15 : 0.1) * k], [cx + l * k, cy + tall * (low > 0 ? 0.25 : -0.9) * k], [cx + l * 0.5 * k, cy + tall * 0.95 * k], [cx - l * 0.55 * k, cy + tall * (low > 0 ? 0.5 : 0.95) * k]);
    }
  }
  if (mood === 'calm' || mood === 'angry') for (const [color, h, l, a] of [[AMBER, 0.045, 1.75, 0.75], [CREAM, 0.018, 1.2, 1]] as const) { // the streak
    c.globalAlpha *= a;
    c.fillStyle = color;
    poly(c, [r * (0.24 - l * wake), -r * 0.02], [r * 0.24, -r * (0.02 + h)], [r * (0.24 + l * wake), -r * 0.02], [r * 0.24, -r * (0.02 - h)]);
  }
  c.restore();
}

// ---------- the dagger ----------

/** Held at (0, 0), pointing along +x: a curved blade with one edge, a gold guard and a red grip. `s` 1 is its size in a fight. `flat` for silhouettes. */
export function dagger(c: Ctx, s = 1, flat?: string) {
  c.save();
  c.scale(s, s);
  c.lineJoin = 'round';
  const blade = () => { c.beginPath(); c.moveTo(4, -2.6); c.quadraticCurveTo(17, -4.4, 30, 3.4); c.quadraticCurveTo(16, 4.6, 4, 2.8); c.closePath(); };
  c.fillStyle = c.strokeStyle = flat ?? INK;
  c.lineWidth = 2.6;
  blade(); c.fill(); c.stroke();
  c.fillRect(-9.6, -2.9, 14, 5.8);
  if (!flat) {
    c.fillStyle = '#c9d2e4'; blade(); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(4, 0.4); c.quadraticCurveTo(17, 0.2, 30, 3.4); c.quadraticCurveTo(16, 4.6, 4, 2.8); c.fill(); // the edge
    c.fillStyle = '#a5192b'; c.fillRect(-8.6, -1.9, 11, 3.8);
    c.fillStyle = SHADE; for (let x = -7.4; x < 1; x += 2.6) c.fillRect(x, -1.9, 0.9, 3.8);
    c.fillStyle = AMBER; c.fillRect(2.2, -4.6, 2.2, 9.2); c.fillRect(-10, -2.4, 1.8, 4.8);
  }
  c.restore();
}

// ---------- brush characters ----------

/** Written stroke by stroke in a box 100 wide. */
const STROKES: Record<string, Pt[][]> = {
  // one inch, death, fist
  一: [[[8, 52], [50, 47], [92, 49]]],
  寸: [[[8, 32], [50, 29], [92, 31]], [[64, 6], [65, 50], [63, 90], [46, 78]], [[27, 50], [36, 58], [40, 68]]],
  死: [[[8, 14], [50, 12], [92, 14]], [[38, 14], [30, 36], [12, 58]], [[29, 34], [54, 33], [42, 64], [14, 94]], [[28, 50], [38, 60]], [[88, 38], [76, 50], [62, 56]], [[62, 26], [61, 78], [74, 87], [90, 84], [93, 66]]],
  拳: [[[31, 6], [38, 18]], [[69, 4], [60, 18]], [[20, 25], [50, 23], [80, 24]], [[8, 41], [50, 38], [92, 40]], [[50, 8], [42, 38], [8, 64]], [[56, 39], [70, 52], [93, 62]], [[62, 54], [48, 59], [33, 61]], [[24, 70], [50, 68], [76, 69]], [[10, 83], [50, 81], [90, 82]], [[50, 58], [52, 96], [39, 90]]],
  // wolf, fang, strike
  狼: [[[34, 6], [24, 20], [8, 32]], [[14, 12], [30, 34], [33, 66], [26, 92], [14, 82]], [[31, 48], [20, 62], [6, 72]], [[62, 4], [67, 14]], [[50, 19], [82, 17], [81, 48]], [[51, 33], [80, 32]], [[51, 48], [81, 47]], [[50, 18], [50, 90], [66, 79]], [[89, 54], [80, 60], [70, 65]], [[61, 50], [74, 74], [95, 93]]],
  牙: [[[18, 15], [50, 12], [82, 14]], [[30, 15], [24, 48], [54, 46], [90, 48]], [[59, 15], [59, 88], [43, 77]], [[56, 49], [40, 70], [12, 92]]],
  击: [[[22, 24], [50, 21], [79, 23]], [[8, 47], [50, 43], [92, 45]], [[50, 4], [51, 44], [50, 84]], [[20, 58], [21, 87], [50, 86], [81, 87]], [[80, 55], [80, 92]]],
  // strength, body, weight, skill, attack
  力: [[[14, 34], [48, 33], [82, 32], [77, 80], [66, 91], [52, 79]], [[49, 8], [44, 48], [14, 93]]],
  体: [[[31, 6], [22, 26], [6, 48]], [[22, 32], [22, 94]], [[38, 28], [66, 26], [95, 28]], [[66, 6], [67, 50], [66, 95]], [[64, 30], [52, 54], [34, 74]], [[68, 30], [80, 54], [97, 71]], [[51, 73], [66, 71], [82, 72]]],
  重: [[[72, 6], [50, 11], [27, 13]], [[8, 25], [50, 22], [92, 24]], [[26, 35], [26, 63]], [[26, 35], [74, 34], [74, 63]], [[27, 48], [73, 47]], [[26, 62], [74, 61]], [[50, 11], [51, 50], [50, 90]], [[22, 76], [78, 75]], [[6, 92], [50, 89], [94, 91]]],
  術: [[[24, 5], [17, 15], [5, 24]], [[26, 26], [18, 40], [3, 54]], [[17, 42], [17, 94]], [[30, 32], [48, 30], [67, 31]], [[48, 9], [49, 50], [48, 92]], [[46, 34], [40, 52], [28, 66]], [[52, 40], [56, 62], [67, 72]], [[58, 12], [64, 22]], [[72, 20], [95, 19]], [[70, 42], [97, 41]], [[85, 42], [86, 88], [75, 82]]],
  攻: [[[8, 22], [44, 21]], [[26, 22], [26, 70]], [[5, 74], [26, 70], [47, 62]], [[65, 5], [58, 22], [48, 38]], [[56, 28], [93, 26]], [[83, 27], [70, 62], [44, 94]], [[57, 42], [72, 70], [96, 93]]],
};
/** One of them, `size` tall around (x, y). `k` 0..1 is how much of it has been written. */
export function glyph(c: Ctx, id: string, x: number, y: number, size: number, color: string, k = 1, w = 11) {
  const s = STROKES[id], n = s.length * k;
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  c.translate(-50, -50);
  c.fillStyle = color;
  s.forEach((pts, i) => {
    if (n <= i) return;
    const part = Math.min(1, n - i), last = pts[pts.length - 1];
    // A stroke starts heavy and leaves the paper thin; a bend is as heavy as the start.
    ink(c, part < 1 ? pts.map(([px, py]) => [pts[0][0] + (px - pts[0][0]) * part, pts[0][1] + (py - pts[0][1]) * part] as Pt) : pts, w, 0.36);
    c.beginPath(); c.ellipse(pts[0][0], pts[0][1], w * 0.42, w * 0.34, 0.6, 0, TAU); c.fill();
    if (part === 1 && pts.length > 2) { c.beginPath(); c.arc(last[0], last[1], w * 0.12, 0, TAU); c.fill(); }
  });
  c.restore();
}
/** The ones that stand around him, in the order he says them. */
export const RING = ['拳', '力', '術', '狼', '牙', '体', '重', '攻'];

// ---------- paint and smoke, made once ----------

/** Broad wet strokes over each other: the red he sees when he means it. `cut` leaves the edges ragged, for standing it in the middle of a fight. */
export const brushed = (base: string, tones: string[], ragged: boolean, seed: number) => once(() => {
  const [w, h] = [640, 400], [cv, c] = canvas(w, h);
  if (!ragged) { c.fillStyle = base; c.fillRect(0, 0, w, h); }
  for (let i = 0; i < 60; i++) {
    const y = h * (0.06 + 0.88 * hash(seed + i)), mid = 1 - ((y / h - 0.5) * 2) ** 2, wide = ragged ? w * (0.22 + 0.27 * mid * (0.7 + 0.5 * hash(seed + i + 30))) : w * 0.7, x = w / 2 + (hash(seed + i + 60) - 0.5) * 60, tall = 16 + 34 * hash(seed + i + 90), bend = (hash(seed + i + 120) - 0.5) * 60;
    c.fillStyle = i < 14 ? base : tones[i % tones.length];
    c.globalAlpha = i < 14 ? 1 : 0.35 + 0.5 * hash(seed + i + 150);
    for (let q = 0; q < 7; q++) { const o = (q - 3) * tall * 0.17, l = wide * (0.8 + 0.28 * hash(seed + i * 9 + q)); ink(c, [[x - l, y + o + bend * 0.4], [x, y + o - bend * 0.5], [x + l, y + o + bend * 0.3]], tall * 0.3, 0.5); } // dry hairs of one brush
  }
  c.globalAlpha = 1;
  return cv;
});
const REDS = ['#5a0a13', '#7c121b', '#430710', '#220307', '#96201f'];
export const WASH = brushed('#33050b', REDS, false, 3);
export const RAGGED = brushed('#33050b', REDS, true, 11);

/** White smoke, three shapes of it. */
export const PUFF = [0, 1, 2].map((n) => once(() => {
  const [cv, c] = canvas(160, 160);
  const balls = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * TAU + n, d = i ? 30 + 14 * hash(n * 20 + i) : 0; return [80 + Math.cos(a) * d, 80 + Math.sin(a) * d * 0.86, i ? 17 + 15 * hash(n * 20 + i + 9) : 38]; });
  for (const [color, dx, dy, k] of [['#5d4a58', 0, 3, 1.1], ['#b9a9b4', 0, 0, 1], ['#ffffff', -4, -6, 0.84]] as const) {
    c.fillStyle = color;
    c.beginPath(); for (const [x, y, r] of balls) { c.moveTo(x + dx + r * k, y + dy); c.arc(x + dx, y + dy, r * k, 0, TAU); } c.fill();
  }
  c.fillStyle = c.strokeStyle = 'rgba(150,130,148,0.7)'; // where it folds over itself
  c.lineWidth = 2.4; c.lineCap = 'round';
  for (const [i, [x, y, r]] of balls.entries()) if (i % 2) { c.beginPath(); c.arc(x - 3, y - 4, r * 0.6, 0.3 + i, 1.7 + i); c.stroke(); }
  return cv;
}));
/** A cloud of it at (x, y): `k` 0..1, from bursting open to thinning out. */
export function puff(c: Ctx, x: number, y: number, r: number, k: number, seed: number) {
  if (k <= 0 || k >= 1) return;
  const was = c.globalAlpha, open = 1 - (1 - Math.min(1, k * 2.2)) ** 3;
  c.globalAlpha = was * Math.min(1, (1 - k) * 2.4);
  for (let i = 0; i < 4; i++) {
    const a = hash(seed + i) * TAU, d = r * 0.62 * open * (i ? 1 : 0), s = r * (i ? 0.55 : 0.8) * (0.35 + 0.65 * open) * (1 - 0.35 * k);
    c.drawImage(PUFF[(seed + i) % 3](), x + Math.cos(a) * d - s, y + Math.sin(a) * d - r * 0.3 * k - s, s * 2, s * 2);
  }
  c.globalAlpha = was;
}
