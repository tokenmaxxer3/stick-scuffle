// What Arsen's cutscene is staged with: him with anything in his hands, his scarf, his face from close by, the field of weapons in layers, and what a blade leaves behind.
import { drawHeld, HUE, LIGHT, SIZE, type Arm } from '../armory';
import { clamp, crescent, H, lerp, out, ramp, still, W, wave } from '../cinema';
import { glow } from '../downpour';
import { DAWN, FROST, planted, snowfall } from '../field';
import { ink, tube, type Pt } from '../kj';
import { INK, placard } from '../lettering';
import { calm, canvas, hash, once, poly, TAU, type Ctx } from '../paint';
import { ridge } from '../sets';
import { body, globe, HEAD, joints, spot, type Draw, type Skin } from './drawn';

export const INKY = '#150d22', PAPER = '#f8f8ff', SHADOW = '#b4b9d8', CLOTH = ['#5e0716', '#b30f26', '#ee2a3e'] as const;
/** The weapons were drawn for the smaller figures of the fight. */
export const UNIT = 1.55;
const RAD = Math.PI / 180;

// ---------- him ----------

/** Something in one of his hands. Angles as in a fight: 0 is ahead of him, 90 up. */
export interface Grip { arm: Arm; ang: number; hand?: 1 | 2; flip?: boolean; slide?: number; size?: number; behind?: boolean; tilt?: number; /** The height it is stuck in the snow at. */ floor?: number; /** The other hand is on it too, so far toward the tip. */ both?: number }
export interface Him { rot?: number; /** The light in his eyes. */ hue?: Arm; /** Only his outline, in this color. */ flat?: string; time?: number; /** Which way his scarf goes, and how hard: 1 is straight behind him. */ wind?: number; aura?: string; dim?: number }

/** His head from far away: a ball of paper with two slits in it. */
const blank = (hue?: Arm) => (c: Ctx) => {
  c.fillStyle = INKY; c.beginPath(); c.arc(0, 0, 1.13, 0, TAU); c.fill();
  c.fillStyle = SHADOW; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill();
  c.fillStyle = PAPER; c.beginPath(); c.arc(0.1, -0.11, 0.87, 0, TAU); c.fill();
  for (const [a, b] of [[0.42, 0.98], [0.14, -0.4]]) {
    if (hue) glow(c, LIGHT[hue], (a + b) / 2, -0.06, 0.75, 0.75);
    for (const [color, k] of [[INKY, 1.25], [hue ? HUE[hue][1] : INKY, 0.7]] as const) { c.fillStyle = color; poly(c, [a, 0.05 * k], [b, -0.22 * k], [b * 0.92 + a * 0.08, 0.05 * k], [(a + b) / 2, 0.14 * k]); }
  }
};
const flatHead = (color: string) => (c: Ctx) => { c.fillStyle = color; c.beginPath(); c.arc(0, 0, 1.05, 0, TAU); c.fill(); };
/** The red cloth around his neck, in the wind. */
function scarf(c: Ctx, [x, y]: Pt, s: number, way: number, time: number, wind: number, flat?: string) {
  const tail = (n: number, long: number, wide: number): number[][] => Array.from({ length: 8 }, (_, i) => {
    const k = i / 7, sway = Math.sin(time * 9 + n * 1.7 - i * 0.9) * k * 9;
    return [x - way * s * (long * k * wind + sway * (1 - Math.abs(wind)) * 0.8), y + s * (4 + n * 3 + (1 - Math.min(1, Math.abs(wind))) * long * k * 0.8 + sway * Math.min(1, Math.abs(wind)) - 5 * k * Math.abs(wind)), s * wide * (0.55 + 0.6 * k - 0.2 * k * k)];
  });
  for (const [n, long, wide] of [[1, 56, 5], [0, 76, 6.2]] as const) {
    const pts = tail(n, long, wide), p = tube(pts, 5);
    if (flat) { c.fillStyle = flat; c.fill(p); continue; }
    c.lineJoin = 'round'; c.strokeStyle = INKY; c.lineWidth = 2.6 * s; c.stroke(p); c.fillStyle = n ? CLOTH[1] : CLOTH[2]; c.fill(p);
    c.save(); c.clip(p); c.fillStyle = n ? CLOTH[0] : CLOTH[1]; c.fill(tube(pts.map(([a, b, r], i) => [a, b + r * (0.75 + 0.3 * Math.sin(time * 9 + n - i)), r * 0.7]), 5)); c.restore();
  }
}
/** One thing in his hand, without him. */
export function grasped(c: Ctx, d: Draw, g: Grip, x: number, y: number, s: number, way: number, rot = 0, flat?: string) {
  const [hx, hy] = spot(d, g.hand === 2 ? 'h2' : 'h1', x, y, s, way, rot);
  c.save(); if (g.floor) { c.beginPath(); c.rect(x - 500, g.floor - 900, 1000, 900); c.clip(); }
  drawHeld(c, { arm: g.arm, at: 0, ang: g.ang, flip: g.flip, slide: g.slide, tilt: g.tilt, size: SIZE[g.arm] * UNIT * s * (g.size ?? 1) }, { x: hx, y: hy }, way, { rot: (rot / RAD) * Math.sign(way), turn: 0 }, flat); c.restore();
}
/** Him: a drawing, whatever he holds, and the scarf. Feet at (x, y), `s` pixels to a unit. */
export function him(c: Ctx, d: Draw, x: number, y: number, s: number, way: number, grips: readonly Grip[] = [], o: Him = {}) {
  const { rot = 0, flat, time = 0, wind = 1 } = o, hue = o.hue ?? grips[0]?.arm, D = [...d];
  for (const g of grips) if (g.both !== undefined) { const [a, b] = g.hand === 2 ? [9, 6] : [6, 9], l = g.both * SIZE[g.arm] * UNIT * (g.size ?? 1); D[b] = D[a] + Math.cos(g.ang * RAD) * l; D[b + 1] = D[a + 1] + Math.sin(g.ang * RAD) * l; }
  const arm = (g: Grip) => grasped(c, D, g, x, y, s, way, rot, flat);
  const k: Skin = flat ? { near: flat, far: flat, head: flatHead(flat) } : { near: PAPER, far: SHADOW, line: INKY, head: blank(hue), aura: o.aura };
  scarf(c, spot(D, 'neck', x, y, s, way, rot), s, way, time, wind, flat);
  for (const g of grips) if (g.behind) arm(g);
  body(c, D, x, y, s, way, k, rot);
  // The cloth lies across the neck, whichever way that points, and the chin is over it.
  const J = joints(D), near = ([a, b]: Pt, l: number, m: number): Pt => [a + Math.cos(J.ang) * l + Math.sin(J.ang) * m, -b + Math.sin(J.ang) * l - Math.cos(J.ang) * m], wrap = tube([[...near(J.neck, -6.6, 0), 4.4], [...near(J.neck, 0, -2.4), 5.4], [...near(J.neck, 6.6, 0.4), 4.2]], 5);
  c.save(); c.translate(x, y - 45 * s); c.rotate(rot); c.scale(s * way, s); c.translate(0, 45);
  if (!flat) { c.lineJoin = 'round'; c.strokeStyle = INKY; c.lineWidth = 2.2; c.stroke(wrap); } c.fillStyle = flat ?? CLOTH[2]; c.fill(wrap);
  c.translate(J.head[0], -J.head[1]); c.rotate(J.ang); c.scale(HEAD, HEAD); k.head(c); c.restore();
  for (const g of grips) if (!g.behind) {
    arm(g);
    const p = spot(D, g.hand === 2 ? 'h2' : 'h1', x, y, s, way, rot), fists: Pt[] = [p]; if (g.both !== undefined) fists.push(spot(D, g.hand === 2 ? 'h1' : 'h2', x, y, s, way, rot));
    for (const [fx, fy] of fists) { c.fillStyle = flat ?? INKY; c.beginPath(); c.arc(fx, fy, 6 * s, 0, TAU); c.fill(); if (!flat) { c.fillStyle = PAPER; c.beginPath(); c.arc(fx, fy, 4.9 * s, 0, TAU); c.fill(); } }
  }
}
/** A place on what he holds, `dist` from the hand. */
export function tipOf(d: Draw, g: Grip, dist: number, x: number, y: number, s: number, way: number, rot = 0): Pt {
  const [hx, hy] = spot(d, g.hand === 2 ? 'h2' : 'h1', x, y, s, way, rot), l = (dist - (g.slide ?? 0)) * SIZE[g.arm] * UNIT * s * (g.size ?? 1), a = g.ang * RAD - rot * Math.sign(way);
  return [hx + Math.cos(a) * l * way, hy - Math.sin(a) * l * (g.tilt ?? 1)];
}

/** How his face looks from close by: nothing moves in it but two slits. */
export interface Mask { yaw?: number; pitch?: number; roll?: number; open?: number; slant?: number; hue?: Arm; /** How much of it is in the dark. */ dark?: number; /** Where the light comes from: 1 the right. */ from?: number; time?: number; /** Without the cloth. */ bare?: boolean }
export function mask(c: Ctx, x: number, y: number, r: number, o: Mask = {}) {
  const { yaw = 0.35, pitch = 0, roll = 0, open = 0.3, slant = 0.5, hue, dark = 0, from = 1, time = 0 } = o;
  c.save(); c.translate(x, y); c.rotate(roll);
  if (!o.bare) { // the cloth behind him
    const p = tube(Array.from({ length: 8 }, (_, i) => [-r * (0.3 + i * 0.42), r * (0.95 + 0.12 * Math.sin(time * 7 - i * 0.8) * i * 0.4 - i * 0.05), r * (0.34 + 0.03 * i)]), 6);
    c.strokeStyle = INKY; c.lineWidth = r * 0.07; c.stroke(p); c.fillStyle = CLOTH[1]; c.fill(p);
    c.save(); c.clip(p); c.fillStyle = CLOTH[0]; c.fill(tube(Array.from({ length: 8 }, (_, i) => [-r * (0.3 + i * 0.42), r * (1.2 + 0.12 * Math.sin(time * 7 - i * 0.8) * i * 0.4), r * 0.16]), 6)); c.restore();
  }
  c.fillStyle = INKY; c.beginPath(); c.arc(0, 0, r * 1.035, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  c.fillStyle = '#7d83ad'; c.fillRect(-r, -r, r * 2, r * 2);
  c.fillStyle = SHADOW; c.beginPath(); c.arc(from * r * 0.1, -r * 0.1, r * 0.98, 0, TAU); c.fill();
  c.fillStyle = PAPER; c.beginPath(); c.arc(from * r * 0.24, -r * 0.2, r * 0.88, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(120,126,170,0.5)'; c.lineWidth = r * 0.012; for (let i = 0; i < 7; i++) { const a = -r + i * r * 0.1, b = r * (0.32 + 0.09 * i); c.beginPath(); c.moveTo(a, b); c.lineTo(a + r * 0.44, b + r * 0.24); c.stroke(); } // paper, and a pencil
  if (hue) glow(c, LIGHT[hue], from * r * 0.9, r * 0.5, r * 1.3, 0.55);
  if (dark > 0) { c.fillStyle = `rgba(8,6,24,${dark})`; c.fillRect(-r, -r, r * 2, r * 2); }
  const at = globe(0, 0, r * 0.97, yaw, pitch, 0), P = (...p: Pt[]) => p.map(([u, v]) => at(u, v)), shape = (p: Pt[]) => { c.beginPath(); for (const q of p) c.lineTo(...q); c.closePath(); };
  for (const s of [-1, 1]) {
    const lift = -0.17 * slant, e = 0.24 * open, inn: Pt = [s * 0.13, 0.03], end: Pt = [s * 0.72, lift - 0.03];
    c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = INKY;
    shape(P(inn, [s * 0.4, -e * 0.9 + lift * 0.3], end, [s * 0.46, e * 0.7 + lift * 0.2])); c.lineWidth = r * 0.07; c.stroke(); c.fill();
    if (open > 0.04) {
      const [gx, gy] = at(s * 0.42, lift * 0.4), [d, m, h] = hue ? HUE[hue] : ['#5b6184', '#dfe4ff', '#ffffff'];
      if (hue) glow(c, LIGHT[hue], gx, gy, r * 0.55, 0.9);
      for (const [color, k] of [[d, 0.95], [m, 0.7], [h, 0.34]] as const) { c.fillStyle = color; shape(P([s * lerp(0.42, 0.13, k), 0.02], [s * 0.4, (-e * 0.9) * k + lift * 0.3], [s * lerp(0.42, 0.72, k), lift * k - 0.03 * k], [s * 0.46, e * 0.7 * k + lift * 0.2])); c.fill(); }
    }
  }
  c.restore();
  if (!o.bare) { // and in front of him
    const p = tube([[-r * 0.98, r * 0.62, r * 0.2], [-r * 0.5, r * 1, r * 0.3], [r * 0.1, r * 1.12, r * 0.33], [r * 0.62, r * 0.94, r * 0.28], [r * 0.95, r * 0.58, r * 0.16]], 8);
    c.strokeStyle = INKY; c.lineWidth = r * 0.07; c.stroke(p); c.fillStyle = CLOTH[2]; c.fill(p);
    c.save(); c.clip(p); c.fillStyle = CLOTH[1]; c.fill(tube([[-r * 1, r * 0.8, r * 0.14], [-r * 0.4, r * 1.24, r * 0.2], [r * 0.2, r * 1.34, r * 0.22], [r * 0.96, r * 0.8, r * 0.14]], 8)); c.strokeStyle = CLOTH[0]; c.lineWidth = r * 0.03; for (const k of [-0.6, -0.25, 0.2, 0.55]) { c.beginPath(); c.moveTo(k * r, r * 0.74); c.quadraticCurveTo(k * r * 1.06 + r * 0.06, r * 1, k * r * 0.86, r * 1.3); c.stroke(); } c.restore();
  }
  c.restore();
}

// ---------- the field ----------

export const G = 306, WIDE = 1600;
const KINDS: Arm[] = ['katana', 'trident', 'longsword', 'greatsword', 'scythe', 'staff', 'katana', 'longsword', 'dagger', 'trident', 'greatsword', 'gun'];
const layer = (paint: (c: Ctx) => void) => once(() => { const [cv, c] = canvas(WIDE * 1.4, H * 1.4); c.scale(1.4, 1.4); paint(c); return cv; });
/** Snow from one side to the other whose two ends fit together. */
function drift(c: Ctx, y: number, seed: number, amp: number, top: string, low: string, rim: string, deep = 150) {
  const at = (x: number) => { const a = (x / WIDE) * TAU; return y + amp * (Math.sin(a * 3 + seed) + 0.5 * Math.sin(a * 7 + seed * 2.3)); };
  c.fillStyle = ramp(c, 0, y - amp, 0, y + deep, top, low); c.beginPath(); c.moveTo(0, H + 2); for (let x = 0; x <= WIDE; x += 10) c.lineTo(x, at(x)); c.lineTo(WIDE, H + 2); c.fill();
  c.strokeStyle = rim; c.lineWidth = 1.6; c.beginPath(); for (let x = 0; x <= WIDE; x += 10) c.lineTo(x, at(x)); c.stroke();
  return at;
}
const row = (c: Ctx, at: (x: number) => number, n: number, seed: number, s: number, haze: number, tone: string, deep = 20) => { for (let i = 0; i < n; i++) { const x = ((i + 0.2 + 0.6 * hash(seed + i)) / n) * WIDE; planted(c, KINDS[Math.floor(hash(seed + i * 3) * KINDS.length)], x, at(x) + 3 + deep * hash(seed + i * 5), s * (0.8 + 0.5 * hash(seed + i * 7)), (hash(seed + i * 11) - 0.5) * 40, haze, tone); } };
export const SKY = still((c) => {
  c.fillStyle = ramp(c, 0, 0, 0, 230, '#06061c', '#131440', '#38317a', '#8a62a4', '#e39aac'); c.fillRect(0, 0, W, H);
  for (let i = 0; i < 150; i++) { c.globalAlpha = 0.25 + 0.7 * hash(i + 4) ** 2; c.fillStyle = i % 5 ? '#dfe6ff' : '#ffd6e4'; c.beginPath(); c.arc(hash(i) * W, 180 * hash(i + 60) ** 1.2, 0.4 + 1.1 * hash(i + 9) ** 4, 0, TAU); c.fill(); }
  c.globalAlpha = 1; glow(c, DAWN, 330, 226, 330, 0.55);
  c.save(); c.translate(-60, -52); c.scale(0.72, 0.62); ridge(c, 5, 424, 150, ['#5a5494', '#403c7c', '#33336c'], 'rgba(214,206,255,0.55)', 12, (k) => k ** 1.5); ridge(c, 17, 456, 80, ['#37376f', '#2b2c5e'], 'rgba(190,190,255,0.35)', 12); c.restore();
});
const MOON_AT: Pt = [566, 92];
/** The moon by itself, so it can be anywhere, any size and any color. */
export function moon(c: Ctx, x: number, y: number, r: number, color = '#f2f4ff', spots = 'rgba(150,164,230,0.5)', light = FROST) {
  glow(c, light, x, y, r * 5, 0.8); c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = spots; for (const [dx, dy, q] of [[-0.36, -0.2, 0.23], [0.27, 0.3, 0.32], [0.45, -0.36, 0.14], [-0.15, 0.46, 0.12], [-0.6, 0.24, 0.1]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, q * r, 0, TAU); c.fill(); }
}
export const FAR = layer((c) => {
  row(c, drift(c, 208, 1, 4, '#6d72bd', '#4a4c92', '#aab2f0'), 80, 100, 0.22, 0.82, '#3c3d80', 10);
  for (const [x, w, h, l] of [[260, 46, 176, 0.05], [1210, 40, 150, -0.07], [800, 26, 92, 0.04]]) {
    const y = 236; c.fillStyle = INK; poly(c, [x - w * 0.55, y], [x - w * 0.47 + h * l, y - h * 0.91], [x - w * 0.1 + h * l, y - h * 1.012], [x + w * 0.41 + h * l, y - h * 0.94], [x + w * 0.55, y]);
    c.fillStyle = '#25244e'; poly(c, [x - w / 2, y], [x - w * 0.42 + h * l, y - h * 0.9], [x - w * 0.1 + h * l, y - h], [x + w * 0.36 + h * l, y - h * 0.93], [x + w / 2, y]); c.fillStyle = '#3e3d78'; poly(c, [x - w * 0.1 + h * l, y - h], [x + w * 0.36 + h * l, y - h * 0.93], [x + w / 2, y], [x + w * 0.18, y]);
  }
  row(c, drift(c, 228, 2.4, 5, '#7a84cc', '#4a5099', '#c4ccfa'), 34, 200, 0.42, 0.5, '#2f3070', 12);
});
export const NEAR = layer((c) => {
  row(c, drift(c, 254, 4.1, 6, '#8f99da', '#565da8', '#d4dbff'), 13, 300, 0.78, 0.22, '#22225a', 12);
  drift(c, 284, 0.6, 5, '#8d97dc', '#3f4590', '#dfe6ff', 104);
  for (let i = 0; i < 70; i++) { const y = 296 + 90 * hash(i + 40) ** 1.2, x = hash(i) * WIDE, l = 20 + 90 * hash(i + 80); c.fillStyle = i % 3 ? 'rgba(50,56,130,0.34)' : 'rgba(220,228,255,0.42)'; ink(c, [[x - l, y], [x, y - 1.5], [x + l, y]], 1 + 2.4 * hash(i + 120), 0.4); }
});
const across = (c: Ctx, img: () => HTMLCanvasElement, x: number, y = 0) => { const at = ((x % WIDE) + WIDE) % WIDE; for (const dx of [-WIDE, 0, WIDE]) if (dx - at < W + 300 && dx - at + WIDE > -300) c.drawImage(img(), dx - at, y, WIDE + 1, H); };
/** The field, `x` how far along it the camera is, with a color over everything for the weapon that is out: `mood` 0..1. `into` is the next one's, which comes over it. */
export function field(c: Ctx, x: number, time: number, arm?: Arm, mood = 0, o: { moon?: boolean; snow?: number; into?: [Arm, number] } = {}) {
  c.fillStyle = '#06061c'; c.fillRect(-300, -300, W + 600, 330); c.drawImage(SKY(), -120, -79, W * 1.3, H * 1.3); if (o.moon !== false) moon(c, MOON_AT[0] - x * 0.02, MOON_AT[1], 40);
  across(c, FAR, x * 0.3); across(c, NEAR, x); c.fillStyle = '#434996'; c.fillRect(-300, H - 2, W + 600, 300);
  for (const [a, m] of [[arm, mood], o.into ?? []] as const) if (a && m) { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = m; c.fillStyle = ramp(c, 0, -20, 0, H, '#1a1440', HUE[a][0]); c.fillRect(-300, -300, W + 600, H + 600); c.restore(); }
  snowfall(c, -100, W + 100, H, time * 60, o.snow ?? 34, 1.2);
}

// ---------- what blades leave ----------

/** The way of a tip through the air: a broad crescent, and two hairs of light outside of it. */
export function trail(c: Ctx, arm: Arm, x: number, y: number, r: number, from: number, to: number, w: number, k: number, gone = 0, squash = 1) {
  if (k <= 0 || gone >= 1) return;
  c.save(); c.translate(x, y); c.scale(1, squash);
  glow(c, LIGHT[arm], Math.cos(lerp(from, to, k)) * r * 0.8, Math.sin(lerp(from, to, k)) * r * 0.8, r * 0.8, 0.5 * (1 - gone));
  crescent(c, 0, 0, r, from, to, w, k, gone, arm === 'greatsword' ? HUE[arm] : [INKY, ...HUE[arm]]);
  c.globalAlpha *= 1 - gone; c.strokeStyle = HUE[arm][2]; const end = lerp(from, to, k), start = lerp(from, end, gone);
  for (const [m, lw] of [[1.07, 1.6], [1.15, 0.8]]) { c.lineWidth = lw; c.beginPath(); c.arc(0, 0, r * m, start, end, to < from); c.stroke(); }
  c.restore();
}
/** Steel on whoever it is: spikes of light, and sparks. */
export function clang(c: Ctx, arm: Arm, x: number, y: number, k: number, r: number, seed: number) {
  if (k < 0 || k >= 1) return;
  const q = 1 - k, [deep, mid, hot] = HUE[arm];
  glow(c, LIGHT[arm], x, y, r * 2.2 * q, 0.9);
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + hash(seed + i) * 0.5, l = r * (0.5 + 1.5 * hash(seed + i * 3) ** 2) * (0.55 + 0.6 * out(k * 3)), w = 0.16 * q; for (const [color, m] of [[deep, 1.5], [mid, 1], [hot, 0.5]] as const) { c.fillStyle = color; poly(c, [x + Math.cos(a) * l * (0.8 + 0.2 * m), y + Math.sin(a) * l * (0.8 + 0.2 * m)], [x + Math.cos(a + w * m * 2) * r * 0.24 * m, y + Math.sin(a + w * m * 2) * r * 0.24 * m], [x + Math.cos(a - w * m * 2) * r * 0.24 * m, y + Math.sin(a - w * m * 2) * r * 0.24 * m]); } }
  c.fillStyle = hot; for (let i = 0; i < 12; i++) { const a = hash(seed + i * 7) * TAU, d = r * (0.5 + 2 * hash(seed + i * 9)) * out(k), l = 11 * q; c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d + 30 * k * k); c.rotate(a); c.fillRect(-l / 2, -1.2 * q, l, 2.4 * q); c.restore(); }
}
/** A ring in the air and one on the snow. */
export function shock(c: Ctx, x: number, y: number, r: number, k: number, color = '#ffffff', squash = 1) { if (k <= 0 || k >= 1) return; c.save(); c.globalAlpha *= 1 - k; wave(c, x, y, r * out(k), 11 * (1 - k) + 1, color, squash); wave(c, x, y, r * 1.35 * out(k), 2.4 * (1 - k) + 0.4, color, squash); c.restore(); }
/** The whole picture rushes past, in this weapon's colors. */
export function rush(c: Ctx, arm: Arm, n: number, seed: number, len: number, w: number, y0 = 0, y1 = H, dir = 1) {
  const f = calm ? 0 : n;
  for (let i = 0; i < 26; i++) { const y = lerp(y0, y1, hash(seed + i)), l = len * (0.3 + 0.9 * hash(seed + i * 3 + f)), x = (hash(seed + i * 5 + f * 3) * (W + l) - l / 2), q = w * (0.2 + hash(seed + i * 7) ** 2); c.globalAlpha = 0.35 + 0.6 * hash(seed + i + f); c.fillStyle = HUE[arm][i % 5 === 0 ? 2 : i % 2]; poly(c, [x - (dir * l) / 2, y], [x + (dir * l) / 2, y - q], [x + dir * l * 0.56, y], [x + (dir * l) / 2, y + q]); }
  c.globalAlpha = 1;
}

// ---------- showing one ----------

/** What it is called, thrown on the picture: it lands, stays, and is gone. `u` counts the seconds, `to` is how long it stays. */
export function title(c: Ctx, name: string, arm: Arm, u: number, x: number, y: number, size = 50, to = 9) {
  if (u < 0 || u > to) return;
  const k = 1 + 1.6 * (1 - clamp(u / 0.09)) ** 2, off = clamp((u - to + 0.1) / 0.1), a = clamp(u / 0.05) * (1 - off), [deep, mid, hot] = HUE[arm];
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(-0.07); c.translate(260 * off * off, 0);
  const w = name.length * size * 0.62, grow = out(clamp((u - 0.03) / 0.16));
  for (const [color, h, m] of [[INK, 1.02, 1.06], [deep, 0.86, 1], [mid, 0.1, 0.98]] as const) { c.fillStyle = color; const l = w * 0.5 * m * grow + 24, b = size * h * 0.5, sy = color === mid ? size * 0.4 : 0; c.beginPath(); for (const [px, py] of [[-l, b], [-l + b * 0.5, -b * 0.2], [-l * 1.05 + b, -b], [l * 0.92, -b * 0.92], [l * 1.06, -b * 0.5], [l * 0.98, 0], [l * 1.03, b * 0.9]]) c.lineTo(px, py + sy - size * 0.32); c.closePath(); c.fill(); }
  placard(c, name, 0, 0, size, { fill: ['#ffffff', hot], align: 'center', depth: 0.09 }, k);
  c.restore();
}
/** The night around a weapon that is being shown goes dark and takes its color, the light behind him at (x, y). `k` 0..1: it comes and goes, the field stays. */
export function wash(c: Ctx, arm: Arm, k: number, x: number, y: number, time: number) {
  if (k <= 0) return;
  const [deep, mid] = HUE[arm];
  c.save(); c.globalAlpha = 0.86 * k; c.fillStyle = '#0a0820'; c.fillRect(-300, -300, W + 600, H + 600);
  c.globalAlpha = k; glow(c, LIGHT[arm], x, y, 330, 0.75);
  c.translate(x, y); c.rotate(time * 0.12);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.12 * hash(i), w = 0.05 + 0.06 * hash(i + 5); c.fillStyle = i % 2 ? deep : mid; c.globalAlpha = (i % 2 ? 0.34 : 0.13) * k; poly(c, [Math.cos(a) * 30, Math.sin(a) * 30], [Math.cos(a - w) * 1000, Math.sin(a - w) * 1000], [Math.cos(a + w) * 1000, Math.sin(a + w) * 1000]); }
  c.restore();
}
/** What is left of the picture's edges when it is dark: nothing that matters is there. */
export const VIGNETTE = still((c) => { const g = c.createRadialGradient(W / 2, H / 2, 150, W / 2, H / 2, 470); g.addColorStop(0, 'rgba(4,3,16,0)'); g.addColorStop(1, 'rgba(4,3,16,0.88)'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
