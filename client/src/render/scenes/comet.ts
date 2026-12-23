// Morning Star: off the planet with one kick, around the constellations, and home again with everybody's light.
import { facePunch, melee } from './melee';
import { joint, look } from './stage';
import { actor, BENT, blot, clamp, closeUp, crescent, ease, fill, FLOAT, H, HEEL, held, jolt, KICK, lerp, LIMP, mix, out, paintOf, PUNCH, RAISED, ramp, rays, sky, SMASHED, spark, spray, steady, still, streaks, strobe, UPPER, wave, W, type Ink, type Scene, type Shot } from '../cinema';
import { glow } from '../downpour';
import { type Pt } from '../kj';
import { hash, TAU, type Ctx } from '../paint';
import { open } from '../portrait';
import { FLINCH, type Pose } from '../poses';
import { ELEMENT, flame, twinkle } from '../powers';
import { boom, GOLD, MOON, NEBULA, ORBIT, PINK, STAR, STARBURST, WHITE } from '../sets';

const [ROSE, SUNNY] = ELEMENT.comet;
const DARK = '#0a0320';
const NOVA: Ink = { bg: DARK, blot: ROSE, rays: SUNNY, me: '#ffffff', foe: '#ffffff' }, DAY: Ink = { bg: '#fff4fb', blot: DARK, rays: DARK, me: ROSE, foe: '#fff4fb' }, HONEY: Ink = { bg: SUNNY, blot: '#ffffff', rays: DARK, me: DARK, foe: DARK };

const sky2 = (c: Ctx, t: number, z = 1.1) => { fill(c, ramp(c, 0, 0, 0, H, '#08031c', '#1c0a3e', '#3a1650')); sky(c, NEBULA, z, Math.sin(t) * 6); for (let i = 0; i < 26; i++) { const q = 0.5 + 0.5 * Math.sin(t * 6 + i * 2.1); twinkle(c, hash(i) * W, hash(i + 30) * H, 3 + 9 * q * hash(i + 60), 0.3, i % 3 ? '#ffffff' : SUNNY); } };
const star = (c: Ctx, x: number, y: number, r: number, t: number) => { glow(c, PINK, x, y, r * 2.6, 1); glow(c, GOLD, x, y, r * 1.7, 0.9); c.save(); c.translate(x, y); c.rotate(t); c.drawImage(STAR(), -r, -r, r * 2, r * 2); c.rotate(-t * 2.3); c.globalAlpha = 0.5; c.drawImage(STAR(), -r * 0.96, -r * 0.96, r * 1.92, r * 1.92); c.restore(); };

const stargazer: Shot = (c, t, _, me) => {
  const k = ease(t / 0.8), z = 1 + 0.14 * k;
  sky2(c, t, 1.25);
  fill(c, 'rgba(10,3,32,0.35)');
  c.save(); c.translate(400, 190); c.scale(z, z); c.translate(-400, -190);
  glow(c, PINK, 400, 210, 400, 0.6);
  closeUp(c, me, 380, 236, 208, 'angry', -0.04);
  for (const [x, y] of [[495, 226], [357, 228]]) { const q = clamp((t - 0.3) / 0.25); twinkle(c, x, y, 58 * q * (1 + 0.15 * Math.sin(t * 30)), t * 1.2, '#ffffff'); twinkle(c, x, y, 34 * q, -t * 2, SUNNY); }
  c.restore();
  if (t > 0.55) for (const x of [495, 357]) spark(c, 400 + (x - 400) * z, 190 + 36 * z, Math.sin(clamp((t - 0.55) / 0.4) * Math.PI), '255,120,190', 9);
};
/** A field at the edge of town, a little after sunset. */
const FIELD = still((c) => {
  fill(c, ramp(c, 0, 0, 0, 280, '#160a3c', '#5a2680', '#ff7f8a', '#ffd08a'));
  for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + 0.7 * hash(i)})`; const r = 0.7 + hash(i + 3) ** 3 * 2; c.fillRect(hash(i + 1) * W, hash(i + 7) ** 1.6 * 200, r, r); }
  for (const [k, col] of [[0, '#5a2a78'], [1, '#341650']] as const) for (let i = 0; i < 34; i++) { const x = i * 25 - 10 + k * 9, h = 16 + 62 * hash(i * 3 + k * 50) * (0.5 + 0.5 * Math.sin(i * 0.4 + k * 2) ** 2); c.fillStyle = col; c.fillRect(x, 274 - h, 21, h + 10); if (hash(i + k) > 0.8) c.fillRect(x + 9, 262 - h, 2, 14); c.fillStyle = 'rgba(255,222,140,0.9)'; for (let j = 0; j < 12; j++) if (hash(i * 13 + j + k * 7) > 0.62) c.fillRect(x + 4 + (j % 3) * 5.4, 279 - h + Math.floor(j / 3) * 9, 2.6, 3.8); }
  c.fillStyle = ramp(c, 0, 268, 0, H, '#5a2460', '#2a0f3e', '#0c0420'); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, 270 + 4 * Math.sin(x * 0.012)); c.lineTo(W, H); c.fill();
  for (let i = 0; i < 420; i++) { const k = hash(i) ** 1.4, x = hash(i + 500) * W, y = 272 + k * 116, l = 5 + k * 16; c.strokeStyle = ['#3c1650', '#7a3478', '#c45c86'][Math.min(2, Math.floor(hash(i + 900) ** 2 * 3))]; c.lineWidth = 0.8 + k * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (hash(i + 700) - 0.5) * l, y - l); c.stroke(); }
});
const field = (c: Ctx, t: number) => { c.drawImage(FIELD(), -W * 0.1, -H * 0.1 + 14, W * 1.2, H * 1.2); for (let i = 0; i < 9; i++) twinkle(c, 40 + i * 92, 20 + 70 * hash(i), 6 + 9 * Math.abs(Math.sin(t * 3 + i)), 0.3, '#ffffff'); };
/** Keep it off the ground: that is the whole game. */
const keepUp = melee([
  { at: 0.26, move: 'rush', x: 300, way: 1, foe: 396, react: FLINCH.belly },
  { at: 0.5, move: 'up', x: 330, way: 1, foe: 410, lift: 56, react: FLINCH.lift, rot: -0.2 },
  { at: 0.76, move: 'a2', x: 356, y: 50, way: 1, foe: 440, lift: 110, react: LIMP, rot: -0.9 },
  { at: 1.0, move: 'air', x: 520, y: 120, way: -1, foe: 436, lift: 140, react: LIMP, rot: 1 },
  { at: 1.24, move: 'a3', x: 350, y: 130, way: 1, foe: 436, lift: 150, react: LIMP, rot: -1.5 },
  { at: 1.54, move: 'dive', x: 400, y: 190, way: 1, foe: 470, lift: 40, react: FLINCH.down, rot: 0.6, heavy: true },
], { back: field, end: [500, 90, 1.1], dust: '#7a3478' });
const kiss = facePunch({ back: (c, t) => { sky2(c, t, 1.3); streaks(c, 46, held(t, 7), [0, 0, W, H], 240, 7, 'rgba(255,200,235,0.5)', -0.05); star(c, 690, 70, 90, t); }, drawings: [NOVA, DAY], color: SUNNY, hand: (c, x, y, r, t, k) => { flame(c, x - 90, y, 62 * (1 - k * 0.7), Math.PI, t * 60, ELEMENT.comet, 4); for (let i = 0; i < 6; i++) twinkle(c, x - 40 - i * 46, y + 60 * Math.sin(i * 2 + t * 9), r * 0.34 * (1 - k * 0.5), t * 4 + i, i % 2 ? SUNNY : '#ffffff'); } });
const punt: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = clamp((u - 0.2) / 0.45);
  strobe(c, u, [446, 214], [NOVA, DAY, HONEY], (ink) => {
    if (!ink) { crescent(c, 330, 230, 190, 1.9, -1.15, 80, 1, k, [ROSE, SUNNY, '#ffffff']); boom(c, STARBURST, 446, 206, 230, 0.05 + k * 0.85, 1); }
    actor(c, foe, 490 + 90 * k, 218 - 190 * k * k, 3.9, LIMP, -1, 0.5 + k, ink?.foe);
    actor(c, me, 322, 252, 3.9, [-52, -84, 40, 20, 60, -8, 4, 136, 4], 1, 0.02, ink?.me);
    if (!ink) { for (let i = 0; i < 16; i++) { const a = -0.9 + (hash(i) - 0.5) * 2, d = 360 * out(k) * (0.3 + hash(i + 4)); twinkle(c, 446 + Math.cos(a) * d, 206 + Math.sin(a) * d, 26 * (1 - k), t * 5 + i, i % 2 ? SUNNY : '#ffffff'); } spark(c, 446, 208, 1 - k, '255,120,190', 24); }
  }, () => { fill(c, ramp(c, 0, 0, 0, H, '#1b0a3e', '#7a2a7c', '#ff8f7a')); streaks(c, 50, held(t, 7), [0, 0, W, H], 260, 7, 'rgba(255,230,245,0.55)', -0.8); }, 5);
};
/** The world falls away under them. */
const liftoff: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = clamp(u / 0.95), z = 1.5 - 0.42 * ease(k), q = ease(k);
  fill(c, DARK);
  c.save(); c.translate(400, 330 - 170 * (1 - q)); c.scale(z, z); c.translate(-400, -330); sky(c, ORBIT, 1.1); c.restore();
  const path = (p: number): Pt => [lerp(90, 640, p), lerp(420, 70, p ** 0.62)];
  const [fx, fy] = path(clamp(q * 1.06)), [mx, my] = path(Math.max(0, q * 1.06 - 0.24));
  for (const [x, y, s] of [[fx, fy, 1.15], [mx, my, 0.85]]) { const a = Math.atan2(my - fy, mx - fx) || 2; flame(c, x, y, 34 * s, a, t * 60 + x, ELEMENT.comet, 13); flame(c, x, y, 17 * s, a, t * 60 + x, ['#ffffff', '#ffffff', '#ffffff'], 11); }
  for (let i = 0; i < 24; i++) { const p = q - hash(i) * 0.7; if (p < 0) continue; const [x, y] = path(p); twinkle(c, x + (hash(i + 4) - 0.5) * 60, y + (hash(i + 8) - 0.5) * 60, 13 * (1 - (q - p) / 0.7), t * 4 + i, i % 2 ? SUNNY : '#ffffff'); }
  actor(c, foe, fx, fy, 1.25, LIMP, -1, 0.6 + u * 3); actor(c, me, mx, my, 1.35, UPPER, 1, 0.6);
};
/** The stars they are thrown between; the last one closes the figure. */
const POINTS: Pt[] = [[96, 300], [240, 66], [352, 226], [470, 58], [560, 236], [716, 92], [640, 330], [400, 190]];
const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 2], [6, 0]];
const HOP = 0.19, POSES: Pose[] = [KICK, UPPER, HEEL, PUNCH, KICK, HEEL, UPPER];
function figure(c: Ctx, upto: number, t: number, bright = 1) {
  c.lineCap = 'round';
  for (const [w, col] of [[9, 'rgba(255,63,164,0.5)'], [3, '#ffffff']] as const) { c.strokeStyle = col; c.lineWidth = w * bright; c.beginPath(); for (const [i, [a, b]] of LINKS.entries()) { const q = clamp(upto - i); if (q <= 0) break; const [p, r] = [POINTS[a], POINTS[b]]; c.moveTo(...p); c.lineTo(lerp(p[0], r[0], q), lerp(p[1], r[1], q)); } c.stroke(); }
  POINTS.slice(0, 7).forEach(([x, y], i) => { const on = clamp(upto - i + 1); glow(c, PINK, x, y, 20 + 46 * on, 0.4 + 0.6 * on); twinkle(c, x, y, 11 + 26 * on * bright, t + i, on ? '#ffffff' : 'rgba(255,255,255,0.6)'); });
}
const constellation: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = Math.floor(u / HOP), v = u - n * HOP;
  if (n >= 7) { // finished: it shines, all of it
    const k = clamp((u - 7 * HOP) / 0.42);
    if (k < 0.12) { fill(c, DARK); c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath(); for (const [a, b] of LINKS) { c.moveTo(...POINTS[a]); c.lineTo(...POINTS[b]); } c.stroke(); return; }
    sky2(c, t); jolt(c, t, 1 - k, 10); glow(c, PINK, 400, 190, 520, 0.8); figure(c, 9, t, 1.8 - 0.6 * k); twinkle(c, 400, 190, 420 * Math.sin(k * Math.PI), 0.2 + k, '#ffffff'); 
    return;
  }
  const [a, b] = [POINTS[n], POINTS[Math.min(7, n + 1)]], k = clamp(v / HOP), way = b[0] > a[0] ? 1 : -1;
  if (v < 0.034 && n % 3 === 0) { // not at every star: that would only flicker
    const ink = [NOVA, { ...NOVA, blot: SUNNY, rays: '#ffffff', me: DARK, foe: DARK }][n % 2]; fill(c, ink.bg); blot(c, ...a, 110, 88, 200, n * 5, ink.blot); rays(c, ...a, ink.rays!, n, 760); actor(c, me, a[0] - way * 44, a[1] + 16, 2.5, POSES[n], way, 0, ink.me); actor(c, foe, a[0] + way * 36, a[1] + 4, 2.5, BENT, -way, 0.3 * way, ink.foe); return; }
  sky2(c, t);
  jolt(c, t, 1 - k, 13);
  figure(c, n + k, t);
  const q = out(k * 1.15), [x, y] = [lerp(a[0], b[0], q), lerp(a[1], b[1], q)], ang = Math.atan2(a[1] - b[1], a[0] - b[0]);
  flame(c, x, y, 30, ang, t * 60, ELEMENT.comet, 7);
  boom(c, STARBURST, ...a, 130, k, n);
  crescent(c, a[0] - way * 40, a[1], 84, way > 0 ? 1.6 : Math.PI - 1.6, way > 0 ? -1.3 : Math.PI + 1.3, 34, 1, k, [ROSE, SUNNY, '#ffffff']);
  actor(c, me, lerp(a[0] - way * 44, b[0] - way * 30, k ** 3), lerp(a[1] + 16, b[1] + 14, k ** 3), 2, k > 0.6 ? POSES[(n + 1) % 7] : POSES[n], way, 0);
  actor(c, foe, x, y, 2, LIMP, -way, t * 14 * way);
  spray(c, ...a, ang + Math.PI, 1.1, 240, 20, n * 7, k, '#ffffff', 5);
};
/** Everything alive down there lets go of a little light. */
const asking: Shot = (c, t, _, me, from) => {
  const u = t - from, k = ease(u / 0.95), z = 1.05 + 0.1 * k;
  c.save(); c.translate(400, 390); c.scale(z, z); c.translate(-400, -390); sky(c, ORBIT, 1.05); c.restore();
  const [x, y] = [400, 84];
  glow(c, PINK, x, y, 150 + 260 * k, 0.9);
  for (let i = 0; i < 130; i++) {
    const p = (t * (0.5 + hash(i) * 0.8) + hash(i + 5)) % 1, b = p * p, x0 = 400 + (hash(i + 9) * 2 - 1) * 620, y0 = 318 + ((x0 - 400) / 620) ** 2 * 60 + hash(i + 3) * 60, px = lerp(x0, x, b) + Math.sin(p * 5 + i) * 26 * (1 - p), py = lerp(y0, y, p ** 1.5);
    c.globalAlpha = Math.min(1, p * 5); c.strokeStyle = i % 3 ? SUNNY : i % 2 ? '#ffffff' : ROSE; c.lineWidth = 1 + 2 * hash(i + 7) * (1 - p * 0.5);
    c.beginPath(); c.moveTo(px, py); c.lineTo(px - (x - x0) * 0.055 * (0.2 + b), py - (y - y0) * 0.085 * (0.3 + p)); c.stroke();
  }
  c.globalAlpha = 1;
  star(c, x, y, 10 + 62 * k, t * 1.5);
  actor(c, me, 400, 252, 2.5, [-4, 168, 10, 176, -8, -16, 14, 20, 20], 1, 0, k > 0.1 ? undefined : DARK);
  glow(c, WHITE, x, y, 60 * k, 0.8);
};
/** It is very big, and he is very small. */
const heavy: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = ease(u / 0.8), r = 150 + 90 * k;
  sky2(c, t, 1.3);
  star(c, 400, 118 - 20 * k, r, t * 0.7);
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + t * 1.6, d = r * (1.12 + 0.1 * Math.sin(t * 5 + i)); boom(c, STARBURST, 400 + Math.cos(a) * d, 110 + Math.sin(a) * d, 46, 0.2 + 0.5 * ((t * 1.3 + hash(i)) % 1), a); }
  for (const m of [1.24, 1.5]) { c.save(); c.globalAlpha = 0.6; wave(c, 400, 118 - 20 * k, r * m, 4, SUNNY, 0.24, -0.25 + m * 0.1); c.restore(); }
  jolt(c, t, 0.35 * k, 7);
  actor(c, me, 400, 356, 0.72, RAISED, 1, 0, DARK);
  actor(c, foe, 664, 322, 0.62, FLOAT, -1, 0.5 + u, DARK);
  spark(c, 400, 322, 0.7, '255,120,190', 7);
};
const toss: Shot = (c, t, _, me, from) => {
  const u = t - from, go = clamp((u - 0.22) / 0.42), r = 70 + 620 * go ** 2.8;
  fill(c, ramp(c, 0, 0, 0, H, '#1b0a3e', '#8a2a86', '#ff9a7a'));
  rays(c, 400, 150, 'rgba(10,3,32,0.7)', held(t, 7), 720);
  jolt(c, t, 0.3 + go, 12);
  const p = paintOf(me), [x, y] = [400, lerp(120, 190, go)];
  if (go < 0.72) { closeUp(c, me, 400, 330, 110 - 20 * go, 'angry', 0.02, false); for (const s of [-1, 1]) open(c, p, 400 + s * (178 + 60 * go), 214 + 60 * go, 50, -Math.PI / 2 - s * 0.35, 0.1, s); }
  star(c, x, y, r, t * 2);
  if (go > 0) streaks(c, 40, held(t, 7), [0, 0, W, H], 200, 9, 'rgba(255,255,255,0.6)', Math.PI / 2);
};
const arrival: Shot = (c, t, foe, _, from) => {
  const n = held(t - from, 15), ink = steady([NOVA, DAY, HONEY, { ...NOVA, blot: '#ffffff', foe: DARK }, DAY])[Math.min(4, n)];
  fill(c, ink.bg);
  c.save(); c.translate(400, 196); c.rotate(n * 0.3); c.fillStyle = ink.blot; c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? 90 : 330 - (i % 4 ? 110 : 0) + n * 24; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.restore();
  rays(c, 400, 196, ink.rays!, n, 700);
  actor(c, foe, 400, 214, 3.3, n % 2 ? SMASHED : LIMP, -1, n * 0.4, ink.foe);
};
const HILL = still((c) => {
  c.fillStyle = '#0a0418';
  c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, 300 - 26 * Math.sin(x * 0.008 + 1) - hash(x) * 5); c.lineTo(W, H); c.fill();
  for (let i = 0; i < 30; i++) { const x = 300 + i * 17, h = 12 + hash(i) * 46; c.fillStyle = '#0a0418'; c.fillRect(x, 300 - h, 14, h + 70); c.fillStyle = 'rgba(255,211,92,0.85)'; for (let j = 0; j < 5; j++) if (hash(i * 7 + j) > 0.5) c.fillRect(x + 3 + (j % 2) * 5, 304 - h + j * 7, 2.4, 3); }
  c.fillStyle = '#05020d'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 6) c.lineTo(x, 344 + 0.00016 * (x - 170) ** 2 - hash(x) * 7); c.lineTo(W, H); c.fill();
});
/** From the ground: for one night there are two suns. */
const dawn: Shot = (c, t, foe, _, from) => {
  const u = t - from, hit = u - 0.42, k = clamp(hit / 0.95), [x, y] = [500, 118], lit = out(k * 1.4);
  fill(c, ramp(c, 0, 0, 0, H, mix('#05030f', '#ff6fb0', lit), mix('#120a2c', '#ffb27a', lit), mix('#2a1746', '#fff0b8', lit)));
  for (let i = 0; i < 110; i++) { c.fillStyle = `rgba(255,255,255,${(0.2 + hash(i) * 0.7) * (1 - lit)})`; c.fillRect(hash(i + 2) * W, hash(i + 6) * 280, 1.5, 1.5); }
  if (hit < 0) { const q = clamp(u / 0.42); twinkle(c, lerp(690, x, q), lerp(-30, y, q), 14 + 26 * q, t * 4, '#ffffff'); flame(c, lerp(690, x, q), lerp(-30, y, q), 9 + 7 * q, -0.66, t * 60, ELEMENT.comet, 9); }
  else {
    jolt(c, t, clamp(1 - k * 1.4), 13);
    glow(c, PINK, x, y, 900 * out(k), 1); glow(c, GOLD, x, y, 560 * out(k), 1);
    for (let i = 0; i < 7; i++) { const a = i * 0.9, d = 120 * out(k); boom(c, STARBURST, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 150 + 40 * hash(i), 0.03 + k * (0.5 + 0.2 * hash(i + 2)), a); }
    glow(c, WHITE, x, y, 240 * out(k) * (1.1 - k * 0.5), 1);
    for (const [m, w] of [[1, 12], [1.5, 7], [0.6, 6]] as const) wave(c, x, y, 380 * out(k) * m, w * (1 - k) + 1, m > 1 ? SUNNY : '#ffffff', 0.34, -0.2);
    spark(c, x, y, Math.min(1, hit * 12) * (1.15 - k * 0.8), '255,236,190', 34); twinkle(c, x, y, 190 * out(k * 2) * (1 - k * 0.55), 0.78, '#ffffff');
    for (let i = 0; i < 20; i++) { const a = hash(i) * TAU, d = 520 * out(k) * (0.3 + hash(i + 3)); twinkle(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 + 90 * k * k, 16 * (1 - k * 0.6), t * 3 + i, i % 2 ? SUNNY : '#ffffff'); }
    if (hit < 0.067) { fill(c, hit < 0.034 ? DARK : '#ffffff'); rays(c, x, y, hit < 0.034 ? '#ffffff' : DARK, 1, 820); }
  }
  c.drawImage(HILL(), 0, 0, W, H);
  if (hit > 0) { c.fillStyle = `rgba(255,150,190,${0.3 * lit * (1 - k * 0.5)})`; c.fillRect(0, 280, W, 120); }
  for (const [i, px] of [150, 184].entries()) actor(c, { char: foe.char, color: 0 }, px, 318 + i * 2, i ? 0.62 : 0.8, i ? [-10, -20, 20, 30, 20, -8, 6, 10, 8] : [-14, -20, 30, 122, 40, -10, 8, 12, 10], 1, 0, '#05020d');
};

/** The best seat in town. */
const MOONSEAT = still((c) => {
  fill(c, ramp(c, 0, 0, 0, H, '#0b0628', '#2a1258', '#7c3a86', '#ff9f9a'));
  for (let i = 0; i < 170; i++) { c.fillStyle = `rgba(255,255,255,${0.25 + 0.75 * hash(i)})`; const r = 0.7 + hash(i + 3) ** 3 * 2.4; c.fillRect(hash(i + 1) * W, hash(i + 7) * 300, r, r); }
  glow(c, GOLD, 430, 190, 330, 0.7);
  c.save(); c.translate(430, 176); c.rotate(0.5); // a crescent, lying on its back
  c.beginPath(); c.arc(0, 0, 150, 0, TAU); c.arc(-10, -52, 124, 0, TAU, true); c.clip('evenodd');
  c.drawImage(MOON(), -160, -160, 320, 320); c.fillStyle = 'rgba(255,214,130,0.42)'; c.fillRect(-200, -200, 400, 400);
  c.restore();
  for (let i = 0; i < 40; i++) { const x = i * 21 - 8, h = 14 + 52 * hash(i * 3) * (0.4 + 0.6 * Math.sin(i * 0.5) ** 2); c.fillStyle = '#1a0a33'; c.fillRect(x, H - h, 19, h); c.fillStyle = 'rgba(255,222,140,0.9)'; for (let j = 0; j < 9; j++) if (hash(i * 13 + j) > 0.6) c.fillRect(x + 4 + (j % 3) * 5, H - h + 5 + Math.floor(j / 3) * 9, 2.4, 3.6); }
});
const seat: Shot = (c, t, _, me, from) => {
  const u = t - from, swing = Math.sin(t * 4.4), catching = ease((u - 0.5) / 0.3), s = 2.5, x = 442, y = 246;
  c.save(); look(c, 420, 195, 1.24 - 0.16 * ease(u / 1.5), 0.02 * Math.sin(t));
  c.drawImage(MOONSEAT(), -20, -10, W + 40, H + 20);
  for (let i = 0; i < 26; i++) twinkle(c, hash(i) * W, hash(i + 30) * 280, 4 + 10 * Math.abs(Math.sin(t * 2.4 + i * 2.1)) * hash(i + 60), 0.3, i % 3 ? '#ffffff' : SUNNY);
  for (let i = 0; i < 3; i++) { const q = ((t * 0.7 + i / 3) % 1), sx = 120 + i * 260 + 220 * q, sy = -10 + 150 * q; c.globalAlpha = Math.sin(q * Math.PI); c.strokeStyle = '#ffffff'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - 64, sy - 43); c.stroke(); c.globalAlpha = 1; }
  const pose: Pose = [-10 + 4 * swing, -46, 10, lerp(30, 118, catching), lerp(16, 60, catching), 78, 70 + 22 * swing, 84, 62 - 22 * swing, 0, -8 * catching], [hx, hy] = joint(me, pose, 6, x, y - 30 * s + 30, s, 1);
  actor(c, me, x, y - 30 * s + 30, s, pose, 1);
  const q = clamp((u - 0.1) / 0.62), [px, py] = q < 1 ? [lerp(820, hx + 4, q), lerp(-60, hy - 10, q)] : [hx + 4, hy - 12 + 3 * swing];
  glow(c, PINK, px, py, 80, 1); star(c, px, py, 13 + 5 * catching, t * 2); if (q < 1) for (let i = 1; i < 9; i++) twinkle(c, px + i * 17, py - i * 13, 13 - i, t * 5 + i, i % 2 ? SUNNY : '#ffffff');
  else spark(c, px, py, clamp(1 - (u - 0.72) / 0.35), '255,170,210', 14);
  c.restore();
};

/** Down to a single star, which goes out with a flash. */
function wink(ctx: Ctx, w: number, h: number, age: number, last: HTMLCanvasElement, k: number) {
  if (age < 0) return;
  const q = clamp(k * 1.35), r = Math.hypot(w, h) * 1.35 * (1 - q) ** 1.7, [x, y] = [w * 0.56, h * 0.42], a = q * 2.4;
  if (r > 3) {
    const path = new Path2D();
    for (let i = 0; i < 10; i++) { const b = a + (i / 10) * TAU - Math.PI / 2, d = i % 2 ? r * 0.52 : r; path[i ? 'lineTo' : 'moveTo'](x + Math.cos(b) * d, y + Math.sin(b) * d); }
    path.closePath();
    ctx.lineJoin = 'round';
    for (const [col, lw] of [[ROSE, 0.05], [SUNNY, 0.028], ['#ffffff', 0.011]] as const) { ctx.strokeStyle = col; ctx.lineWidth = lw * w; ctx.stroke(path); }
    ctx.save(); ctx.clip(path); ctx.drawImage(last, 0, 0); ctx.restore();
  }
  const f = clamp((k - 0.62) / 0.36);
  if (f > 0 && f < 1) { twinkle(ctx, x, y, w * 0.5 * Math.sin(f * Math.PI), a, '#ffffff'); twinkle(ctx, x, y, w * 0.26 * Math.sin(f * Math.PI), -a, SUNNY); }
}

export const COMET: Scene = {
  shots: [[0.95, stargazer], [2.85, keepUp], [3.5, punt], [4.45, liftoff], [4.45 + HOP * 7 + 0.42, constellation], [6.95, kiss], [7.95, asking], [8.75, heavy], [9.41, toss], [9.75, arrival], [11.05, dawn], [Infinity, seat]],
  parts: [FIELD, MOONSEAT, NEBULA, ORBIT, STAR, HILL, ...STARBURST],
  leave: wink,
};
