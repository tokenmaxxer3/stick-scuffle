// The fighters up close: inked portraits for the fight screen, the versus intro, the character select and the results.
// Each is painted once per color and expression, then stamped. What moves around them (fire, rocks, stars) is drawn live.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import { drawArm, LIGHT, type Arm } from './armory';
import { backdrop } from './backdrops';
import { battered, DOTS, knuckles, limb, palm, run, slits, trunk, type Face, type Paint } from './bust';
import { AMBER, glow as light, halo } from './downpour';
import { INK } from './lettering';
import { BUILDS, HIDES } from './looks';
import type { Mood } from './motion';
import { behindHead, clock, drawHead, features, SCARF } from './outfits';
import { AMBER as GOLDEN, eyes, EMBER, glyph, LIT, RING, SHADE as DEEP, SKIN, WASH, dagger } from './jun';
import { ball, blob, face, ink, letters, LOOK, RED, SPEED, tube, type Pt } from './kj';
import { canvas, darken, hash, poly, rgbOf, TAU, type Ctx } from './paint';
import { bolt, ELEMENT, flame, GRAVITY, thread, twinkle } from './powers';
import { boulder, STAR } from './sets';
import { bead, WET } from './lake';
import { LIME, ribbon, scabbard, sword } from './sen';
import { breaker, casket, EVEN } from './vesper';
import { CYAN, GOLD_LIT, GOLD_SHADE, GOLD_SKIN, HEAT, SPARK, surge } from './shinji';

/** What stands around Arsen, left to right. */
const FAN: Arm[] = ['katana', 'scythe', 'longsword', 'trident', 'staff', 'katana', 'dagger'];

/** Portraits are painted on a square this big, looking right, with the head around (344, 310). */
export const ART = 640;
const INKY = '#0b0714';
/** Where the drawings below sit in that square, leaving room for tall hats and hair. */
const fit = (c: Ctx) => { c.translate(60, 110); c.scale(0.86, 0.86); };
export type { Face, Paint };

/** Lighter with k > 0, toward white; darker below. */
export const tint = (color: string, k: number): string => (k < 0 ? darken(color, 1 + k) : `rgb(${rgbOf(color).map((v) => Math.round(v + (255 - v) * k)).join(',')})`);

/** The colors behind each fighter: their element, deep to bright. */
export const colorsOf = (char: number): readonly [string, string, string] => (ROSTER[char].id === 'brick' ? GRAVITY : ELEMENT[ROSTER[char].id]);
export const GLOWS: Record<string, () => HTMLCanvasElement> = {
  ace: AMBER, brick: halo('180,107,255'), zip: halo('53,214,180'), volt: halo('109,240,255'), comet: halo('255,120,190'), twine: halo('94,255,160'), kj: halo('255,95,126'), jun: EMBER, shinji: SPARK, arsen: halo('255,60,84'), sen: halo('141,255,69'), vesper: halo('255,214,130'),
};

/** What the beaten turn into. */
const GRAY = '#7d7a94';
/** A color as the skin of somebody, in this light. */
export const skinOf = (hex: string, rim: string): Paint => ({ color: darken(hex, 0.92), shade: darken(hex, 0.42), light: tint(hex, 0.32), rim });

export { limb };
export const hand = knuckles;
export const open = palm;

/** What Jun is painted with: always the same dark red, lit in his player's color. */
export const junPaint = (rim: string): Paint => ({ color: SKIN, shade: DEEP, light: LIT, rim });
/** And Shinji: gold, whatever color he plays in. */
export const goldPaint = (rim: string): Paint => ({ color: GOLD_SKIN, shade: '#b56a08', light: '#ffe08a', rim });
const OWN: Partial<Record<string, (rim: string) => Paint>> = { ...HIDES, jun: junPaint, shinji: goldPaint, kj: (rim) => ({ color: RED, shade: '#7d170c', light: '#ee5a3c', rim }) };
/** How somebody is painted in a player's color. */
export const paintFor = (char: number, hex: string): Paint => OWN[ROSTER[char].id]?.(hex) ?? skinOf(hex, colorsOf(char)[2]);

const glow: typeof light = (...a) => { if (clock.lit) light(...a); };
const MOODS: Record<Face, Mood> = { calm: 'calm', angry: 'angry', roar: 'angry', hurt: 'hurt', out: 'dizzy' };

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
    battered(c, r * 0.92, mood);
    c.restore();
    return;
  }
  const item = ch.body.accessory, m = MOODS[mood];
  behindHead(c, item, r, 1, k.rim, false);
  for (const [ink, reach] of [[INK, 0.13], [k.rim, 0.06]] as const) { c.fillStyle = ink; c.beginPath(); c.arc(0, 0, r * (1 + reach), 0, TAU); c.fill(); }
  drawHead(c, item, r, 1, k.rim, false, m, { color: k.color, dark: k.shade, big: true, roar: mood === 'roar', wake: mood === 'out' && ch.id === 'jun' ? wake * 0.4 : wake, light: mood === 'out' ? undefined : 'greatsword', hurt: () => battered(c, r, mood) });
  c.restore();
}

/** Everything but the head: arms, shoulders and what they do with their hands. `front` is what comes before the head. */
const BODIES: Record<string, (c: Ctx, k: Paint, front: boolean) => void> = {
  ...BUILDS,
  jun: (c, k, front) => { // one palm already in your face, the dagger held back
    if (!front) {
      limb(c, k, [236, 426, 66], [96, 444, 64], [120, 306, 54]);
      c.save(); c.translate(128, 262); c.rotate(-2.5); c.scale(6.4, 6.4); dagger(c); c.restore();
      knuckles(c, k, 126, 264, 48, -1.7);
      limb(c, k, [322, 338, 54], [298, 436, 112], [242, 560, 112], [206, 760, 116]);
      return;
    }
    limb(c, k, [330, 430, 76], [420, 564, 80], [520, 476, 68]);
    palm(c, k, 548, 418, 66, -1.12, 0.14);
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 6; c.lineCap = 'round';
    for (const r of [104, 132]) { c.beginPath(); c.arc(548, 418, r, -2.1, 0); c.stroke(); }
  },
  kj: (c, k, front) => { // arms folded: this is taking too long
    if (!front) { trunk(c, k, 1.04); return; }
    limb(c, k, [168, 456, 98], [168, 586, 98], [330, 572, 82], [440, 528, 66]);
    limb(c, k, [488, 462, 102], [504, 606, 104], [360, 618, 88], [226, 566, 70]);
    knuckles(c, k, 462, 512, 42, -0.55);
  },
  arsen: (c, k, front) => { // the greatsword over his shoulder, as if it weighed nothing
    const wool: Paint = { color: SCARF[1], shade: SCARF[0], light: SCARF[2], rim: k.rim };
    if (!front) {
      limb(c, wool, [250, 384, 44], [150, 404, 62], [40, 350, 74], [-60, 396, 78], [-180, 360, 60]);
      limb(c, k, [168, 456, 96], [92, 596, 92], [150, 770, 88]); trunk(c, k, 1);
      return;
    }
    limb(c, wool, [420, 336, 44], [344, 398, 62], [226, 352, 52]); limb(c, wool, [230, 356, 40], [312, 356, 50], [424, 350, 36]);
    limb(c, k, [486, 462, 102], [592, 604, 100], [498, 600, 84]);
    c.save(); c.translate(452, 556); c.rotate(-2.42); c.scale(4.3, -4.3); drawArm(c, 'greatsword'); c.restore();
    knuckles(c, k, 456, 556, 74, -0.9);
  },
  sen: (c, k, front) => { // nothing at all, except that his hand is already there
    if (!front) { limb(c, k, [168, 456, 94], [100, 600, 90], [150, 770, 86]); trunk(c, k, 0.94); return; }
    limb(c, k, [486, 462, 98], [600, 604, 94], [470, 530, 70]);
    c.save(); c.translate(322, 536); c.rotate(2.5); c.scale(9, -9); // out of the sheath by the width of a finger
    sword(c, 1); c.translate(9, 0); c.rotate(Math.PI); scabbard(c); c.restore();
    light(c, LIME, 298, 554, 130, 0.9);
    ribbon(c, [482, 416], 5, 1.2, [0.2, 0.05]);
    knuckles(c, k, 408, 480, 50, -0.62);
  },
  vesper: (c, k, front) => { // the teeth of it between him and you, and on his back what he would rather not open
    if (!front) {
      c.save(); c.translate(404, 640); c.rotate(-2.2); c.scale(7.6, -7.6); casket(c); c.restore();
      limb(c, k, [168, 456, 92], [104, 600, 88], [150, 770, 84]); trunk(c, k, 0.92);
      return;
    }
    limb(c, { color: k.rim, shade: darken(k.rim), light: tint(k.rim, 0.4), rim: k.rim }, [182, 420, 27], [300, 500, 29], [452, 660, 29]);
    limb(c, k, [482, 462, 96], [604, 612, 92], [500, 560, 70]);
    c.save(); c.translate(486, 520); c.rotate(-1.2); c.scale(6.8, -6.8); breaker(c); c.restore();
    knuckles(c, k, 484, 528, 62, -0.95);
  },
  shinji: (c, k, front) => { // the one fist, already lit
    if (!front) { limb(c, k, [168, 456, 100], [96, 600, 96], [140, 760, 90]); trunk(c, k, 1); return; }
    glow(c, HEAT, 470, 500, 300, 0.9);
    limb(c, k, [480, 462, 106], [600, 616, 106], [524, 560, 90]);
    surge(c, 566, 640, 474, 540, 5, 14);
    c.save(); c.translate(462, 500); c.scale(-1, 1); knuckles(c, { color: '#ffd23f', shade: '#f08a12', light: '#ffffff', rim: '#ffffff' }, 0, 0, 106, -0.32); c.restore();
    surge(c, 376, 420, 560, 590, 9, 15); surge(c, 380, 560, 530, 410, 14, 15);
  },
};
/** How far the whole body leans. */
const LEAN: Record<string, number> = { zip: 0.05, comet: -0.03 };
const HEADS: Record<string, [x: number, y: number, r: number, roll: number]> = {
  ace: [330, 230, 116, 0.05], brick: [328, 236, 118, 0.03], zip: [332, 236, 112, 0.1], volt: [326, 230, 112, -0.05], comet: [328, 240, 116, 0.05], twine: [334, 262, 104, 0.12], kj: [328, 232, 116, 0.02], jun: [324, 248, 114, 0.1], shinji: [330, 236, 114, 0.1], arsen: [328, 236, 112, 0.04], sen: [326, 234, 112, 0], vesper: [326, 246, 110, 0.05],
};

/** All of somebody, back to front. */
function figure(c: Ctx, id: string, k: Paint, face: (x: number, y: number, r: number, roll: number) => void) {
  c.save(); c.translate(326, 640); c.rotate(LEAN[id] ?? 0); c.translate(-326, -640);
  BODIES[id](c, k, false);
  face(...HEADS[id]);
  BODIES[id](c, k, true);
  c.restore();
}

/** The cold light that gets out of his eyes, from one side of the picture to the other. */
function glint(c: Ctx, x: number, y: number, r: number, a: number) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x + r * 0.3, y + r * 0.02);
  for (const [w, h, col] of [[3.6, 0.05, '60,200,255'], [2.2, 0.024, '220,250,255']] as const) { const g = c.createLinearGradient(-r * w, 0, r * w * 0.8, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.56, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r * w, r * h, 0, 0, TAU); c.fill(); }
  c.restore();
}
const made = new Map<string, HTMLCanvasElement>();
/** Head, shoulders and hands of a fighter in a player's color, with an ink outline. 640 px square, looking right. `flip`: to be drawn mirrored, which the letters in KJ's eyes have to survive. */
export function portrait(char: number, color: number, mood: Face = 'angry', flip = false): HTMLCanvasElement {
  flip &&= ROSTER[char].id === 'kj';
  const key = `${char} ${color} ${mood} ${flip}`;
  let cv = made.get(key);
  if (cv) return cv;
  const id = ROSTER[char].id, hex = COLORS[color % COLORS.length], [, mid] = colorsOf(char);
  const gray = mood === 'out';
  const k = gray ? { color: GRAY, shade: '#4c4a66', light: '#a9a6c4', rim: '#c9c6e0' } : paintFor(char, hex);
  const paint = (wake: number) => {
    const [art, c] = canvas(ART, ART);
    const t = clock.t; clock.lit = !!wake && !gray; clock.t = 40;
    c.lineJoin = 'round';
    c.save();
    fit(c);
    figure(c, id, k, (x, y, r, roll) => { head(c, char, x, y, r, k, mid, mood, roll, flip, wake); if (id === 'shinji' && wake && !gray) glint(c, x, y, r, mood === 'hurt' ? 0.5 : 1); });
    clock.lit = true; clock.t = t;
    c.restore();
    c.globalCompositeOperation = 'source-atop'; // darker toward the bottom, in dots
    c.fillStyle = c.createPattern(DOTS(), 'repeat')!;
    for (const [y0, a] of [[440, 0.1], [510, 0.16], [580, 0.22]]) { c.globalAlpha = a; c.fillRect(0, y0, ART, ART - y0); }
    if (gray) { c.globalAlpha = 1; run(c, 370, 440, 24, 130, 44); }
    const g = c.createLinearGradient(0, 330, 0, ART);
    g.addColorStop(0, 'rgba(11,7,20,0)'); g.addColorStop(1, 'rgba(11,7,20,0.4)');
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 330, ART, ART - 330);
    return art;
  };
  let out: Ctx;
  [cv, out] = canvas(ART, ART);
  const dark = shadowOf(paint(0), INK), art = paint(1); // what shines has no edge
  for (let i = 0; i < 12; i++) out.drawImage(dark, Math.cos((i / 12) * TAU) * 6, Math.sin((i / 12) * TAU) * 6);
  out.drawImage(art, 0, 0);
  made.set(key, cv);
  return cv;
}

const ghosts = new Map<string, HTMLCanvasElement>();
/** Somebody as nothing but light. */
const ghostOf = (char: number, color: number, mood: Face = 'angry') => { const key = `${char} ${color} ${mood}`; let cv = ghosts.get(key); if (!cv) { cv = shadowOf(portrait(char, color, mood), CYAN); const c = cv.getContext('2d')!, g = c.createLinearGradient(0, 0, ART, 0); g.addColorStop(0, '#4fe3ff'); g.addColorStop(1, '#ffc94a'); c.globalCompositeOperation = 'source-in'; c.fillStyle = g; c.fillRect(0, 0, ART, ART); ghosts.set(key, cv); } return cv; };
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
  clock.lit = false;
  c.save(); fit(c); const k = paintFor(char, COLORS[0]); figure(c, id, k, (hx, hy, hr, turn) => head(c, char, hx, hy, hr, k, INK, 'angry', turn, false, 0)); c.restore();
  clock.lit = true;
  shades.set(char, (cv = shadowOf(body, INK)));
  const o = cv.getContext('2d')!;
  o.globalCompositeOperation = 'source-over'; fit(o); o.translate(326, 640); o.rotate(LEAN[id] ?? 0); o.translate(-326, -640); o.translate(x, y); o.rotate(roll);
  if (id === 'kj') slits(o, r, '#e0101c', 1.1, (gx, gy, q) => glow(o, GLOWS.kj, gx, gy, q, 0.7)); else features(o, ROSTER[char].body.accessory, r, 1, 'angry', { big: true });
  return cv;
};

/** Fire, stones, wind, lightning, stars, threads or ink around a fighter; in the same 640 px square, `t` in frames. */
export function drawElement(c: Ctx, char: number, t: number, layer: 'back' | 'front', n = 1, flip = false) {
  const id = ROSTER[char].id, [deep, mid, hot] = colorsOf(char), back = layer === 'back';
  c.save();
  fit(c);
  if (back) glow(c, GLOWS[id], 330, 300, 420, 0.75);
  if (id === 'ace') {
    if (back) { for (let i = 0; i < 6; i++) flame(c, -20 + i * 136, 700, 56 + 26 * hash(i + 7), -Math.PI / 2 + (hash(i + 3) - 0.5) * 0.24, t + i * 9, undefined, 3.4 + 1.2 * Math.sin(t * 0.05 + i * 2)); }
    else { flame(c, 500, 356, 38, -1.8, t, undefined, 3); flame(c, 548, 352, 30, -1.45, t + 20, undefined, 2.8); flame(c, 212, 372, 30, -1.7, t + 41); for (let i = 0; i < 9 * n; i++) { const a = (t * 0.013 + hash(i + 70)) % 1; c.globalAlpha = 1 - a; c.fillStyle = i % 2 ? hot : mid; c.fillRect(hash(i + 90) * 640 + Math.sin(t * 0.05 + i) * 20, 640 - a * 700, 7, 7); } }
  } else if (id === 'brick') {
    for (let i = back ? 0 : 6; i < (back ? 5 : 9); i++) boulder(c, i, 40 + hash(i + 2) * 560, (back ? 90 : 480) + hash(i + 12) * (back ? 380 : 130) + Math.sin(t * 0.035 + i * 2) * 18, (back ? 26 : 16) + hash(i + 22) * 30, Math.sin(t * 0.012 + i) * 0.9);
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
    if (!back) { const [x, y] = [596, 196 + 8 * Math.sin(t * 0.06)]; glow(c, GLOWS.comet, x, y, 150, 1); c.globalAlpha = 1; c.save(); c.translate(x, y); c.rotate(t * 0.03); c.drawImage(STAR(), -44, -44, 88, 88); c.restore(); twinkle(c, x, y, 78, t * 0.05, '#ffffff'); }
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
  } else if (id === 'arsen') { // everything else he could take instead
    if (back) FAN.forEach((arm, i) => {
      const a = (-168 + i * 26) * (Math.PI / 180), d = 214 + 13 * Math.sin(t * 0.035 + i * 1.7), butt = arm === 'trident' || arm === 'scythe' || arm === 'staff', s = arm === 'dagger' ? 7 : 4.1;
      c.save(); c.translate(330 + Math.cos(a) * d, 316 + Math.sin(a) * d);
      glow(c, LIGHT[arm], Math.cos(a) * 130, Math.sin(a) * 130, 150, 0.45 + 0.2 * Math.sin(t * 0.05 + i * 2));
      c.rotate(a); c.scale(s, i > 3 ? s : -s); c.translate(butt ? -14 : 0, 0); drawArm(c, arm); c.restore();
    });
    else for (let i = 0; i < 8 * n; i++) { const q = (t * 0.007 + hash(i + 70)) % 1; c.globalAlpha = Math.sin(Math.PI * q); c.fillStyle = '#eef2ff'; const r = 4 + 6 * hash(i); c.fillRect(hash(i + 90) * 660 - 40 * q, q * 640, r, r); }
  } else if (id === 'sen') { // still water: whatever falls into it can be seen for a long time
    for (let i = 0; i < (back ? 5 : 0); i++) { const q = (t * 0.004 + i / 5) % 1; c.globalAlpha = (1 - q) * 0.7; c.strokeStyle = i % 2 ? mid : hot; c.lineWidth = 7 * (1 - q) + 1; c.beginPath(); c.ellipse(326, 470, 90 + 560 * q, 26 + 150 * q, 0, 0, TAU); c.stroke(); }
    for (let i = 0; i < (back ? 0 : 6 * n); i++) { const q = (t * (0.006 + 0.005 * hash(i)) + hash(i + 70)) % 1, y = 640 - 720 * q; c.globalAlpha = Math.sin(Math.PI * q); bead(c, hash(i + 90) * 660, y, 5 + 7 * hash(i + 3), i % 3 ? WET[1] : WET[2]); } // they fall up: it is the picture in the water
  } else if (id === 'vesper') { // somewhere a bell has just been rung
    if (back) { for (let i = 0; i < 4; i++) { const q = (t * 0.005 + i / 4) % 1; c.strokeStyle = i % 2 ? '#fff3cf' : hot; for (const [d, w] of [[0, 8], [18, 3]]) { c.globalAlpha = (1 - q) * 0.75; c.lineWidth = w * (1 - q) + 0.5; c.beginPath(); c.arc(330, 250, 130 + 420 * q + d, 0, TAU); c.stroke(); } } }
    else for (let i = 0; i < 9 * n; i++) { const q = (t * (0.003 + 0.004 * hash(i)) + hash(i + 70)) % 1, x = hash(i + 90) * 660 + 40 * Math.sin(q * 7 + i), y = 660 - 700 * q; c.globalAlpha = Math.sin(Math.PI * q) * 0.9; c.fillStyle = i % 3 ? EVEN[1] : mid; const r = 2.5 + 4 * hash(i + 4); poly(c, [x - r, y], [x, y - r * 1.6], [x + r, y], [x, y + r * 1.6]); } // dust in the last of the light
  } else if (back) { // KJ: nothing but ink and his own name
    c.globalAlpha = 0.9;
    c.drawImage(SPEED[Math.floor(t / 4) % 3](), -140, -170, 940, 940);
    for (let i = 0; i < 7; i++) { const a = (t * 0.008 + hash(i + 2)) % 1, an = hash(i + 12) * TAU; c.globalAlpha = Math.sin(Math.PI * a); c.save(); c.translate(330 + Math.cos(an) * (170 + a * 230), 290 + Math.sin(an) * (150 + a * 200)); if (flip) c.scale(-1, 1); letters(c, 0, 0, 40 + 40 * a, i % 2 ? '#ffffff' : deep, 0.2); c.restore(); }
  }
  c.restore();
}

/** Paints a whole tile: the element's colors, light from behind, the fighter in front. Fills w x h; `t` in frames. `top` is where their head begins, as a share of h. */
export function drawTile(c: Ctx, w: number, h: number, char: number, color: number, t: number, o: { mood?: Face; zoom?: number; y?: number; n?: number; top?: number } = {}) {
  const [deep, mid] = colorsOf(char), k = (Math.max(w, h) / ART) * (o.zoom ?? 1);
  if (!backdrop(c, ROSTER[char].id, w, h, t)) {
    const g = c.createLinearGradient(0, 0, w * 0.3, h);
    g.addColorStop(0, darken(deep, 0.4)); g.addColorStop(0.6, deep); g.addColorStop(1, mid);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  c.save();
  c.translate(w / 2 - 344 * k, o.top !== undefined ? h * o.top - topOf(char) * k : Math.max(h * (o.y ?? 0.46) - 320 * k, h - (ART - 34) * k)); // never so high that you see where they end
  c.scale(k, k);
  drawElement(c, char, t, 'back', o.n);
  if (ROSTER[char].id === 'shinji') for (const [i, a] of [0.16, 0.26, 0.4].entries()) { c.globalAlpha = a; c.drawImage(ghostOf(char, color, o.mood), -(3 - i) * (54 + 10 * Math.sin(t * 0.05 + i)), 0); c.globalAlpha = 1; } // he was there a moment ago
  c.drawImage(portrait(char, color, o.mood), 0, Math.sin(t * 0.04) * 4);
  drawElement(c, char, t, 'front', o.n);
  c.restore();
}

const tops = new Map<number, number>();
/** How far down their picture somebody begins, of ART. */
function topOf(char: number) {
  let y = tops.get(char);
  if (y === undefined) {
    const [, c] = canvas(80, 80);
    c.drawImage(shadeOf(char), 0, 0, 80, 80);
    const px = c.getImageData(0, 0, 80, 80).data;
    y = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 120) { y = (Math.floor(i / 320) / 80) * ART; break; }
    tops.set(char, y);
  }
  return y;
}
/** A slanted slab with a fighter too big for it: their place inside, their head over the top edge, which is `top` pixels down. */
export function drawSlab(c: Ctx, w: number, h: number, top: number, char: number, color: number, t: number, o: { mood?: Face; zoom?: number; edge: string; line: number; dim?: number }) {
  const lean = 0.158, e = o.line * 2, x = (y: number, side: number) => (side ? w - e : e) + ((h + top) / 2 - y) * lean * 1 + (side ? -1 : 1) * ((h - top) / 2) * lean;
  const slab = (from: number) => { c.beginPath(); c.moveTo(x(from, 0), from); c.lineTo(x(from, 1), from); c.lineTo(x(h - e, 1), h - e); c.lineTo(x(h - e, 0), h - e); c.closePath(); };
  const edge = (style: string, width: number, path: () => void) => { c.strokeStyle = style; c.lineWidth = width; c.lineJoin = 'miter'; path(); c.stroke(); };
  const who = char < 0 ? Math.floor(t / 9) % ROSTER.length : char, k = Math.max(h / 560, Math.min(h / 400, (h - o.line * 4) / (600 - topOf(who)))) * (o.zoom ?? 1), put = () => { c.translate(w / 2 - 344 * k, h - 600 * k); c.scale(k, k); };
  slab(top);
  c.fillStyle = INKY; c.fill();
  c.save(); c.clip();
  c.translate(0, top);
  if (char < 0 || !backdrop(c, ROSTER[char].id, w, h - top, t)) { const [deep, mid] = char < 0 ? [darken(o.edge, 0.2), darken(o.edge, 0.7)] : colorsOf(char), g = c.createLinearGradient(0, 0, w * 0.3, h); g.addColorStop(0, darken(deep, 0.5)); g.addColorStop(1, mid); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  c.translate(0, -top);
  if (char >= 0) { put(); drawElement(c, char, t, 'back', 0.6); }
  c.restore();
  edge(INKY, o.line * 3.4, () => slab(top)); edge(o.edge, o.line * 1.3, () => slab(top));
  c.save(); slab(0); c.clip();
  if (char >= 0) {
    c.save(); put();
    if (ROSTER[char].id === 'shinji') for (const [i, a] of [0.16, 0.26, 0.4].entries()) { c.globalAlpha = a; c.drawImage(ghostOf(char, color, o.mood), -(3 - i) * (54 + 10 * Math.sin(t * 0.05 + i)), 0); c.globalAlpha = 1; }
    c.drawImage(portrait(char, color, o.mood), 0, Math.sin(t * 0.04) * 4);
    drawElement(c, char, t, 'front', 0.6);
    c.restore();
  } else c.drawImage(shadeOf(who), w / 2 - 344 * k, h - 600 * k, ART * k, ART * k);
  const g = c.createLinearGradient(0, top + (h - top) * 0.42, 0, h);
  g.addColorStop(0, 'rgba(8,4,15,0)'); g.addColorStop(1, 'rgba(8,4,15,0.92)');
  c.fillStyle = g; c.fillRect(0, top, w, h - top);
  if (o.dim) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(8,4,15,${o.dim})`; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
  c.restore();
  // The sides and the bottom go in front of them, the top edge stays behind.
  const frame = () => { c.beginPath(); c.moveTo(x(top, 0), top); c.lineTo(x(h - e, 0), h - e); c.lineTo(x(h - e, 1), h - e); c.lineTo(x(top, 1), top); };
  edge(INKY, o.line * 3.4, frame); edge(o.edge, o.line * 1.3, frame);
}
