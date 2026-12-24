// What Arsen's weapons do beyond being swung: fire, chain lightning, blades of light, the blue shot, and the ones that stay behind.
// How he holds them is in arsen.ts, what they look like in armory.ts.
import type { Projectile } from '../sim/types';
import { sweep } from './arcs';
import { muzzle, tracer } from './arms';
import { drawArm, HUE, LIGHT, type Arm } from './armory';
import { claws, crescent, cut, wave } from './cinema';
import { glow } from './downpour';
import { blaze, burn } from './fire';
import type { Cast, Power } from './moves';
import { hash, poly, TAU, type Ctx } from './paint';
import { clamp01, easeOut, twinkle } from './powers';
import { boom, FIRE, FIREBALL } from './sets';
import { surge } from './shinji';

const CHAIN = ['rgba(176,26,208,0.6)', '#ff8aec', '#ffffff'], SHOT = ['#0f58d8', '#54c2ff', '#ffffff'], LEAF = ['#4f9a10', '#b6ff2e', '#ffffff'], STEEL = ['#3c5876', '#cfe4f6', '#ffffff'];
type Draw = (c: Ctx, p: Cast) => void;
const light = (c: Ctx, a: Arm, x: number, y: number, r: number, k = 1) => glow(c, LIGHT[a], x, y, r, k);
const spot = ({ rack }: Cast, dist: number, far = false): [number, number] => rack?.tip(dist, far) ?? [30, -42];
/** One line of light along the edge at the moment it hits; it hangs there a little longer than the swing. */
const line = (a: Arm, x: number, y: number, ang: number, len: number, w = 6, late = 0): Draw => (c, { on, time }) => {
  const n = on - late;
  if (n < 0 || n > 10) return;
  const k = 1 - clamp01((n - 2) / 8);
  cut(c, x, y, ang, w * k, 1, HUE[a], len * (0.6 + 0.4 * easeOut((n + 2) / 4)));
  if (n < 6) twinkle(c, x + Math.cos(ang) * len * 0.62, y + Math.sin(ang) * len * 0.62, 17 * k, time * 0.06, '#ffffff');
};
/** Air pushed aside, seen from the side: rings standing upright one behind the other. */
const pierced = (c: Ctx, x: number, y: number, k: number, color: string, size = 1) => {
  for (let i = 0; i < 3; i++) { const q = clamp01(k * 1.25 - i * 0.12); if (q > 0 && q < 1) { c.save(); c.globalAlpha *= 1 - q; wave(c, x + (i * 17 + 10 * q) * size, y, (3 + 5 * q) * size, 2.6 * (1 - q) * size, i ? color : '#ffffff', 3.1); c.restore(); } }
};

const thrust: Draw = (c, p) => {
  const { on } = p; if (on < -1 || on > 9) return;
  const k = 1 - clamp01((on - 1) / 8), [x, y] = spot(p, 98);
  for (const [dy, l] of [[-9, 62], [0, 92], [9, 62]]) cut(c, x - 34, y + dy, 0, (dy ? 2.6 : 4.2) * k, 1, HUE.trident, l);
  pierced(c, x - 2, y, (on + 1) / 10, HUE.trident[1]);
};
/** The point drags along the ground first, and that throws sparks. */
const scrape: Draw = (c, p) => {
  const { fr, mv, on } = p, t = fr - mv.startup + 4;
  if (t >= 0 && on < 4) for (let i = 0; i < 9; i++) { const q = clamp01((t + hash(i) * 3) / 9), a = -0.35 - 1.1 * hash(i + 5), d = (24 + 70 * hash(i + 9)) * easeOut(q); cut(c, 4 + Math.cos(a) * d, -3 + Math.sin(a) * d, a, 1.8 * (1 - q), 1, ['#ff8a24', '#fff3c8'], 8); }
  line('scythe', 36, -78, -1.25, 58, 7)(c, p);
};
const rake: Draw = (c, { on }) => {
  if (on < 0 || on > 11) return;
  for (const [x, r, late] of [[2, 66, 0], [-8, 50, 1]]) if (on >= late) claws(c, x, -52, r, 1.15, -1.75, 9, easeOut((on - late + 2) / 4), clamp01((on - late - 1) / 9), STEEL);
};
const glide: Draw = (c, { on, fade, time }) => {
  if (on < 0 || fade <= 0) return;
  crescent(c, 8, -14, 58, -1.15, 1.0, 17 * fade, 1, 0, HUE.moon);
  for (let i = 0; i < 6; i++) { const q = (time * 0.09 + i / 6) % 1; cut(c, 20 - 96 * q, -2 - 12 * hash(i) * q * 2, 0.06 * (i % 3), 3.2 * (1 - q) * fade, 1, HUE.moon, 20 + 14 * hash(i + 3)); }
};
/** It leaves two lines of lightning on the road, and the tire spits. */
const exhaust: Draw = (c, { on, wind, fade, time }) => {
  if (on < -3) return;
  const k = on < 0 ? wind * 0.7 : fade, n = Math.floor(time / 2);
  light(c, 'staff', -34, -12, 40, k);
  for (const [y, l] of [[-10, 150], [-26, 118], [-44, 92]]) surge(c, -26, y, -26 - l * k, y + (hash(n + y) - 0.5) * 20, n + y, 9 * k, CHAIN);
  for (let i = 0; i < 10; i++) { const q = (time * 0.11 + i / 10) % 1, a = Math.PI + 0.1 + 0.75 * hash(i), d = 12 + 78 * q; cut(c, -36 + Math.cos(a) * d, -4 + Math.sin(a) * d, a, 2.3 * (1 - q) * k, 1, ['#ff9a2e', '#fff6a8'], 9); }
};
const headlamp: Draw = (c, { on, fade, time }) => {
  if (on < 0 || fade <= 0) return;
  c.save(); c.globalAlpha *= 0.34 * fade; c.fillStyle = '#fff6c0'; poly(c, [44, -36], [176, -64], [176, 0]); c.restore();
  if (on < 9) { const k = 1 - on / 9; light(c, 'trident', 48, -36, 60, k); twinkle(c, 50, -36, 52 * k + 8, 0.2 + time * 0.03, '#ffe66e'); }
};
/** Fires near, far, near, far; the empty shells drop between. */
const volley: Draw = (c, p) => {
  const { fr, mv, time } = p, t = fr - mv.startup;
  for (let i = 0; i < 5; i++) {
    const n = t - i * 3; if (n < 0 || n > 9) continue;
    const far = !!(i % 2), [x, y] = spot(p, 34, far), [u, v] = spot(p, 14, far), a = Math.atan2(y - v, x - u);
    if (n < 5) { c.save(); c.translate(x, y); c.rotate(a); c.scale(0.8, 0.8); muzzle(c, n / 7, i); c.translate(44 + n * 34, 0); tracer(c, 70); c.restore(); }
    const [sx, sy] = [u + (hash(i) - 0.5) * 8 - n * 2.4, v - n * 4 + n * n * 0.62]; c.save(); c.translate(sx, sy); c.rotate(time * 0.7 + i); c.fillStyle = '#0d0b18'; c.fillRect(-4.4, -2.4, 8.8, 4.8); c.fillStyle = '#ff9a2e'; c.fillRect(-3.4, -1.5, 5, 3); c.fillStyle = '#ffe08a'; c.fillRect(1.6, -1.5, 1.8, 3); c.restore();
  }
};
/** On the way down a green line above him; where it lands, blades of light grow out of the ground. */
const plunge: Draw = (c, p) => {
  const { on, fade, f, rack } = p, n = f.grounded ? rack?.landed ?? 0 : -1;
  if (n < 0) { if (on >= 0) { cut(c, 14, -120, -Math.PI / 2, 9 * fade, 1, LEAF, 120); light(c, 'longsword', 14, -10, 44); } return; }
  if (n > 22) return;
  const up = easeOut((n + 1) / 4), gone = clamp01((n - 7) / 15);
  light(c, 'longsword', 14, -30, 120 * up, 1 - gone);
  for (let i = 0; i < 9; i++) {
    const side = i - 4, x = 14 + side * 17, h = (150 - Math.abs(side) * 25 + 24 * hash(i)) * up * (1 - gone * 0.4), lean = side * 0.13, w = (11 - Math.abs(side)) * (1 - gone);
    const tip: [number, number] = [x + Math.sin(lean) * h, -Math.cos(lean) * h];
    LEAF.forEach((color, j) => { c.fillStyle = color; const m = w * (1 - j * 0.33); poly(c, [x - m, 2], [x - m * 0.8 + (tip[0] - x) * 0.5, tip[1] * 0.5], [tip[0], tip[1] * (1 - j * 0.06)], [x + m * 0.8 + (tip[0] - x) * 0.5, tip[1] * 0.5], [x + m, 2]); });
  }
};
/** Both ends of the staff burn, and each drags its fire after it. What is between them stays clear: it is the staff that has to be seen. */
const wheel = (front: boolean): Draw => (c, p) => {
  const { on, wind, fade, time } = p, k = on < 0 ? wind : fade, [x, y] = spot(p, 0);
  if (on < -2 || k < 0.2) return;
  if (!front) glow(c, FIRE, x, y, 110 * k, 0.8);
  for (const end of [-70, 70]) {
    const [u, v] = spot(p, end), r = Math.hypot(u - x, (v - y) / TILT), a = Math.atan2((v - y) / TILT, u - x);
    if (!front) light(c, 'staff', u, v, 46 * k);
    for (let i = 0; i < 9; i++) {
      const b = a + i * 0.19, s = Math.sin(b);
      if (s > 0 === front) burn(c, x + Math.cos(b) * r, y + s * r * TILT, (front ? 7.5 - 0.7 * i : 14 - i) * k, Math.atan2(Math.cos(b) * TILT, -s), time + i * 5 + end, 2.6);
    }
  }
};
const TILT = 0.28; // the slant he whirls it at, as in arsen.ts
const stick = (c: Ctx, x: number, y: number, ang: number, size = 1.5) => { c.save(); c.translate(x, y); c.rotate(ang); c.scale(size, size); c.translate(-12, 0); drawArm(c, 'stick'); c.restore(); };
/** What holds the two sticks together is lightning. */
const chain: Draw = (c, p) => {
  const { time, held, f, mv, fr, fade } = p, [x, y] = spot(p, 32), n = Math.floor(time / 2);
  if (mv.grab) { // thrown out, from one hand to the other
    const [u, v] = spot(p, 32, true), [m, o] = [(x + u) / 2, (y + v) / 2 + Math.min(30, Math.hypot(x - u, y - v) * 0.3)];
    surge(c, x, y, m, o, n, 8, CHAIN); surge(c, m, o, u, v, n + 3, 8, CHAIN);
  } else if (held) { // around whoever is in it, with the second stick across them
    const [hx, hy] = [(held.x - f.x) * f.facing, held.y - f.y - 36], a = Math.atan2(hy - y, hx - x);
    surge(c, x, y, hx - 12 * Math.cos(a), hy - 12 * Math.sin(a), n, 9, CHAIN);
    c.save(); c.translate(hx, hy); c.rotate(-0.25);
    for (const d of [-14, 14]) { wave(c, 0, d, 24, 5, CHAIN[0], 0.3); wave(c, 0, d, 24, 2.4, CHAIN[1], 0.3); }
    c.restore();
    if (fr > 14 && fr < mv.startup) for (let i = 0; i < 5; i++) { const b = -Math.PI * (0.08 + 0.84 * hash(n + i)), d = 40 + 50 * hash(n + i * 3); surge(c, hx, hy, hx + Math.cos(b) * d, hy + Math.sin(b) * d, n + i, 5, CHAIN); } // a crown of it
    stick(c, hx, hy, a + 1.15);
  } else if (fade > 0) { // and what is left lies in the crater
    surge(c, x, y, 78, -10, n, 8 * fade, CHAIN);
    c.save(); c.globalAlpha *= Math.min(1, fade * 2); stick(c, 86, -12, 0.42); c.restore();
  }
};
/** Both come down, and everything the chain carried goes into the ground and out again. */
const thunder: Draw = (c, p) => {
  const n = p.since, t = Math.floor(p.time / 2);
  if (n < 0 || n > 20) return;
  const k = 1 - clamp01((n - 8) / 12), x = 46;
  light(c, 'stick', x, -20, 190 * k);
  for (const [i, d] of [0, -56, 60, -108, 116].entries()) if (n >= i) { const h = (300 - Math.abs(d) * 1.1) * easeOut((n - i + 1) / 3); surge(c, x + d, 4, x + d * 1.25 + (hash(t + i) - 0.5) * 26, -h, t * 3 + i, (30 - i * 3.4) * k, CHAIN); }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) surge(c, x, -4, x + s * (90 + 60 * i), -8 - 30 * hash(t + i + s), t + i * 7 + s, 11 * k, CHAIN);
};
/** Light runs into the barrel until it cannot take any more. */
const hum: Draw = (c, p) => {
  const { on, wind, since, time } = p, [x, y] = spot(p, 108);
  if (on < 0) {
    const k = clamp01(wind * 1.15 - 0.15);
    light(c, 'gun', x, y, 16 + 58 * k, 0.4 + 0.6 * k);
    for (let i = 0; i < 9; i++) { const q = 1 - ((time * 0.06 + i / 9) % 1), a = (hash(i) - 0.5) * 3.2, d = 14 + 92 * q; cut(c, x + Math.cos(a) * d, y + Math.sin(a) * d, a, 2.6 * (1 - q) * k, 1, SHOT, 16); }
    for (let i = 0; i < 2; i++) { const q = 1 - ((time * 0.05 + i / 2) % 1); c.save(); c.globalAlpha *= (1 - q) * k; wave(c, x, y, 6 + 40 * q, 2.4, i ? SHOT[1] : '#ffffff'); c.restore(); }
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x + 4, y, 7 * k, 0, TAU); c.fill();
    return;
  }
  if (since > 16) return;
  const q = since / 16, k = (1 - q) ** 1.4, [u, v] = [spot(p, 60), spot(p, 108)], a = Math.atan2(v[1] - u[1], v[0] - u[0]) * 0.3;
  c.save(); c.translate(82, -46); c.rotate(a);
  light(c, 'gun', 20, 0, 210 * k, 1);
  for (const [color, m] of [[SHOT[0], 1], [SHOT[1], 0.72], ['#ffffff', 0.42]] as const) { 
    // a cone torn into tongues, longest in the middle
    c.fillStyle = color; c.beginPath(); c.moveTo(-10, -4);
    const l = (240 + 80 * q) * m * k, h = 66 * m * k;
    for (let i = 0; i <= 8; i++) { const s = i / 4 - 1, tongue = l * (1 - 0.62 * Math.abs(s) ** 1.3) * (0.82 + 0.3 * hash(i + since * 3)); c.lineTo(tongue, s * h * (tongue / l + 0.15)); if (i < 8) c.lineTo(tongue * 0.52, (s + 0.125) * h * 0.62); }
    c.lineTo(-10, 4); c.fill();
  }
  pierced(c, 40, 0, q, SHOT[1], 2.6);
  c.restore();
};
/** Fire climbs along the blade while he holds it up, further the longer he waits. */
const alight = (front: boolean): Draw => (c, p) => {
  const { fr, f, mv, on, fade, time } = p;
  if (fr < 6 || fade < 0.1) return;
  const full = f.charge / mv.charge!.max, k = on < 0 ? clamp01((fr - 5) / 7) : fade, tall = front ? 5 : 14 + 13 * full; // behind the blade, with only a few licks over it: it is the blade that has to be seen
  for (let i = 0; i < 7; i++) {
    const q = i / 6; if (q > k * 1.1) break;
    const [x, y] = spot(p, 26 + 86 * q);
    if (!front && i % 2) glow(c, FIRE, x, y, 44 + 26 * full, 0.7 * k);
    burn(c, x, y + (front ? 6 : 3), (tall + (front ? 2 : 5) * hash(i)) * k, -Math.PI / 2 - f.vx * f.facing * 0.03, time + i * 7, 3.2);
  }
};
/** One arc of fire, and behind it the ground burns. */
const inferno: Draw = (c, p) => {
  const { f, mv, on, since, time } = p;
  if (on < 0 || since > 34) return;
  const full = 1 + 0.5 * (f.charge / mv.charge!.max), n = since;
  if (n < 16) sweep(c, 'ace', 8, -44, 128 * full, -2.7, 0.55, 62 * full, easeOut((n + 2) / 4), clamp01((n - 5) / 11), time);
  const far = 210 * full * easeOut(n / 12), k = 1 - clamp01((n - 16) / 18);
  glow(c, FIRE, 60, -30, 200 * k * full, 0.9);
  blaze(c, 4, 74 * full * k, time, 20, 20 + far, 1);
  boom(c, FIREBALL, 92, -46, 84 * full, (n + 1) / 24, 0.4);
};

const pistols: Power = { front: volley };
export const ARSENAL: Record<string, Power> = {
  a1: { front: line('katana', 40, -44, -0.5, 62) },
  a2: { front: (c, p) => { line('dagger', 30, -42, 1.1, 46, 9)(c, p); line('dagger', 34, -42, -0.35, 52, 9, 3)(c, p); } },
  a3: { front: thrust }, a4: { front: scrape }, up: { front: rake }, low: { front: glide }, rush: { back: exhaust, front: headlamp }, air: pistols, dive: { back: plunge },
  m1: { back: wheel(false), front: wheel(true) }, m2: { front: chain }, m2t: { back: thunder, front: chain }, m3: { front: hum }, m4: { back: (c, p) => { inferno(c, p); alight(false)(c, p); }, front: alight(true) },
};

/** The blue shot on its way: a needle of light, with rings of air it has gone through. */
export function shot(c: Ctx, p: Projectile, time: number) {
  c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(p.vy, p.vx));
  const len = Math.min(170, 40 + (34 - p.life) * 26);
  light(c, 'gun', 0, 0, 74);
  for (const [color, w, l] of [[SHOT[0], p.r * 1.15, 1], [SHOT[1], p.r * 0.8, 0.8], ['#ffffff', p.r * 0.42, 0.62]] as const) { c.fillStyle = color; poly(c, [-len * l, 0], [-10, -w], [p.r * 1.7 * (0.6 + 0.4 * l), 0], [-10, w]); }
  for (let i = 0; i < 3; i++) { const q = ((time * 0.14 + i / 3) % 1); c.save(); c.globalAlpha *= 1 - q; wave(c, -len * q, 0, 3 + 4 * q, 2.4, SHOT[1], 3.2 + 2 * q); c.restore(); }
  c.restore();
}
