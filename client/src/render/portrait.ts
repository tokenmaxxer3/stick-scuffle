// The fighters up close: inked portraits for the fight screen, the versus intro, the character select and the results.
// Each is painted once per color and expression, then stamped. What moves around them (fire, rocks, stars) is drawn live.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import { arm, battered, DEEP as BLACK, GRIT, knuckles, mass, palm, run, skullPath, slits, stare, trunk, visage, type Face, type Look, type Mouth, type Paint } from './bust';
import { AMBER, glow as light, halo } from './downpour';
import { FRESH } from './flesh';
import { INK } from './lettering';
import { AMBER as GOLDEN, eyes, EMBER, glyph, LIT, RING, SHADE as DEEP, SKIN, WASH, dagger } from './jun';
import { ball, blob, face, ink, letters, LOOK, RED, SPEED, tube, type Pt } from './kj';
import { canvas, darken, hash, poly, rgbOf, TAU, type Ctx } from './paint';
import { bolt, ELEMENT, flame, GRAVITY, rock, thread, twinkle } from './powers';
import { CYAN, GOLD_LIT, GOLD_SHADE, GOLD_SKIN, HEAT, SPARK, surge } from './shinji';

/** Portraits are painted on a square this big, looking right, with the head around (344, 310). */
export const ART = 640;
/** Where the drawings below sit in that square, leaving room for tall hats and hair. */
const fit = (c: Ctx) => { c.translate(60, 110); c.scale(0.86, 0.86); };
export type { Face, Paint };

/** Lighter with k > 0, toward white; darker below. */
export const tint = (color: string, k: number): string => (k < 0 ? darken(color, 1 + k) : `rgb(${rgbOf(color).map((v) => Math.round(v + (255 - v) * k)).join(',')})`);

/** The colors behind each fighter: their element, deep to bright. */
export const colorsOf = (char: number): readonly [string, string, string] => (ROSTER[char].id === 'brick' ? GRAVITY : ELEMENT[ROSTER[char].id]);
export const GLOWS: Record<string, () => HTMLCanvasElement> = {
  ace: AMBER, brick: halo('180,107,255'), zip: halo('53,214,180'), volt: halo('109,240,255'), comet: halo('255,120,190'), twine: halo('94,255,160'), kj: halo('255,95,126'), jun: EMBER, shinji: SPARK,
};

/** What the beaten turn into. */
const GRAY = '#6a6470';
/** A color as the skin of somebody, in this light. */
export const skinOf = (hex: string, rim: string): Paint => ({ color: darken(hex, 0.92), shade: darken(hex, 0.42), light: tint(hex, 0.32), rim });

/** An arm, a cloth, a tail of light: anything soft through [x, y, width] points. */
export function limb(c: Ctx, k: Paint, ...pts: number[][]) {
  const [a, b] = [pts[0], pts[pts.length - 1]], w = Math.max(...pts.map((p) => p[2])), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  mass(c, tube(pts), k, [mx - w * 0.6, my + w * 0.6, mx + w * 0.5, my - w * 0.6], Math.min(4, w * 0.05), w * 0.06);
}
export const hand = knuckles;
export const open = palm;

/** The light in their eyes. KJ has a face of his own, and Jun and Shinji their own way to look at you. */
const EYES: Record<string, string> = { ace: '#ff9a1f', brick: '#b46bff', zip: '#35e0ba', volt: '#59e8ff', comet: '#ff8fd0', twine: '#5dff9d' };

/** What each face is like when nothing much is going on: nobody has to look furious to be dangerous. */
const FACES: Record<string, Look & { mouth: Mouth }> = {
  ace: { open: 0.86, slant: 0.9, mouth: 'smirk' }, brick: { open: 0.72, slant: 0.6, mouth: 'firm' }, zip: { open: 0.85, slant: 1, mouth: 'none' }, volt: { open: 0.66, slant: 0.2, mouth: 'thin' }, comet: { open: 0.95, slant: 0.9, mouth: 'grin' },
  twine: { open: 0.85, slant: 1, mouth: 'none' }, jun: { open: 1, slant: 1, mouth: 'none' }, shinji: { open: 0.74, slant: 0.7, mouth: 'thin' },
};

/** What Jun is painted with: always the same dark red, lit in his player's color. */
export const junPaint = (rim: string): Paint => ({ color: '#861625', shade: '#38060e', light: '#c8394a', rim });
/** And Shinji: gold, whatever color he plays in. */
export const goldPaint = (rim: string): Paint => ({ color: '#e09a1e', shade: '#7d4b0a', light: '#ffd56a', rim });
const OWN: Partial<Record<string, (rim: string) => Paint>> = { jun: junPaint, shinji: goldPaint, kj: (rim) => ({ color: RED, shade: '#6b150b', light: '#ee5a3c', rim }) };
/** How somebody is painted in a player's color. */
export const paintFor = (char: number, hex: string): Paint => OWN[ROSTER[char].id]?.(hex) ?? skinOf(hex, colorsOf(char)[2]);

let unlit = false; // while only the outline of somebody is wanted
const glow: typeof light = (...a) => { if (!unlit) light(...a); };

/** The head, with whatever they wear on it. */
export function head(c: Ctx, char: number, x: number, y: number, r: number, k: Paint, mid: string, mood: Face, roll = 0, flip = false, wake = 1) {
  const ch = ROSTER[char];
  c.save();
  c.translate(x, y);
  c.rotate(roll);
  if (ch.id === 'kj') {
    const look = { calm: { eye: [0.02, 0.34], brow: [0.06, -0.06, 0.02], under: 1, frown: 0.3, mouth: [0.04, 0.6, 0.3, 0.02, 0] }, angry: { eye: [-0.06, 0.34], brow: [0.2, -0.18, 0.03], under: 1, frown: 1, mouth: [0, 0.62, 0.46, 0.13, 0.03], teeth: 1 }, hurt: { eye: [0.14, 0.18], brow: [-0.06, 0.1, 0.04], under: 0, frown: 0.8, mouth: [0.02, 0.6, 0.36, 0.3, 0.05], teeth: 0 }, out: { eye: [0.16, 0.2], brow: [-0.14, 0.1, 0.02], under: 1, frown: 0, mouth: [0.02, 0.62, 0.34, 0.24, -0.03], teeth: 0 } }[mood === 'roar' ? 'angry' : mood];
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, r + 6, 0, TAU); c.fill();
    c.fillStyle = k.rim; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    ball(c, 0, 0, r * 0.93);
    if (flip) c.scale(-1, 1);
    face(c, 0, 0, r * 0.93, { ...LOOK, yaw: flip ? -17 : 17, pitch: 6, ...look } as typeof LOOK, '#b3190f', 1, 1.75);
    c.restore();
    return;
  }
  wear(c, ch.id, r, k, mood, false);
  visage(c, r, k, mood, FACES[ch.id].mouth);
  if (wake) gaze(c, ch.id, r, mood, wake);
  battered(c, r, mood);
  wear(c, ch.id, r, k, mood, true);
  c.restore();
}

/** The light in their eyes, for a head around (0, 0). KJ's are part of his face. */
function gaze(c: Ctx, id: string, r: number, mood: Face, wake = 1) {
  const awake = { calm: 0.85, angry: 1, roar: 1.25, hurt: 0.6, out: 0 }[mood] * wake, { open, slant } = FACES[id];
  if (id === 'jun') { c.save(); c.translate(r * 0.08, -r * 0.05); eyes(c, r * 0.92, 1, mood === 'out' ? 'dizzy' : mood === 'roar' ? 'angry' : mood, mood === 'out' ? 0.4 : 1.05 * wake); c.restore(); }
  else stare(c, r, id === 'shinji' ? CYAN : EYES[id], { open: open * awake, slant: mood === 'hurt' ? -0.7 : mood === 'calm' ? slant * 0.4 : mood === 'roar' ? slant * 1.4 : slant }, (x, y, q) => glow(c, id === 'shinji' ? SPARK : GLOWS[id], x, y, q * 1.4, 0.6));
}

/** What each of them has on their head, or in it. `front`: over the face, otherwise behind it. */
function wear(c: Ctx, id: string, r: number, k: Paint, mood: Face, front: boolean) {
  const S = (...pts: Pt[]) => pts.map(([x, y]) => [x * r, y * r] as Pt), u = r / 100;
  const line = (w: number, ...pts: Pt[]) => { c.fillStyle = BLACK; ink(c, S(...pts), w * u, 0.4); };
  if (id === 'ace') {
    const cloth: Paint = { color: '#3a1015', shade: '#0f0406', light: '#7d2a2c', rim: k.rim };
    if (!front) { for (const [dy, l, w] of [[0, 1.5, 0.2], [0.2, 1.1, 0.16]]) limb(c, cloth, [-0.86 * r, (-0.5 + dy) * r, w * r], [(-0.9 - l * 0.4) * r, (-0.62 + dy) * r, w * 1.2 * r], [(-0.9 - l * 0.75) * r, (-0.36 + dy) * r, w * r], [(-0.9 - l) * r, (-0.5 + dy) * r, 2]); return; }
    mass(c, blob(S([-1.05, -0.62], [-0.5, -0.78], [0.2, -0.76], [0.86, -0.72], [0.94, -0.42], [0.5, -0.36], [0.2, -0.42], [-0.4, -0.46], [-1.06, -0.26]), 5), cloth, [-0.9 * r, 0, 0.7 * r, -0.7 * r], 3.4 * u, 4 * u);
    for (const y of [-0.66, -0.56]) line(4, [-0.9, y + 0.14], [-0.2, y], [0.5, y - 0.02], [0.84, y + 0.04]);
    poly(c, ...S([0.2, -0.44], [0.26, -0.28], [0.34, -0.42])); poly(c, ...S([-0.5, -0.48], [-0.42, -0.34], [-0.36, -0.47])); // torn
  } else if (id === 'brick') {
    if (!front) return;
    const steel: Paint = { color: '#4c5562', shade: '#0e1218', light: '#aab4c2', rim: k.rim };
    mass(c, blob(S([-1.12, 0.06], [-1.18, -0.6], [-0.76, -1.22], [-0.06, -1.38], [0.6, -1.2], [0.98, -0.72], [1, -0.38], [0.4, -0.46], [-0.24, -0.5], [-0.52, -0.42]), 5), steel, [-r, 0, 0.6 * r, -1.1 * r], 4 * u, 6 * u);
    mass(c, blob(S([-1.1, -0.1], [-0.5, -0.4], [-0.32, -0.1], [-0.36, 0.42], [-0.1, 0.72], [-0.3, 1], [-0.72, 0.72], [-0.96, 0.3]), 5), steel, [-r, 0.8 * r, 0, -0.4 * r], 4 * u, 5 * u); // the cheek guard
    mass(c, blob(S([-1.2, -0.3], [-0.6, -0.62], [0.3, -0.62], [1.08, -0.56], [1.12, -0.32], [0.4, -0.34], [-0.4, -0.34], [-1.16, -0.02]), 5), { ...steel, color: k.color, shade: k.shade, light: k.light }, [-r, 0, 0.8 * r, -0.7 * r], 4 * u, 0); // painted once
    for (const x of [-0.9, -0.5, -0.1, 0.3, 0.7]) { c.fillStyle = BLACK; c.beginPath(); c.arc(x * r, (-0.48 - (x < -0.6 ? -0.12 : 0)) * r, 5.4 * u, 0, TAU); c.fill(); c.fillStyle = steel.light; c.beginPath(); c.arc((x + 0.012) * r, (-0.49 - (x < -0.6 ? -0.12 : 0)) * r, 3.4 * u, 0, TAU); c.fill(); }
    line(6, [-0.2, -1.36], [-0.12, -1], [-0.14, -0.64]); for (let i = 0; i < 9; i++) { const x = -0.8 + hash(i) * 1.5, y = -1.1 + hash(i + 9) * 0.5; line(3.4, [x, y], [x + 0.1, y + 0.05], [x + 0.2 * hash(i + 4), y + 0.16]); }
  } else if (id === 'zip' || id === 'comet') { // hair: blades of it, swept back by the wind or standing in the fire
    const big = id === 'comet', hair: Paint = { color: big ? k.color : darken(k.color, 0.6), shade: k.shade, light: k.light, rim: k.rim };
    const locks: number[][] = big ? [[-0.5, -0.5, -2.1, -0.7, 0.62], [-0.66, -0.7, -1.9, -1.5, 0.66], [-0.4, -0.8, -1.3, -2.1, 0.62], [-0.1, -0.86, -0.5, -2.42, 0.6], [0.2, -0.9, 0.3, -2.3, 0.54], [0.5, -0.8, 0.9, -1.86, 0.44], [0.66, -0.7, 1.24, -1.3, 0.3], [-0.76, -0.3, -1.6, 0.1, 0.44]] : [[-0.6, -0.6, -1.7, -0.62, 0.4], [-0.4, -0.8, -1.6, -1.06, 0.44], [-0.1, -0.9, -1.2, -1.42, 0.42], [0.2, -0.96, -0.6, -1.6, 0.36], [0.46, -0.92, 0, -1.56, 0.28]];
    const blade = ([x, y, tx, ty, w]: number[], back: boolean) => {
      const a = Math.atan2(ty - y, tx - x), [nx, ny] = [-Math.sin(a) * w * 0.5, Math.cos(a) * w * 0.5], mx = x + (tx - x) * 0.55, my = y + (ty - y) * 0.55 + (big ? -0.05 : -0.12);
      const p = new Path2D(), [A, M1, T, M2, B] = S([x + nx, y + ny], [mx + nx * 0.8, my + ny * 0.8], [tx, ty], [mx - nx * 0.8, my - ny * 0.8], [x - nx, y - ny]);
      p.moveTo(...A); p.quadraticCurveTo(...M1, ...T); p.quadraticCurveTo(...M2, ...B); p.quadraticCurveTo(...S([x - Math.cos(a) * w * 1.1, y - Math.sin(a) * w * 1.1])[0], ...A); p.closePath(); // the root is as pointed as the tip
      mass(c, p, back ? { ...hair, light: hair.color } : hair, [x * r - nx * r, y * r + 0.3 * r, tx * r + nx * r, ty * r], 3 * u, 4 * u);
      for (const q of [-0.3, 0.3]) line(2.6, [x + nx * q * 1.4, y + ny * q * 1.4], [mx + nx * q, my + ny * q], [tx * 0.96 + x * 0.04, ty * 0.96 + y * 0.04]);
    };
    if (!front) { for (const l of locks) blade(l, true); return; }
    for (const l of locks) blade([l[0] + (big ? 0.1 : 0.06), l[1] + 0.08, l[0] + (l[2] - l[0]) * 0.62, l[1] + (l[3] - l[1]) * 0.62, l[4] * 0.8], false);
    if (big) blade([0.5, -0.62, 1.12, -0.16, 0.24], false);
  } else if (id === 'volt') {
    if (!front) { // a spike driven into the bone
      const steel: Paint = { color: '#57636e', shade: '#0d1216', light: '#c8dbe4', rim: k.rim };
      mass(c, blob(S([-0.42, -0.96], [-0.62, -1.5], [-0.78, -2.02], [-0.66, -2.04], [-0.44, -1.52], [-0.2, -1.02]), 4), steel, [-0.8 * r, -r, -0.2 * r, -1.6 * r], 3.4 * u, 0);
      for (const y of [-1.2, -1.4, -1.6]) line(6, [-0.62 - (y + 1.2) * -0.36, y], [-0.5 - (y + 1.2) * -0.36, y - 0.03], [-0.34 - (y + 1.2) * -0.36, y + 0.02]);
      return;
    }
    if (mood !== 'out') { glow(c, GLOWS.volt, -0.72 * r, -2.04 * r, r * 0.7, 1); bolt(c, -0.72 * r, -2.04 * r, -0.2 * r, -1.1 * r, 5 * u, 3); bolt(c, -0.72 * r, -2.04 * r, -1.2 * r, -2.5 * r, 5 * u, 8); }
    c.save(); c.clip(skullPath(r)); // where the lightning went in, it is still burning under the skin
    const grow = (x: number, y: number, a: number, l: number, n: number, seed: number) => { if (!n) return; const [tx, ty] = [x + Math.cos(a) * l, y + Math.sin(a) * l]; for (const [ink0, w] of [['#0c2f5c', 9], ['#59e8ff', 4], ['#ffffff', 1.6]] as const) { c.strokeStyle = ink0; c.lineWidth = (w * u * n) / 5; c.beginPath(); c.moveTo(x * r, y * r); c.lineTo(tx * r, ty * r); c.stroke(); } grow(tx, ty, a - 0.3 - hash(seed) * 0.4, l * 0.76, n - 1, seed + 1); grow(tx, ty, a + 0.3 + hash(seed + 5) * 0.4, l * 0.72, n - 1, seed + 2); };
    c.lineCap = 'round'; if (mood === 'out') c.globalAlpha = 0.3; grow(-0.3, -1.1, 1.7, 0.36, 5, 2);
    c.restore();
  } else if (id === 'twine') {
    const felt: Paint = { color: '#2a2018', shade: '#080605', light: '#6d5640', rim: k.rim };
    if (!front) return;
    mass(c, blob(S([-0.94, -0.6], [-0.98, -1.2], [-1.24, -1.72], [-1.46, -2.36], [-1.1, -2.62], [-0.3, -2.62], [0.36, -2.44], [0.34, -1.9], [0.62, -1.4], [0.82, -0.72], [0, -0.6]), 5), felt, [-1.2 * r, -r, 0.5 * r, -2.2 * r], 4 * u, 6 * u);
    line(6, [-1.16, -1.7], [-0.4, -1.52], [0.5, -1.62]); line(5, [-1.1, -1.94], [-0.5, -1.7], [0.3, -1.84]); line(5, [-0.7, -2.5], [-0.62, -2.1], [-0.72, -1.76]); // it was broken once
    mass(c, blob(S([-0.98, -0.72], [-0.96, -1.06], [0, -0.96], [0.72, -1.04], [0.84, -0.74], [0, -0.66]), 5), { ...k }, [-r, -0.6 * r, 0.6 * r, -r], 3 * u, 0);
    mass(c, blob(S([-1.6, -0.42], [-1.1, -0.78], [0, -0.74], [1, -0.76], [1.5, -0.62], [1.2, -0.42], [0.2, -0.46], [-0.7, -0.38]), 5), felt, [-1.3 * r, -0.4 * r, 0.9 * r, -0.8 * r], 4 * u, 5 * u);
    poly(c, ...S([0.94, -0.48], [1.08, -0.62], [1.2, -0.44])); poly(c, ...S([-1.2, -0.42], [-1.1, -0.56], [-0.98, -0.42]));
    // His mouth goes on past where it should, and somebody closed it.
    line(8, [-0.3, 0.34], [0.1, 0.66], [0.48, 0.68], [0.8, 0.44]);
    c.strokeStyle = '#7ddc9f'; c.lineWidth = 3.4 * u; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const q = i / 8, x = -0.24 + q * 1, y = 0.4 + Math.sin(q * Math.PI) * 0.28 - (q > 0.8 ? 0.02 : 0); c.beginPath(); c.moveTo((x - 0.03) * r, (y - 0.11) * r); c.lineTo((x + 0.03) * r, (y + 0.11) * r); c.stroke(); }
  }
}

const RAG = (rim: string): Paint => ({ color: '#b9b4ab', shade: '#2b2830', light: '#f1ede4', rim });
/** Everything but the head: arms, shoulders and what they do with their hands. `front` is what comes before the head. */
const BODIES: Record<string, (c: Ctx, k: Paint, front: boolean) => void> = {
  jun: (c, k, front) => { // one palm already in your face, the dagger held back
    if (!front) {
      arm(c, k, [150, 432], [70, 330], [132, 214], 112, -1);
      c.save(); c.translate(136, 184); c.rotate(-2.5); c.scale(6.4, 6.4); dagger(c); c.restore();
      knuckles(c, k, 136, 184, 46, -1.7);
      trunk(c, k, 0.96);
      return;
    }
    arm(c, k, [506, 440], [520, 606], [548, 480], 124);
    palm(c, k, 552, 414, 62, -1.2, 0.16);
  },
  ace: (c, k, front) => { // guard up, and he has been hit before
    if (!front) { arm(c, k, [140, 440], [104, 604], [204, 500], 120, -1); knuckles(c, k, 214, 436, 64, -1.1); trunk(c, k, 0.98); return; }
    arm(c, k, [506, 446], [566, 622], [524, 500], 136);
    knuckles(c, k, 512, 424, 82, -1.25);
  },
  brick: (c, k, front) => { // shoulders like a wall
    if (!front) { trunk(c, k, 1.24); return; }
    arm(c, k, [90, 460], [40, 640], [196, 604], 176, -1);
    arm(c, k, [560, 466], [620, 648], [470, 606], 182);
    knuckles(c, k, 238, 590, 88, -0.1);
    c.save(); c.translate(424, 590); c.scale(-1, 1); knuckles(c, k, 0, 0, 94, -0.1); c.restore();
  },
  zip: (c, k, front) => { // low, one hand already behind him
    if (!front) {
      for (const [y, w, d] of [[330, 46, 0], [360, 34, 26]]) limb(c, RAG(k.rim), [300, y, w], [210, y + 30 + d, w * 1.2], [120, y - 26 + d, w], [40, y + 20 + d, w * 0.8], [-40, y - 30 + d, 6]);
      arm(c, k, [170, 440], [70, 500], [66, 380], 88, -1);
      palm(c, k, 64, 330, 40, -1.7, -0.2);
      trunk(c, k, 0.82);
      return;
    }
    arm(c, k, [466, 446], [520, 590], [526, 460], 94);
    palm(c, k, 530, 404, 44, -1.4, 0.2);
    const wrap = blob([[226, 284], [262, 262], [330, 286], [410, 246], [440, 268], [446, 328], [404, 386], [310, 400], [236, 372]]); // his scarf, up over his mouth
    mass(c, wrap, RAG(k.rim), [230, 400, 430, 250], 4, 5);
    c.fillStyle = BLACK;
    ink(c, [[236, 312], [320, 330], [430, 286]], 7); ink(c, [[240, 344], [330, 364], [432, 320]], 7); ink(c, [[270, 380], [330, 386], [400, 360]], 5);
  },
  volt: (c, k, front) => { // a storm in one hand
    if (!front) { arm(c, k, [156, 440], [60, 560], [120, 690], 108, -1); trunk(c, k, 0.92); return; }
    arm(c, k, [494, 446], [560, 606], [566, 470], 118);
    palm(c, k, 566, 400, 54, -1.55, 0.34);
  },
  comet: (c, k, front) => { // everything he has, pulled in at his sides
    if (!front) { arm(c, k, [110, 444], [20, 590], [110, 664], 150, -1); knuckles(c, k, 150, 650, 62, -0.2); trunk(c, k, 1.14); return; }
    arm(c, k, [538, 448], [630, 594], [540, 668], 156);
    c.save(); c.translate(492, 652); c.scale(-1, 1); knuckles(c, k, 0, 0, 72, -0.2); c.restore();
  },
  twine: (c, k, front) => { // bent over his own fingers
    if (!front) { arm(c, k, [176, 430], [76, 420], [96, 270], 78, -1); palm(c, k, 98, 222, 40, -1.5, 0.5); trunk(c, k, 0.76); return; }
    arm(c, k, [458, 440], [560, 520], [540, 372], 84);
    palm(c, k, 546, 326, 46, 0.2, 0.62);
  },
  kj: (c, k, front) => { // arms folded: this is taking too long
    if (!front) { trunk(c, k, 1.06); return; }
    arm(c, k, [118, 450], [96, 606], [330, 590], 138, -1);
    arm(c, k, [526, 454], [560, 624], [300, 616], 142);
    palm(c, k, 208, 596, 42, 2.9, 0.5);
    knuckles(c, k, 452, 548, 44, -0.5);
  },
  shinji: (c, k, front) => { // the one fist, already lit
    if (!front) { arm(c, k, [138, 440], [70, 600], [120, 700], 134, -1); trunk(c, k, 1.06); return; }
    arm(c, k, [520, 450], [600, 610], [500, 548], 150);
    surge(c, 560, 604, 470, 520, 5);
    glow(c, HEAT, 452, 500, 260, 0.95);
    c.save(); c.translate(452, 500); c.scale(-1, 1); knuckles(c, { color: '#ffc62e', shade: '#a65a08', light: '#fff7d6', rim: '#ffffff' }, 0, 0, 104, -0.32); c.restore();
    glow(c, HEAT, 440, 480, 130, 0.6);
    surge(c, 380, 420, 540, 590, 9); surge(c, 380, 560, 520, 420, 14);
  },
};
const HEADS: Record<string, [x: number, y: number, r: number, roll: number]> = {
  ace: [330, 224, 100, 0.06], brick: [336, 236, 100, 0.04], zip: [330, 236, 96, 0.1], volt: [328, 226, 98, -0.04], comet: [330, 238, 100, 0.06], twine: [336, 246, 96, 0.12], kj: [328, 232, 106, 0.02], jun: [328, 234, 99, 0.1], shinji: [334, 236, 101, 0.14],
};

/** All of somebody, back to front: the head a little big for the shoulders it sits on. */
function figure(c: Ctx, id: string, k: Paint, face: (x: number, y: number, r: number, roll: number) => void) {
  const [x, y, r, roll] = HEADS[id], s = id === 'brick' ? 1 : 0.9, body = (front: boolean) => { c.save(); c.translate(326, 372); c.scale(s, s); c.translate(-326, -372); BODIES[id](c, k, front); c.restore(); };
  body(false);
  face(x, y, r * 1.06, roll);
  body(true);
}

const made = new Map<string, HTMLCanvasElement>();
/** Head, shoulders and hands of a fighter in a player's color, with a thin ink outline. 640 px square, looking right. `flip`: to be drawn mirrored, which the letters in KJ's eyes have to survive. */
export function portrait(char: number, color: number, mood: Face = 'angry', flip = false): HTMLCanvasElement {
  flip &&= ROSTER[char].id === 'kj';
  const key = `${char} ${color} ${mood} ${flip}`;
  let cv = made.get(key);
  if (cv) return cv;
  const id = ROSTER[char].id, hex = COLORS[color % COLORS.length], [, mid] = colorsOf(char);
  const gray = mood === 'out';
  const k = gray ? skinOf(GRAY, '#a5a2c0') : paintFor(char, hex);
  const paint = (wake: number) => {
    const [art, c] = canvas(ART, ART);
    unlit = !wake;
    c.lineJoin = 'round';
    c.save();
    fit(c);
    figure(c, id, k, (x, y, r, roll) => head(c, char, x, y, r, k, mid, mood, roll, flip, wake));
    unlit = false;
    c.restore();
    c.globalCompositeOperation = 'source-atop'; // darker toward the bottom, and nothing about them is clean
    c.globalAlpha = 0.28; for (const x of [0, 320]) for (const y1 of [0, 320]) c.drawImage(GRIT(), x, y1);
    if (gray) { c.globalAlpha = 1; run(c, 392, 420, 26, 130, 44); }
    const g = c.createLinearGradient(0, 330, 0, ART);
    g.addColorStop(0, 'rgba(11,7,20,0)'); g.addColorStop(1, 'rgba(11,7,20,0.5)');
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 330, ART, ART - 330);
    return art;
  };
  let out: Ctx;
  [cv, out] = canvas(ART, ART);
  const dark = shadowOf(paint(0), INK), art = paint(1); // what shines has no edge
  for (let i = 0; i < 12; i++) out.drawImage(dark, Math.cos((i / 12) * TAU) * 3, Math.sin((i / 12) * TAU) * 3);
  out.drawImage(art, 0, 0);
  made.set(key, cv);
  return cv;
}

/** The same shape in one flat color. */
export function shadowOf(img: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const [cv, c] = canvas(img.width, img.height);
  c.drawImage(img, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = color;
  c.fillRect(0, 0, cv.width, cv.height);
  return cv;
}
const shades = new Map<number, HTMLCanvasElement>();
/** Only the shape of them and what is in their eyes, before anybody can see who it is. */
export const shadeOf = (char: number) => {
  let cv = shades.get(char);
  if (cv) return cv;
  const id = ROSTER[char].id, [x, y, r, roll] = HEADS[id], [body, c] = canvas(ART, ART);
  unlit = true;
  c.save(); fit(c); const k = paintFor(char, COLORS[0]); figure(c, id, k, (hx, hy, hr, turn) => head(c, char, hx, hy, hr, k, INK, 'angry', turn, false, 0)); c.restore();
  unlit = false;
  shades.set(char, (cv = shadowOf(body, INK)));
  const o = cv.getContext('2d')!;
  o.globalCompositeOperation = 'source-over'; fit(o); o.translate(x, y); o.rotate(roll);
  if (id === 'kj') slits(o, r, '#e0101c', 1.1, (gx, gy, q) => glow(o, GLOWS.kj, gx, gy, q, 0.7)); else gaze(o, id, r, 'angry');
  return cv;
};

/** Fire, stones, wind, lightning, stars, threads or ink around a fighter; in the same 640 px square, `t` in frames. */
export function drawElement(c: Ctx, char: number, t: number, layer: 'back' | 'front', n = 1, flip = false) {
  const id = ROSTER[char].id, [deep, mid, hot] = colorsOf(char), back = layer === 'back';
  c.save();
  fit(c);
  if (back) glow(c, GLOWS[id], 330, 300, 420, 0.75);
  if (id === 'ace') {
    if (back) for (let i = 0; i < 16 * n; i++) { const a = (t * 0.011 + hash(i)) % 1; flame(c, 30 + hash(i + 40) * 580, 640 - a * 560, (18 + 40 * hash(i + 7)) * Math.sin(Math.PI * a), -Math.PI / 2 + (hash(i + 3) - 0.5) * 0.5, t + i * 9); }
    else { flame(c, 556, 414, 44 + 5 * Math.sin(t * 0.4), -1.35, t); flame(c, 510, 380, 34, -1.6, t + 20); flame(c, 212, 350, 28, -1.7, t + 41); for (let i = 0; i < 9 * n; i++) { const a = (t * 0.013 + hash(i + 70)) % 1; c.globalAlpha = 1 - a; c.fillStyle = i % 2 ? hot : mid; c.fillRect(hash(i + 90) * 640 + Math.sin(t * 0.05 + i) * 20, 640 - a * 700, 7, 7); } }
  } else if (id === 'brick') {
    for (let i = back ? 0 : 6; i < (back ? 6 : 9); i++) rock(c, 40 + hash(i + 2) * 560, (back ? 90 : 480) + hash(i + 12) * (back ? 380 : 130) + Math.sin(t * 0.035 + i * 2) * 18, (back ? 26 : 16) + hash(i + 22) * 30, Math.sin(t * 0.012 + i) * 0.9, i * 5);
    if (back) for (let i = 0; i < 3; i++) { const a = (t * 0.012 + i / 3) % 1; c.globalAlpha = (1 - a) * 0.8; c.strokeStyle = i % 2 ? mid : deep; c.lineWidth = 9 * (1 - a) + 2; c.beginPath(); c.ellipse(326, 360, 330 * (1 - a) + 90, 130 * (1 - a) + 40, -0.12, 0, TAU); c.stroke(); }
  } else if (id === 'zip') {
    for (let i = 0; i < (back ? 13 : 4) * n; i++) { // the wind he runs on
      const a = (t * (0.016 + hash(i + 4) * 0.02) + hash(i + (back ? 0 : 50))) % 1, y = 30 + hash(i + 14) * 580, l = 160 + hash(i + 24) * 260;
      c.globalAlpha = Math.sin(Math.PI * a) * (back ? 0.75 : 0.9);
      c.fillStyle = i % 3 ? mid : hot;
      ink(c, [[700 - a * 900, y], [700 - a * 900 + l * 0.5, y - 16], [700 - a * 900 + l, y + 6]], 4 + hash(i + 34) * 9);
    }
  } else if (id === 'volt') {
    if (back) for (let i = 0; i < 4 * n; i++) { const s = Math.floor(t / 5) + i * 13; if (hash(s) < 0.62) bolt(c, hash(s + 1) * 640, -10, hash(s + 2) * 640, 200 + hash(s + 3) * 440, 9 + hash(s + 4) * 9, s); }
    else {
      const s = Math.floor(t / 3), [x, y, r] = [566, 296, 46 + 5 * Math.sin(t * 0.3)];
      glow(c, GLOWS.volt, x, y, 190, 1);
      for (const [style, k] of [[deep, 1], [mid, 0.8], ['#ffffff', 0.52]] as const) { c.fillStyle = style; c.beginPath(); c.arc(x, y, r * k, 0, TAU); c.fill(); }
      for (let i = 0; i < 5; i++) { const a = hash(s + i * 7) * TAU; bolt(c, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, x + Math.cos(a) * r * 2.1, y + Math.sin(a) * r * 2.1, 7, s + i * 3); }
    }
  } else if (id === 'comet') {
    if (back) { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.004; c.globalAlpha = 0.32 + 0.2 * Math.sin(t * 0.07 + i * 2); c.fillStyle = i % 2 ? deep : mid; poly(c, [326, 330], [326 + Math.cos(a - 0.07) * 620, 330 + Math.sin(a - 0.07) * 620], [326 + Math.cos(a + 0.07) * 620, 330 + Math.sin(a + 0.07) * 620]); } }
    for (let i = 0; i < (back ? 14 : 6) * n; i++) { const a = (t * 0.009 + hash(i + (back ? 3 : 63))) % 1; c.globalAlpha = 1; twinkle(c, hash(i + 13) * 640, 660 - a * 700, (back ? 26 : 34) * Math.sin(Math.PI * a) * (0.5 + hash(i + 23)), t * 0.02 + i, i % 3 ? '#ffffff' : i % 2 ? mid : deep); }
  } else if (id === 'twine') {
    if (back) for (let i = 0; i < 9; i++) { const x = 20 + i * 76; thread(c, x + Math.sin(t * 0.02 + i) * 10, -10, x - 60 + hash(i) * 130, 660, Math.sin(t * 0.03 + i * 2) * 24, 2.4); }
    else for (const [i, x] of [574, 596, 604, 590].entries()) thread(c, x, 336 + i * 10, 470 + i * 56 + Math.sin(t * 0.04 + i) * 14, 660, Math.sin(t * 0.05 + i) * 14, 2.6);
  } else if (id === 'jun') {
    if (back) {
      c.save();
      c.globalAlpha = 0.8; c.translate(326, 330); c.rotate(-0.16); c.drawImage(WASH(), -620, -300 + Math.sin(t * 0.02) * 6, 1240, 600);
      c.restore();
      for (const [i, s] of RING.entries()) { // everything he knows, going round him
        const a = (i / RING.length) * TAU + t * 0.006, x = 326 + Math.cos(a) * 330, y = 270 + Math.sin(a) * 262;
        c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 0.05 + i * 2);
        c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); glyph(c, s, 0, 0, 92, GOLDEN); c.restore();
      }
      c.globalAlpha = 1;
      for (const [i, s] of [-1, 1].entries()) { // he did not come alone
        const x = 326 + s * (226 + 8 * Math.sin(t * 0.03 + i)), y = 262 + 6 * Math.sin(t * 0.04 + i * 2), r = 78;
        for (const [style, m] of [[INK, 1], [DEEP, 0.9]] as const) { c.fillStyle = style; c.fill(blob([[x - 128 * m, y + 420], [x - 116 * m, y + 160], [x - 40, y + 74], [x + 40, y + 74], [x + 116 * m, y + 160], [x + 128 * m, y + 420]])); c.beginPath(); c.arc(x, y, r * m, 0, TAU); c.fill(); }
        c.save(); c.translate(x, y); eyes(c, r * 0.9, 1, 'angry', 1); c.restore();
      }
    } else for (let i = 0; i < 9 * n; i++) { const a = (t * 0.01 + hash(i + 70)) % 1; c.globalAlpha = Math.sin(Math.PI * a); c.fillStyle = i % 3 ? GOLDEN : '#ffffff'; c.fillRect(hash(i + 90) * 660 + a * 60, 640 - a * 640, 5, 5); }
  } else if (id === 'shinji') { // he has been here, and here, and here
    if (back) {
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3; c.globalAlpha = 0.18 + 0.14 * Math.sin(t * 0.09 + i * 2); c.fillStyle = i % 2 ? '#ffb61f' : CYAN; poly(c, [452, 500], [452 + Math.cos(a - 0.05) * 900, 500 + Math.sin(a - 0.05) * 900], [452 + Math.cos(a + 0.05) * 900, 500 + Math.sin(a + 0.05) * 900]); }
      const q = Math.floor(t / 7);
      for (let i = 0; i < 3 * n; i++) { const s = q * 5 + i * 31; if (hash(s) > 0.7) continue; const pts: Pt[] = [[-60 + hash(s + 1) * 120, hash(s + 2) * 640]]; for (let j = 1; j < 5; j++) pts.push([pts[0][0] + j * 180, hash(s + 2 + j) * 640]); c.globalAlpha = 1 - ((t / 7) % 1) * 0.7; for (let j = 0; j < 4; j++) surge(c, ...pts[j], ...pts[j + 1], s + j, 15); }
    } else for (let i = 0; i < 12 * n; i++) { const a = (t * 0.02 + hash(i + 70)) % 1, an = hash(i + 12) * TAU, d = 90 + a * 330; c.globalAlpha = 1 - a; c.fillStyle = i % 3 ? '#ffcf4a' : '#e4fcff'; const [x, y] = [452 + Math.cos(an) * d, 500 + Math.sin(an) * d]; poly(c, [x, y], [x + Math.cos(an) * 34 - Math.sin(an) * 2.5, y + Math.sin(an) * 34 + Math.cos(an) * 2.5], [x + Math.cos(an) * 46, y + Math.sin(an) * 46]); }
  } else if (back) { // KJ: nothing but ink and his own name
    c.globalAlpha = 0.9;
    c.drawImage(SPEED[Math.floor(t / 4) % 3](), -140, -170, 940, 940);
    for (let i = 0; i < 7; i++) { const a = (t * 0.008 + hash(i + 2)) % 1, an = hash(i + 12) * TAU; c.globalAlpha = Math.sin(Math.PI * a); c.save(); c.translate(330 + Math.cos(an) * (170 + a * 230), 290 + Math.sin(an) * (150 + a * 200)); if (flip) c.scale(-1, 1); letters(c, 0, 0, 40 + 40 * a, i % 2 ? '#ffffff' : deep, 0.2); c.restore(); }
  }
  c.restore();
}

/** Paints a whole tile: the element's colors, light from behind, the fighter in front. Fills w x h; `t` in frames. */
export function drawTile(c: Ctx, w: number, h: number, char: number, color: number, t: number, o: { mood?: Face; zoom?: number; y?: number; n?: number } = {}) {
  const [deep, mid] = colorsOf(char), k = (Math.max(w, h) / ART) * (o.zoom ?? 1);
  const g = c.createLinearGradient(0, 0, w * 0.3, h);
  g.addColorStop(0, darken(deep, 0.4)); g.addColorStop(0.6, deep); g.addColorStop(1, mid);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w / 2 - 344 * k, h * (o.y ?? 0.46) - 320 * k);
  c.scale(k, k);
  drawElement(c, char, t, 'back', o.n);
  c.drawImage(portrait(char, color, o.mood), 0, Math.sin(t * 0.04) * 4);
  drawElement(c, char, t, 'front', o.n);
  c.restore();
}
