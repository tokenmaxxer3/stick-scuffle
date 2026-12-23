// What the powers look like: fire, stone and gravity, wind and shadows, lightning.
// Everything here is drawn from the fighter's move and frame, so a rollback corrects it by itself.
// What stays behind after a move (craters, rubble, bolts) is in effects.ts.
import type { Body } from '../sim/types';
import { solvePose } from './figure';
import { outline } from './flesh';
import { glow } from './downpour';
import { eyes, INK } from './jun';
import { FIRE as BLAZE, HEAT, PALE, surge } from './shinji';
import type { Pose } from './poses';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** Each fighter's element: outside, middle and core. */
export const ELEMENT: Record<string, [string, string, string]> = {
  ace: ['#ff4a1c', '#ffa21f', '#fff3b0'],
  brick: ['#8a5a3c', '#c98f5c', '#ffe0a8'],
  zip: ['#3a2a7a', '#35d6b4', '#e6fff7'],
  volt: ['#2f7bff', '#6df0ff', '#ffffff'],
  comet: ['#ff3fa4', '#ffd35c', '#ffffff'],
  twine: ['#0f8a54', '#5effa0', '#f2fff8'],
  kj: ['#c3142a', '#ff5f7e', '#ffffff'],
  jun: ['#8e1020', '#ffb52e', '#fff6dc'],
  shinji: ['#0d6c98', '#ffbf1f', '#f4feff'],
};
export const GRAVITY = ['#6a2bd9', '#b46bff', '#f3e2ff'] as const;

/** 0..1, always the same for the same seed, so shapes don't change while the game stands still. */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;

// ---------- building blocks ----------

const FLAME = { r: 56, long: 2.2, frames: 12 };
const flames = new Map<readonly string[], HTMLCanvasElement>();
/** Every shape a flame goes through, side by side. Dozens burn at once, and drawing the curves each time was too slow. */
function flameSheet(colors: readonly string[]) {
  let sheet = flames.get(colors);
  if (sheet) return sheet;
  sheet = document.createElement('canvas');
  const { r, long, frames } = FLAME;
  sheet.width = r * 4 * frames;
  sheet.height = r * 2.4;
  const c = sheet.getContext('2d')!;
  for (let f = 0; f < frames; f++) {
    const a = (f / frames) * TAU;
    c.setTransform(1, 0, 0, 1, f * r * 4 + r + 2, r * 1.2);
    colors.forEach((color, i) => {
      const k = [1, 0.72, 0.42][i] * r;
      const tip = k * (long + 0.45 * Math.sin(a + i * 2));
      const sway = Math.sin(a + 1 + i) * k * 0.45;
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, k);
      c.quadraticCurveTo(tip * 0.55, k * 0.95 + sway, tip, sway);
      c.quadraticCurveTo(tip * 0.55, -k * 0.95 + sway, 0, -k);
      c.arc(0, 0, k, -Math.PI / 2, Math.PI / 2, true);
      c.fill();
    });
  }
  flames.set(colors, sheet);
  return sheet;
}
/** A flame of radius `r` licking toward `ang` (screen radians). */
export function flame(ctx: Ctx, x: number, y: number, r: number, ang: number, time: number, colors: readonly string[] = ELEMENT.ace, long = 2.2) {
  if (r <= 0) return;
  const sheet = flameSheet(colors), R = FLAME.r, k = r / R;
  const left = (((Math.floor(((time * 0.9 + x * 0.1 + y * 0.07) / TAU) * FLAME.frames) % FLAME.frames) + FLAME.frames) % FLAME.frames) * R * 4;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  // The round end stays round; only the tongue is stretched.
  ctx.drawImage(sheet, left, 0, R + 2, R * 2.4, -(R + 2) * k, -R * 1.2 * k, (R + 2) * k, R * 2.4 * k);
  ctx.drawImage(sheet, left + R + 2, 0, R * 3 - 2, R * 2.4, 0, -R * 1.2 * k, (R * 3 - 2) * k * (long / FLAME.long), R * 2.4 * k);
  ctx.restore();
}

/** A jagged bolt that jumps to a new shape every few frames. */
export function bolt(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, width: number, seed: number, colors: readonly string[] = ELEMENT.volt) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const n = Math.max(3, Math.round(len / 20));
  const [nx, ny] = [-(y1 - y0) / len, (x1 - x0) / len];
  // Filled from one side back along the other: stroking something this long and jagged is many times slower.
  const offs = Array.from({ length: n + 1 }, (_, i) => (i % n ? (hash(seed + i * 3.3) - 0.5) * Math.min(34, 8 + len * 0.13) : 0));
  const to = (i: number, w: number) => ctx.lineTo(x0 + ((x1 - x0) * i) / n + nx * (offs[i] + w), y0 + ((y1 - y0) * i) / n + ny * (offs[i] + w));
  const was = ctx.fillStyle;
  colors.forEach((c, k) => {
    const w = width * [0.62, 0.37, 0.17][k];
    ctx.fillStyle = c;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) to(i, w);
    for (let i = n; i >= 0; i--) to(i, -w);
    ctx.fill();
  });
  ctx.fillStyle = was;
}

/** A star with four long points. */
export function twinkle(ctx: Ctx, x: number, y: number, r: number, rot: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  const thin = r > 14 ? 0.07 : 0.17; // a large one is a glint on steel, long one way and hard; only a small one is a star
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU, l = r > 14 ? (i % 2 ? r * 0.62 : r * 1.2) : r;
    ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l);
    ctx.lineTo(Math.cos(a + TAU / 8) * r * thin, Math.sin(a + TAU / 8) * r * thin);
  }
  ctx.fill();
  ctx.restore();
}
/** A glowing thread that sags by `sag` in the middle. */
export function thread(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, sag = 0, w = 1.6, colors: readonly string[] = ELEMENT.twine) {
  ctx.save();
  const clear = ctx.globalAlpha;
  const len = Math.hypot(x1 - x0, y1 - y0) || 1, [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2 + sag * 2];
  for (const [i, k, a] of [[0, 3.4, 0.4], [1, 1.7, 0.85], [2, 0.7, 1]]) { // filled, like the bolt
    const nx = (-(y1 - y0) / len) * w * k * 0.5, ny = ((x1 - x0) / len) * w * k * 0.5;
    ctx.fillStyle = colors[i];
    ctx.globalAlpha = clear * a;
    ctx.beginPath();
    ctx.moveTo(x0 + nx, y0 + ny);
    ctx.quadraticCurveTo(mx + nx, my + ny, x1 + nx, y1 + ny);
    ctx.lineTo(x1 - nx, y1 - ny);
    ctx.quadraticCurveTo(mx - nx, my - ny, x0 - nx, y0 - ny);
    ctx.fill();
  }
  ctx.restore();
}
let webSheet: HTMLCanvasElement | null = null;
/** Twine's web, `r` across from the middle to its anchors. */
export function web(ctx: Ctx, x: number, y: number, r: number, rot: number) {
  if (!webSheet) {
    webSheet = document.createElement('canvas');
    webSheet.width = webSheet.height = 256;
    const c = webSheet.getContext('2d')!;
    c.translate(128, 128);
    shine(c, 0, 0, 126, ELEMENT.twine[1], 0.35);
    const at = (i: number, d: number): [number, number] => { const a = (i / 9) * TAU + hash(i) * 0.24, k = d * (0.88 + 0.12 * hash(i + 20)); return [Math.cos(a) * k, Math.sin(a) * k]; };
    c.beginPath();
    for (let i = 0; i < 9; i++) { c.moveTo(0, 0); c.lineTo(...at(i, 122)); }
    for (const d of [22, 42, 63, 85, 107]) for (let i = 0; i < 9; i++) {
      const [p, q] = [at(i, d), at((i + 1) % 9, d)];
      c.moveTo(...p);
      c.quadraticCurveTo((p[0] + q[0]) * 0.4, (p[1] + q[1]) * 0.4, ...q);
    }
    for (const [i, w] of [[0, 9], [1, 4.5], [2, 1.8]]) { c.strokeStyle = ELEMENT.twine[i]; c.globalAlpha = i ? 0.95 : 0.4; c.lineWidth = w; c.stroke(); }
    c.fillStyle = '#ffffff'; // dew
    c.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const [px, py] = at(i, [63, 107, 85][i % 3]); c.fillRect(px - 3, py - 3, 6, 6); }
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.drawImage(webSheet, -r, -r, r * 2, r * 2);
  ctx.restore();
}

/** A chunk of stone. */
export function rock(ctx: Ctx, x: number, y: number, r: number, rot: number, seed: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const at = (i: number, k: number): [number, number] => {
    const a = (i / 7) * TAU;
    const d = r * k * (0.8 + 0.35 * hash(seed + i));
    return [Math.cos(a) * d, Math.sin(a) * d];
  };
  ctx.lineJoin = 'round';
  ctx.fillStyle = ELEMENT.brick[0];
  ctx.strokeStyle = '#3d2620';
  ctx.lineWidth = Math.max(1.5, r * 0.16);
  ctx.beginPath();
  for (let i = 0; i < 7; i++) ctx.lineTo(...at(i, 1));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ELEMENT.brick[1]; // the lit side
  ctx.beginPath();
  for (const i of [3, 4, 5, 6]) ctx.lineTo(...at(i, 0.82));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A stone spike standing on (x, y), `h` tall. */
export function spike(ctx: Ctx, x: number, y: number, w: number, h: number, lean: number, seed: number) {
  if (h < 2) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#3d2620';
  ctx.lineWidth = 3;
  const tip = lean * h * 0.35;
  const side = (hash(seed) - 0.5) * w * 0.4;
  ctx.fillStyle = ELEMENT.brick[0];
  ctx.beginPath();
  ctx.moveTo(-w / 2, 3);
  ctx.lineTo(-w * 0.36 + tip * 0.4, -h * 0.55);
  ctx.lineTo(tip, -h);
  ctx.lineTo(w * 0.34 + tip * 0.5, -h * 0.5);
  ctx.lineTo(w / 2, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ELEMENT.brick[1];
  ctx.beginPath();
  ctx.moveTo(-w * 0.4, 1);
  ctx.lineTo(-w * 0.3 + tip * 0.4, -h * 0.53);
  ctx.lineTo(tip, -h + 4);
  ctx.lineTo(side + tip * 0.3, -h * 0.4);
  ctx.lineTo(side * 0.6, 1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A figure in one flat color: shadows and afterimages. */
const shapes = new WeakMap<Pose, Map<Body, Path2D[]>>();
/** `pose` as one flat shape. The same pose is only worked out once. */
export function silhouette(ctx: Ctx, b: Body, pose: Pose, x: number, y: number, facing: number, color: string, alpha: number, grounded = true) {
  let known = shapes.get(pose);
  if (!known) shapes.set(pose, (known = new Map()));
  let both = known.get(b);
  if (!both) known.set(b, (both = []));
  const shape = (both[+grounded] ??= outline(solvePose(pose, b, grounded).map(([px, py]) => ({ x: px, y: -py })), b, 1));
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.fillStyle = color;
  ctx.fill(shape);
  ctx.restore();
}

/** One of Jun's clones in the dark: a black shape with his eyes. */
export function lurker(ctx: Ctx, b: Body, pose: Pose, x: number, y: number, facing: number, alpha = 1) {
  silhouette(ctx, b, pose, x, y, facing, INK, alpha);
  const [hx, hy] = solvePose(pose, b, true)[0];
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x + hx * facing, y - hy);
  eyes(ctx, b.headR, facing, 'angry');
  ctx.restore();
}

/** A crescent, as if a blade had passed: centered on (x, y), swept from a0 to a1, `t` 0 to 1. */
export function slash(ctx: Ctx, x: number, y: number, r: number, a0: number, a1: number, t: number, colors: readonly string[]) {
  const from = a0 + (a1 - a0) * easeOut(t * 1.4 - 0.4);
  const to = a0 + (a1 - a0) * easeOut(t * 2.2);
  ctx.save();
  colors.forEach((c, i) => {
    const w = r * [0.42, 0.28, 0.13][i] * (1 - t * 0.7);
    ctx.fillStyle = c;
    ctx.beginPath();
    for (let k = 0; k <= 12; k++) {
      const a = from + ((to - from) * k) / 12;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    for (let k = 12; k >= 0; k--) {
      const a = from + ((to - from) * k) / 12;
      const d = r - w * Math.sin((k / 12) * Math.PI);
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.fill();
  });
  ctx.restore();
}

export function shine(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, `${color}00`);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** The element around a fist or foot that is striking. */
export function aura(ctx: Ctx, char: string, move: string, x: number, y: number, vx: number, vy: number, time: number) {
  const away = Math.hypot(vx, vy) > 2 ? Math.atan2(-vy, -vx) : -Math.PI / 2;
  switch (char) {
    case 'ace':
      flame(ctx, x, y, 11, away, time);
      break;
    case 'brick':
      if (move === 'm4' || move.startsWith('m2')) shine(ctx, x, y, 26, GRAVITY[1], 0.9); // he moves these without touching them
      else rock(ctx, x, y, 12.5, Math.atan2(vy, vx), 4);
      break;
    case 'zip':
      ctx.save();
      ctx.strokeStyle = ELEMENT.zip[1];
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.lineWidth = 3.5 - i;
        ctx.beginPath();
        ctx.arc(x, y, 7 + i * 5, time * 0.8 + i * 2, time * 0.8 + i * 2 + 2.4);
        ctx.stroke();
      }
      ctx.restore();
      break;
    case 'volt':
      shine(ctx, x, y, 20, ELEMENT.volt[1], 0.7);
      for (let i = 0; i < 3; i++) {
        const a = hash(Math.floor(time / 2) + i * 9) * TAU;
        bolt(ctx, x, y, x + Math.cos(a) * 24, y + Math.sin(a) * 24, 4, Math.floor(time / 2) * 7 + i);
      }
      break;
    case 'comet':
      shine(ctx, x, y, 24, ELEMENT.comet[0], 0.9);
      flame(ctx, x, y, 8, away, time, ELEMENT.comet, 3.4);
      twinkle(ctx, x, y, 17 + 3 * Math.sin(time * 0.9), time * 0.12, ELEMENT.comet[2]);
      break;
    case 'twine':
      shine(ctx, x, y, 18, ELEMENT.twine[1], 0.8);
      for (let i = 0; i < 4; i++) {
        const a = away + (i - 1.5) * 0.42 + Math.sin(time * 0.3 + i) * 0.12;
        thread(ctx, x, y, x + Math.cos(a) * 34, y + Math.sin(a) * 34, 6 * Math.sin(time * 0.4 + i), 1);
      }
      break;
    case 'kj': // the limb smears, like ink dragged across the page
      shine(ctx, x, y, 26, ELEMENT.kj[1], 0.85);
      smear(ctx, x, y, away, 46, 15, Math.floor(time / 2));
      break;
    case 'shinji': { // the light in his fist, and what crawls around it
      const s = Math.floor(time / 2);
      glow(ctx, HEAT, x, y, 40, 1);
      ctx.save();
      ctx.translate(x, y); ctx.rotate(away);
      for (const [color, w, l] of [['#a84a00', 13, 58], [BLAZE, 9.5, 46], [PALE, 5.5, 30]] as const) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, w, Math.PI / 2, -Math.PI / 2); ctx.lineTo(l * (0.8 + 0.4 * hash(s + w)), (hash(s + l) - 0.5) * 8); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      for (let i = 0; i < 3; i++) { const a = hash(s * 3 + i) * TAU; surge(ctx, x + Math.cos(a) * 6, y + Math.sin(a) * 6, x + Math.cos(a + 0.9) * 27, y + Math.sin(a + 0.9) * 27, s + i * 5, 4.5); }
      break;
    }
    case 'jun': { // white hot, with the air torn open behind it
      shine(ctx, x, y, 21, ELEMENT.jun[1], 0.85);
      const s = Math.floor(time / 2);
      ctx.save();
      ctx.translate(x, y); ctx.rotate(away);
      for (let i = 0; i < 5; i++) { const off = (i - 2) * 4.6, l = 24 + 30 * hash(s + i); ctx.fillStyle = i % 2 ? ELEMENT.jun[1] : '#ffffff'; ctx.beginPath(); ctx.moveTo(0, off - 1.5); ctx.lineTo(l, off * 0.7); ctx.lineTo(0, off + 1.5); ctx.fill(); }
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, TAU); ctx.fill();
      ctx.restore();
      break;
    }
  }
}
/** Streaks of red, black and white dragged from (x, y) along `ang`. */
export function smear(ctx: Ctx, x: number, y: number, ang: number, len: number, wide: number, seed: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  for (let i = 0; i < 9; i++) {
    const off = ((i + 0.5) / 9 - 0.5) * wide * 1.7, l = len * (0.45 + 0.75 * hash(seed * 3 + i)) * (1 - Math.abs(off / wide) * 0.6), h = wide * (0.12 + 0.12 * hash(seed + i * 5));
    ctx.fillStyle = ['#12060a', ELEMENT.kj[0], '#ffffff', ELEMENT.kj[0], '#12060a'][i % 5];
    ctx.beginPath();
    ctx.moveTo(4, off - h); ctx.lineTo(l, off * 0.7); ctx.lineTo(4, off + h);
    ctx.fill();
  }
  ctx.restore();
}

/** The pose everybody rushes in. */
export const DASH: Pose = [58, -118, 8, 96, 0, -62, 14, 66, 30];
