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
    const spent = mood === 'dizzy', hurt = mood === 'hurt';
    if (spent) c.globalAlpha = 0.55;
    const tall = r * (mood === 'angry' ? 0.17 : hurt ? 0.07 : spent ? 0.04 : 0.125) * wake, low = x > 0.2 ? -1 : 1; // the inner corners are the lowest
    for (const [color, k] of [['#ff7a14', 1.25], [AMBER, 1], [CREAM, 0.55]] as const) {
      c.fillStyle = color;
      poly(c, [cx - l * k, cy - tall * (low > 0 ? 1.15 : 0.1) * k], [cx + l * k, cy + tall * (low > 0 ? 0.25 : -0.9) * k], [cx + l * 0.5 * k, cy + tall * 0.95 * k], [cx - l * 0.55 * k, cy + tall * (low > 0 ? 0.5 : 0.95) * k]);
    }
  }
  if (mood !== 'hurt' && mood !== 'dizzy') for (const [color, h, l, a] of [[AMBER, 0.045, 1.75, 0.75], [CREAM, 0.018, 1.2, 1]] as const) { // the streak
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
  // Shinji's: cut, hit, beat, break, crush, light
  斬: [[[8, 16], [28, 14], [50, 15]], [[13, 28], [13, 58]], [[13, 28], [46, 27], [45, 58]], [[14, 43], [45, 42]], [[13, 58], [45, 57]], [[4, 73], [28, 71], [54, 72]], [[29, 5], [30, 50], [29, 95]], [[90, 10], [74, 17], [62, 20]], [[62, 20], [61, 55], [50, 92]], [[63, 44], [80, 42], [98, 43]], [[82, 43], [82, 70], [81, 95]]],
  打: [[[8, 30], [26, 27], [42, 25]], [[27, 6], [28, 50], [27, 88], [15, 76]], [[6, 64], [24, 56], [42, 46]], [[48, 24], [72, 21], [97, 23]], [[74, 22], [75, 60], [73, 92], [58, 80]]],
  殴: [[[6, 14], [28, 12], [50, 14]], [[40, 26], [28, 46], [12, 64]], [[16, 28], [30, 46], [44, 62]], [[9, 15], [10, 50], [9, 84], [30, 84], [52, 82]], [[66, 10], [64, 28], [54, 42]], [[66, 10], [84, 9], [84, 30], [97, 34]], [[56, 54], [74, 51], [90, 52], [78, 74], [50, 95]], [[60, 60], [76, 78], [98, 94]]],
  破: [[[6, 16], [24, 14], [44, 15]], [[26, 16], [20, 40], [5, 62]], [[17, 48], [17, 82]], [[17, 48], [40, 47], [39, 80]], [[18, 79], [39, 78]], [[54, 22], [53, 56], [46, 90]], [[54, 23], [76, 21], [94, 22], [88, 34]], [[74, 6], [74, 30], [74, 48]], [[56, 48], [76, 46], [90, 47], [78, 72], [52, 94]], [[60, 56], [76, 76], [98, 94]]],
  砕: [[[6, 16], [24, 14], [44, 15]], [[26, 16], [20, 40], [5, 62]], [[17, 48], [17, 82]], [[17, 48], [40, 47], [39, 80]], [[18, 79], [39, 78]], [[66, 6], [63, 26], [50, 46]], [[52, 22], [74, 19], [82, 20], [82, 40], [97, 44]], [[50, 64], [74, 62], [98, 63]], [[74, 46], [75, 70], [74, 96]]],
  光: [[[50, 5], [50, 24], [50, 42]], [[22, 16], [30, 26], [35, 36]], [[80, 13], [72, 26], [64, 36]], [[6, 46], [50, 43], [95, 45]], [[36, 46], [33, 72], [10, 92]], [[61, 45], [61, 84], [78, 90], [95, 86], [96, 70]]],
  // counterattack, explosion
  反: [[[16, 14], [50, 11], [86, 13]], [[22, 14], [20, 50], [6, 92]], [[34, 36], [56, 34], [80, 35], [64, 64], [30, 94]], [[36, 50], [60, 74], [94, 92]]],
  撃: [[[8, 12], [28, 10], [48, 12]], [[14, 20], [14, 44]], [[14, 20], [43, 19], [42, 44]], [[15, 31], [42, 31]], [[14, 44], [43, 43]], [[5, 53], [28, 51], [52, 52]], [[28, 3], [28, 30], [28, 60]], [[64, 6], [63, 20], [55, 30]], [[64, 7], [82, 6], [82, 22], [95, 26]], [[56, 36], [72, 34], [86, 35], [76, 48], [56, 60]], [[60, 40], [74, 52], [95, 60]], [[74, 64], [50, 68], [26, 70]], [[18, 80], [50, 78], [82, 79]], [[6, 91], [50, 88], [94, 90]], [[50, 66], [51, 96], [40, 98]]],
  爆: [[[10, 24], [15, 38]], [[42, 18], [33, 34]], [[26, 6], [24, 50], [6, 92]], [[26, 52], [38, 72]], [[54, 6], [54, 30]], [[54, 6], [84, 6], [84, 30]], [[54, 18], [83, 18]], [[54, 30], [84, 29]], [[48, 40], [70, 39], [94, 40]], [[62, 32], [62, 52]], [[77, 32], [77, 52]], [[44, 54], [70, 52], [98, 54]], [[58, 56], [50, 66], [42, 72]], [[80, 56], [88, 66], [98, 70]], [[70, 56], [70, 94], [60, 88]], [[54, 72], [60, 78]], [[46, 92], [60, 82]], [[88, 70], [78, 78]], [[76, 80], [92, 92]]],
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

/** Black smoke with blood in it, torn at the edges; three shapes of it. */
export const PUFF = [0, 1, 2].map((n) => once(() => {
  const [cv, c] = canvas(160, 160), h = (i: number) => hash(n * 57 + i);
  for (const [tone, count, size, a, lift] of [['12,5,8', 30, 40, 0.5, 0], ['74,14,22', 12, 30, 0.34, 6], ['120,98,104', 9, 24, 0.2, 14]] as const) for (let i = 0; i < count; i++) {
    const t = h(i + size) * TAU, d = 42 * h(i * 3 + size) ** 0.55, r = size * (0.55 + 0.6 * h(i * 5 + size)), x = 80 + Math.cos(t) * d - lift * 0.5, y = 82 + Math.sin(t) * d * 0.8 - lift, g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(${tone},1)`); g.addColorStop(0.35, `rgba(${tone},0.7)`); g.addColorStop(1, `rgba(${tone},0)`);
    c.save(); c.translate(x, y); c.rotate(t + 1.2); c.scale(1.25, 0.62); c.globalAlpha = a; c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); // drawn out along the way it turns
  }
  for (let i = 0; i < 22; i++) { // rags of it, all turning the same way
    const t = h(i + 5) * TAU, d = 14 + 40 * h(i + 90), l = 14 + 22 * h(i + 120), [x, y] = [80 + Math.cos(t) * d, 82 + Math.sin(t) * d * 0.86];
    c.globalAlpha = 0.6; c.fillStyle = i % 4 ? '#0b0406' : '#7d0f1b';
    ink(c, [[x, y], [x + Math.cos(t + 0.9) * l * 0.55, y + Math.sin(t + 0.9) * l * 0.55], [x + Math.cos(t + 1.7) * l, y + Math.sin(t + 1.7) * l]], 3 + 5 * h(i + 150), 0.3);
  }
  return cv;
}));
/** A cloud of it at (x, y): `k` 0..1, from bursting open to thinning out. */
export function puff(c: Ctx, x: number, y: number, r: number, k: number, seed: number) {
  if (k <= 0 || k >= 1) return;
  const was = c.globalAlpha, open = 1 - (1 - Math.min(1, k * 2.2)) ** 3;
  c.globalAlpha = was * Math.min(1, (1 - k) * 2.4);
  for (let i = 0; i < 4; i++) {
    const a = hash(seed + i) * TAU, d = r * 0.62 * open * (i ? 1 : 0), s = r * (i ? 0.55 : 0.8) * (0.35 + 0.65 * open) * (1 - 0.35 * k);
    c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 - r * 0.3 * k); c.rotate(a * 0.5 + k * 0.8); c.scale(1.45, 0.8); // drawn out, never a ball
    c.drawImage(PUFF[(seed + i) % 3](), -s, -s, s * 2, s * 2);
    c.restore();
  }
  c.globalAlpha = was;
}
