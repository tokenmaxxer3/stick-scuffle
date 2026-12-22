// The fighters up close: inked portraits for the fight screen, the versus intro, the character select and the results.
// Each is painted once per color and expression, then stamped. What moves around them (fire, rocks, stars) is drawn live.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import { AMBER, glow, halo } from './downpour';
import { drawAccessory } from './figure';
import { INK } from './lettering';
import { AMBER as GOLDEN, eyes, EMBER, glyph, LIT, RING, SHADE as DEEP, SKIN, WASH, dagger } from './jun';
import { ball, blob, claw, face, fist, ink, letters, LOOK, RED, SHADE, SPEED, tube, type Pt } from './kj';
import { canvas, darken, hash, once, poly, TAU, type Ctx } from './paint';
import { bolt, ELEMENT, flame, GRAVITY, rock, thread, twinkle } from './powers';

/** Portraits are painted on a square this big, looking right, with the head around (344, 310). */
export const ART = 640;
/** Where the drawings below sit in that square, leaving room for tall hats and hair. */
const fit = (c: Ctx) => { c.translate(60, 110); c.scale(0.86, 0.86); };
export type Face = 'angry' | 'hurt' | 'out' | 'calm';

/** Lighter with k > 0, toward white; darker below. */
export function tint(hex: string, k: number): string {
  if (k < 0) return darken(hex, 1 + k);
  const n = parseInt(hex.slice(1), 16), up = (v: number) => Math.round(v + (255 - v) * k);
  return `rgb(${up((n >> 16) & 255)},${up((n >> 8) & 255)},${up(n & 255)})`;
}

/** The colors behind each fighter: their element, deep to bright. */
export const colorsOf = (char: number): readonly [string, string, string] => (ROSTER[char].id === 'brick' ? GRAVITY : ELEMENT[ROSTER[char].id]);
export const GLOWS: Record<string, () => HTMLCanvasElement> = {
  ace: AMBER, brick: halo('180,107,255'), zip: halo('53,214,180'), volt: halo('109,240,255'), comet: halo('255,120,190'), twine: halo('94,255,160'), kj: halo('255,95,126'), jun: EMBER,
};

/** Dots like a cheap comic, to shade with. */
const DOTS = once(() => {
  const [cv, c] = canvas(12, 12);
  c.fillStyle = INK;
  for (const [x, y] of [[3, 3], [9, 9]]) { c.beginPath(); c.arc(x, y, 2.1, 0, TAU); c.fill(); }
  return c.createPattern(cv, 'repeat')!;
});

/** What the beaten turn into. */
const GRAY = '#6d6a86';
export interface Paint { color: string; shade: string; light: string; rim: string }

/** A solid shape lit from the upper left, with the element glowing on its far edge. */
function solid(c: Ctx, p: Path2D, k: Paint, depth = 1) {
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 13;
  c.stroke(p);
  c.clip(p);
  c.fillStyle = k.rim;
  c.fillRect(-100, -150, 900, 950);
  for (const [style, d] of [[k.shade, 7], [k.color, 20 * depth]] as const) {
    c.translate(-d * 0.8, -d);
    c.fillStyle = style;
    c.fill(p);
    c.translate(d * 0.8, d);
  }
  c.lineWidth = 9;
  c.strokeStyle = k.light;
  c.translate(5, 7);
  c.stroke(p); // the lit edge; the clip leaves only its inside
  c.translate(-15 * depth, -20 * depth);
  c.fillStyle = k.color;
  c.fill(p);
  c.restore();
}
export const limb = (c: Ctx, k: Paint, ...pts: number[][]) => solid(c, tube(pts), k, 1);
export function hand(c: Ctx, k: Paint, x: number, y: number, r: number, ang: number, flip = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.scale(r, r * flip);
  fist(c, 'paper', k.color, k.shade, INK, true);
  c.restore();
}
export function open(c: Ctx, k: Paint, x: number, y: number, r: number, ang: number, bend: number, side = 1) {
  c.save();
  c.shadowColor = INK;
  for (let i = 0; i < 8; i++) { c.shadowOffsetX = Math.cos((i / 8) * TAU) * 5; c.shadowOffsetY = Math.sin((i / 8) * TAU) * 5; claw(c, x, y, r, ang, bend, 'plain', k.color, side); }
  c.restore();
  claw(c, x, y, r, ang, bend, 'plain', k.color, side);
}

type Mouth = 'smirk' | 'teeth' | 'shout' | 'stitched' | 'thin' | 'none';
/** What each face looks like: [how open the eyes are, how much they slant], and the mouth. */
const FACES: Record<string, { eyes: [number, number]; mouth: Mouth }> = {
  ace: { eyes: [1, 1], mouth: 'smirk' },
  brick: { eyes: [0.62, 0.7], mouth: 'teeth' },
  zip: { eyes: [0.8, 1.3], mouth: 'none' },
  volt: { eyes: [0.72, 0.35], mouth: 'thin' },
  comet: { eyes: [1.15, 1.1], mouth: 'shout' },
  twine: { eyes: [0.9, 1.25], mouth: 'stitched' },
};

function features(c: Ctx, id: string, r: number, k: Paint, mid: string, mood: Face) {
  const { eyes: [wide, slant], mouth } = FACES[id];
  c.lineCap = c.lineJoin = 'round';
  for (const [ex, w] of [[0.55, 0.27], [-0.1, 0.34]]) {
    const cx = ex * r, cy = -r * 0.04, l = w * r;
    if (mood === 'hurt' || mood === 'out') {
      c.strokeStyle = INK;
      for (const [style, lw] of [[INK, 0.2], ['#ffffff', 0.1]] as const) {
        c.strokeStyle = style; c.lineWidth = r * lw;
        c.beginPath();
        if (mood === 'out') { c.moveTo(cx - l * 0.6, cy - l * 0.6); c.lineTo(cx + l * 0.6, cy + l * 0.6); c.moveTo(cx + l * 0.6, cy - l * 0.6); c.lineTo(cx - l * 0.6, cy + l * 0.6); }
        else { const s = ex > 0.2 ? 1 : -1; c.moveTo(cx + s * l * 0.7, cy - l * 0.6); c.lineTo(cx - s * l * 0.55, cy); c.lineTo(cx + s * l * 0.7, cy + l * 0.5); }
        c.stroke();
      }
      continue;
    }
    const t = 0.2 * r * wide * (mood === 'calm' ? 0.75 : 1), s = slant * (mood === 'calm' ? 0.4 : 1);
    c.fillStyle = INK;
    poly(c, [cx - l * 1.3, cy - t * (1 + s)], [cx + l * 1.25, cy - t * (1 - s * 0.62)], [cx + l * 0.75, cy + t * 1.15], [cx - l * 0.95, cy + t]);
    glow(c, GLOWS[id], cx, cy, l * 2.4, 0.75);
    c.fillStyle = '#ffffff';
    poly(c, [cx - l, cy - t * (0.25 + s * 0.75)], [cx + l, cy - t * (0.5 - s * 0.5)], [cx + l * 0.55, cy + t * 0.78], [cx - l * 0.78, cy + t * 0.6]);
    c.fillStyle = mid;
    c.beginPath(); c.arc(cx + l * 0.16, cy + t * 0.06, t * 0.56, 0, TAU); c.fill();
    c.fillStyle = INK;
    c.beginPath(); c.arc(cx + l * 0.2, cy + t * 0.06, t * 0.26, 0, TAU); c.fill();
    ink(c, [[cx - l * 1.35, cy - t * (1.35 + s)], [cx, cy - t * 1.25], [cx + l * 1.3, cy - t * (1.3 - s * 0.7)]], r * 0.13, 0.35); // brow
  }
  const y = r * 0.5;
  c.fillStyle = c.strokeStyle = INK;
  if (mood === 'hurt' || mood === 'out') {
    if (mouth === 'none') return;
    const m = blob([[r * 0.02, y - r * 0.1], [r * 0.3, y - r * 0.15], [r * 0.58, y - r * 0.02], [r * 0.5, y + r * 0.2], [r * 0.2, y + r * 0.22]]);
    c.fill(m);
    c.save(); c.clip(m); c.fillStyle = '#d3122a'; c.beginPath(); c.ellipse(r * 0.34, y + r * 0.24, r * 0.2, r * 0.13, 0, 0, TAU); c.fill(); c.restore();
    return;
  }
  const grin = (pts: Pt[], teeth: number) => {
    const m = blob(pts);
    c.fillStyle = '#ffffff'; c.fill(m);
    c.save(); c.clip(m);
    c.lineWidth = r * 0.028;
    const [l, rr] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
    c.beginPath();
    for (let i = 1; i < teeth; i++) { const x = l + ((rr - l) * i) / teeth; c.moveTo(x, y - r); c.lineTo(x - r * 0.02, y + r); }
    c.moveTo(l - 5, y + r * 0.02); c.lineTo(rr + 5, y - r * 0.02);
    c.stroke(); c.restore();
    c.lineWidth = r * 0.06; c.stroke(m);
  };
  if (mouth === 'smirk') grin([[r * -0.02, y + r * 0.06], [r * 0.3, y + r * 0.04], [r * 0.66, y - r * 0.18], [r * 0.6, y + r * 0.06], [r * 0.3, y + r * 0.2]], 6);
  else if (mouth === 'teeth') grin([[r * -0.1, y - r * 0.08], [r * 0.3, y - r * 0.12], [r * 0.62, y - r * 0.06], [r * 0.6, y + r * 0.18], [r * 0.25, y + r * 0.22], [r * -0.08, y + r * 0.17]], 6);
  else if (mouth === 'stitched') {
    grin([[r * -0.34, y - r * 0.12], [r * 0.1, y + r * 0.06], [r * 0.5, y - r * 0.02], [r * 0.82, y - r * 0.3], [r * 0.66, y + r * 0.1], [r * 0.2, y + r * 0.27], [r * -0.18, y + r * 0.14]], 11);
  } else if (mouth === 'shout') {
    const m = blob([[r * -0.04, y - r * 0.12], [r * 0.3, y - r * 0.16], [r * 0.64, y - r * 0.18], [r * 0.6, y + r * 0.2], [r * 0.3, y + r * 0.34], [r * 0.02, y + r * 0.22]]);
    c.fill(m);
    c.save(); c.clip(m);
    c.fillStyle = '#ffffff'; c.fillRect(-r, y - r * 0.4, r * 2, r * 0.33);
    c.fillStyle = '#d3122a'; c.beginPath(); c.ellipse(r * 0.32, y + r * 0.32, r * 0.24, r * 0.17, 0, 0, TAU); c.fill();
    c.restore();
  } else if (mouth === 'thin') ink(c, [[r * 0.02, y + r * 0.02], [r * 0.32, y + r * 0.07], [r * 0.66, y - r * 0.14]], r * 0.08, 0.7);
}

/** What Jun is painted with: always the same dark red, lit in his player's color. */
export const junPaint = (rim: string): Paint => ({ color: SKIN, shade: DEEP, light: LIT, rim });

/** The head, with whatever they wear on it. */
export function head(c: Ctx, char: number, x: number, y: number, r: number, k: Paint, mid: string, mood: Face, roll = 0, flip = false) {
  const ch = ROSTER[char], b = ch.body;
  c.save();
  c.translate(x, y);
  c.rotate(roll);
  if (ch.id === 'kj') {
    const look = { calm: { eye: [0.02, 0.34], brow: [0.06, -0.06, 0.02], under: 1, frown: 0.3, mouth: [0.04, 0.6, 0.3, 0.02, 0] }, angry: { eye: [-0.06, 0.34], brow: [0.2, -0.18, 0.03], under: 1, frown: 1, mouth: [0, 0.62, 0.46, 0.13, 0.03], teeth: 1 }, hurt: { eye: [0.14, 0.18], brow: [-0.06, 0.1, 0.04], under: 0, frown: 0.8, mouth: [0.02, 0.6, 0.36, 0.3, 0.05], teeth: 0 }, out: { eye: [0.16, 0.2], brow: [-0.14, 0.1, 0.02], under: 1, frown: 0, mouth: [0.02, 0.62, 0.34, 0.24, -0.03], teeth: 0 } }[mood];
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, r + 6, 0, TAU); c.fill();
    c.fillStyle = k.color; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    ball(c, 0, 0, r * 0.93);
    if (flip) c.scale(-1, 1);
    face(c, 0, 0, r * 0.93, { ...LOOK, yaw: flip ? -17 : 17, pitch: 6, ...look } as typeof LOOK, '#b3190f', 1, 1.75);
    c.restore();
    return;
  }
  if (ch.id === 'jun') { // a dark ball, and what looks out of it
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, r + 6.5, 0, TAU); c.fill();
    const spot = new Path2D(); spot.arc(0, 0, r, 0, TAU);
    const j = k.color === GRAY || k.shade === INK ? k : junPaint(k.rim === colorsOf(char)[2] ? k.color : k.rim);
    c.save(); c.clip(spot);
    c.fillStyle = j.rim; c.fillRect(-r, -r, r * 2, r * 2);
    for (const [style, dx, dy, s] of [[j.shade, -5, -6, 1], [j.color, -r * 0.12, -r * 0.15, 0.97], [j.light, -r * 0.32, -r * 0.44, 0.4]] as const) { c.fillStyle = style; c.beginPath(); c.arc(dx, dy, r * s, 0, TAU); c.fill(); }
    c.fillStyle = j.color; c.beginPath(); c.arc(-r * 0.24, -r * 0.34, r * 0.44, 0, TAU); c.fill();
    c.restore();
    c.translate(r * 0.04, 0);
    eyes(c, r, 1, mood === 'out' ? 'dizzy' : mood, mood === 'calm' ? 0.85 : 1.1);
    c.restore();
    return;
  }
  const spot = new Path2D();
  spot.arc(0, 0, r, 0, TAU);
  c.fillStyle = INK; c.beginPath(); c.arc(0, 0, r + 6.5, 0, TAU); c.fill();
  c.save();
  c.clip(spot);
  c.fillStyle = k.rim; c.fillRect(-r, -r, r * 2, r * 2);
  for (const [style, dx, dy, s] of [[k.shade, -5, -6, 1], [k.color, -r * 0.13, -r * 0.16, 0.98], [k.light, -r * 0.3, -r * 0.42, 0.42]] as const) { c.fillStyle = style; c.beginPath(); c.arc(dx, dy, r * s, 0, TAU); c.fill(); }
  c.fillStyle = k.color; c.beginPath(); c.arc(-r * 0.24, -r * 0.33, r * 0.44, 0, TAU); c.fill();
  c.restore();
  c.save();
  c.scale(r / b.headR, r / b.headR);
  // Outlined in ink first, by drawing it all around itself.
  for (let i = 0; i < 8; i++) { c.save(); c.translate(Math.cos((i / 8) * TAU) * 0.55, Math.sin((i / 8) * TAU) * 0.55); drawAccessory(c, b, 0, 0, 1, INK, INK); c.restore(); }
  drawAccessory(c, b, 0, 0, 1, k.shade, k.light);
  c.restore();
  features(c, ch.id, r, k, mid, mood);
  c.restore();
}

/** Everything but the head: arms, shoulders and what they do with their hands. `front` is what comes before the head. */
const BODIES: Record<string, (c: Ctx, k: Paint, front: boolean) => void> = {
  jun: (c, k, front) => { // one palm already in your face, the dagger held back
    const j = k.color === GRAY ? k : junPaint(k.color);
    if (!front) {
      limb(c, j, [236, 420, 62], [96, 440, 60], [120, 300, 50]);
      c.save(); c.translate(128, 262); c.rotate(-2.5); c.scale(6.4, 6.4); dagger(c); c.restore();
      hand(c, j, 126, 268, 48, -1.7);
      limb(c, j, [322, 338, 48], [296, 430, 108], [240, 560, 108], [206, 700, 112]);
      return;
    }
    limb(c, j, [330, 424, 72], [420, 560, 76], [520, 470, 64]);
    open(c, j, 548, 418, 70, -1.12, 0.12);
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 5; c.lineCap = 'round';
    for (const [x, y, r] of [[548, 418, 92], [548, 418, 118]]) { c.beginPath(); c.arc(x, y, r, -2.2, 0.1); c.stroke(); }
  },
  ace: (c, k, front) => { // guard up, ready to box
    if (!front) {
      for (const [y, l, w] of [[196, 230, 26], [226, 190, 20]]) solid(c, tube([[250, y, w], [170, y - 14, w * 1.1], [100, y + 18, w * 0.9], [250 - l, y - 8, 4]]), { ...k, color: k.shade, shade: INK });
      limb(c, k, [230, 420, 74], [130, 520, 70], [190, 430, 58]);
      hand(c, k, 214, 396, 62, -0.9);
      limb(c, k, [318, 330, 54], [296, 420, 112], [270, 560, 118], [262, 700, 120]);
      return;
    }
    limb(c, k, [336, 420, 84], [430, 560, 86], [500, 500, 80]);
    hand(c, k, 520, 452, 112, -0.62);
  },
  brick: (c, k, front) => { // shoulders like a wall, knuckles together
    if (!front) {
      solid(c, blob([[90, 430], [170, 350], [320, 330], [480, 352], [570, 440], [560, 700], [100, 700]]), k, 1.6);
      return;
    }
    limb(c, k, [116, 450, 130], [70, 580, 128], [170, 606, 112]);
    limb(c, k, [548, 460, 142], [610, 600, 140], [500, 600, 122]);
    hand(c, k, 206, 576, 104, 0.02);
    c.save(); c.translate(436, 566); c.scale(-1, 1); hand(c, k, 0, 0, 122, 0.06); c.restore();
  },
  zip: (c, k, front) => { // low, one hand already behind him
    if (!front) {
      for (const [y, w, d] of [[330, 40, 0], [356, 30, 26]]) solid(c, tube([[300, y, w], [210, y + 30 + d, w * 1.2], [120, y - 26 + d, w], [40, y + 20 + d, w * 0.8], [-40, y - 30 + d, 6]]), { color: '#f4f4f4', shade: '#9aa3c4', light: '#ffffff', rim: k.rim });
      limb(c, k, [270, 430, 50], [150, 470, 48], [96, 380, 40]);
      open(c, k, 84, 344, 32, -1.9, -0.2);
      limb(c, k, [320, 340, 40], [280, 440, 82], [200, 580, 88], [150, 700, 90]);
      return;
    }
    limb(c, k, [300, 430, 56], [420, 540, 54], [470, 440, 46]);
    open(c, k, 482, 396, 40, -1.25, 0.12);
    const wrap = blob([[212, 262], [280, 292], [360, 296], [438, 262], [448, 318], [400, 366], [300, 372], [226, 338]]); // his scarf, up over his mouth
    solid(c, wrap, { color: '#f4f4f4', shade: '#9aa3c4', light: '#ffffff', rim: k.rim });
    c.fillStyle = INK;
    ink(c, [[250, 306], [330, 326], [424, 296]], 8); ink(c, [[246, 334], [330, 350], [410, 330]], 6);
  },
  volt: (c, k, front) => { // a storm in one hand, the other on his hip
    if (!front) {
      limb(c, k, [262, 420, 60], [120, 500, 56], [196, 610, 50]);
      limb(c, k, [322, 340, 48], [310, 430, 104], [300, 560, 104], [300, 700, 106]);
      return;
    }
    limb(c, k, [356, 430, 66], [460, 540, 64], [528, 440, 54]);
    open(c, k, 540, 396, 48, -1.5, 0.5, -1);
  },
  comet: (c, k, front) => { // everything he has, pulled in at his sides
    if (!front) {
      limb(c, k, [230, 420, 76], [80, 470, 80], [120, 590, 70]);
      hand(c, k, 146, 604, 66, 0.7);
      limb(c, k, [322, 336, 54], [320, 430, 132], [320, 560, 112], [320, 700, 114]);
      return;
    }
    limb(c, k, [410, 420, 86], [560, 480, 92], [500, 600, 82]);
    hand(c, k, 470, 604, 84, 2.75, -1);
  },
  twine: (c, k, front) => { // bent over his own fingers
    if (!front) {
      limb(c, k, [300, 400, 44], [130, 400, 42], [110, 260, 34]);
      open(c, k, 108, 226, 34, -1.6, 0.5);
      limb(c, k, [310, 330, 34], [290, 420, 74], [240, 560, 70], [210, 700, 70]);
      return;
    }
    limb(c, k, [310, 420, 48], [450, 470, 46], [536, 330, 38]);
    open(c, k, 544, 300, 42, 0.5, 0.95);
  },
  kj: (c, k, front) => { // arms folded: this is taking too long
    const red: Paint = k.color === GRAY ? k : { color: RED, shade: SHADE, light: '#ee5a3c', rim: k.color };
    if (!front) {
      solid(c, blob([[150, 440], [210, 376], [320, 356], [440, 376], [506, 446], [500, 700], [150, 700]]), red, 1.4);
      return;
    }
    limb(c, red, [168, 450, 96], [170, 580, 96], [330, 566, 80], [446, 520, 66]);
    limb(c, red, [492, 456, 100], [506, 600, 102], [360, 612, 86], [226, 560, 70]);
    solid(c, tube([[446, 516, 62], [482, 494, 56], [500, 470, 30]]), red);
  },
};
const HEADS: Record<string, [x: number, y: number, r: number, roll: number]> = {
  ace: [330, 230, 116, 0.04], brick: [326, 236, 122, 0.02], zip: [330, 240, 112, 0.12], volt: [326, 226, 112, -0.06], comet: [326, 246, 116, 0.05], twine: [336, 262, 104, 0.14], kj: [328, 226, 124, 0.02], jun: [322, 250, 114, 0.1],
};

const made = new Map<string, HTMLCanvasElement>();
/** Head, shoulders and hands of a fighter in a player's color, with an ink outline. 640 px square, looking right. `flip`: to be drawn mirrored, which the letters in KJ's eyes have to survive. */
export function portrait(char: number, color: number, mood: Face = 'angry', flip = false): HTMLCanvasElement {
  flip &&= ROSTER[char].id === 'kj';
  const key = `${char} ${color} ${mood} ${flip}`;
  let cv = made.get(key);
  if (cv) return cv;
  const id = ROSTER[char].id, hex = COLORS[color % COLORS.length], [, mid, hot] = colorsOf(char);
  const gray = mood === 'out', base = gray ? GRAY : hex;
  const k: Paint = { color: base, shade: darken(base, 0.5), light: tint(base, 0.45), rim: gray ? '#a5a2c0' : hot };
  const [art, c] = canvas(ART, ART);
  c.lineJoin = 'round';
  c.save();
  fit(c);
  BODIES[id](c, k, false);
  const [x, y, r, roll] = HEADS[id];
  head(c, char, x, y, r, k, mid, mood, roll, flip);
  BODIES[id](c, k, true);
  c.restore();
  c.globalCompositeOperation = 'source-atop'; // darker toward the bottom, in dots
  for (const [y0, a] of [[430, 0.1], [500, 0.16], [570, 0.24]]) { c.globalAlpha = a; c.fillStyle = DOTS(); c.fillRect(0, y0, ART, ART - y0); }
  const g = c.createLinearGradient(0, 330, 0, ART);
  g.addColorStop(0, 'rgba(11,7,20,0)'); g.addColorStop(1, 'rgba(11,7,20,0.75)');
  c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 330, ART, ART - 330);
  let out: Ctx;
  [cv, out] = canvas(ART, ART);
  const dark = shadowOf(art, INK);
  for (let i = 0; i < 12; i++) out.drawImage(dark, Math.cos((i / 12) * TAU) * 7, Math.sin((i / 12) * TAU) * 7);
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
/** Only the shape of them, before anybody can see who it is. */
export const shadeOf = (char: number) => { let cv = shades.get(char); if (!cv) shades.set(char, (cv = shadowOf(portrait(char, 0), INK))); return cv; };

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
        c.save(); c.translate(x, y); eyes(c, r * 0.9, 1, 'angry', hash(Math.floor(t / 8) + i * 9) < 0.04 ? 0.1 : 1); c.restore();
      }
    } else for (let i = 0; i < 9 * n; i++) { const a = (t * 0.01 + hash(i + 70)) % 1; c.globalAlpha = Math.sin(Math.PI * a); c.fillStyle = i % 3 ? GOLDEN : '#ffffff'; c.fillRect(hash(i + 90) * 660 + a * 60, 640 - a * 640, 5, 5); }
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
