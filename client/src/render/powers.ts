// What the powers look like: fire, stone and gravity, wind and shadows, lightning.
// Everything here is drawn from the fighter's move and frame, so a rollback corrects it by itself.
// What stays behind after a move (craters, rubble, bolts) is in effects.ts.
import { ST, STRUNG } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import { heldBy } from '../sim/sim';
import { strung } from '../sim/combat';
import type { Body, Fighter, GameState, MoveDef } from '../sim/types';
import { BONES, solvePose } from './figure';
import type { Pose } from './poses';
import { flare, FIST_SPRITE, SPEED } from './kj';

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
};
export const GRAVITY = ['#6a2bd9', '#b46bff', '#f3e2ff'] as const;

/** 0..1, always the same for the same seed, so shapes don't change while the game stands still. */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;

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
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + TAU / 8) * r * 0.2, Math.sin(a + TAU / 8) * r * 0.2);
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
    glow(c, 0, 0, 126, ELEMENT.twine[1], 0.35);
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
export function silhouette(ctx: Ctx, b: Body, pose: Pose, x: number, y: number, facing: number, color: string, alpha: number, grounded = true) {
  const p = solvePose(pose, b, grounded);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(facing, -1);
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = b.line + 2;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const [i, j] of BONES) {
    ctx.moveTo(...p[i]);
    ctx.lineTo(...p[j]);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p[0][0], p[0][1], b.headR + 1, 0, TAU);
  ctx.fill();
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

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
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
      if (move === 'm4' || move.startsWith('m2')) glow(ctx, x, y, 26, GRAVITY[1], 0.9); // he moves these without touching them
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
      glow(ctx, x, y, 20, ELEMENT.volt[1], 0.7);
      for (let i = 0; i < 3; i++) {
        const a = hash(Math.floor(time / 2) + i * 9) * TAU;
        bolt(ctx, x, y, x + Math.cos(a) * 24, y + Math.sin(a) * 24, 4, Math.floor(time / 2) * 7 + i);
      }
      break;
    case 'comet':
      glow(ctx, x, y, 24, ELEMENT.comet[0], 0.9);
      flame(ctx, x, y, 8, away, time, ELEMENT.comet, 3.4);
      twinkle(ctx, x, y, 17 + 3 * Math.sin(time * 0.9), time * 0.12, ELEMENT.comet[2]);
      break;
    case 'twine':
      glow(ctx, x, y, 18, ELEMENT.twine[1], 0.8);
      for (let i = 0; i < 4; i++) {
        const a = away + (i - 1.5) * 0.42 + Math.sin(time * 0.3 + i) * 0.12;
        thread(ctx, x, y, x + Math.cos(a) * 34, y + Math.sin(a) * 34, 6 * Math.sin(time * 0.4 + i), 1);
      }
      break;
    case 'kj': // the limb smears, like ink dragged across the page
      glow(ctx, x, y, 26, ELEMENT.kj[1], 0.85);
      smear(ctx, x, y, away, 46, 15, Math.floor(time / 2));
      break;
  }
}
/** Streaks of red, black and white dragged from (x, y) along `ang`. */
function smear(ctx: Ctx, x: number, y: number, ang: number, len: number, wide: number, seed: number) {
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

// ---------- powers ----------

interface Cast {
  f: Fighter;
  mv: MoveDef;
  fr: number; // move frame
  on: number; // frames since it can hit; negative while winding up
  wind: number; // 0..1 through the windup
  fade: number; // 1 until it stops hitting, then down to 0
  held: Fighter | null;
  time: number;
}
/** Drawn at the fighter's feet with +x the way he faces, behind him and in front of him. */
type Power = { back?: (c: Ctx, p: Cast) => void; front?: (c: Ctx, p: Cast) => void };

const wings: Power['back'] = (ctx, { on, fade, time, wind }) => {
  const open = on < 0 ? wind * 0.4 : fade;
  const flap = Math.sin(time * 0.75) * 0.45;
  for (const side of [-1, 1]) {
    for (let i = 4; i >= 0; i--) {
      const a = -Math.PI / 2 + side * (0.55 + i * 0.36 + flap * (0.5 + i * 0.16));
      flame(ctx, side * 5 + Math.cos(a) * 10, -48 + Math.sin(a) * 10, (13 - i * 1.3) * open, a, time + i * 5, ELEMENT.ace, 4.6 - i * 0.35);
    }
  }
};

/** The two of them wrapped in fire on the way down. */
const comet: Power['back'] = (ctx, { f, fr, time }) => {
  const heat = clamp01((fr - 8) / 8);
  if (!heat || fr > 27) return;
  const up = f.vy < 0 ? 1 : -1;
  glow(ctx, 14, -34, 92 * heat, ELEMENT.ace[1], 0.7);
  for (let i = 0; i < 5; i++) flame(ctx, 14 + (i - 2) * 13, -34 - up * 14, (24 - Math.abs(i - 2) * 5) * heat, (up * Math.PI) / 2, time + i * 7, ELEMENT.ace, 3.4);
};

const fireRing = (front: boolean): Power['back'] => (ctx, { on, fade, wind, time }) => {
  const r = on < 0 ? 16 + wind * 14 : 40;
  const size = on < 0 ? 4 + wind * 4 : 12 * fade;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + time * 0.34;
    if (Math.sin(a) > 0 !== front) continue;
    flame(ctx, Math.cos(a) * r, -34 + Math.sin(a) * r * 0.42, size, -Math.PI / 2 - Math.cos(a + 0.6) * 0.5, time + i * 3, ELEMENT.ace, 2.8);
  }
};

const sunCannon: Power['front'] = (ctx, { on, fade, wind, mv, time }) => {
  if (on < 0) {
    // Gathering the heat at his hip.
    const r = 5 + wind * 13 + Math.sin(time) * 1.5;
    glow(ctx, -14, -34, r * 3.2, ELEMENT.ace[1], 0.8);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + time * 0.2;
      const d = r + 26 * (1 - ((time * 0.07 + i / 6) % 1));
      flame(ctx, -14 + Math.cos(a) * d, -34 + Math.sin(a) * d, 4, a, time + i, ELEMENT.ace, 2.4);
    }
    ELEMENT.ace.forEach((c, i) => disc(ctx, -14, -34, r * [1, 0.75, 0.45][i], c));
    return;
  }
  const len = 168 * easeOut((on + 1) / 3);
  const w = (on < mv.active ? 25 + Math.sin(time * 1.7) * 2.5 : 25 * fade * fade);
  if (w < 1) return;
  glow(ctx, 34, -38, 70 * fade, ELEMENT.ace[1], 0.8);
  ELEMENT.ace.forEach((c, i) => {
    const h = w * [1, 0.7, 0.36][i];
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(24, -38);
    ctx.quadraticCurveTo(30, -38 - h, 52, -38 - h);
    for (let k = 1; k <= 8; k++) ctx.lineTo(52 + ((len - 44) * k) / 8, -38 - h * (0.9 + 0.22 * Math.sin(k * 1.9 - time * 1.3 + i)));
    ctx.arc(8 + len, -38, h, -Math.PI / 2, Math.PI / 2);
    for (let k = 8; k >= 1; k--) ctx.lineTo(52 + ((len - 44) * k) / 8, -38 + h * (0.9 + 0.22 * Math.sin(k * 2.3 - time * 1.3 + i)));
    ctx.lineTo(52, -38 + h);
    ctx.quadraticCurveTo(30, -38 + h, 24, -38);
    ctx.fill();
  });
  for (let i = 0; i < 5; i++) {
    const a = ((i - 2) / 2) * 1.1;
    flame(ctx, 10 + len + Math.cos(a) * w * 0.6, -38 + Math.sin(a) * w, w * 0.42, a, time + i * 4, ELEMENT.ace, 2.6);
  }
};

function disc(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
  ctx.fill();
}

/** Rings that close in on whoever is in the grip. */
function gravityWell(ctx: Ctx, x: number, y: number, r: number, time: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  glow(ctx, x, y, r * 1.5, GRAVITY[1], 0.75);
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.045 + i / 3) % 1;
    ctx.strokeStyle = GRAVITY[i % 3];
    ctx.lineWidth = 2 + t * 3;
    ctx.beginPath();
    ctx.ellipse(x, y, r * (1.35 - t), r * (1.35 - t) * 0.55, time * 0.05 + i, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + time * 0.11;
    rock(ctx, x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 0.7, 4 + (i % 3) * 1.5, time * 0.1 + i, i);
  }
  ctx.restore();
}

const gripReach: Power['front'] = (ctx, { on, wind, fade, time }) => {
  // The pull travels out from his palm.
  const far = on < 0 ? 30 + wind * wind * 96 : 126;
  const alpha = on < 0 ? wind : fade;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.strokeStyle = GRAVITY[(i + 2) % 3];
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = time * 2.4;
    ctx.beginPath();
    ctx.moveTo(34, -46);
    ctx.quadraticCurveTo(34 + far * 0.4, -46 + i * 14, far + 10, -42 + i * 8);
    ctx.stroke();
  }
  ctx.restore();
  gravityWell(ctx, far, -42, 24, time, alpha);
};

const gripHold: Power['front'] = (ctx, { f, held, time }) => {
  if (!held) return;
  const [x, y] = [(held.x - f.x) * f.facing, held.y - f.y - 34];
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = time * 2;
  ctx.strokeStyle = GRAVITY[1];
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, -60);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.restore();
  gravityWell(ctx, x, y, 40, time, 1);
};

const meteor: Power['front'] = (ctx, { f, on, wind, time }) => {
  if (on >= 0) return; // the rest is the explosion in effects.ts
  const t = clamp01((wind - 0.25) / 0.75) ** 2;
  // Where it will land.
  ctx.save();
  ctx.globalAlpha *= f.grounded ? 0.35 + 0.4 * wind : 0;
  ctx.fillStyle = '#40180e';
  ctx.beginPath();
  ctx.ellipse(58, -1, 14 + 30 * t, 4 + 5 * t, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  if (!t) return;
  const [x, y] = [58 - 210 * (1 - t), -34 - 430 * (1 - t)];
  const back = Math.atan2(-430, -210);
  glow(ctx, x, y, 90, ELEMENT.ace[1], 0.75);
  for (let i = -1; i <= 1; i++) flame(ctx, x - Math.sin(back) * i * 14, y + Math.cos(back) * i * 14, 26 - Math.abs(i) * 6, back, time + i * 9, ELEMENT.ace, 5);
  rock(ctx, x, y, 27, time * 0.14, 2);
};

const stonePop: Power['front'] = (ctx, { f, on, fade }) => {
  if (on < 0) return;
  if (!f.grounded) return rock(ctx, 25, -26 - 34 * easeOut((on + 1) / 4), 17 * fade, on * 0.2, 3);
  spike(ctx, 26, 0, 30, 66 * easeOut((on + 1) / 3) * fade, 0.25, 3);
  spike(ctx, 9, 0, 18, 32 * easeOut(on / 3) * fade, -0.2, 5);
};

const cyclone = (front: boolean): Power['back'] => (ctx, { on, wind, fade, time }) => {
  const open = on < 0 ? wind * 0.7 : fade;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const y = 12 - i * 11;
    const r = (9 + i * 5.2) * open;
    const x = Math.sin(time * 0.35 + i * 0.7) * (9 - i) * 0.8;
    const a = time * 0.55 + i * 1.3;
    for (const [c, w] of [[ELEMENT.zip[1], 7], [ELEMENT.zip[2], 3]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w * open;
      ctx.globalAlpha = 0.9 * open;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.27, 0, front ? 0.15 + (a % 0.6) : Math.PI + 0.1, front ? 2.4 + (a % 0.6) : TAU - 0.2);
      ctx.stroke();
    }
  }
  ctx.restore();
};

export const DASH: Pose = [58, -118, 8, 96, 0, -62, 14, 66, 30];
/** Three copies of him rush in from behind, one per hit. */
const shadows: Power['front'] = (ctx, { f, on, fr, wind }) => {
  const b = ROSTER[f.char].body;
  for (let i = 0; i < 3; i++) {
    const t = (fr - (9 + i * 3) + 5) / 10; // passes through the target on its hit
    if (on < 0) silhouette(ctx, b, DASH, -26 - i * 13 * wind, 0, 1, ELEMENT.zip[0], 0.6 * wind);
    if (t <= 0 || t >= 1) continue;
    const x = -30 + 135 * t;
    const y = [-4, -20, 8][i] * Math.sin(t * Math.PI);
    for (let k = 3; k >= 0; k--) silhouette(ctx, b, DASH, x - k * 13, y, 1, k ? ELEMENT.zip[1] : ELEMENT.zip[0], k ? 0.34 - k * 0.08 : 0.92);
    slash(ctx, 36, -34 + (i - 1) * 6, 44, -2.4 + i * 1.7, -0.2 + i * 1.7, clamp01(t * 1.6 - 0.5), [ELEMENT.zip[0], ELEMENT.zip[1], '#ffffff']);
  }
  if (on > 9) slash(ctx, 22, -34, 58, -1.9, 1.3, clamp01((on - 9) / 8), [ELEMENT.zip[0], ELEMENT.zip[1], '#ffffff']);
};

const lash: Power['front'] = (ctx, { on, wind, fade, time }) => {
  const seed = Math.floor(time / 2) * 11;
  if (on < 0) {
    // Whirling over his head before it cracks.
    const a = -2.6 + wind * 2.2;
    bolt(ctx, -12, -72, -12 + Math.cos(a) * 46, -72 + Math.sin(a) * 34, 5 * wind + 1, seed);
    return;
  }
  const len = 78 * easeOut((on + 1) / 2) * fade;
  for (let i = 0; i < 2; i++) bolt(ctx, 24, -42, 24 + len, -36, 9 * fade + 1, seed + i * 5);
  glow(ctx, 24 + len, -36, 26, ELEMENT.volt[1], fade);
};

const lashHold: Power['front'] = (ctx, { f, held, fr, time }) => {
  if (!held) return;
  const seed = Math.floor(time / 2) * 11;
  const [x, y] = [(held.x - f.x) * f.facing, held.y - f.y - 36];
  bolt(ctx, 20, -42, x, y, 8, seed);
  // Wound around them, brighter on every shock.
  const hot = [10, 14, 18, 21].some((n) => fr >= n && fr < n + 2);
  glow(ctx, x, y, hot ? 70 : 40, ELEMENT.volt[1], 0.9);
  for (let i = 0; i < (hot ? 7 : 3); i++) {
    const a = hash(seed + i * 5) * TAU;
    const b = a + 1.6 + hash(seed + i);
    bolt(ctx, x + Math.cos(a) * 24, y + Math.sin(a) * 32, x + Math.cos(b) * 24, y + Math.sin(b) * 32, hot ? 7 : 4, seed + i);
  }
};

const shock: Power['front'] = (ctx, { on, wind, fade, time }) => {
  const r = on < 0 ? 14 * wind : 40;
  const seed = Math.floor(time / 2) * 13;
  if (on > 2) return; // he has blinked away
  glow(ctx, 2, -34, r * 1.7, ELEMENT.volt[1], on < 0 ? wind : fade);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + hash(seed) * 2;
    bolt(ctx, 2 + Math.cos(a) * 8, -34 + Math.sin(a) * 8, 2 + Math.cos(a) * r, -34 + Math.sin(a) * r, 5, seed + i);
  }
};

const stormCall: Power['front'] = (ctx, { on, wind, time }) => {
  if (on >= 0) return; // the strike itself is in effects.ts
  const seed = Math.floor(time / 2) * 17;
  const w = easeOut(wind * 1.4);
  // A small storm cloud gathers over the spot.
  for (const [c, dy, k] of [['#2b2f63', 0, 1], ['#4b55a8', -5, 0.8]] as const) {
    for (let i = -2; i <= 2; i++) disc(ctx, 56 + i * 19 * w, -212 + dy + Math.abs(i) * 3, (19 - Math.abs(i) * 4) * w * k, c);
  }
  if (wind > 0.4) bolt(ctx, 56 - 24, -205, 56 + 24, -200, 4, seed);
  bolt(ctx, 14, -92, 52, -196, 2 + wind * 3, seed + 3);
  ctx.save();
  ctx.globalAlpha *= wind;
  ctx.strokeStyle = ELEMENT.volt[1];
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(56, -1, 38 - 20 * wind, 8 - 3 * wind, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
};

const charge: Power['front'] = (ctx, { on, wind, time }) => {
  if (on >= 0) return;
  const seed = Math.floor(time / 2) * 19;
  const [x, y] = [-24 + 40 * wind ** 4, -62 - 8 * wind];
  glow(ctx, x, y, 14 + 22 * wind, ELEMENT.volt[1], 0.9);
  disc(ctx, x, y, 3 + 9 * wind, ELEMENT.volt[2]);
  for (let i = 0; i < 3; i++) {
    const a = hash(seed + i) * TAU;
    bolt(ctx, x, y, x + Math.cos(a) * 26 * wind, y + Math.sin(a) * 26 * wind, 4, seed + i);
  }
};

// ---------- Comet ----------

/** He is the head of a shooting star, and its tail is as long as he is fast. */
const shootingStar: Power['back'] = (ctx, { f, on, fade, wind, time }) => {
  if (on < 0) {
    glow(ctx, 0, -20, 30 + 40 * wind, ELEMENT.comet[0], wind);
    return;
  }
  const back = Math.atan2(-f.vy, -f.vx * f.facing);
  glow(ctx, 6, -36, 80 * fade, ELEMENT.comet[0], 0.8);
  for (let i = -1; i <= 1; i++) flame(ctx, 6 - Math.sin(back) * i * 13, -36 + Math.cos(back) * i * 13, (25 - Math.abs(i) * 8) * fade, back, time + i * 9, ELEMENT.comet, 8 - Math.abs(i) * 2.5);
  for (let i = 0; i < 7; i++) {
    const k = (time * 0.05 + i / 7) % 1, d = 30 + k * 150, off = (hash(i) - 0.5) * 50 * (0.4 + k);
    twinkle(ctx, 6 + Math.cos(back) * d - Math.sin(back) * off, -36 + Math.sin(back) * d + Math.cos(back) * off, 9 * (1 - k) * fade, time * 0.1 + i, i % 2 ? ELEMENT.comet[1] : '#ffffff');
  }
};
/** Light gathers over his clasped fists, then comes down with them. */
const hammer: Power['front'] = (ctx, { fr, held, f, time }) => {
  if (fr < 12 || fr > 26) return;
  const down = clamp01((fr - 17) / 5), r = 8 + clamp01((fr - 11) / 6) * 16;
  if (held && down) { // a column of light drives them into the ground
    const x = (held.x - f.x) * f.facing, y = held.y - f.y - 30;
    flame(ctx, x, y, 26, -Math.PI / 2, time, ELEMENT.comet, 5);
    glow(ctx, x, y, 60, ELEMENT.comet[1], 0.8);
  }
  const [x, y] = [30 * down, -96 + 74 * down];
  glow(ctx, x, y, r * 2.6, ELEMENT.comet[0], 0.9);
  disc(ctx, x, y, r * 0.6, ELEMENT.comet[2]);
  twinkle(ctx, x, y, r * 2, time * 0.1, ELEMENT.comet[1]);
};
const barrage: Power['front'] = (ctx, { mv, fr, time }) => {
  for (const [i, [at]] of mv.projectile!.volley!.entries()) {
    const k = (fr - at) / 5;
    if (k < 0 || k > 1) continue;
    const y = i % 2 ? -46 : -40;
    glow(ctx, 34, y, 34 * (1 - k), ELEMENT.comet[1], 1);
    twinkle(ctx, 34, y, 34 * (1 - k * 0.6), time * 0.2 + i, '#ffffff');
  }
};
/** Drawn before it can hit: a star between his hands that swells for as long as he holds it. */
const supernova: Power['front'] = (ctx, { f, on, wind, fade, mv, time }) => {
  const full = f.charge / mv.charge!.max, [pink, gold, white] = ELEMENT.comet;
  if (on < 0) {
    const r = 4 + wind * 9 + full * 21 + Math.sin(time * 0.9) * (1 + full * 2), [x, y] = [30 + full * 8, -43 - full * 6];
    glow(ctx, x, y, r * 3.6, pink, 0.9);
    // Light falls in from all around, faster and from farther the fuller it is.
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 9 + Math.round(full * 12); i++) {
      const k = 1 - ((time * (0.035 + full * 0.03) + hash(i)) % 1), a = hash(i + 9) * TAU, d = r + k * (44 + full * 90);
      ctx.strokeStyle = i % 3 ? gold : white;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 1.4 + full * 1.6;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      ctx.lineTo(x + Math.cos(a + 0.12) * (d + 10 + 20 * full), y + Math.sin(a + 0.12) * (d + 10 + 20 * full));
      ctx.stroke();
    }
    ctx.restore();
    disc(ctx, x, y, r, pink);
    disc(ctx, x, y, r * 0.8, gold);
    disc(ctx, x, y, r * 0.56, white);
    twinkle(ctx, x, y, r * (2 + full * 0.5), time * 0.06, white);
    if (full) for (let i = 0; i < 2; i++) { // rings run around it
      ctx.strokeStyle = i ? white : gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.6, r * 0.45, time * (i ? -0.05 : 0.07) + i, 0, TAU);
      ctx.stroke();
    }
    return;
  }
  const power = 1 + mv.charge!.power * full, r = 44 * power * easeOut((on + 2) / 4), [x, y] = [60 * power, -40];
  if (fade < 0.05) return;
  ctx.save();
  ctx.globalAlpha *= fade;
  glow(ctx, x, y, r * 2, pink, 1);
  for (let i = 0; i < 10; i++) flame(ctx, x + Math.cos(i * 0.628) * r * 0.6, y + Math.sin(i * 0.628) * r * 0.6, r * 0.42, i * 0.628, time + i * 5, ELEMENT.comet, 2.4);
  disc(ctx, x, y, r * 0.92, gold);
  disc(ctx, x, y, r * 0.7 * (on < mv.active ? 1 : fade), white);
  twinkle(ctx, x, y, r * 2.3, 0.2 + on * 0.02, white);
  twinkle(ctx, x, y, r * 1.5, 0.98 - on * 0.03, gold);
  ctx.restore();
};

// ---------- Twine ----------

const needle = (y: number, up = 0): Power['front'] => (ctx, { on, fade }) => {
  if (on < 0) return;
  const far = 34 + 22 * easeOut((on + 1) / 2) * fade, tip = y - up * easeOut((on + 1) / 4);
  thread(ctx, 26, y + 6, far, tip, 5 * (1 - fade), 1.4);
  twinkle(ctx, far + 4, tip, 13 * fade, 0, ELEMENT.twine[2]);
};
const skyhook: Power['back'] = (ctx, { on, wind, fade, time }) => {
  const h = on < 0 ? easeOut(wind) : 1;
  ctx.save();
  ctx.globalAlpha *= on < 0 ? 1 : fade;
  for (const d of [-3, 3]) thread(ctx, 8 + d, -92, 8 + 90 * h, -92 - 620 * h, Math.sin(time * 0.5 + d) * 4 * fade, 1.5);
  ctx.restore();
};
const cast: Power['front'] = (ctx, { on, wind, fade, time }) => {
  if (on < 0) { // drawn out between his hands behind him
    for (let i = 0; i < 4; i++) thread(ctx, -26 - i * 3, -52 - i * 9, -40 - i * 2, -78 + i * 4, 10 * wind, wind);
    return;
  }
  for (let i = -2; i <= 2; i++) thread(ctx, 30, -48, 30 + 56 * easeOut((on + 1) / 2) * fade, -42 + i * 11 * fade, Math.sin(time * 0.6 + i) * 9, 1.4 * fade + 0.1);
};
/** Where his hands are while he makes someone dance, following the pose. */
const HANDS: [number, number, number][] = [[1, 34, -52], [9, 12, -104], [16, 40, -34], [22, 10, -106], [28, -38, -46], [31, -36, -48], [37, 14, -102], [99, 18, -96]];
const puppet: Power['front'] = (ctx, { f, held, fr, time }) => {
  let i = 0;
  while (HANDS[i + 1][0] <= fr) i++;
  const [a, b] = [HANDS[i], HANDS[i + 1]], k = (fr - a[0]) / (b[0] - a[0]);
  const [hx, hy] = [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  glow(ctx, hx, hy, 24, ELEMENT.twine[1], 0.8);
  if (!held) return;
  const [x, y] = [(held.x - f.x) * f.facing, held.y - f.y];
  const loose = Math.sin(time * 0.6) * 5;
  [[0, -62], [-17, -36], [17, -36], [-11, -8], [11, -8]].forEach(([dx, dy], n) => thread(ctx, hx + (n - 2) * 3, hy, x + dx, y + dy, loose * (n - 2) * 0.5, 1.3));
};
const flick: Power['front'] = (ctx, { on, wind, fade, time }) => {
  if (on < 0) return web(ctx, -22 + 10 * wind, -70 - 18 * wind, 8 + wind * 7, time * 0.25);
  if (on < 8) for (let i = -1; i <= 1; i++) thread(ctx, 32, -46, 32 + 70 * fade, -40 + i * 12, Math.sin(time + i) * 6, fade);
};
const STRANDS = 13;
/** A net spun strand by strand while he winds up; then it is pulled shut. */
const cradle: Power['front'] = (ctx, { on, wind, fade, time }) => {
  const shut = on < 0 ? 0 : easeOut((on + 1) / 3);
  const flat = 1 - shut * 0.62;
  const at = (i: number): [number, number] => { const a = (i / STRANDS) * TAU, d = 1 - shut * 0.18; return [80 + Math.cos(a) * 62 * d, -44 + Math.sin(a) * 50 * flat]; };
  ctx.save();
  ctx.globalAlpha *= fade;
  if (on >= 0) { glow(ctx, 84, -44, 110, ELEMENT.twine[1], 0.75 * fade); }
  for (let i = 0; i < STRANDS * wind; i++) {
    const [p, q] = [at(i * 5), at((i + 1) * 5)];
    thread(ctx, p[0], p[1], q[0], q[1], on < 0 ? 4 * Math.sin(time * 0.5 + i) : 0, 1.2 + shut * 1.6 * fade);
  }
  for (const d of [-5, 5]) thread(ctx, on < 0 ? 28 : -18, -48 + d, ...at(6), on < 0 ? 8 : 0, 1.4);
  if (on >= 0 && on < 7) for (const [x, r] of [[112, 46], [74, 30], [40, 20]]) twinkle(ctx, x, -44, r * fade * (1 - on / 9), 0.4, ELEMENT.twine[2]);
  ctx.restore();
};

// ---------- KJ ----------

/** A pillar of light with him on top of it, arms folded. */
const stoic: Power['back'] = (ctx, { f, fr, on, fade, wind, time }) => {
  if (on < 0) {
    glow(ctx, 0, -30, 70 * wind, ELEMENT.kj[1], wind);
    ctx.save();
    ctx.globalAlpha *= wind;
    for (let i = 0; i < 8; i++) { const a = hash(i + 3) * TAU, d = 90 * (1 - wind) + 14; twinkle(ctx, Math.cos(a) * d, -30 + Math.sin(a) * d, 9, a, i % 2 ? '#ffffff' : ELEMENT.kj[1]); }
    ctx.restore();
    return;
  }
  const w = 32 * fade * (0.9 + 0.1 * Math.sin(time * 1.3)), long = Math.min(260, (fr - 5) * 19);
  glow(ctx, 0, 30, 120 * fade, ELEMENT.kj[1], 0.8);
  for (const [c, k] of [[ELEMENT.kj[0], 1.35], [ELEMENT.kj[1], 1], ['#ffffff', 0.62]] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-w * k * 0.45, -10);
    for (let i = 1; i <= 5; i++) ctx.lineTo(-w * k * (0.55 + i * 0.09 + 0.12 * hash(Math.floor(time / 2) + i)) - f.vx * f.facing * i, (long * i) / 5);
    for (let i = 5; i >= 1; i--) ctx.lineTo(w * k * (0.55 + i * 0.09 + 0.12 * hash(Math.floor(time / 2) + i + 9)) - f.vx * f.facing * i, (long * i) / 5);
    ctx.lineTo(w * k * 0.45, -10);
    ctx.fill();
  }
  if (on < 7) flare(ctx, 0, 14, 15 * (1 - on / 7), 190 + on * 26);
};
const BLOWS = [6, 10, 14];
const ravage: Power['front'] = (ctx, { f, held, fr, time }) => {
  if (!held) return;
  const [x, y] = [(held.x - f.x) * f.facing, held.y - f.y - 38], at = BLOWS.findIndex((b) => fr >= b && fr < b + 3);
  if (at >= 0) { // each blow is a frame of its own: ink all around where it lands
    const r = [120, 150, 220][at];
    ctx.drawImage(SPEED[at](), x - r, y - r, r * 2, r * 2);
    flare(ctx, x + 8, y, 8 + at * 3, 60 + at * 26);
  } else if (fr > 15 && fr < 28) smear(ctx, x, y, fr < 21 ? Math.PI / 2 : -Math.PI / 2, 66, 26, Math.floor(time / 2)); // hauled up, then down
};
/** [frame it lands, height, size, how high it comes from] of his fists: the last one is the big one. */
const FISTS: [number, number, number, number][] = [[12, -46, 0.62, -30], [13, -18, 0.46, 40], [16, -64, 0.52, -60], [18, -30, 0.7, 10], [20, -58, 0.48, -70], [21, -12, 0.56, 50], [24, -40, 0.72, -10], [26, -70, 0.5, -50], [28, -24, 0.64, 40], [31, -42, 1.22, 0]];
const seasons: Power['front'] = (ctx, { fr, on, wind, time }) => {
  if (on < 0) { glow(ctx, -20, -44, 80 * wind, ELEMENT.kj[1], wind); return; }
  FISTS.forEach(([hit, y, size, from], i) => {
    const t = (fr - hit + 5) / 5, last = i === FISTS.length - 1, gone = clamp01((fr - hit) / (last ? 10 : 5));
    if (t <= 0 || gone >= 1) return;
    const k = easeOut(t), x = -60 + (last ? 168 : 150 + hash(i) * 22) * k + gone * 14, h = y + from * (1 - k), [w, tall] = [420 * size * 0.62, 260 * size * 0.62];
    ctx.save();
    ctx.globalAlpha *= 1 - gone * gone;
    ctx.translate(x, h);
    ctx.rotate(Math.atan2(-from, 190) * (1 - k));
    if (!gone) for (const s of [2, 1]) { ctx.globalAlpha = 0.22; ctx.drawImage(FIST_SPRITE(), -w * 0.9 - s * 34, -tall / 2, w, tall); }
    ctx.globalAlpha = 1 - gone * gone;
    ctx.drawImage(FIST_SPRITE(), -w * 0.9, -tall / 2, w, tall);
    if (fr >= hit && fr < hit + (last ? 7 : 3)) flare(ctx, 0, 0, (last ? 22 : 8) * (1 - gone), last ? 260 : 60);
    ctx.restore();
  });
  if (on < 24) for (let i = 0; i < 6; i++) { // the air goes with them
    const l = 60 + hash(i + 4) * 90, x = -40 + ((time * 26 + hash(i) * 400) % 230);
    ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.75)' : '#12060a';
    ctx.fillRect(x, -88 + i * 15 + hash(Math.floor(time / 3) + i) * 10, l, 1.6);
  }
};
/** One punch: everything it passes is dragged along with it. */
const twenty: Power['front'] = (ctx, { on, wind, fade, time }) => {
  if (on < 0) {
    const [x, y] = [-26, -54];
    glow(ctx, x, y, 22 + 60 * wind, ELEMENT.kj[0], wind);
    ctx.save();
    ctx.globalAlpha *= wind;
    for (let i = 0; i < 12; i++) { // the light around him runs into his fist
      const k = 1 - ((time * 0.055 + hash(i)) % 1), a = hash(i + 7) * TAU, d = 12 + k * 100;
      ctx.fillStyle = i % 3 ? '#ffffff' : '#12060a';
      ctx.save(); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); ctx.rotate(a); ctx.fillRect(0, -1, 10 + 26 * k, 2); ctx.restore();
    }
    ctx.restore();
    if (wind > 0.8) flare(ctx, x, y, 6, 70 * (wind - 0.8) * 5);
    return;
  }
  if (fade < 0.04) return;
  const far = 44 + 118 * easeOut((on + 1) / 3), w = 46 * fade, seed = Math.floor(time / 2), y = -44;
  if (on < 7) { const r = 250 + on * 30; ctx.globalAlpha = 1 - on / 9; ctx.drawImage(SPEED[Math.floor(on / 2) % 3](), 50 - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; }
  glow(ctx, 70, y, 130 * fade, ELEMENT.kj[1], 0.7);
  for (const [c, k, l] of [[ELEMENT.kj[0], 1, 1], ['#ffffff', 0.72, 0.94], ['#12060a', 0.42, 0.86], [ELEMENT.kj[1], 0.2, 0.8]] as const) { // a ragged cone of force
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(26, y - 4);
    for (let i = 1; i <= 7; i++) ctx.lineTo(26 + ((far - 26) * l * i) / 7 - (i % 2) * 12, y - w * k * (0.2 + (i / 7) * (0.7 + 0.5 * hash(seed + i))));
    ctx.lineTo(26 + (far - 26) * l + 16 * hash(seed), y);
    for (let i = 7; i >= 1; i--) ctx.lineTo(26 + ((far - 26) * l * i) / 7 - (i % 2) * 12, y + w * k * (0.2 + (i / 7) * (0.7 + 0.5 * hash(seed + i + 20))));
    ctx.lineTo(26, y + 4);
    ctx.fill();
  }
  ctx.save(); // the air closes behind it in rings
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const k = easeOut((on - i) / 7);
    if (on < i) continue;
    ctx.globalAlpha = fade * (0.85 - i * 0.2);
    ctx.strokeStyle = i ? ELEMENT.kj[1] : '#ffffff';
    ctx.lineWidth = (7 - i * 2) * fade;
    ctx.beginPath();
    ctx.ellipse(54 + i * 40, y, 9 + 9 * k, (26 + i * 9) * (0.4 + k), 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  if (on < 9) flare(ctx, far * 0.72, y, 20 * (1 - on / 9), 160 + on * 60);
};

const POWERS: Record<string, Record<string, Power>> = {
  kj: { m1: { back: stoic }, m2t: { front: ravage }, m3: { front: seasons }, m4: { front: twenty } },
  comet: { m1: { back: shootingStar }, m2t: { front: hammer }, m3: { front: barrage }, m4: { front: supernova } },
  twine: { a1: { front: needle(-48) }, a2: { front: needle(-46) }, a3: { front: needle(-52, 56) }, m1: { back: skyhook }, m2: { front: cast }, m2t: { front: puppet }, m3: { front: flick }, m4: { front: cradle } },
  ace: { m1: { back: wings }, m2t: { back: comet }, m3: { back: fireRing(false), front: fireRing(true) }, m4: { front: sunCannon } },
  brick: { a3: { front: stonePop }, m2: { front: gripReach }, m2t: { front: gripHold }, m4: { front: meteor } },
  zip: { m1: { back: cyclone(false), front: cyclone(true) }, m4: { front: shadows } },
  volt: { m1: { front: shock }, m2: { front: lash }, m2t: { front: lashHold }, m3: { front: charge }, m4: { front: stormCall } },
};

/** The power a fighter is using right now, behind (`back`) or in front of everyone. */
export function drawPowers(ctx: Ctx, s: GameState, time: number, layer: 'back' | 'front') {
  for (const f of s.fighters) {
    const leash = ROSTER[f.char].moves.m2.leash;
    // Whoever is on his thread can see it, and so can he. It gets thinner until it breaks.
    if (leash && layer === 'back') for (const v of s.fighters) {
      if (v === f || heldBy(s, f) === v || !strung(s, f, v, leash)) continue;
      const left = 1 - (s.frame - v.lastHitFrame) / STRUNG, far = Math.hypot(v.x - f.x, v.y - f.y);
      thread(ctx, f.x + f.facing * 26, f.y - 46, v.x, v.y - ROSTER[v.char].stats.height * 0.55, (1 - far / leash) * 60 + Math.sin(time * 0.2) * 5, 0.5 + left * 1.1);
    }
    if (f.state !== ST.ATTACK) continue;
    const ch = ROSTER[f.char];
    const mv = ch.moveList[f.move];
    const draw = POWERS[ch.id][ch.moveKeys[f.move]]?.[layer];
    if (!draw) continue;
    const on = f.moveFrame - mv.startup - 1;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);
    draw(ctx, {
      f, mv, on, time, fr: f.moveFrame,
      wind: clamp01(f.moveFrame / (mv.startup + 1)),
      fade: on < mv.active ? 1 : clamp01(1 - (on - mv.active + 1) / Math.min(12, mv.recovery)),
      held: heldBy(s, f),
    });
    ctx.restore();
  }
}
