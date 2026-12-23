// Storm Dragon: one spark, a blow that shows what they are made of, and then the thing that lives in the clouds.
import { DRAGON, dragonHead } from '../dragon';
import { strolling } from '../life';
import { melee } from './melee';
import { joint, look } from './stage';
import { actor, bones, clamp, closeUp, ease, fill, H, held, jolt, lerp, LIMP, net, out, paintOf, PUNCH, ramp, rays, sky, SMASHED, spark, spray, steady, still, streaks, strobe, wave, wire, W, type Ink, type Scene, type Shot } from '../cinema';
import { glow } from '../downpour';
import { type Pt } from '../kj';
import { hash, poly, TAU, type Ctx } from '../paint';
import { limb, open } from '../portrait';
import { FLINCH, HELD, type Pose } from '../poses';
import { DASH, ELEMENT } from '../powers';
import { bank, boom, CYAN, DISCHARGE, FORKS, fork, SCALES, STORM, TEMPEST, WHITE } from '../sets';

const [BLUE, ICE] = ELEMENT.volt;
const VOID = '#02040f';
const SHOCK: Ink = { bg: VOID, blot: ICE, rays: '#ffffff', me: '#ffffff', foe: '#ffffff' }, BLANK: Ink = { bg: '#ffffff', blot: BLUE, rays: VOID, me: VOID, foe: VOID }, COLD: Ink = { bg: BLUE, blot: '#ffffff', rays: VOID, me: VOID, foe: VOID };

const flicker = (t: number, odds = 0.5) => hash(held(t, 7) * 3.1) < odds;
/** The body of it: rings along `path` (0 its neck, 1 its tail), nearer ones over farther ones. */
function serpent(c: Ctx, path: (q: number) => [x: number, y: number, r: number], n: number, dark = false) {
  for (let i = n - 1; i >= 0; i--) {
    const [x, y, r] = path(i / n), [nx, ny] = path((i - 0.5) / n);
    if (r < 2) continue;
    c.save();
    c.translate(x, y); c.rotate(Math.atan2(ny - y, nx - x)); if (nx < x) c.scale(1, -1);
    if (dark) { c.fillStyle = VOID; c.beginPath(); c.ellipse(0, 0, r * 0.95, r, 0, 0, TAU); c.fill(); poly(c, [-r * 0.5, -r * 0.8], [-r * 0.9, -r * 1.5], [r * 0.4, -r * 0.9]); } else c.drawImage(SCALES(), -r * 0.75, -r * 1.02, r * 1.5, r * 2);
    c.restore();
  }
}
const skull = (c: Ctx, t: number, x: number, y: number, s: number, ang: number, flip = false) => { c.save(); c.translate(x, y); c.rotate(ang); c.scale(flip ? -s : s, s); dragonHead(c, t); c.restore(); };
const storm = (c: Ctx, t: number, a = 0.95) => { for (const [i, y] of [-60, 60, 210].entries()) bank(c, STORM, -((t * (60 + i * 50)) % 640), y, 640, 230, a); };

/** The highest place there is to stand on. */
const SPIRE = still((c) => {
  const rock = (p: Pt[], a: string, b: string) => { c.fillStyle = ramp(c, 0, 200, 0, H, a, b); poly(c, ...p); };
  for (const [x, h, w] of [[90, 270, 90], [210, 300, 70], [640, 262, 110], [760, 296, 80]]) rock([[x - w, H + 10], [x - w * 0.3, h + 40], [x, h], [x + w * 0.25, h + 26], [x + w, H + 10]], '#0f1c4a', '#040818');
  rock([[250, H + 10], [310, 366], [330, 318], [352, 300], [366, 283], [430, 281], [452, 298], [462, 330], [500, 362], [560, H + 10]], '#1a2a63', '#03050f');
  c.fillStyle = 'rgba(120,190,255,0.55)'; poly(c, [366, 283], [430, 281], [424, 288], [372, 290]); poly(c, [430, 281], [452, 298], [462, 330], [448, 302]);
  c.strokeStyle = 'rgba(2,4,14,0.8)'; c.lineWidth = 2.4; for (let i = 0; i < 9; i++) { const x = 330 + i * 18; c.beginPath(); c.moveTo(x, 300 + hash(i) * 30); c.lineTo(x + 12 * (hash(i + 3) - 0.5), 336); c.lineTo(x + 34 * (hash(i + 5) - 0.5), H); c.stroke(); }
});
const REACH: Pose = [-6, -34, 26, 176, 4, -20, 10, 24, 14, 1, -14];
/** He asks for it with one hand. Something up there answers. */
const summon: Shot = (c, t, _, me) => {
  const hit = t - 0.4, k = clamp(hit / 0.8), n = held(t, 7), z = 1.02 + 0.16 * ease(t / 1.25), charged = hit > 0;
  c.save(); if (charged) jolt(c, t, 1 - k, 14); look(c, 400, 195 - 20 * ease(t), z);
  sky(c, TEMPEST, 1.25);
  if (charged && k < 0.22) fill(c, 'rgba(170,220,255,0.55)');
  c.save(); c.globalAlpha = charged ? 0.95 - 0.35 * k : 0.16 + 0.2 * t; // it has been lying in the clouds behind him all the time
  serpent(c, (q) => [560 + 210 * Math.sin(q * 5.2 + 0.5) - q * 60, 60 + q * 260, 58 * Math.min(1, (1.05 - q) * 3)], 34);
  skull(c, t, 560 + 14 * Math.sin(t * 2), 96, 1.25, 0.14, true);
  c.restore();
  storm(c, t, charged ? 0.3 : 0.55);
  c.drawImage(SPIRE(), 0, 0, W, H);
  const s = 2.5, y = 282 - 30 * s, [hx, hy] = joint(me, REACH, 6, 398, y, s, 1);
  if (charged) { glow(c, CYAN, hx, hy, 380 * (1 - k * 0.5), 1); for (let i = 0; i < 4; i++) fork(c, hx + (hash(n + i) - 0.5) * 260, -60, hx, hy, (i ? 9 : 34) * (1 - k * 0.75), n * 3 + i); for (let i = 0; i < 7; i++) fork(c, 398, 282, 398 + (hash(n + i + 9) - 0.5) * 420, 282 + 100 * hash(n + i + 4), 8 * (1 - k * 0.6), n + i * 5); }
  actor(c, me, 398, y, s, REACH, 1);
  if (charged) { glow(c, WHITE, hx, hy, 110 * (1 - k * 0.4), 1); wave(c, hx, hy, 460 * out(k), 13 * (1 - k), '#ffffff', 0.9); spark(c, hx, hy, 1 - k * 0.7, '109,240,255', 22); }
  c.restore();
  for (let i = 0; i < 70; i++) { const x = (hash(i) * 900 + t * 120) % 900, ry = (hash(i + 3) * H + t * 900 * (0.7 + hash(i + 6))) % (H + 40); c.strokeStyle = 'rgba(190,220,255,0.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, ry); c.lineTo(x - 7, ry - 26); c.stroke(); }
};
const sparkle: Shot = (c, t, _, me, from) => {
  const u = t - from, k = ease(u / 0.5), p = paintOf(me);
  fill(c, ramp(c, 0, 0, W, H, '#02030c', '#0b1a4c', '#02030c'));
  if (u > 0.42) jolt(c, t, 0.4, 7);
  closeUp(c, me, 214, 168, 150, 'angry', 0.02);
  limb(c, p, [860, 360, 96], [690, 300, 84], [600, 246, 78]);
  open(c, p, 566, 226, 58, Math.PI + 0.45, 0.3 + 0.5 * k, -1);
  const n = held(t, 7), [x, y] = [452, 196];
  glow(c, CYAN, x, y, 60 + 260 * k, 1); glow(c, WHITE, x, y, 20 + 50 * k, 1);
  for (let i = 0; i < 4 + k * 5; i++) { const a = hash(n + i) * TAU, d = (40 + 190 * k) * (0.5 + hash(n + i + 9)); fork(c, x, y, x + Math.cos(a) * d, y + Math.sin(a) * d, 2 + 5 * k * hash(n + i + 3), n * 5 + i); }
  if (u > 0.4) spark(c, x, y, 1, '109,240,255', 10 + 14 * (u - 0.4));
};
/** All there is to see of him is where his eyes were. */
const streak: Shot = (c, t, _f, me, from) => {
  const u = t - from, k = clamp(u / 0.34);
  fill(c, VOID);
  const at = (q: number): Pt => [lerp(-80, 900, q), 190 + (Math.abs(((q * 5) % 2) - 1) - 0.5) * 170];
  for (const [col, w] of [[BLUE, 30], [ICE, 15], ['#ffffff', 5]] as const) {
    c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'miter';
    c.beginPath(); for (let i = 0; i <= 40; i++) { const q = (i / 40) * k; c.lineTo(...at(q)); } c.stroke();
  }
  const [x, y] = at(k); glow(c, CYAN, x, y, 200, 1);
  actor(c, me, x, y, 2.4, DASH, 1, 0, '#ffffff');
};
/** Black rock with the rain standing on it. */
const PLAIN = still((c) => {
  c.fillStyle = ramp(c, 0, 262, 0, H, '#1c3676', '#0a1338', '#03050f'); c.fillRect(0, 266, W, H);
  for (let i = 0; i < 90; i++) { const k = hash(i) ** 1.4, x = hash(i + 100) * W, y = 270 + k * 116, w = 14 + 80 * k * hash(i + 200); c.fillStyle = i % 3 ? `rgba(150,215,255,${0.08 + 0.22 * hash(i + 7)})` : 'rgba(2,4,14,0.5)'; c.beginPath(); c.ellipse(x, y, w, 1 + k * 4, 0, 0, TAU); c.fill(); }
  for (const [x, h, w] of [[60, 236, 70], [170, 250, 60], [650, 226, 90], [770, 244, 60]]) { c.fillStyle = '#0b1640'; poly(c, [x - w, 270], [x - w * 0.2, h], [x + w * 0.2, h + 8], [x + w, 270]); }
});
const plain = (c: Ctx, t: number) => { sky(c, TEMPEST, 1.2); if (flicker(t, 0.3)) fill(c, 'rgba(150,210,255,0.28)'); storm(c, t, 0.2); c.drawImage(PLAIN(), -W * 0.1, -H * 0.1 + 16, W * 1.2, H * 1.2); };
const rain = (c: Ctx, t: number) => { for (let i = 0; i < 90; i++) { const x = (hash(i) * 1000 + t * 160) % 1000 - 100, y = (hash(i + 3) * H + t * 1000 * (0.7 + hash(i + 6))) % (H + 60) - 20; c.strokeStyle = 'rgba(190,225,255,0.4)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8, y - 30); c.stroke(); } };
/** He never takes a step. He is here, and then the lightning is over there. */
const circuits = melee([
  { at: 0.22, move: 'a1', x: 306, way: 1, foe: 402, react: FLINCH.head },
  { at: 0.42, move: 'a2', x: 326, way: 1, foe: 430, react: FLINCH.belly },
  { at: 0.66, move: 'rush', x: 530, way: -1, foe: 436, react: FLINCH.head, blink: true },
  { at: 0.9, move: 'up', x: 350, way: 1, foe: 440, lift: 66, react: FLINCH.lift, rot: -0.2, blink: true, heavy: true },
  { at: 1.2, move: 'air', x: 540, y: 140, way: -1, foe: 446, lift: 150, react: LIMP, rot: 0.8, blink: true },
  { at: 1.52, move: 'dive', x: 380, y: 150, way: 1, foe: 460, lift: 60, react: FLINCH.down, rot: 0.6, blink: true, heavy: true },
], { back: plain, front: rain, end: [560, -6, 1.45], echo: ICE, dust: '#3f7ad0' });
const palm: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = clamp((u - 0.2) / 0.4);
  strobe(c, u, [446, 190], [SHOCK, BLANK, COLD], (ink) => {
    actor(c, foe, 520 + k * 20, 226 - 14 * k, 4, HELD, -1, 0.1 + k * 0.1, ink?.foe);
    actor(c, me, 306, 238, 4, PUNCH, 1, 0, ink?.me);
    const n = held(t, 7);
    for (let i = 0; i < 8; i++) { const a = hash(n + i) * TAU, d = 200 + 260 * hash(n + i + 5); fork(c, 446, 190, 446 + Math.cos(a) * d, 190 + Math.sin(a) * d, 9 * (1 - k * 0.6), n + i); }
    if (!ink) { spray(c, 446, 190, 0, 2.6, 420, 40, 3, k, '#ffffff', 5); spark(c, 446, 190, 1 - k, '109,240,255', 24); }
  }, () => { sky(c, TEMPEST, 1.2); streaks(c, 46, held(t, 7), [0, 0, W, H], 260, 7, 'rgba(190,240,255,0.5)'); }, 2);
};
/** The light goes right through them, twice. */
const through: Shot = (c, t, foe, _, from) => {
  const u = t - from, n = held(u, 15), lit = n > 5, pose: Pose = [HELD, SMASHED, [10, -120, 30, 130, 20, -46, 30, 50, 20], LIMP][n % 4], rot = (hash(n) - 0.5) * 0.24;
  fill(c, lit ? '#dff8ff' : VOID);
  rays(c, 400, 196, lit ? BLUE : ICE, n, 740);
  jolt(c, t, 0.7, 14);
  for (let i = 0; i < 7; i++) { const a = hash(n * 3 + i) * TAU; fork(c, 400 + Math.cos(a) * 520, 200 + Math.sin(a) * 340, 400 + (hash(n + i) - 0.5) * 80, 200 + (hash(n + i + 4) - 0.5) * 160, 8, n * 3 + i); }
  actor(c, foe, 400, 226, 4.4, pose, n % 3 ? 1 : -1, rot, lit ? VOID : '#0b2470');
  if (!lit) glow(c, CYAN, 400, 190, 300, 0.8);
  bones(c, foe, 400, 226, 4.4, pose, n % 3 ? 1 : -1, rot, lit ? '#8ff0ff' : '#ffffff');
  if (u > 0.62) fill(c, `rgba(255,255,255,${(u - 0.62) / 0.12})`);
};
/** Inside: the ribs, and what comes in between them. */
const ribs: Shot = (c, t, _f, _m, from) => {
  const u = t - from, hit = u - 0.16, k = clamp(hit / 0.4);
  fill(c, ramp(c, 0, 0, W, 0, '#020617', '#07205c', '#020617'));
  if (hit > 0 && hit < 0.067) fill(c, '#000000');
  if (hit > 0) jolt(c, t, 1 - k, 20);
  const ink = hit > 0 && hit < 0.067 ? (hit < 0.034 ? ICE : '#ffffff') : '';
  glow(c, CYAN, 470, 190, 420, ink ? 0 : 0.7);
  c.lineCap = 'round';
  const x = 540 + 34 * out(k);
  for (const [col, extra] of ink ? ([[ink, 0]] as const) : ([['rgba(109,240,255,0.35)', 16], ['#0d2f7a', 7], ['#d9fbff', 0]] as const)) {
    c.strokeStyle = c.fillStyle = col;
    for (let i = 0; i < 9; i++) { const y = -10 + i * 52; c.beginPath(); c.roundRect(x - 26 - extra / 2, y - extra / 2, 52 + extra, 36 + extra, 12); c.fill(); }
    for (let i = 0; i < 6; i++) {
      const y = 16 + i * 60, r = 200 - Math.abs(i - 2.5) * 16, snap = hit > 0 ? (3 - Math.abs(i - 2.6)) * 26 * out(k) : 0;
      c.lineWidth = 21 + extra;
      c.beginPath(); c.moveTo(x - 20, y); c.quadraticCurveTo(x - r * 0.9 + snap, y - 34, x - r + snap * 1.5, y + 34 + snap * 0.4); c.stroke();
      c.beginPath(); c.moveTo(x - r + snap * 1.9 + 18, y + 44 + snap * 0.7); c.quadraticCurveTo(x - r * 0.9 + snap * 1.4, y + 84, x - r * 0.4, y + 88); c.stroke();
    }
  }
  const fx = lerp(-60, 356, clamp(u / 0.16) ** 2) + 18 * k; // a hand of nothing but light
  for (let i = 0; i < 5; i++) fork(c, fx - 380, 190 + (i - 2) * 44, fx + (hash(held(t, 7) + i) - 0.3) * 60, 190 + (i - 2) * 26, 15, held(t, 7) + i * 3);
  c.fillStyle = ink || '#ffffff'; c.beginPath(); c.ellipse(fx, 190, 62, 74, 0, 0, TAU); c.rect(fx - 520, 148, 520, 84); c.fill();
  if (!ink) glow(c, WHITE, fx, 190, 160, 1);
  if (hit > 0) { wire(c, net(380, 190, [30, 90, 170, 270], 9, 5), [[ink || 'rgba(2,6,23,0.8)', 7], ['#ffffff', 2.6]]); spray(c, 380, 190, 0.1, 1.3, 460, 34, 8, k, ink || '#d9fbff', 12); if (!ink) spark(c, 380, 190, 1 - k, '109,240,255', 26); }
};
/** It comes down out of the clouds to see who called. */
const roar: Shot = (c, t, foe, _, from) => {
  const u = t - from, k = ease(u / 0.45), loud = u > 0.5;
  sky(c, TEMPEST, 1.15);
  if (flicker(t, 0.35)) fill(c, 'rgba(160,220,255,0.4)');
  storm(c, t, 0.45);
  if (loud) jolt(c, t, 1 - (u - 0.5) * 0.7, 13);
  const [x, y] = [lerp(-260, 236, k), lerp(-90, 158, k)], s = 1.1 + 0.3 * k + (loud ? 0.12 * Math.min(1, (u - 0.5) * 4) : 0);
  glow(c, CYAN, x, y, 420, 0.9);
  serpent(c, (q) => [x - 60 - q * 520, y + 6 - Math.sin(q * 4.6) * 190 - q * 90, (80 + 22 * Math.sin(q * 3)) * Math.min(1, (1.05 - q) * 3)], 26);
  skull(c, t, x, y, s, 0.08 + 0.03 * Math.sin(t * 40) * (loud ? 1 : 0));
  if (loud) {
    const n = held(t, 7);
    for (let i = 0; i < 4; i++) { const q = ((u - 0.5) * 2.4 + i / 4) % 1; c.globalAlpha = 1 - q; wave(c, x + 230 + q * 420, y + 40 + q * 50, 60 + 210 * q, 9 * (1 - q) + 1, i % 2 ? ICE : '#ffffff', 1.25, 0.1); }
    c.globalAlpha = 1;
    for (let i = 0; i < 5; i++) fork(c, x + 220, y + 40, W + 60, 60 + i * 80 + 40 * hash(n + i), 10, n + i * 2);
    streaks(c, 34, n, [300, 60, 500, 300], 240, 7, 'rgba(230,250,255,0.75)', 0.1);
  }
  actor(c, foe, 654 + (loud ? (u - 0.5) * 60 : 0), 300, 1.7, loud ? [-30, -110, 30, -96, 20, 20, 30, 44, 20] : HELD, -1, loud ? 0.16 : 0);
};
const coils: Shot = (c, t, foe, _, from) => {
  const u = t - from, turn = u * 7.5, tight = lerp(1.25, 0.72, ease(u / 0.9));
  fill(c, ramp(c, 0, 0, 0, H, '#050a24', '#12308a', '#0a1440'));
  storm(c, t * 2, 0.7);
  jolt(c, t, 0.45, 8);
  glow(c, CYAN, 400, 200, 420, 1);
  const path = (q: number): [number, number, number] => [400 + Math.cos(turn - q * 15) * 250 * tight, 372 - (1 - q) * 330 + Math.sin(turn - q * 15) * 56 * tight, 40], far = (q: number) => Math.sin(turn - q * 15) < 0;
  serpent(c, (q) => (far(q) ? path(q) : [0, 0, 0]), 96);
  for (let i = 0; i < 6; i++) fork(c, 400 + (hash(held(t, 7) + i) - 0.5) * 460, 60 + i * 50, 400, 210, 6, held(t, 7) * 2 + i);
  actor(c, foe, 400, 218, 2.4, HELD, -1, Math.sin(t * 30) * 0.05);
  serpent(c, (q) => (far(q) ? [0, 0, 0] : path(q)), 96);
  const [hx, hy] = path(0); skull(c, t, hx, hy - 10, 0.78, Math.cos(turn) * 0.4, Math.sin(turn) > 0);
};
/** The last thing they see of the sky. */
const maw: Shot = (c, t, foe, _, from) => {
  const u = t - from, shut = clamp((u - 0.12) / 0.34) ** 2.6, gap = lerp(250, -26, shut);
  fill(c, ramp(c, 0, 0, 0, H, '#02030c', '#1a46b0', '#02030c'));
  glow(c, WHITE, 400, 195, 240, 1); glow(c, CYAN, 400, 195, 420, 1);
  rays(c, 400, 195, '#ffffff', held(t, 7), 560);
  actor(c, foe, 400, 210, 1.5, SMASHED, -1, 0.3, VOID);
  jolt(c, t, shut, 16);
  for (const s of [-1, 1]) {
    c.save(); c.translate(400, 195); c.scale(1, s); c.translate(0, -gap);
    c.fillStyle = ramp(c, 0, -300, 0, 0, '#0a1a5c', '#1b3fb8', '#5a0a2c'); c.beginPath(); c.moveTo(-460, -420); c.lineTo(460, -420); c.lineTo(460, 60); c.quadraticCurveTo(0, -90, -460, 60); c.fill();
    c.strokeStyle = '#6df0ff'; c.lineWidth = 5; c.beginPath(); c.moveTo(-460, 60); c.quadraticCurveTo(0, -90, 460, 60); c.stroke();
    for (let i = -7; i <= 7; i++) { const x = i * 58 + (s > 0 ? 0 : 29), y = 60 - 150 * (1 - (x / 460) ** 2) * 0.5 - 4, l = Math.abs(i) === 3 ? 170 : 88 + 30 * hash(i + 9); c.fillStyle = VOID; poly(c, [x - 27, y - 8], [x + 27, y - 8], [x + 3, y + l + 10]); c.fillStyle = ramp(c, 0, y, 0, y + l, '#8fc8ff', '#ffffff'); poly(c, [x - 21, y - 8], [x + 21, y - 8], [x + 2, y + l]); }
    c.restore();
  }
  if (u > 0.47) fill(c, '#000000');
};
const inside: Shot = (c, t, foe, _, from) => {
  const n = held(t - from, 15), ink = steady([SHOCK, BLANK, COLD, { ...SHOCK, blot: '#ffffff', rays: ICE, foe: VOID }, BLANK, SHOCK])[Math.min(5, n)];
  fill(c, ink.bg);
  c.fillStyle = ink.blot;
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, r = 150 + 90 * (i % 2) + 60 * hash(n * 3 + i); poly(c, [400 + Math.cos(a - 0.1) * 40, 196 + Math.sin(a - 0.1) * 40], [400 + Math.cos(a) * r * 1.7, 196 + Math.sin(a) * r], [400 + Math.cos(a + 0.1) * 40, 196 + Math.sin(a + 0.1) * 40]); }
  rays(c, 400, 196, ink.rays!, n, 700);
  actor(c, foe, 400, 216, 3.7, [SMASHED, HELD, LIMP][n % 3], n % 2 ? 1 : -1, (hash(n) - 0.5) * 0.8, ink.foe);
  if (n % 2) bones(c, foe, 400, 216, 3.7, [SMASHED, HELD, LIMP][n % 3], n % 2 ? 1 : -1, (hash(n) - 0.5) * 0.8, ICE);
};
const SEA = still((c) => { // from above: the storm is only a floor
  fill(c, ramp(c, 0, 0, 0, H, '#01020a', '#040b2a', '#0e2460', '#3f7ad0'));
  for (let i = 0; i < 200; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + hash(i) * 0.8})`; const r = 0.7 + hash(i + 5) ** 3 * 1.8; c.fillRect(hash(i + 1) * W, hash(i + 7) ** 1.3 * 230, r, r); }
  for (let i = 0; i < 7; i++) bank(c, STORM, -hash(i) * 400, 196 + i * 22, 420 - i * -40, 70 + i * 26, 0.9);
});
const heavens: Shot = (c, t, _f, _m, from) => {
  const u = t - from, hit = u - 0.24, k = clamp(hit / 0.95), x = 400, y = 286, n = held(t, 7);
  if (hit > 0) jolt(c, t, clamp(1 - k * 1.3), 16);
  c.drawImage(SEA(), 0, 0, W, H);
  // It goes up, turns, and comes back down as lightning.
  if (hit < 0) { const q = clamp(u / 0.24); serpent(c, (p) => { const a = clamp(q * 1.6 - p * 0.9); return [x + Math.sin(a * 5) * 60, 330 - a * 420, 20 * (1 - p)]; }, 40); glow(c, CYAN, x, 330 - q * 420, 160, 1); return; }
  glow(c, CYAN, x, y, 620 * out(k), 1); glow(c, WHITE, x, y, 300 * out(k) * (1 - k * 0.4), 1);
  c.save(); c.translate(x, y); c.scale(1, 0.3);
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + hash(n + i) * 0.4, d = 620 * out(k) * (0.6 + 0.4 * hash(n + i)); fork(c, 0, 0, Math.cos(a) * d, Math.sin(a) * d, 15 * (1 - k * 0.7), n + i * 3); }
  c.restore();
  for (const [m, w] of [[1, 15], [0.66, 9], [1.4, 5]] as const) wave(c, x, y, 420 * out(k) * m, w * (1 - k) + 1, m === 1 ? '#ffffff' : ICE, 0.27);
  boom(c, DISCHARGE, x, y - 10, 250, 0.05 + k * 0.6);
  for (let i = 0; i < 4; i++) fork(c, x + (hash(n + i) - 0.5) * 130, -140, x + (hash(n + i + 7) - 0.5) * 24, y, (i ? 10 : 46) * (1 - k * 0.45), n * 3 + i * 2);
  for (const [w, col] of [[40, 'rgba(47,123,255,0.5)'], [20, ICE], [9, '#ffffff']] as const) { c.fillStyle = col; const q = w * (1 - k * 0.5); poly(c, [x - q, -20], [x + q, -20], [x + q * 0.7, y], [x - q * 0.7, y]); }
  if (hit < 0.067) { fill(c, VOID); rays(c, x, y, hit < 0.034 ? ICE : '#ffffff', n, 700); poly(c, [x - 20, -20], [x + 20, -20], [x + 12, y], [x - 12, y]); }
};

/** What is left: glass, smoke, and somebody who only came to deliver it. */
const CRATER = still((c) => {
  fill(c, ramp(c, 0, 0, 0, H, '#050a24', '#173a8c', '#7fc0ee'));
  for (let i = 0; i < 5; i++) bank(c, STORM, -hash(i) * 300, -50 + i * 40, 760, 170, 0.5);
  c.fillStyle = '#0a1536'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, 250 - 20 * hash(x) + 18 * Math.sin(x * 0.02)); c.lineTo(W, H); c.fill();
  c.fillStyle = ramp(c, 0, 290, 0, H, '#1b3474', '#02040c'); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, 306 - 30 * Math.exp(-(((x - 560) / 190) ** 2) * 0) - 26 * Math.exp(-(((x - 330) / 60) ** 2)) - 30 * Math.exp(-(((x - 790) / 60) ** 2)) - 5 * hash(x)); c.lineTo(W, H); c.fill();
});
const delivered: Shot = (c, t, foe, me, from) => {
  const u = t - from, far = 8 + u * 42, s = 2.9, x = 420 - far * s, y = 314 - 30 * s, n = held(t, 7);
  c.save(); look(c, 400, 195, 1.1 - 0.05 * ease(u));
  c.drawImage(CRATER(), -20, -10, W + 40, H + 20);
  c.save(); c.globalAlpha = 0.75 * clamp(1.4 - u); serpent(c, (q) => [640 + 90 * Math.sin(q * 6 + u), 40 + q * 190 - u * 190, 44 * Math.min(1, (1.05 - q) * 3) * (1 - q * 0.4)], 30); skull(c, t, 640, 24 - u * 190, 0.8, -0.9); c.restore(); // it goes home
  glow(c, CYAN, 600, 312, 230, 0.7 + 0.3 * hash(n));
  for (let i = 0; i < 6; i++) bank(c, STORM, 470 + i * 34 + 10 * Math.sin(t + i), 180 - ((u * 60 + i * 30) % 130), 120, 110, 0.5);
  actor(c, foe, 616, 300, 1.9, [4, -34, 12, 150, 10, -14, 12, 16, 8], -1, -1.52, '#050a1c');
  for (let i = 0; i < 4; i++) fork(c, 560 + hash(n + i) * 100, 310, 540 + hash(n + i + 5) * 150, 262 + 40 * hash(n + i + 9), 4, n + i);
  actor(c, me, x, y, s, strolling('volt', far), -1);
  for (let i = 0; i < 3; i++) if (hash(n + i * 4) > 0.45) fork(c, x + (hash(n + i) - 0.5) * 60, y - 40 + 70 * hash(n + i + 2), x + (hash(n + i + 3) - 0.5) * 100, y - 20 + 90 * hash(n + i + 6), 4, n * 2 + i);
  c.restore(); rain(c, t * 0.8);
};

/** Torn down the middle by the same bolt, and gone in a stutter. */
function split(ctx: Ctx, w: number, h: number, age: number, last: HTMLCanvasElement, k: number) {
  if (age < 0) return;
  const edge = Array.from({ length: 13 }, (_, i) => [w / 2 + (i % 12 ? (hash(i * 3) - 0.5) * w * 0.12 : 0), (i / 12) * h] as Pt), gap = out(k * 1.2) * w * 0.62;
  if (age < 5 || Math.floor(age / 2) % 5 !== 3) for (const side of [-1, 1]) {
    ctx.save();
    ctx.globalAlpha = clamp((1 - k) * 3);
    ctx.translate(side * gap, 0); ctx.rotate(side * k * 0.05);
    ctx.beginPath(); for (const p of edge) ctx.lineTo(...p); ctx.lineTo(side < 0 ? -w * 0.1 : w * 1.1, h); ctx.lineTo(side < 0 ? -w * 0.1 : w * 1.1, 0); ctx.closePath(); ctx.clip();
    ctx.drawImage(last, 0, 0);
    ctx.lineJoin = 'miter';
    for (const [col, lw] of [[BLUE, 0.02], ['#ffffff', 0.007]] as const) { ctx.strokeStyle = col; ctx.lineWidth = lw * w; ctx.beginPath(); for (const p of edge) ctx.lineTo(...p); ctx.stroke(); }
    ctx.restore();
  }
  if (k < 0.6) for (let i = 0; i < 3; i++) fork(ctx, w * (0.5 + (hash(age + i) - 0.5) * 0.1), -h * 0.05, w * (0.5 + (hash(age + i + 5) - 0.5) * 0.1), h * 1.05, (w / 60) * (1 - k / 0.6), age + i * 3);
}

export const VOLT: Scene = {
  shots: [[1.25, summon], [1.9, sparkle], [2.24, streak], [4.14, circuits], [4.82, palm], [5.56, through], [6.2, ribs], [7.4, roar], [8.3, coils], [8.82, maw], [9.22, inside], [10.42, heavens], [Infinity, delivered]],
  parts: [SPIRE, PLAIN, CRATER, TEMPEST, STORM, SEA, SCALES, DRAGON, ...FORKS, ...DISCHARGE],
  leave: split,
};
