// Undertow: a galleon came to rest on a spire of rock, far down in a drowned city.
// Built like downpour.ts: noise textures, scenery painted once, and sprites for everything that swims.
import { STAGES } from '../sim/stages';
import { AMBER, canvas, clamp, drift, field, glow, halo, once, rolls, sink, texture, weather } from './downpour';
import { CHEER_FRAMES, dot, gradient, hash, INK, inked, poly, rimmed, TAU, type Ctx, type Theme, type View } from './paint';

export type Rgb = [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const blend = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const AQUA = halo('90,255,225'), PINK = halo('255,90,190'), GOLD = halo('255,205,95'), SUNLIT = halo('190,255,225');

/** Rock in flat facets, each with its own tone, lit from the upper left and inked where they meet; repeats both ways. */
export const stone = (dark: Rgb, lit: Rgb, cells = 6) => once(() => {
  const w = 384, size = w / cells, bend = field(w, w, 4, 1);
  const seat = (cx: number, cy: number): [number, number, number] => { const s = ((cy + cells) % cells) * 31 + ((cx + cells) % cells) * 7 + cells; return [(cx + 0.5 + (hash(s) - 0.5) * 0.8) * size, (cy + 0.5 + (hash(s + 50) - 0.5) * 0.8) * size, hash(s + 90)]; };
  return texture(w, w, (x, y) => {
    const n = (bend[y * w + x] - 0.5) * 26, [px, py] = [x + n, y - n], [cx, cy] = [Math.floor(px / size), Math.floor(py / size)];
    let near = 1e9, next = 1e9, tone = 0, up = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const [sx, sy, k] = seat(cx + i, cy + j), d = Math.hypot(px - sx, (py - sy) * 1.25);
      if (d < near) { next = near; near = d; tone = k; up = (sx - px + (sy - py) * 1.6) / size; } else if (d < next) next = d;
    }
    const gap = next - near, k = gap < 2.6 ? 0 : clamp(0.24 + tone * 0.34 + (up > 0.34 ? 0.3 : up < -0.3 ? -0.2 : 0));
    return [...blend(gap < 2.6 ? [dark[0] * 0.6, dark[1] * 0.6, dark[2] * 0.6] : dark, lit, k), 255];
  }, 0);
});
/** A body of rock (or anything with a texture) under the line `top`, shaded from its head to its foot. */
export function mass(c: Ctx, img: () => HTMLCanvasElement, x0: number, x1: number, top: (x: number) => number, foot: number, shade: string[], rim: string, scale = 0.55, step = 5) {
  let peak = foot;
  c.save();
  c.beginPath();
  c.moveTo(x0, foot);
  for (let x = x0; x < x1 + step; x += step) { const y = top(Math.min(x, x1)); peak = Math.min(peak, y); c.lineTo(Math.min(x, x1), y); }
  c.lineTo(x1, foot);
  c.closePath();
  c.save();
  c.clip();
  c.save();
  c.scale(scale, scale);
  c.fillStyle = c.createPattern(img(), 'repeat')!;
  c.fillRect(x0 / scale, peak / scale, (x1 - x0) / scale, (foot - peak) / scale);
  c.restore();
  c.fillStyle = gradient(c, peak, foot, ...shade);
  c.fillRect(x0, peak, x1 - x0, foot - peak);
  c.restore();
  for (const [color, wide, down] of [[rim, 2.4, 3.4], [INK, 4, 0]] as const) { // the light along its head, and the outline
    c.strokeStyle = color; c.lineWidth = wide; c.lineJoin = 'round';
    c.beginPath();
    for (let x = x0; x < x1 + step; x += step) c.lineTo(Math.min(x, x1), top(Math.min(x, x1)) + down);
    c.stroke();
  }
  c.restore();
}
/** A rocky skyline: `rough` high, crags about `wide` apart. */
export const crags = (seed: number, y: number, rough: number, wide: number) => (x: number) => {
  let s = 0;
  for (let o = 0, a = 1, f = 1 / wide; o < 4; o++, a *= 0.48, f *= 2.3) {
    const g = x * f + seed * 13.7 + o * 5.1, i = Math.floor(g), t = g - i;
    s += a * mix(hash(i + seed * 7 + o * 40), hash(i + 1 + seed * 7 + o * 40), t * t * (3 - 2 * t));
  }
  return y - rough * s;
};

// ---------- water ----------

/** The net of light the waves throw. */
const caustics = once(() => {
  const w = 512, a = field(w, w, 6, 1), b = field(w, w, 7, 1);
  return texture(w, w, (x, y) => {
    const i = y * w + x;
    const line = Math.max(1 - Math.abs(a[i] - 0.5) * 15, 1 - Math.abs(b[i] - 0.5) * 17);
    return [196, 255, 226, clamp(line) ** 1.7 * 255];
  });
});
/** The same from below, on the waves themselves: gone within a short way down. */
const waves = once(() => {
  const [cv, c] = canvas(512, 200);
  c.drawImage(caustics(), 0, 0, 512, 400, 0, 0, 512, 200);
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = gradient(c, 0, 200, 'rgba(0,0,0,1)', 'rgba(0,0,0,0.45)', 'rgba(0,0,0,0)');
  c.fillRect(0, 0, 512, 200);
  return cv;
});
const murk = once(() => {
  const [w, h] = [512, 160], d = field(w, h, 4, 2, true);
  return texture(w, h, (x, y) => [70, 190, 176, clamp((d[y * w + x] - 0.24) * 1.7) * Math.sin((y / h) * Math.PI) * 255]);
});
/** One shaft of daylight. */
const shaft = once(() => texture(96, 256, (x, y) => {
  const k = 1 - Math.abs(x / 47.5 - 1);
  return [178, 255, 224, k * k * (3 - 2 * k) * (1 - y / 256) ** 1.3 * 255];
}, 0));
const SHAFTS = [[-560, 120, 0.3, 0.5], [-330, 190, 0.24, 0.42], [-150, 90, 0.2, 0.55], [60, 230, 0.12, 0.4], [300, 110, 0.02, 0.5], [470, 200, -0.06, 0.36], [690, 130, -0.12, 0.4]];
function shafts(c: Ctx, v: View, k: number) {
  c.globalCompositeOperation = 'lighter';
  SHAFTS.forEach(([x, w, lean, a], i) => {
    c.save();
    c.translate(x + Math.sin(v.t * 0.004 + i * 2) * 26, -30);
    c.transform(1, 0, -lean, 1, 0, 0);
    c.globalAlpha = k * a * (0.72 + 0.28 * Math.sin(v.t * 0.011 + i * 1.7));
    c.drawImage(shaft(), -w / 2, 0, w, v.h * (0.8 + 0.2 * hash(i)));
    c.restore();
  });
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
}
function bubbles(c: Ctx, x: number, y0: number, y1: number, n: number, t: number, size: number) {
  for (let i = 0; i < n; i++) {
    const k = (t * 0.0034 * (0.7 + hash(i + x) * 0.6) + hash(i + 3 + x)) % 1;
    const r = size * (0.4 + hash(i + 9) * 0.6) * (0.6 + k * 0.6);
    c.globalAlpha = Math.min(1, (1 - k) * 5, k * 9) * 0.85;
    c.drawImage(BUBBLE(), x + Math.sin(k * 21 + i) * 7 - r, mix(y0, y1, k) - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
}
const BUBBLE = once(() => {
  const [cv, c] = canvas(48, 48);
  const g = c.createRadialGradient(24, 24, 8, 24, 24, 22);
  for (const [k, a] of [[0, 0.04], [0.75, 0.16], [0.95, 0.85], [1, 0]]) g.addColorStop(k, `rgba(200,255,240,${a})`);
  c.fillStyle = g;
  c.fillRect(0, 0, 48, 48);
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.ellipse(16, 15, 5, 3, -0.7, 0, TAU);
  c.fill();
  return cv;
});

// ---------- the drowned city ----------

const MARBLE = stone([14, 54, 62], [122, 186, 170], 8), REEF = stone([16, 38, 46], [104, 128, 108], 6), DEEP = stone([5, 22, 32], [44, 92, 92], 6);

/** A fluted column; `cut` is how much of it still stands. */
function column(on: Ctx, x: number, base: number, w: number, h: number, cut: number, seed: number) {
  inked(on, 1.7, (c) => {
    const top = base - h * cut;
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    for (const [k, s] of [[0, '#8fc9b8'], [0.3, '#6aa697'], [0.75, '#235861'], [1, '#143d49']] as const) g.addColorStop(k, s);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - w / 2, base);
    c.lineTo(x - w * 0.44, top);
    if (cut < 1) for (let i = 1; i < 5; i++) c.lineTo(x - w * 0.44 + (w * 0.88 * i) / 5, top + (hash(seed + i) - 0.4) * w * 0.9);
    c.lineTo(x + w * 0.44, top);
    c.lineTo(x + w / 2, base);
    c.fill();
    c.fillStyle = 'rgba(6,34,44,0.5)';
    for (let i = 1; i < 5; i++) c.fillRect(x - w * 0.44 + (w * 0.88 * i) / 5 - w * 0.035, top + w * 0.3, w * 0.07, h * cut - w * 0.3);
    c.fillStyle = '#7fb9aa';
    c.fillRect(x - w * 0.66, base - w * 0.28, w * 1.32, w * 0.28);
    if (cut >= 1) { c.fillRect(x - w * 0.7, top - w * 0.3, w * 1.4, w * 0.3); c.fillStyle = '#143d49'; c.fillRect(x - w * 0.6, top, w * 1.2, w * 0.12); }
  });
}
function temple(on: Ctx, x: number, base: number, s: number) {
  inked(on, 1.8, (c) => {
    c.save();
    c.translate(x, base);
    c.scale(s, s);
    // The dome behind, cracked open.
    const g = c.createRadialGradient(-44, -238, 8, -6, -186, 104);
    for (const [k, col] of [[0, '#a9dcc6'], [0.45, '#4f9088'], [1, '#12404b']] as const) g.addColorStop(k, col);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, -168, 92, Math.PI, TAU);
    c.fill();
    c.strokeStyle = 'rgba(8,40,50,0.55)';
    c.lineWidth = 2.4;
    c.beginPath();
    for (let i = -3; i <= 3; i++) { c.moveTo(i * 26, -168); c.quadraticCurveTo(i * 25, -232, i * 4, -259); }
    c.stroke();
    c.fillStyle = '#08303c';
    poly(c, [22, -249], [44, -236], [58, -204], [40, -196], [34, -214], [20, -222]);
    c.fillStyle = '#5f9d92';
    c.fillRect(-108, -178, 216, 14);
    c.fillRect(-7, -276, 14, 20);
    // Inside it something is still burning.
    c.fillStyle = '#06222d';
    c.fillRect(-126, -122, 252, 122);
    for (const gx of [-72, 0, 72]) { glow(c, GOLD, gx, -40, 66, 0.75); c.fillStyle = '#ffdf8c'; c.beginPath(); c.roundRect(gx - 9, -66, 18, 66, [9, 9, 0, 0]); c.fill(); }
    for (let i = 0; i < 7; i++) column(c, -126 + i * 42, 0, 19, 124, i === 5 ? 0.52 : 1, i);
    // The gable, one corner lost.
    c.fillStyle = '#5f9d92';
    c.fillRect(-146, -146, 236, 19);
    poly(c, [96, -146], [146, -140], [141, -124], [98, -127]);
    c.fillStyle = '#9dd2bf';
    c.fillRect(-146, -148, 236, 4);
    c.fillStyle = gradient(c, -212, -146, '#8dc4b2', '#2f6c70');
    poly(c, [-148, -148], [0, -211], [44, -193], [52, -180], [74, -178], [92, -148]);
    c.fillStyle = 'rgba(8,44,54,0.55)';
    poly(c, [-112, -153], [0, -200], [34, -186], [58, -153]);
    c.fillStyle = '#7fb9aa'; // carved waves in it
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-78 + i * 22, -155, 9 - Math.abs(i - 3), Math.PI, TAU); c.fill(); }
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#3c7a79' : '#5b988d'; c.fillRect(-150 - i * 9, i * 7, 300 + i * 18, 7.4); }
    c.restore();
  });
}
/** A sea god as tall as the temple, trident raised. Its eyes are lit in `live`. */
const GOD = { x: -388, base: 0.87, s: 1.12 };
function statue(on: Ctx, base: number) {
  inked(on, 2, (c) => {
    c.save();
    c.translate(GOD.x, base);
    c.scale(GOD.s, GOD.s);
    const lit = c.createLinearGradient(-60, 0, 66, 0);
    for (const [k, s] of [[0, '#a5dac4'], [0.35, '#5d9b8f'], [0.8, '#1c4f59'], [1, '#0f3743']] as const) lit.addColorStop(k, s);
    c.strokeStyle = c.fillStyle = lit;
    c.lineCap = c.lineJoin = 'round';
    // Trident.
    c.strokeStyle = c.fillStyle = '#7fbfae';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(93, -14); c.lineTo(74, -368);
    c.stroke();
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(47, -424); c.quadraticCurveTo(42, -372, 74, -368); c.quadraticCurveTo(104, -372, 97, -430); c.moveTo(74, -368); c.lineTo(71, -446);
    c.stroke();
    for (const [x, y] of [[47, -424], [71, -446], [97, -430]]) poly(c, [x - 8, y + 6], [x, y - 18], [x + 8, y + 6]);
    c.strokeStyle = c.fillStyle = lit;
    // Robe, folds, belt, chest, arms.
    c.beginPath();
    c.moveTo(-66, 0); c.bezierCurveTo(-56, -90, -48, -120, -36, -176); c.lineTo(38, -178); c.bezierCurveTo(46, -120, 62, -80, 72, 0);
    c.fill();
    c.beginPath();
    c.moveTo(-38, -170); c.bezierCurveTo(-56, -214, -60, -250, -42, -268); c.quadraticCurveTo(0, -286, 42, -270); c.bezierCurveTo(58, -248, 48, -212, 38, -170);
    c.fill();
    c.lineWidth = 25;
    c.beginPath();
    c.moveTo(44, -254); c.quadraticCurveTo(84, -238, 82, -214); c.lineTo(83, -188);
    c.moveTo(-46, -252); c.quadraticCurveTo(-78, -214, -64, -178); c.lineTo(-34, -160);
    c.stroke();
    c.strokeStyle = 'rgba(8,42,52,0.6)';
    c.lineWidth = 4;
    c.beginPath();
    for (const [x0, x1] of [[-24, -42], [-8, -14], [8, 14], [24, 42]]) { c.moveTo(x0, -160); c.quadraticCurveTo(x0 * 1.1, -80, x1, -4); }
    c.moveTo(-34, -226); c.quadraticCurveTo(-14, -208, 0, -226); c.quadraticCurveTo(16, -208, 34, -228);
    c.moveTo(0, -222); c.lineTo(0, -180);
    c.stroke();
    c.fillStyle = '#c4a24e';
    c.fillRect(-41, -178, 82, 11);
    // Head: long beard, crown of coral.
    c.fillStyle = lit;
    c.beginPath();
    c.ellipse(0, -312, 26, 32, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(-25, -308); c.bezierCurveTo(-34, -270, -18, -238, 2, -222); c.bezierCurveTo(20, -240, 33, -272, 25, -308); c.quadraticCurveTo(0, -288, -25, -308);
    c.fill();
    c.strokeStyle = 'rgba(8,42,52,0.6)';
    c.lineWidth = 2.6;
    c.beginPath();
    for (const x of [-14, -5, 5, 14]) { c.moveTo(x, -292); c.quadraticCurveTo(x * 1.3, -262, x * 0.4, -234); }
    c.moveTo(-20, -326); c.lineTo(-4, -320); c.moveTo(20, -326); c.lineTo(4, -320); c.moveTo(0, -320); c.lineTo(0, -304);
    c.stroke();
    c.fillStyle = '#9c9a5c';
    c.fillRect(-27, -342, 54, 9);
    for (let i = -2; i <= 2; i++) poly(c, [i * 12 - 6, -341], [i * 13, -366 + Math.abs(i) * 5], [i * 12 + 6, -341]);
    c.fillStyle = '#05202a';
    for (const x of [-11, 11]) { c.beginPath(); c.ellipse(x, -315, 6, 3.6, 0, 0, TAU); c.fill(); }
    c.restore();
  });
}
function arches(on: Ctx, x: number, base: number, n: number, s: number) {
  inked(on, 1.7, (c) => {
    for (let i = 0; i < n; i++) {
      const ax = x + i * 62 * s, broken = i === n - 1;
      c.fillStyle = gradient(c, base - 150 * s, base, '#5f9c92', '#123d49');
      c.beginPath();
      c.rect(ax, base - 150 * s, 62 * s * (broken ? 0.55 : 1), 150 * s);
      c.moveTo(ax + 10 * s, base);
      c.lineTo(ax + 10 * s, base - 88 * s);
      if (broken) { c.lineTo(ax + 40 * s, base - 116 * s); c.lineTo(ax + 40 * s, base); } else { c.arc(ax + 31 * s, base - 88 * s, 21 * s, Math.PI, TAU); c.lineTo(ax + 52 * s, base); }
      c.fill('evenodd');
      c.fillStyle = '#9dd2bf';
      c.fillRect(ax - 1, base - 153 * s, 62 * s * (broken ? 0.55 : 1) + 2, 4 * s);
    }
  });
}

// ---------- what lives here ----------

/** Swimming to the right, seen from the side; the tail is a sprite of its own so it can beat. */
const WHALE = once(() => {
  const [cv, c] = canvas(640, 260);
  const back = () => { c.beginPath(); c.moveTo(24, 118); c.bezierCurveTo(130, 58, 330, 26, 470, 46); c.bezierCurveTo(566, 58, 624, 96, 628, 128); c.bezierCurveTo(606, 172, 480, 206, 356, 198); c.bezierCurveTo(230, 190, 120, 146, 24, 128); c.closePath(); };
  c.fillStyle = gradient(c, 30, 200, '#7fb8b2', '#2d6570', '#14404d');
  back();
  c.fill();
  c.save();
  back();
  c.clip();
  c.fillStyle = 'rgba(196,232,214,0.75)'; // pale belly with its grooves
  c.beginPath();
  c.moveTo(630, 122); c.bezierCurveTo(520, 138, 420, 150, 250, 176); c.lineTo(300, 240); c.lineTo(640, 240);
  c.fill();
  c.strokeStyle = 'rgba(20,66,78,0.6)';
  c.lineWidth = 2.4;
  c.beginPath();
  for (let i = 0; i < 9; i++) { c.moveTo(616 - i * 6, 134 + i * 6); c.quadraticCurveTo(480, 150 + i * 7, 318 - i * 4, 176 + i * 5); }
  c.stroke();
  weather(c, 0, 0, 640, 260, 0.8);
  c.fillStyle = 'rgba(214,244,228,0.5)'; // scars and barnacles
  for (let i = 0; i < 26; i++) dot(c, 500 + hash(i) * 120, 60 + hash(i + 4) * 52, 1 + hash(i + 8) * 3);
  c.restore();
  c.fillStyle = gradient(c, 170, 256, '#3f7a80', '#10333f');
  c.beginPath();
  c.moveTo(452, 164); c.bezierCurveTo(430, 214, 372, 250, 324, 254); c.bezierCurveTo(346, 222, 366, 188, 392, 172);
  c.fill();
  c.fillStyle = '#5a9a98';
  poly(c, [196, 78], [168, 46], [232, 64]);
  c.fillStyle = '#041a22';
  dot(c, 540, 112, 6);
  c.fillStyle = '#d8fff0';
  dot(c, 542, 110, 2);
  return rimmed(cv, 4);
});
const FLUKE = once(() => {
  const [cv, c] = canvas(170, 120);
  c.fillStyle = gradient(c, 0, 120, '#86bfb7', '#1f5560');
  c.beginPath();
  c.moveTo(168, 52); c.bezierCurveTo(110, 50, 96, 26, 26, 4); c.bezierCurveTo(56, 34, 62, 50, 58, 60); c.bezierCurveTo(60, 74, 48, 92, 14, 116); c.bezierCurveTo(90, 104, 112, 74, 168, 68);
  c.fill();
  return rimmed(cv, 4);
});
function whale(c: Ctx, x: number, y: number, s: number, t: number, way: number) {
  c.save();
  c.translate(x, y + Math.sin(t * 0.013) * 9 * s);
  c.scale(way * s, s);
  c.rotate(Math.sin(t * 0.013 + 1) * 0.045);
  c.save();
  c.translate(-296, -8);
  c.rotate(Math.sin(t * 0.03) * 0.26);
  c.scale(1, 0.72 + 0.28 * Math.cos(t * 0.03));
  c.drawImage(FLUKE(), -150, -58);
  c.restore();
  c.drawImage(WHALE(), -320, -128);
  c.restore();
}
/** Twelve moments of a jellyfish's beat, side by side. */
const JELLY = { w: 150, h: 260, n: 12 };
const jelly = (rgb: Rgb, core: string) => once(() => {
  const [cv, c] = canvas(JELLY.w * JELLY.n, JELLY.h);
  const col = (a: number, k = 0) => `rgba(${blend(rgb, [255, 255, 255], k).map(Math.round)},${a})`;
  for (let f = 0; f < JELLY.n; f++) {
    const a = (f / JELLY.n) * TAU, open = 1 + 0.16 * Math.sin(a), tall = 1 - 0.2 * Math.sin(a);
    c.save();
    c.beginPath();
    c.rect(f * JELLY.w, 0, JELLY.w, JELLY.h);
    c.clip();
    c.translate(f * JELLY.w + JELLY.w / 2, 74);
    const lit = c.createRadialGradient(0, -8, 4, 0, -4, 72);
    lit.addColorStop(0, col(0.55)); lit.addColorStop(1, col(0));
    c.fillStyle = lit;
    c.fillRect(-75, -74, 150, 150);
    c.lineCap = 'round';
    for (let i = 0; i < 9; i++) { // trailing threads, then the frilly arms
      const x = (i - 4) * 10 * open, sway = Math.sin(a + i * 0.8) * 10, arm = i % 3 === 1;
      c.strokeStyle = arm ? col(0.7, 0.45) : col(0.55, 0.2);
      c.lineWidth = arm ? 5 : 1.6;
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(x + sway, 40, x * 0.7 - sway, 76, x * 0.8 + sway * 0.7, arm ? 104 : 124 + hash(i) * 54);
      c.stroke();
    }
    const [rx, ry] = [44 * open, 44 * tall];
    const bell = () => { c.beginPath(); c.moveTo(-rx, 4); c.bezierCurveTo(-rx, -ry * 1.35, rx, -ry * 1.35, rx, 4); for (let i = 4; i > -4; i--) c.quadraticCurveTo(((i - 0.5) * rx) / 4, 13, ((i - 1) * rx) / 4, 4); c.closePath(); };
    c.fillStyle = gradient(c, -ry, 12, col(0.92, 0.55), col(0.5, 0.1), col(0.85, 0.35));
    bell();
    c.fill();
    c.strokeStyle = col(0.95, 0.7);
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = core; // the organs shining through
    for (const [x, y] of [[-13, -13], [13, -13], [0, -20], [0, -7]]) { c.beginPath(); c.ellipse(x * open, y * tall, 7, 5, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  return cv;
});
const JELLIES = [jelly([255, 92, 176], '#ffe3a0'), jelly([80, 232, 255], '#eaffff'), jelly([255, 168, 74], '#fff6d0')];
function drawJelly(c: Ctx, kind: number, x: number, y: number, s: number, t: number, lean = 0) {
  const f = Math.floor((((t * 0.018) % 1) + 1) * JELLY.n) % JELLY.n;
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  c.drawImage(JELLIES[kind](), f * JELLY.w, 0, JELLY.w, JELLY.h, -75 * s, -74 * s, JELLY.w * s, JELLY.h * s);
  c.restore();
}
const fish = (body: string, back: string, stripe: string) => once(() => {
  const [cv, c] = canvas(64, 36);
  c.fillStyle = back;
  poly(c, [18, 18], [2, 5], [7, 18], [2, 31]);
  poly(c, [24, 9], [34, 1], [44, 9]);
  c.fillStyle = gradient(c, 6, 30, back, body);
  c.beginPath();
  c.ellipse(37, 18, 24, 11, 0, 0, TAU);
  c.fill();
  c.fillStyle = stripe;
  c.fillRect(31, 8, 4, 20);
  c.fillRect(41, 8.5, 3, 19);
  c.fillStyle = '#04161c';
  dot(c, 52, 15, 2.6);
  return rimmed(cv, 2);
});
const FISH = [fish('#ffe08a', '#f2872e', '#fff8e0'), fish('#bff6ea', '#2fa3a8', '#e8fffa'), fish('#ffb0d8', '#b8408f', '#ffeaf6')];
/** A shoal turning around itself as it goes; a knockout scatters it. */
function shoal(c: Ctx, kind: number, n: number, x: number, y: number, s: number, t: number, way: number, fright: number) {
  for (let i = 0; i < n; i++) {
    const a = hash(i) * TAU + t * 0.012 * (0.6 + hash(i + 5)), r = 16 + hash(i + 9) * 58 + fright * 190 * (0.4 + hash(i + 2));
    const px = x + Math.cos(a) * r * 1.7, py = y + Math.sin(a * 1.3 + i) * r * 0.62;
    const flip = Math.sin(t * 0.3 + i * 2) * 0.16;
    c.save();
    c.translate(px, py);
    c.scale(way * s * (0.75 + hash(i + 7) * 0.5), s * (0.75 + hash(i + 7) * 0.5));
    c.rotate(flip);
    c.drawImage(FISH[kind](), -32, -18);
    c.restore();
  }
}
/** One ring of the thing that comes by when somebody is knocked out. */
const COIL = once(() => {
  const [cv, c] = canvas(120, 120);
  const g = c.createRadialGradient(46, 30, 4, 60, 60, 58);
  for (const [k, s] of [[0, '#6fc0b6'], [0.45, '#1f5c69'], [1, '#06222d']] as const) g.addColorStop(k, s);
  c.fillStyle = g;
  dot(c, 60, 62, 50);
  c.fillStyle = '#2d7d85';
  poly(c, [40, 18], [58, 0], [84, 20]);
  c.strokeStyle = 'rgba(150,240,220,0.35)';
  c.lineWidth = 2;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(20 + i * 18, 58, 15, -1.3, 1.3); c.stroke(); }
  return rimmed(cv, 3);
});
const MAW = once(() => {
  const [cv, c] = canvas(260, 170);
  c.fillStyle = gradient(c, 10, 150, '#5fb2aa', '#1b5563', '#07242f');
  c.beginPath();
  c.moveTo(0, 56); c.bezierCurveTo(60, 0, 150, 4, 252, 62); c.lineTo(150, 84); c.lineTo(236, 122); c.bezierCurveTo(150, 168, 50, 150, 0, 118);
  c.fill();
  c.fillStyle = '#54122c';
  poly(c, [146, 82], [246, 62], [232, 121], [146, 92]);
  c.fillStyle = '#d8fff0';
  for (let i = 0; i < 7; i++) { poly(c, [160 + i * 13, 82 - i * 3], [170 + i * 13, 80 - i * 3], [164 + i * 13, 98 - i * 3]); poly(c, [158 + i * 12, 88 + i * 5], [168 + i * 12, 92 + i * 5], [165 + i * 12, 76 + i * 5]); }
  c.fillStyle = '#2d7d85';
  for (let i = 0; i < 5; i++) poly(c, [10 + i * 24, 40 - i * 5], [i * 22 - 18, 8 - i * 4], [36 + i * 24, 30 - i * 4]);
  c.fillStyle = '#fffbd0';
  poly(c, [120, 38], [156, 46], [134, 56]);
  return rimmed(cv, 3);
});
function leviathan(c: Ctx, v: View) {
  const k = 1 - v.cheer / CHEER_FRAMES, span = v.hw + 900;
  const at = (d: number): [number, number] => { const x = -v.hw - 260 + k * span * 2 - d; return [x, v.h * 0.4 + Math.sin(x * 0.0062) * 74 + Math.sin(d * 0.012 - v.t * 0.05) * 12]; };
  const rings: [number, number, number][] = [];
  for (let d = 24, r = 46; r > 5; d += r * 0.52) { r = 46 * Math.min(1, (960 - d) / 480); rings.push([...at(d), r]); }
  const seen = rings.filter(([x]) => Math.abs(x) < v.hw + 60).reverse();
  for (const [x, y, r] of seen) c.drawImage(COIL(), x - r, y - r, r * 2, r * 2);
  for (const [i, [x, y, r]] of seen.entries()) if (i % 3 === 0) glow(c, AQUA, x, y + r * 0.35, r * 0.62, 0.9);
  const [x, y] = at(0), [bx, by] = at(20);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(y - by, x - bx));
  c.drawImage(MAW(), -60, -70, 208, 136);
  glow(c, GOLD, 52, -32, 34, 1);
  c.restore();
}

// ---------- coral ----------

const CORAL = ['#ff7d54', '#e2468f', '#ffbe4d', '#8f62ea', '#3fd6b8'];
function fan(c: Ctx, x: number, y: number, s: number, a: number, color: string, seed: number, d = 0) {
  if (d > 5) return;
  const l = s * (0.8 + hash(seed) * 0.4), [ex, ey] = [x + Math.cos(a) * l, y + Math.sin(a) * l];
  c.strokeStyle = color;
  c.lineWidth = Math.max(1, s * 0.3);
  c.beginPath();
  c.moveTo(x, y); c.lineTo(ex, ey);
  c.stroke();
  if (d === 5) { c.fillStyle = '#fff2d8'; c.fillRect(ex - 1, ey - 1, 2, 2); }
  fan(c, ex, ey, s * 0.78, a - 0.26 - hash(seed + 1) * 0.3, color, seed * 2 + 1, d + 1);
  fan(c, ex, ey, s * 0.78, a + 0.26 + hash(seed + 2) * 0.3, color, seed * 2 + 2, d + 1);
}
function tubes(on: Ctx, x: number, y: number, s: number, color: string, seed: number) {
  inked(on, 1.5, (c) => {
    for (let i = 0; i < 6; i++) {
      const [tx, h, w] = [x + (i - 2.5) * 9 * s, (22 + hash(seed + i) * 40) * s, 8.5 * s];
      c.save();
      c.translate(tx, y);
      c.rotate((i - 2.5) * 0.1);
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(-w / 2, -h, w, h + 4, w / 2);
      c.fill();
      c.fillStyle = 'rgba(5,26,34,0.5)';
      c.fillRect(w * 0.12, -h + 3 * s, w * 0.36, h);
      c.fillStyle = 'rgba(255,255,255,0.5)';
      c.fillRect(-w * 0.36, -h + 3 * s, w * 0.16, h * 0.8);
      c.fillStyle = '#2a0f26';
      c.beginPath();
      c.ellipse(0, -h + 2 * s, w * 0.4, w * 0.2, 0, 0, TAU);
      c.fill();
      c.restore();
    }
  });
}
function brain(on: Ctx, x: number, y: number, r: number, color: string, seed: number) {
  inked(on, 1.6, (c) => {
    c.save();
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, r, r * 0.8, 0, Math.PI, TAU);
    c.fill();
    c.clip();
    c.strokeStyle = 'rgba(40,10,40,0.45)';
    c.lineWidth = 2;
    c.beginPath();
    for (let i = -4; i <= 4; i++) for (let k = 0; k <= 8; k++) c[k ? 'lineTo' : 'moveTo'](x + (i / 4.4) * r + Math.sin(k * 1.9 + i * 2 + seed) * r * 0.08, y - (k / 8) * r);
    c.stroke();
    const g = c.createRadialGradient(x - r * 0.4, y - r * 0.6, 1, x, y - r * 0.2, r * 1.1);
    g.addColorStop(0, 'rgba(255,255,240,0.6)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(4,20,30,0.6)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r);
    c.restore();
  });
}
function garden(c: Ctx, x0: number, x1: number, top: (x: number) => number, gap: number, s: number, seed: number) {
  c.lineCap = 'round';
  for (let i = 0, x = x0; x < x1; i++, x += gap * (0.6 + hash(seed + i) * 0.8)) {
    const y = top(x) + 4, color = CORAL[Math.floor(hash(seed + i * 3) * CORAL.length)], k = hash(seed + i * 7);
    if (k < 0.42) { inked(c, 1.4, (c) => fan(c, x, y, 17 * s, -Math.PI / 2 + (hash(seed + i) - 0.5) * 0.4, color, seed + i)); glow(c, [AMBER, PINK, GOLD, PINK, AQUA][CORAL.indexOf(color)], x, y - 42 * s, 62 * s, 0.35); }
    else if (k < 0.72) tubes(c, x, y, s * 0.95, color, seed + i);
    else brain(c, x, y + 3, (18 + hash(seed + i * 5) * 18) * s, color, i);
  }
}
/** A stalk of kelp growing up from the bottom middle of its picture. */
const KELP = [0, 1].map((n) => once(() => {
  const [cv, c] = canvas(120, 560);
  const stem = (y: number) => 60 + Math.sin(y * 0.016 + n * 2) * 13;
  c.strokeStyle = n ? '#0b3f3c' : '#5c7a2c';
  c.lineWidth = 5;
  c.beginPath();
  for (let y = 560; y > 8; y -= 10) c.lineTo(stem(y), y);
  c.stroke();
  for (let i = 0; i < 25; i++) {
    const y = 548 - i * 22, side = i % 2 ? 1 : -1, l = 50 * (1 - i / 40), x = stem(y);
    c.fillStyle = n ? (i % 3 ? '#0c4742' : '#115a50') : i % 3 ? '#7f9a35' : '#a9b94a';
    c.beginPath();
    c.moveTo(x, y); c.quadraticCurveTo(x + side * l * 0.5, y - 30, x + side * l, y - 30 - l * 0.4); c.quadraticCurveTo(x + side * l * 0.7, y - 4, x, y);
    c.fill();
  }
  return rimmed(cv, 3);
}));
function kelp(c: Ctx, kind: number, x: number, y: number, h: number, t: number, a = 1) {
  c.save();
  c.translate(x, y);
  c.transform(1, 0, Math.sin(t * 0.012 + x * 0.02) * 0.1 + Math.sin(t * 0.021 + x) * 0.035, 1, 0, 0);
  c.globalAlpha = a;
  c.drawImage(KELP[kind](), -h * 0.107, -h, h * 0.214, h);
  c.restore();
}

// ---------- the view ----------

const RIDGES = [crags(3, 512, 90, 190), crags(8, 640, 96, 150), crags(5, 742, 120, 170)];
export const UNDERTOW: Theme = {
  sky: ['#2fa297', '#177a80', '#0e5464', '#0a384a', '#06202e'],
  layers: [
    { depth: 0.02,
      paint: (c, v) => {
        // Looking up at the waves.
        c.globalCompositeOperation = 'lighter';
        for (const [y, h, a] of [[-70, 150, 0.34], [10, 100, 0.12]]) { c.globalAlpha = a; for (let x = -v.hw; x < v.hw; x += 900) c.drawImage(waves(), x, y, 901, h); }
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
        glow(c, SUNLIT, 90, -60, 480, 0.55);
        drift(c, v, murk(), 170, 760, 260, 0, 0.22);
        mass(c, DEEP, -v.hw, v.hw, crags(1, 430, 130, 230), v.floor, ['rgba(38,140,142,0.72)', 'rgba(20,96,106,0.92)'], 'rgba(150,240,215,0.25)', 0.8);
      },
      live: (c, v) => {
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.2;
        const x0 = -v.hw - ((v.t * 0.35) % 820);
        for (let x = x0; x < v.hw; x += 820) c.drawImage(waves(), x, -50, 821, 170);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
        // A whale and her calf, on their long way across.
        const span = v.hw * 2 + 900, x = ((v.t * 0.55 + v.hw + 760) % span) - v.hw - 450;
        whale(c, x, v.h * 0.27, 0.6, v.t, 1);
        whale(c, x - 226, v.h * 0.345, 0.25, v.t * 1.5 + 40, 1);
      } },
    { depth: 0.045,
      paint: (c, v) => {
        const hill = RIDGES[0];
        for (const [x, n, s] of [[-760, 4, 0.72], [506, 5, 0.86]]) arches(c, x, hill(x + 90) + 34, n, s);
        statue(c, v.h * GOD.base);
        temple(c, 236, 478, 1.02);
        for (const [x, h, cut] of [[-168, 150, 0.7], [-108, 150, 1], [-250, 120, 0.42], [66, 110, 0.5], [430, 128, 0.64]]) column(c, x, hill(x) + 26, 22, h, cut, x);
        weather(c, -v.hw, 0, v.hw * 2, v.floor, 0.7);
        mass(c, MARBLE, -v.hw, v.hw, hill, v.floor, ['rgba(20,92,100,0.25)', 'rgba(8,50,64,0.92)'], 'rgba(170,245,220,0.45)');
        garden(c, -v.hw, v.hw, (x) => hill(x) + 6, 60, 0.42, 40);
        sink(c, v, 380, 660, '16,88,98', 0.72);
      },
      live: (c, v) => {
        shafts(c, v, 0.75);
        for (const gx of [-72, 0, 72]) glow(c, GOLD, 236 + gx * 1.02, 438, 58, 0.3 + 0.12 * Math.sin(v.t * 0.05 + gx));
        // The statue wakes up when somebody goes.
        const wake = v.cheer ? Math.min(1, (CHEER_FRAMES - v.cheer) / 20, v.cheer / 60) : 0.16 + 0.08 * Math.sin(v.t * 0.02);
        const [ex, ey] = [GOD.x, v.h * GOD.base - 315 * GOD.s];
        for (const side of [-1, 1]) { glow(c, AQUA, ex + side * 12, ey, 16 + 46 * wake, wake); }
        if (v.cheer) glow(c, AQUA, GOD.x + 80, v.h * GOD.base - 430 * GOD.s, 150 * wake, wake);
        const fright = v.cheer ? Math.sin((1 - v.cheer / CHEER_FRAMES) * Math.PI) : 0;
        shoal(c, 1, 26, Math.sin(v.t * 0.0019) * v.hw * 0.7, v.h * 0.4 + Math.sin(v.t * 0.004) * 40, 0.3, v.t, Math.cos(v.t * 0.0019) > 0 ? 1 : -1, fright);
        if (v.cheer) leviathan(c, v);
      } },
    { depth: 0.08,
      paint: (c, v) => {
        const hill = RIDGES[1];
        mass(c, REEF, -v.hw, v.hw, hill, v.floor, ['rgba(24,92,92,0.1)', 'rgba(6,36,48,0.9)'], 'rgba(190,240,190,0.4)');
        garden(c, -v.hw, v.hw, hill, 46, 0.72, 90);
        sink(c, v, 560, 780, '7,44,58', 0.85);
      },
      live: (c, v) => {
        for (let i = 0; i < 9; i++) { const x = -v.hw + ((i + 0.3 + hash(i) * 0.4) / 9) * v.hw * 2; kelp(c, 0, x, RIDGES[1](x) + 14, 150 + hash(i + 3) * 130, v.t, 0.9); }
        for (let i = 0; i < 6; i++) {
          const rise = (v.t * 0.12 * (0.7 + hash(i) * 0.5) + hash(i + 7) * 900) % 900;
          const x = (hash(i + 2) * 2 - 1) * v.hw * 0.92 + Math.sin(v.t * 0.005 + i) * 34;
          const s = 0.3 + hash(i + 5) * 0.34;
          if (v.cheer) glow(c, [PINK, AQUA, GOLD][i % 3], x, 760 - rise, 120 * s * 2, Math.min(1, v.cheer / 60));
          drawJelly(c, i % 3, x, 760 - rise, s, v.t + i * 17, Math.sin(v.t * 0.005 + i + 1.5) * 0.2);
        }
        const x = ((v.t * 0.9 + 300) % (v.hw * 2 + 500)) - v.hw - 250;
        shoal(c, 0, 18, -x, v.h * 0.57 + Math.sin(v.t * 0.006) * 30, 0.42, v.t, -1, v.cheer ? 0.5 : 0);
      } },
    { depth: 0.13,
      paint: (c, v) => {
        const hill = RIDGES[2];
        mass(c, REEF, -v.hw, v.hw, hill, v.floor, ['rgba(10,44,54,0.35)', 'rgba(3,18,28,0.95)'], 'rgba(150,230,200,0.45)', 0.75);
        garden(c, -v.hw, v.hw, hill, 74, 1.25, 17);
        sink(c, v, 640, 820, '4,24,36', 0.9);
        drift(c, v, murk(), 600, 620, 200, 0, 0.2);
      },
      live: (c, v) => {
        bubbles(c, -v.hw * 0.52, 690, 120, 9, v.t, 6);
        bubbles(c, v.hw * 0.6, 700, 90, 9, v.t + 90, 7);
        drift(c, v, murk(), 520, 900, 230, 0.4, 0.2);
        // Specks sinking down from far above.
        c.fillStyle = 'rgba(214,255,238,0.55)';
        for (let i = 0; i < 60; i++) { const r = 0.8 + hash(i + 6) * 1.6; c.fillRect(((hash(i) * 2 * v.hw + v.t * 0.16 + Math.sin(v.t * 0.01 + i) * 12) % (2 * v.hw)) - v.hw, (hash(i + 3) * v.floor + v.t * (0.12 + hash(i + 8) * 0.22)) % v.floor, r, r); }
      } },
    { depth: 0.2,
      live: (c, v) => {
        for (let i = 0; i < 7; i++) { const side = i % 2 ? 1 : -1, x = side * (v.hw * (0.68 + hash(i) * 0.3)); kelp(c, 1, x, v.floor + 20, 330 + hash(i + 4) * 190, v.t + 60, 0.96); }
      } },
  ],
};

// ---------- the wreck itself, in stage coordinates ----------

const BOX = { x: -520, y: -340, w: 1040, h: 1000 };
const PLANKS = ['#7a5231', '#6a4529', '#86603a', '#5f4028', '#74583a', '#66492f'];
/** A row of `n` weathered boards. */
function boards(c: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  for (let bx = x, i = 0; bx < x + w; i++) {
    const bw = Math.min(70 + hash(seed + i) * 110, x + w - bx);
    c.fillStyle = PLANKS[Math.floor(hash(seed * 3 + i) * PLANKS.length)];
    c.fillRect(bx, y, bw, h);
      c.fillStyle = 'rgba(16,12,10,0.4)'; // grain
    for (let k = 0; k < 3; k++) c.fillRect(bx + hash(seed + i + k) * bw * 0.4, y + (0.2 + k * 0.27) * h, bw * (0.3 + hash(i + k) * 0.3), 1);
    c.fillStyle = '#14100d';
    c.fillRect(bx, y, 1.6, h);
    c.fillRect(bx + 5, y + h * 0.42, 1.8, 1.8);
    bx += bw;
  }
  c.fillStyle = 'rgba(206,214,160,0.2)';
  c.fillRect(x, y, w, 1.4);
  c.fillStyle = '#120e0b';
  c.fillRect(x, y + h - 1.6, w, 1.8);
}
function hole(c: Ctx, x: number, y: number, r: number, seed: number) {
  const edge = (k: number): [number, number][] => Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * TAU, d = r * k * (0.72 + hash(seed + i) * 0.45); return [x + Math.cos(a) * d * 1.35, y + Math.sin(a) * d]; });
  c.fillStyle = '#6f5a3f';
  poly(c, ...edge(1.13));
  c.save();
  c.fillStyle = '#0a1214';
  poly(c, ...edge(1));
  c.clip();
  glow(c, GOLD, x, y + r * 0.8, r * 1.9, 0.95);
  c.fillStyle = '#2b241c'; // her ribs
  for (let i = -3; i <= 3; i++) c.fillRect(x + i * r * 0.46 - 4, y - r * 1.4, 8, r * 3);
  const roll = rolls(seed); // what she was carrying
  for (let i = 0; i < 150; i++) { const cx = x + (roll() - 0.5) * r * 2.6, k = roll(); c.fillStyle = ['#ffd76a', '#f0a52e', '#fff1b0', '#c97a1e'][i % 4]; c.beginPath(); c.ellipse(cx, y + r * (0.95 - k * 0.6 * (1 - Math.abs(cx - x) / (r * 1.5))), 3.6, 2.1, roll() * 3, 0, TAU); c.fill(); }
  for (const [dx, col] of [[-0.5, '#ff5a78'], [0.2, '#5effc4'], [0.62, '#7db4ff']] as const) { c.fillStyle = col; poly(c, [x + dx * r - 5, y + r * 0.4], [x + dx * r, y + r * 0.32], [x + dx * r + 5, y + r * 0.4], [x + dx * r, y + r * 0.52]); }
  c.restore();
}
function barnacles(c: Ctx, x: number, y: number, rx: number, ry: number, n: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const a = hash(seed + i) * TAU, d = Math.sqrt(hash(seed + i * 3)), r = 1.6 + hash(seed + i * 5) * 3;
    const [bx, by] = [x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry];
    c.fillStyle = i % 4 ? '#b9c7ac' : '#e6dcc0';
    dot(c, bx, by, r);
    c.fillStyle = '#28332f';
    dot(c, bx + r * 0.12, by - r * 0.1, r * 0.42);
  }
}
const wreck = once(() => {
  const [cv, c] = canvas(BOX.w * 2, BOX.h * 2);
  c.scale(2, 2);
  c.translate(-BOX.x, -BOX.y);
  const [hull, yard, nest] = STAGES.find((s) => s.id === 'undertow')!.platforms;
  const [L, R, W] = [hull.x, hull.x + hull.w, hull.w];

  // The spire she lies on, going down into the dark.
  const width = (y: number) => 330 - (y - 200) * 0.32 + 34 * Math.sin(y * 0.04) + 22 * hash(Math.floor(y / 13));
  c.save();
  c.beginPath();
  for (let y = 205; y <= 660; y += 9) c.lineTo(-width(y), y);
  for (let y = 660; y >= 205; y -= 9) c.lineTo(width(y + 40) * 0.94, y);
  c.clip();
  c.scale(0.6, 0.6);
  c.fillStyle = c.createPattern(REEF(), 'repeat')!;
  c.fillRect(-900, 300, 1800, 860);
  c.scale(1 / 0.6, 1 / 0.6);
  c.fillStyle = gradient(c, 205, 660, 'rgba(6,24,32,0.85)', 'rgba(8,40,50,0.25)', 'rgba(5,32,44,0.8)');
  c.fillRect(-520, 200, 1040, 470);
  c.restore();
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = gradient(c, 430, 655, 'rgba(0,0,0,0)', 'rgba(0,0,0,1)');
  c.fillRect(BOX.x, 430, BOX.w, 240);
  c.globalCompositeOperation = 'source-over';
  garden(c, -300, -120, (x) => 262 + (x + 300) * 0.12, 62, 0.55, 5);
  garden(c, 130, 290, (x) => 290 - (x - 130) * 0.16, 58, 0.55, 23);

  // Mast, broken off above the crow's nest, and her rigging.
  c.fillStyle = '#15110e';
  poly(c, [-13, 0], [-9, -318], [-3, -331], [2, -314], [9, -326], [10, -300], [14, 0]);
  const wood = c.createLinearGradient(-11, 0, 12, 0);
  for (const [k, s] of [[0, '#9a8a62'], [0.3, '#6f5c40'], [1, '#2c241b']] as const) wood.addColorStop(k, s);
  c.fillStyle = wood;
  poly(c, [-11, 0], [-7.4, -316], [-3, -327], [1.6, -311], [7, -320], [8, -300], [12, 0]);
  c.fillStyle = '#b59a5e';
  for (const y of [-30, -92, -178, -214]) { c.fillRect(-12, y, 24, 6); c.fillStyle = '#3a2f22'; c.fillRect(-12, y + 5, 24, 2); c.fillStyle = '#b59a5e'; }
  c.strokeStyle = 'rgba(28,30,24,0.9)';
  c.lineWidth = 1.7;
  c.beginPath();
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) { c.moveTo(side * 6, -246 + i * 5); c.lineTo(side * (205 + i * 26), -4); }
    for (let k = 1; k < 13; k++) { const t = k / 13; c.moveTo(side * mix(6, 205, t), mix(-246, -4, t)); c.lineTo(side * mix(6, 283, t), mix(-231, -4, t)); }
  }
  c.stroke();
  // What is left of the sail.
  c.fillStyle = gradient(c, -120, 0, '#c9c4a0', '#7f9a88', '#476f6c');
  c.beginPath();
  c.moveTo(yard.x + 12, -120);
  c.lineTo(yard.x + yard.w - 12, -120);
  for (const [x, y] of [[148, -70], [126, -30], [118, -62], [98, -44], [84, -88], [62, -52], [40, -30], [30, -72], [8, -58], [-18, -96], [-44, -40], [-62, -58], [-78, -22], [-104, -34], [-112, -78], [-136, -52], [-150, -84]]) c.lineTo(x, y);
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = 'rgba(38,66,62,0.5)';
  c.lineWidth = 1.4;
  c.beginPath();
  for (let i = 0; i < 9; i++) { c.moveTo(-150 + i * 37, -122); c.quadraticCurveTo(-140 + i * 36, -70, -154 + i * 38, -10); }
  c.stroke();
  c.fillStyle = 'rgba(150,36,40,0.75)'; // her colors: a crowned wave
  c.beginPath();
  c.arc(-86, -84, 24, 0, TAU);
  c.fill();
  c.fillStyle = '#d9cf9f';
  for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(-86 + i * 13, -76, 8, Math.PI, TAU); c.fill(); poly(c, [-91 + i * 9, -92], [-86 + i * 9, -102], [-81 + i * 9, -92]); }
  c.globalAlpha = 0.5;
  weather(c, -170, -130, 340, 130, 0.8);
  c.globalAlpha = 1;
  c.restore();

  // The rail at the back of the deck, and things left on it.
  c.fillStyle = '#2f271d';
  for (let x = L + 12; x < R - 8; x += 21) {
    if (hash(x) < 0.24 || Math.abs(x) < 34) continue;
    c.fillRect(x - 2.5, -27, 5, 27);
    dot(c, x, -14, 4.4);
  }
  for (const [x0, x1] of [[L + 6, -250], [-190, -44], [60, 214], [262, R - 6]]) { c.fillStyle = '#1b1611'; c.fillRect(x0, -32, x1 - x0, 7.5); c.fillStyle = '#7d6a49'; c.fillRect(x0, -32, x1 - x0, 2.4); }
  c.strokeStyle = '#17120e'; // the wheel
  c.lineWidth = 8.4;
  const wheel = () => { c.beginPath(); c.arc(338, -40, 21, 0, TAU); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; c.moveTo(338, -40); c.lineTo(338 + Math.cos(a) * 31, -40 + Math.sin(a) * 31); } c.stroke(); };
  wheel();
  c.strokeStyle = '#9c7a45';
  c.lineWidth = 4.4;
  wheel();
  c.fillStyle = '#d6b35c';
  dot(c, 338, -40, 6);
  c.fillStyle = '#231b14';
  poly(c, [326, 0], [333, -26], [343, -26], [350, 0]);
  c.save(); // a chest
  c.translate(-300, 0);
  glow(c, GOLD, 0, -22, 62, 0.8);
  c.fillStyle = '#1a120c';
  c.fillRect(-27, -23, 54, 23);
  c.fillStyle = '#74492a';
  c.fillRect(-25, -21, 50, 21);
  c.fillStyle = '#ffd76a';
  for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(-22 + (i % 13) * 3.7, -22 - Math.sin(((i % 13) / 12) * Math.PI) * 7 * hash(i), 3.4, 2, hash(i) * 3, 0, TAU); c.fill(); }
  c.fillStyle = '#5e3a22';
  c.beginPath();
  c.moveTo(-26, -23); c.lineTo(-33, -46); c.quadraticCurveTo(-4, -60, 24, -48); c.lineTo(26, -25); c.lineTo(20, -40); c.quadraticCurveTo(-2, -48, -24, -40);
  c.fill();
  c.fillStyle = '#c99b45';
  for (const x of [-18, 12]) c.fillRect(x, -21, 5, 21);
  c.fillRect(-4, -20, 8, 9);
  c.restore();
  for (const [x, r] of [[-222, 0], [226, 1]]) { // barrels
    c.fillStyle = '#16110c';
    c.beginPath(); c.roundRect(x - 15, -37, 30, 37, 6); c.fill();
    c.fillStyle = r ? '#6b4a2c' : '#5d4730';
    c.beginPath(); c.roundRect(x - 13, -35, 26, 35, 5); c.fill();
    c.fillStyle = '#8f9a86';
    for (const y of [-31, -9]) c.fillRect(x - 14.5, y, 29, 4);
    c.fillStyle = 'rgba(255,240,190,0.25)';
    c.fillRect(x - 9, -34, 4, 33);
  }

  // The hull.
  c.fillStyle = '#0d0b09';
  c.beginPath();
  c.roundRect(L - 2, -1, W + 4, hull.h + 4, [3, 3, 34, 46]);
  c.fill();
  c.save();
  c.beginPath();
  c.roundRect(L, 0, W, hull.h, [2, 2, 32, 44]);
  c.clip();
  for (let row = 0; row < 11; row++) boards(c, L, 14 + row * 20, W, 20, 31 + row * 7);
  c.fillStyle = gradient(c, 0, hull.h, 'rgba(120,190,150,0.06)', 'rgba(10,46,52,0.22)', 'rgba(3,18,24,0.8)');
  c.fillRect(L, 0, W, hull.h);
  // A painted band with carved scrolls.
  c.fillStyle = '#7c2a28';
  c.fillRect(L, 30, W, 21);
  c.fillStyle = '#c99b45';
  c.fillRect(L, 28, W, 3); c.fillRect(L, 50, W, 3);
  c.strokeStyle = '#d8b25c';
  c.lineWidth = 2;
  c.beginPath();
  for (let x = L + 16; x < R; x += 38) { c.moveTo(x - 13, 45); c.bezierCurveTo(x - 6, 30, x + 8, 32, x + 6, 41); c.arc(x + 2, 41, 4, 0, Math.PI * 1.4); }
  c.stroke();
  // Gun ports: some shut, some with the gun still run out.
  [-376, -262, -92, 92, 176].forEach((x, i) => {
    c.fillStyle = '#c99b45';
    c.fillRect(x - 21, 74, 42, 36);
    c.fillStyle = '#0a0d0d';
    c.fillRect(x - 18, 77, 36, 30);
    c.fillStyle = '#6a2a26';
    c.save();
    c.translate(x, 74);
    c.transform(1, 0, 0.12, 1, 0, 0);
    c.fillRect(-20, -17, 40, 17);
    c.fillStyle = '#c99b45';
    c.fillRect(-20, -4, 40, 2);
    c.restore();
    if (i === 2) return;
    glow(c, AMBER, x, 92, 30, 0.5);
    c.fillStyle = '#0c1112';
    dot(c, x, 93, 13);
    c.fillStyle = '#5a6f68';
    dot(c, x, 93, 11);
    c.fillStyle = '#29393a';
    dot(c, x + 1, 94, 8.4);
    c.fillStyle = '#060a0b';
    dot(c, x, 93, 5.6);
  });
  hole(c, 12, 152, 47, 5);
  hole(c, -318, 168, 30, 12);
  // The captain's windows.
  c.fillStyle = '#1a120c';
  c.fillRect(246, 62, 172, 108);
  c.fillStyle = '#b98f45';
  c.fillRect(249, 65, 166, 102);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) {
    const [x, y] = [256 + i * 40, 72 + k * 46];
    c.fillStyle = '#1a120c';
    c.beginPath(); c.roundRect(x, y, 34, 41, k ? 2 : [15, 15, 2, 2]); c.fill();
    c.fillStyle = gradient(c, y, y + 41, '#ffe9a8', '#f0a040', '#9c4a1c');
    c.beginPath(); c.roundRect(x + 2.5, y + 2.5, 29, 36, k ? 1 : [12, 12, 1, 1]); c.fill();
    c.fillStyle = '#3a2413';
    c.fillRect(x + 15.6, y, 2.8, 41);
    c.fillRect(x, y + 19, 34, 2.4);
    if (hash(i * 3 + k) < 0.3) { c.fillStyle = '#0b1a1c'; poly(c, [x + 4, y + 22], [x + 15, y + 23], [x + 12, y + 37], [x + 5, y + 37]); }
  }
  glow(c, AMBER, 332, 116, 170, 0.34);
  c.globalAlpha = 0.45;
  weather(c, L, 0, W, hull.h, 0.9);
  c.globalAlpha = 1;
  c.fillStyle = 'rgba(74,120,62,0.55)'; // weed hanging from every ledge
  for (let i = 0; i < 90; i++) { const x = L + hash(i) * W, y = [14, 53, 110, 0][i % 4]; c.fillRect(x, y, 1.6 + hash(i + 3) * 2, 5 + hash(i + 5) * 24); }
  c.restore();
  for (const [x, y, rx, ry, n] of [[L + 26, 190, 44, 30, 60], [-170, 205, 66, 18, 54], [R - 40, 196, 48, 26, 58], [150, 214, 60, 12, 40], [-430, 74, 12, 40, 26]]) barnacles(c, x, y, rx, ry, n, n);
  c.save(); // coral has taken both ends
  garden(c, L + 8, L + 88, () => 232, 40, 0.8, 71);
  garden(c, R - 96, R - 10, () => 230, 42, 0.8, 64);
  c.restore();
  // The deck's edge: the line everyone stands on.
  c.fillStyle = '#0d0b09';
  c.fillRect(L - 5, -1.5, W + 10, 15);
  boards(c, L - 4, 0, W + 8, 12, 3);
  c.fillStyle = '#efe2ae';
  c.fillRect(L - 4, -1, W + 8, 2.6);

  // The yard, then the crow's nest.
  c.fillStyle = '#0d0b09';
  c.beginPath(); c.roundRect(yard.x - 2, yard.y - 1.5, yard.w + 4, yard.h + 3, 7); c.fill();
  c.fillStyle = gradient(c, yard.y, yard.y + yard.h, '#a98f5f', '#4a3a27');
  c.beginPath(); c.roundRect(yard.x, yard.y, yard.w, yard.h, 6); c.fill();
  c.fillStyle = '#d9cf9f';
  for (let x = yard.x + 14; x < yard.x + yard.w; x += 27) c.fillRect(x, yard.y - 1, 4, yard.h + 3);
  c.fillStyle = '#efe2ae';
  c.fillRect(yard.x + 3, yard.y - 1, yard.w - 6, 2.4);
  c.fillStyle = '#17120e';
  poly(c, [nest.x - 2, nest.y - 1], [nest.x + nest.w + 2, nest.y - 1], [nest.x + nest.w - 13, nest.y + 34], [nest.x + 13, nest.y + 34]);
  for (let i = 0; i < 9; i++) { c.fillStyle = PLANKS[i % PLANKS.length]; const x = nest.x + (i * nest.w) / 9, k = (q: number) => q * 0.78; poly(c, [x, nest.y], [x + nest.w / 9 - 1.4, nest.y], [k(x + nest.w / 9 - 1.4), nest.y + 32], [k(x), nest.y + 32]); }
  c.fillStyle = '#c99b45';
  c.fillRect(nest.x + 5, nest.y + 14, nest.w - 10, 3.4);
  c.fillStyle = '#0d0b09';
  c.fillRect(nest.x - 3, nest.y - 1.5, nest.w + 6, 9);
  c.fillStyle = '#8a7048';
  c.fillRect(nest.x - 1.5, nest.y, nest.w + 3, 6);
  c.fillStyle = '#efe2ae';
  c.fillRect(nest.x - 1.5, nest.y - 1, nest.w + 3, 2.4);
  return rimmed(cv, 5);
});

export function drawWreck(c: Ctx, _frame: number, t: number, low: boolean) {
  c.drawImage(wreck(), BOX.x, BOX.y, BOX.w, BOX.h);
  if (low) return;
  const { x: L, w: W, h: H } = STAGES.find((s) => s.id === 'undertow')!.platforms[0];
  // Light from the waves runs over the planks.
  c.globalCompositeOperation = 'lighter';
  const slide = (t * 0.5) % 512;
  for (const [k, a] of [[slide, 0.1], [512 - ((t * 0.31) % 512), 0.08]]) {
    c.globalAlpha = a;
    for (let x = -k; x < W; x += 512) {
      const from = Math.max(0, x), to = Math.min(W, x + 512);
      if (to > from) c.drawImage(caustics(), from - x, 60, to - from, H, L + from, 0, to - from, H - 34);
    }
  }
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  // Lanterns nobody put out.
  for (const [x, y, r] of [[-376, 92, 34], [-262, 92, 34], [92, 92, 34], [176, 92, 34], [332, 110, 150], [12, 172, 82], [-318, 180, 52]]) glow(c, GOLD, x, y, r, 0.22 + 0.13 * Math.sin(t * 0.045 + x) + 0.07 * Math.sin(t * 0.17 + x));
  bubbles(c, 24, 126, -330, 8, t, 5);
  bubbles(c, -330, 146, -260, 5, t + 50, 4);
  for (const [x, h] of [[-408, 74], [-352, 52], [384, 66], [300, 46]]) kelp(c, 0, x, 232, h * 1.5, t);
  // A few who moved in.
  for (let i = 0; i < 5; i++) {
    const a = t * 0.008 + i * 1.3, x = 12 + Math.cos(a) * (70 + i * 34), y = 140 + Math.sin(a * 1.7 + i) * 42;
    c.save();
    c.translate(x, y);
    c.scale(Math.sin(a) > 0 ? -0.34 : 0.34, 0.34);
    c.rotate(Math.sin(t * 0.3 + i) * 0.14);
    c.drawImage(FISH[i % 3](), -32, -18);
    c.restore();
  }
}

/** Specks and bubbles between the fighters and the screen. */
export function drawFrontWater(c: Ctx, W: number, H: number, u: number, t: number) {
  c.setTransform(u, 0, 0, u, W / 2, 0);
  const [hw, h] = [W / u / 2, H / u];
  for (let i = 0; i < 9; i++) {
    const k = (t * 0.0026 * (0.7 + hash(i) * 0.7) + hash(i + 4)) % 1, r = 3 + hash(i + 7) * 7;
    c.globalAlpha = 0.5;
    c.drawImage(BUBBLE(), (hash(i + 2 + Math.floor(t * 0.0026)) * 2 - 1) * hw + Math.sin(k * 17 + i) * 10 - r, h * (1.05 - k * 1.1) - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
  c.fillStyle = 'rgba(224,255,244,0.4)';
  for (let i = 0; i < 26; i++) { const r = 1.4 + hash(i + 6) * 2.2; c.fillRect(((hash(i) * 2 * hw + t * 0.5) % (2 * hw)) - hw, (hash(i + 3) * h + t * (0.3 + hash(i + 8) * 0.5)) % h, r, r); }
  c.setTransform(1, 0, 0, 1, 0, 0);
}
