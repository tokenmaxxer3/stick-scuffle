// The winners, painted large for the victory screen (finish.ts): one new pose each, inked, with heavy shadows, cut out like a sticker.
// Everybody is drawn in the space of the portraits: looking right, the head around (330, 236), the light from ahead and above.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import { drawArm } from './armory';
import { DEEP, DOTS, knuckles, limb, mass, palm, trunk, type Face, type Paint } from './bust';
import { dagger } from './jun';
import { blob, ink as brush, tube, type Pt } from './kj';
import { dressedArm, stoneFist, stuff } from './looks';
import { clock, SCARF } from './outfits';
import { canvas, poly, TAU, type Ctx } from './paint';
import { colorsOf, head, paintFor, shadowOf } from './portrait';
import { sword } from './sen';
import { surge } from './shinji';
import { nightfire, daybreak, evenfall } from './vesper';

/** What of that space is in the picture: left, top, width, height. */
export const BOX = [-420, -260, 1720, 1060] as const;
const RES = 1.2;

/** A shape in one color with ink around it. */
export const flat = (c: Ctx, p: Path2D, color: string, line = 9) => { c.lineJoin = 'round'; c.strokeStyle = DEEP; c.lineWidth = line * 2; c.stroke(p); c.fillStyle = color; c.fill(p); };
/** A star with five points. */
export const star = (x: number, y: number, r: number, a = 0, deep = 0.5) => { const p = new Path2D(); for (let i = 0; i < 10; i++) { const q = a + (i / 10) * TAU - TAU / 4, d = i % 2 ? r * deep : r; p.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } p.closePath(); return p; };
/** One finger held out of a fist, from the knuckle to its tip. */
const finger = (c: Ctx, k: Paint, a: Pt, b: Pt, w: number) => limb(c, k, [...a, w], [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.05, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.05, w * 0.98], [...b, w * 0.8]);

interface Hero {
  /** The body behind the head, and what is before it. */
  back(c: Ctx, k: Paint): void;
  front(c: Ctx, k: Paint): void;
  /** What no shadow falls on. */
  over?(c: Ctx, k: Paint): void;
  head: [x: number, y: number, r: number, roll: number];
  mood?: Face;
}
export const HEROES: Record<string, Hero> = {
  // He has just blown out his own fist.
  ace: {
    head: [326, 232, 118, 0.02],
    back: (c, k) => {
      dressedArm(c, 'ace', k, [226, 428], [92, 566], [214, 672], 86, 0.5);
      limb(c, k, [316, 320, 68], [306, 424, 124], [296, 560, 132], [300, 800, 136]);
    },
    over: (c) => {
      flat(c, tube([[566, 268, 20], [600, 208, 40], [556, 146, 48], [610, 78, 40], [576, 6, 50], [640, -60, 34], [622, -130, 12]], 8), '#fff6e6'); // smoke
      flat(c, tube([[540, 262, 14], [522, 216, 26], [548, 170, 22], [530, 128, 8]], 8), '#fff6e6', 7);
    },
    front: (c, k) => dressedArm(c, 'ace', k, [352, 436], [500, 620], [556, 454], 104, -1.45, { flip: -1 }),
  },
  // You are where the wall is.
  brick: {
    head: [322, 226, 116, 0.02],
    back: (c, k) => {
      const p = blob([[60, 470], [128, 372], [236, 340], [420, 340], [528, 372], [604, 470], [612, 820], [52, 820]]);
      mass(c, p, k, [80, 680, 560, 320], 4.6, 8);
      for (const pts of [[[300, 396], [322, 432], [306, 466], [330, 506]], [[322, 432], [366, 446]], [[190, 440], [226, 462], [218, 498]]] as Pt[][]) { c.fillStyle = DEEP; brush(c, pts, 8, 0.4); }
      limb(c, k, [118, 450, 146], [-40, 470, 150], [-66, 330, 126]);
      stoneFist(c, k, -70, 232, 100, -1.5, 1, 5);
    },
    front: (c, k) => {
      limb(c, k, [560, 456, 150], [650, 610, 160], [560, 640, 140]);
      c.save(); c.translate(450, 600); c.scale(-1, 1); stoneFist(c, k, 0, 0, 178, 0.1, 1, 9); c.restore();
    },
  },
  // Nobody heard anything.
  zip: {
    head: [326, 232, 114, 0.06],
    back: (c, k) => {
      const cloth = stuff(k.rim);
      for (const [y, w, d, l] of [[334, 60, 0, 1], [366, 48, 60, 0.86]]) mass(c, tube([[300, y, w], [150, y + 10 + d, w * 1.5], [10, y - 60 + d, w * 1.7], [-150 * l, y + 10 + d, w * 1.6], [-300 * l, y - 90 + d, w], [-400 * l, y - 60 + d, 16]]), cloth, [0, y + 60, 40, y - 60], 5, 0);
      limb(c, k, [268, 436, 58], [150, 560, 58], [196, 690, 48]);
      limb(c, k, [320, 330, 50], [296, 440, 92], [262, 590, 96], [236, 800, 100]);
    },
    front: (c, k) => {
      limb(c, k, [316, 440, 64], [470, 590, 64], [476, 420, 52]);
      finger(c, k, [470, 346], [446, 226], 32);
      knuckles(c, k, 474, 382, 44, -1.5, -1);
    },
  },
  // He points, and the sky does as it is told.
  volt: {
    head: [322, 236, 114, -0.1],
    back: (c, k) => {
      limb(c, k, [260, 428, 68], [112, 520, 64], [208, 640, 58]);
      limb(c, k, [322, 330, 58], [312, 430, 112], [304, 560, 112], [306, 800, 114]);
    },
    front: (c, k) => {
      limb(c, k, [366, 434, 74], [528, 392, 72], [560, 200, 58]);
      finger(c, k, [572, 122], [586, 0], 32);
      knuckles(c, k, 566, 156, 50, -1.46, -1);
    },
  },
  // One star, slightly used.
  comet: {
    head: [326, 238, 118, -0.04],
    back: (c, k) => {
      limb(c, k, [230, 428, 82], [72, 500, 86], [150, 640, 76]); knuckles(c, k, 180, 656, 64, 0.6);
      limb(c, k, [322, 326, 64], [320, 430, 138], [320, 560, 122], [322, 800, 124]);
    },
    front: (c, k) => {
      limb(c, k, [414, 428, 92], [580, 540, 94], [636, 388, 76]);
      flat(c, star(690, 140, 104, 0.2), '#ffe14a', 10); c.fillStyle = '#fffbe0'; c.fill(star(684, 133, 54, 0.2));
      palm(c, k, 662, 322, 72, -1.2, -0.1);
    },
  },
  // The bow is for you. So is the rest of it.
  twine: {
    head: [420, 296, 108, 0.3],
    back: (c, k) => {
      limb(c, k, [326, 430, 56], [150, 420, 54], [-10, 288, 44]);
      palm(c, k, -46, 256, 46, -2.5, 0.45, -1);
      limb(c, k, [390, 366, 50], [320, 460, 92], [230, 600, 92], [176, 820, 96]);
    },
    front: (c, k) => {
      limb(c, k, [352, 456, 60], [470, 610, 60], [330, 640, 50]);
      palm(c, k, 286, 634, 50, 2.9, 0.3);
      const tie = stuff(k.rim), [x, y] = [396, 440];
      c.save(); c.translate(x, y); c.rotate(0.4); c.translate(-x, -y);
      for (const w of [-1, 1]) mass(c, blob([[x + w * 6, y - 8], [x + w * 56, y - 34], [x + w * 62, y], [x + w * 56, y + 36], [x + w * 6, y + 8]]), tie, [x - 50, y + 50, x + 50, y - 50], 4, 0);
      mass(c, blob([[x - 15, y - 16], [x + 15, y - 16], [x + 15, y + 16], [x - 15, y + 16]]), tie, [x - 20, y + 24, x + 20, y - 24], 4, 0);
      c.restore();
    },
  },
  // Is somebody else here?
  kj: {
    head: [330, 262, 134, 0.16],
    back: (c, k) => {
      limb(c, k, [152, 520, 104], [40, 690, 104], [250, 720, 84]);
      c.save(); c.translate(0, 70); trunk(c, k, 1.06); c.restore();
    },
    front: (c, k) => {
      limb(c, k, [500, 540, 108], [620, 740, 108], [500, 510, 82]); // his cheek on his fist
      knuckles(c, k, 462, 424, 68, -1.9);
      limb(c, k, [30, 740, 100], [230, 744, 88], [430, 730, 72]); knuckles(c, k, 486, 724, 56, 0.02);
    },
  },
  // One eye is enough to find you.
  jun: {
    head: [324, 244, 116, 0.08],
    back: (c, k) => {
      limb(c, k, [240, 430, 70], [70, 520, 68], [-20, 400, 58]); palm(c, k, -44, 344, 58, -2.0, 0.34, -1);
      limb(c, k, [322, 338, 56], [306, 440, 116], [270, 570, 116], [250, 820, 120]);
    },
    front: (c, k) => {
      limb(c, k, [342, 440, 80], [530, 610, 82], [566, 420, 66]);
      c.save(); c.translate(530, 356); c.rotate(Math.PI + 0.12); c.scale(12.5, -12.5); dagger(c); c.restore();
      knuckles(c, k, 556, 360, 58, -1.9, -1);
    },
  },
  // It still hurts. He was just faster.
  shinji: {
    head: [322, 240, 116, 0.2], mood: 'calm',
    back: (c, k) => { limb(c, k, [164, 460, 102], [70, 620, 98], [110, 820, 92]); trunk(c, k, 1.02); },
    front: (c, k) => {
      const lit: Paint = { color: '#ffd23f', shade: '#f08a12', light: '#ffffff', rim: '#ffffff' };
      limb(c, k, [484, 466, 108], [640, 640, 108], [610, 500, 84]);
      palm(c, lit, 594, 400, 92, -1.72, 0.3, -1);
    },
    over: (c) => { for (const [x0, y0, x1, y1, n, w] of [[706, 690, 600, 500, 5, 26], [474, 226, 640, 430, 9, 30], [744, 270, 560, 490, 14, 28], [548, 150, 616, 350, 21, 22], [520, 520, 690, 420, 27, 20]]) surge(c, x0, y0, x1, y1, n, w, [DEEP, '#2fd8ff', '#ffffff']); },
  },
  // He did ask which one.
  arsen: {
    head: [322, 236, 114, 0.02], mood: 'calm',
    back: (c, k) => {
      const wool: Paint = { color: SCARF[1], shade: SCARF[0], light: SCARF[2], rim: k.rim };
      limb(c, wool, [250, 384, 50], [120, 420, 78], [-30, 340, 96], [-190, 420, 104], [-360, 330, 70]);
      limb(c, wool, [250, 400, 40], [100, 500, 60], [-60, 480, 70], [-220, 560, 40]);
      limb(c, k, [164, 458, 100], [60, 620, 96], [180, 700, 84]); trunk(c, k, 1);
    },
    front: (c, k) => {
      const wool: Paint = { color: SCARF[1], shade: SCARF[0], light: SCARF[2], rim: k.rim };
      limb(c, wool, [430, 330, 46], [348, 402, 66], [218, 352, 54]); limb(c, wool, [226, 356, 42], [312, 360, 52], [430, 348, 38]);
      limb(c, k, [488, 464, 106], [622, 500, 100], [664, 326, 82]);
      c.save(); c.translate(700, 266); c.rotate(-0.28); c.scale(4.8, 4.8); drawArm(c, 'greatsword'); c.restore();
      knuckles(c, k, 694, 274, 72, -0.8);
    },
  },
  // The katana over his shoulder. He is not even out of breath.
  vesper: {
    head: [324, 246, 114, -0.05], mood: 'angry',
    back: (c, k) => {
      nightfire(c, [[70, 700, 190, 520, 1, -40], [230, 700, 230, 660, 4, -40], [420, 700, 240, 620, 7, -40], [600, 700, 190, 470, 9, -40]], 40);
      c.save(); c.translate(648, 452); c.rotate(-2.72); c.scale(8.2, 8.2); evenfall(c, { lit: 1, seed: 6 }); c.restore();
      limb(c, k, [168, 456, 94], [44, 596, 90], [150, 700, 78]); trunk(c, k, 0.96);
    },
    front: (c, k) => {
      limb(c, k, [486, 462, 102], [676, 610, 98], [650, 470, 78]);
      knuckles(c, k, 648, 452, 72, -1.2);
      c.save(); c.translate(196, 676); c.rotate(-0.42); c.scale(8, 8); daybreak(c); c.restore(); knuckles(c, k, 196, 676, 66, -0.3);
    },
  },
  // Now he may breathe.
  sen: {
    head: [322, 236, 114, 0.03], mood: 'calm',
    back: (c, k) => { limb(c, k, [168, 456, 96], [70, 610, 92], [190, 720, 80]); trunk(c, k, 0.96); },
    front: (c, k) => {
      c.save(); c.translate(342, 536); c.rotate(-1.6); c.scale(12.6, 12.6); sword(c, 1); c.restore();
      limb(c, k, [488, 466, 102], [600, 650, 98], [430, 668, 78]);
      knuckles(c, k, 352, 748, 58, 0.1, -1);
      knuckles(c, k, 352, 640, 62, 3.05, 1);
    },
    over: (c) => { // the sword covers one eye, and the other has seen enough
      for (const [color, w] of [['#1c7d2b', 1.5], ['#8dff45', 1], ['#f6ffe0', 0.5]] as const) { const at = (x: number, y: number): Pt => [388 + x * w, 234 + y * w]; c.fillStyle = color; poly(c, at(-34, 8), at(26, -16), at(34, -4), at(18, 13), at(-20, 16)); }
    },
  },
};

/** Somebody in their winning pose, looking right. `flip`: to be shown mirrored, which the letters in KJ's eyes have to survive. */
export function hero(char: number, color: number, flip = false): HTMLCanvasElement {
  const id = ROSTER[char].id, { back, front, over, head: [x, y, r, roll], mood = 'calm' } = HEROES[id], k = paintFor(char, COLORS[color % COLORS.length]), [w, h] = [BOX[2] * RES, BOX[3] * RES];
  const paint = (wake: number) => {
    const [art, c] = canvas(w, h), t = clock.t;
    clock.t = 40; clock.lit = false;
    c.lineJoin = 'round'; c.scale(RES, RES); c.translate(-BOX[0], -BOX[1]);
    back(c, k); head(c, char, x, y, r, k, colorsOf(char)[1], mood, roll, flip, wake); front(c, k); if (!wake) over?.(c, k);
    clock.t = t; clock.lit = true;
    return art;
  };
  const art = paint(1), a = art.getContext('2d')!, solid = shadowOf(paint(0), DEEP); // what shines has no edge
  // The side away from the light goes black, and frays into dots.
  const [dark, d] = canvas(w, h);
  const side = (far: number) => { const [s, q] = canvas(w, h); q.drawImage(solid, 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(solid, far * RES, far * -0.34 * RES); return s; };
  d.drawImage(side(46), 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = d.createPattern(DOTS(), 'repeat')!; d.scale(2, 2); d.fillRect(0, 0, w, h); d.setTransform(1, 0, 0, 1, 0, 0);
  d.globalCompositeOperation = 'source-over'; d.drawImage(side(24), 0, 0);
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-atop'; a.drawImage(dark, 0, 0);
  a.globalCompositeOperation = 'source-over'; a.scale(RES, RES); a.translate(-BOX[0], -BOX[1]); over?.(a, k); a.setTransform(1, 0, 0, 1, 0, 0);
  const [cv, out] = canvas(w, h);
  const paper = shadowOf(solid, '#ffffff');
  for (const [img, reach] of [[paper, 20], [solid, 9]] as const) for (let i = 0; i < 20; i++) out.drawImage(img, Math.cos((i / 20) * TAU) * reach * RES, Math.sin((i / 20) * TAU) * reach * RES);
  out.drawImage(art, 0, 0);
  return cv;
}
