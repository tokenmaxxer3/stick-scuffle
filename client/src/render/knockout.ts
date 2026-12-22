// Somebody is blown off the stage: a column of light from the edge of the screen, broken glass, and "KO!".
// Whoever goes out through the top hits the screen itself on the way down. Drawn from the age alone, in screen pixels.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import { stamp } from './effects';
import { Figure } from './figure';
import { burst, INK, placard, sprite, swift } from './lettering';
import { calm, hash, poly, TAU, type Ctx } from './paint';
import { tint } from './portrait';

export interface Knockout {
  eff: string; // the event's id, so a rollback can take it back
  age: number;
  x: number; y: number; // where they left, as a part of the screen's size
  /** They went up, and come back down on the glass. */
  top: boolean;
  char: number;
  color: number;
  seed: number;
}
export const KO_FRAMES = 92;
const BLAST = 46, SMACK = 26; // frames until the light is gone, and until somebody meets the glass

/** Arms and legs flat against the glass. */
const SPLAT = [4, -122, -22, 126, 24, -48, -12, 52, 16];
const flat = (char: number, color: number, size: number) => sprite(`flat ${char} ${color}`, size, size, (c) => {
  const body = ROSTER[char].body, fig = new Figure(body), k = size / 132;
  for (let i = 0; i < 6; i++) fig.update(0, 0, 1, { pose: SPLAT, rot: 0, turn: 0, limp: 0, strike: -1 }, true);
  c.translate(size * 0.48, size * 0.93);
  c.scale(k, k);
  for (let i = 0; i < 8; i++) { c.save(); c.translate(Math.cos((i / 8) * TAU) * 2, Math.sin((i / 8) * TAU) * 2); fig.draw(c, INK, INK, 1, 1, 0, 'dizzy'); c.restore(); }
  fig.draw(c, COLORS[color % COLORS.length], INK, 1, 1, 0, 'dizzy');
});

/** Glass broken around a point: long cracks outward and a few across, `r` px far. `mid` and `cone` say which way. */
function cracks(c: Ctx, r: number, mid: number, cone: number, seed: number, grown: number) {
  c.beginPath();
  const n = Math.round(6 + cone * 1.5), tips: [number, number][][] = [];
  for (let i = 0; i < n; i++) {
    let a = mid + ((i + 0.2 + hash(seed + i) * 0.6) / n - 0.5) * cone, x = 0, y = 0;
    const l = r * (0.45 + 0.55 * hash(seed + i * 7)) * grown, line: [number, number][] = [[0, 0]];
    c.moveTo(0, 0);
    for (let k = 0; k < 5; k++) {
      a += (hash(seed + i * 5 + k) - 0.5) * 0.7;
      x += (Math.cos(a) * l) / 5; y += (Math.sin(a) * l) / 5;
      c.lineTo(x, y);
      line.push([x, y]);
      if (hash(seed + i * 3 + k * 11) > 0.55) { const b = a + (hash(seed + k) > 0.5 ? 0.8 : -0.8), s = l * 0.16; c.lineTo(x + Math.cos(b) * s, y + Math.sin(b) * s); c.moveTo(x, y); }
    }
    tips.push(line);
  }
  for (let i = 1; i < n; i++) for (const k of [1, 3]) if (hash(seed + i * 13 + k) > 0.25) { c.moveTo(...tips[i - 1][k]); c.lineTo(...tips[i][k]); }
}
function glass(c: Ctx, u: number, alpha: number) {
  c.lineJoin = 'bevel';
  for (const [style, w, a] of [[INK, 5, 0.55], ['#ffffff', 1.8, 0.95]] as const) { c.globalAlpha = alpha * a; c.strokeStyle = style; c.lineWidth = w * u; c.stroke(); }
  c.globalAlpha = 1;
}
/** Broken glass around (0, 0), from one of four pictures: hundreds of thin lines are slow to draw again every frame. */
function broken(c: Ctx, u: number, r: number, mid: number, cone: number, seed: number, grown: number, alpha: number) {
  if (alpha <= 0) return;
  const v = seed & 3, s = r * 2.1 * grown;
  c.save();
  c.rotate(mid);
  c.globalAlpha = alpha;
  c.drawImage(sprite(`broken ${v} ${cone}`, r * 2.1, r * 2.1, (q) => { q.translate(r * 1.05, r * 1.05); cracks(q, r, 0, cone, v * 50 + 9, 1); glass(q, u, 1); }), -s / 2, -s / 2, s, s);
  c.restore();
}
/** Splinters flying from a point, `ang` the way most of them go. */
export function shards(c: Ctx, u: number, age: number, n: number, ang: number, cone: number, color: string, seed: number) {
  if (age < 0 || age > 50) return;
  c.globalAlpha = Math.min(1, (50 - age) / 14);
  for (let i = 0; i < n; i++) {
    const a = ang + (hash(seed + i) - 0.5) * cone, v = (6 + 30 * hash(seed + i * 3)) * u, drag = (1 - 0.94 ** age) / 0.06;
    const x = Math.cos(a) * v * drag, y = Math.sin(a) * v * drag + age * age * 0.2 * u, r = (5 + 22 * hash(seed + i * 7) ** 2) * u, t = age * (hash(seed + i * 5) - 0.5) * 0.5 + i;
    c.fillStyle = i % 3 ? color : '#ffffff';
    poly(c, [x + Math.cos(t) * r * 1.5, y + Math.sin(t) * r * 1.5], [x + Math.cos(t + 2.3) * r, y + Math.sin(t + 2.3) * r * 0.6], [x + Math.cos(t + 3.7) * r * 0.8, y + Math.sin(t + 3.7) * r]);
  }
  c.globalAlpha = 1;
}

/** The outline of the blast in its own direction: `len` long, `w` to each side, its edge torn into tongues. */
function plume(c: Ctx, len: number, w: number, seed: number, age: number) {
  const n = 15, jag = Math.floor(age / 2) * 7;
  c.beginPath();
  c.moveTo(-w * 0.6, -w * 0.95);
  for (const side of [-1, 1]) for (let k = 0; k <= n; k++) {
    const i = side < 0 ? k : n - k, t = i / n, wide = w * (1 - t ** 1.7) * (0.92 + 0.35 * Math.sin(t * 7 - age * 0.55 + seed));
    const out = wide * (0.86 + 0.3 * hash(seed + jag + i * side));
    c.lineTo(len * t, side * out * 0.8);
    if (i < n) c.lineTo(len * (t + 0.09 + 0.06 * hash(seed + jag + i * 3)), side * out * 1.12); // a tongue, blown inward
  }
  c.lineTo(-w * 0.6, w * 0.95);
  c.closePath();
  c.fill();
}

/** The whole column of light, one of four shapes it flickers between; 1040 long and 106 to each side, from (100, 210). */
const blast = (color: string, j: number) => sprite(`blast ${color} ${j}`, 1300, 420, (c) => {
  c.translate(100, 210);
  for (const [style, wide, long] of [[INK, 1.2, 1.05], [tint(color, -0.4), 1.06, 1], [color, 0.88, 0.95], [tint(color, 0.6), 0.6, 0.86], ['#ffffff', 0.4, 0.76]] as const) { c.fillStyle = style; plume(c, 1040 * long, 106 * wide, j * 17 + wide * 31, j * 3); }
});

export function drawKnockout(c: Ctx, W: number, H: number, k: Knockout, low: boolean) {
  const { age, seed } = k, u = Math.min(W / 1280, H / 720), color = COLORS[k.color % COLORS.length];
  const x = k.x * W, y = k.y * H, ang = Math.atan2(H / 2 - y, W / 2 - x), far = Math.hypot(W, H);
  c.save();
  if (age < 9 && !calm) { // for a moment there is nothing but the hit
    c.globalAlpha = 0.86 * (1 - age / 9) ** 0.6;
    c.fillStyle = INK;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1 - age / 9;
    for (let i = 0; i < (low ? 26 : 54); i++) {
      const a = ang + (hash(seed + i) - 0.5) * 3.3, s = far * (0.08 + 0.3 * hash(seed + i * 3)) * (1 + age * 0.12), e = s + far * (0.2 + 0.6 * hash(seed + i * 5)), b = 0.003 + 0.013 * hash(seed + i * 7);
      c.fillStyle = i % 3 ? color : '#ffffff';
      poly(c, [x + Math.cos(a) * s, y + Math.sin(a) * s], [x + Math.cos(a - b) * e, y + Math.sin(a - b) * e], [x + Math.cos(a + b) * e, y + Math.sin(a + b) * e]);
    }
  }
  c.globalAlpha = 1;
  c.translate(x, y);

  // The glass gives where they went through it.
  if (!k.top || age < SMACK) broken(c, u, 330 * u, ang, 3, seed, swift(age / 5), Math.min(1, (KO_FRAMES - age) / 26));

  c.save();
  c.rotate(ang);
  const late = Math.max(0, (age - 22) / (BLAST - 22)), grow = swift(age / 6), len = far * (0.42 + 0.3 * grow) * (1 - late * 0.35), w = 118 * u * (0.35 + 0.65 * grow) * (1 + 0.5 * Math.max(0, 1 - age / 7)) * (1 - late) ** 0.7;
  if (age < BLAST + 26) { // smoke pushed ahead of it, slowly curling back
    const puffs = low ? 14 : 44;
    for (const [style, r, a] of [[INK, 1.14, 1], [tint(color, -0.5), 1, 1], [tint(color, -0.12), 0.8, 1], [tint(color, 0.4), 0.42, 1]] as const) {
      for (let i = 0; i < puffs; i++) {
        const t = Math.max(0, Math.min(1, (age - hash(seed + i) * 6) / (BLAST + 20 - hash(seed + i * 9) * 20))), side = hash(seed + i * 3) - 0.5;
        const px = far * (0.02 + 0.46 * (i / puffs) * (0.85 + 0.3 * hash(seed + i * 5))) * swift(t * 2.4), py = side * (150 + 120 * swift(t * 1.3)) * u * (1.25 - i / puffs), pr = (30 + 40 * hash(seed + i * 7)) * (1.3 - 0.7 * (i / puffs)) * u * r * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.6;
        if (pr <= 0) continue;
        c.globalAlpha = a;
        c.drawImage(stamp('disc', style), px - pr - (1 - r) * 16 * u, py - pr - (1 - r) * 22 * u, pr * 2, pr * 2);
      }
    }
    c.globalAlpha = 1;
  }
  if (w > 1 && late < 1) {
    const [kx, ky] = [len / 1040, w / 106];
    c.drawImage(blast(color, (Math.floor(age / 2) + seed) & 3), -100 * kx, -210 * ky, 1300 * kx, 420 * ky);
  }
  for (const [i, at] of [1, 6, 12, 19].entries()) { // rings of pushed air race down the column
    const t = (age - at) / 24;
    if (t <= 0 || t >= 1) continue;
    const rx = far * 0.62 * swift(t), ry = (130 + 260 * t) * u;
    c.globalAlpha = Math.min(1, (1 - t) * 1.6);
    c.drawImage(stamp('ring', i % 2 ? color : '#ffffff'), rx - ry * 0.3, -ry, ry * 0.6, ry * 2);
  }
  c.restore();
  c.globalAlpha = 1;
  if (age < 6) { c.fillStyle = '#ffffff'; burst(c, 0, 0, (150 + age * 40) * u, seed + age, 15, 0.42); }
  shards(c, u, age, low ? 10 : 34, ang, 2.6, tint(color, 0.45), seed);

  // The verdict, thrown out of the light.
  if (age > 2 && age < 58) {
    const come = Math.min(1, (age - 2) / 6), go = Math.max(0, (age - 48) / 10), reach = (250 + 26 * swift(age / 50)) * u, size = 150 * u, k = (1 + 1.7 * (1 - come) ** 2) * (1 + go * 0.4);
    const tx = Math.max(180 * u, Math.min(W - 180 * u, x + Math.cos(ang) * reach)) - x, ty = Math.max(150 * u, Math.min(H - 170 * u, y + Math.sin(ang) * reach)) - y, jolt = Math.max(0, 1 - (age - 8) / 8) * (age > 8 ? 9 * u : 0);
    c.save();
    c.translate(tx + (hash(age) - 0.5) * jolt, ty + (hash(age + 9) - 0.5) * jolt);
    c.rotate(-0.1);
    c.globalAlpha = come * (1 - go);
    placard(c, 'KO!', 0, size * 0.36 * k, size, { align: 'center', fill: ['#ffffff', tint(color, 0.35)], edge: color, depth: 0.1 }, k);
    c.restore();
  }

  if (k.top && age >= 10) { // and back down, onto the inside of your screen
    const t = age - SMACK, at = [Math.max(210 * u, Math.min(W - 210 * u, W / 2 - (x - W / 2) * 0.45 + (hash(seed) - 0.5) * 160 * u)) - x, H * 0.34 - y] as const, size = 330 * u, slide = Math.max(0, t - 12) ** 2 * 0.09 * u + Math.max(0, t - 40) ** 2 * 2.4 * u;
    c.save();
    c.translate(...at);
    if (t < 0) {
      const p = (age - 10) / (SMACK - 10), s = 0.06 + 0.94 * p * p * p;
      c.translate((1 - p) * -90 * u, -(1 - p) * 210 * u);
      c.rotate((1 - p) * 9);
      c.drawImage(flat(k.char, k.color, size), (-size / 2) * s, (-size / 2) * s, size * s, size * s);
    } else {
      broken(c, u, 260 * u, 0, TAU, seed + 2, swift(t / 4), Math.min(1, (KO_FRAMES - age) / 14));
      if (t < 4) { c.fillStyle = '#ffffff'; burst(c, 0, 0, (230 + t * 30) * u, seed + 5, 16, 0.55); }
      const hitch = 1 + 0.22 * Math.max(0, 1 - t / 5);
      c.translate(0, slide);
      c.rotate(Math.min(0.12, t * 0.003));
      c.drawImage(flat(k.char, k.color, size), (-size / 2) * hitch, (-size / 2) * (2 - hitch), size * hitch, size * (2 - hitch));
      c.setTransform(1, 0, 0, 1, x + at[0], y + at[1]);
      shards(c, u, t, low ? 8 : 20, Math.PI / 2, 6, '#dfe9ff', seed + 70);
    }
    c.restore();
  }
  c.restore();
}
