// Firebird: an ember, a punch that goes all the way up, and the sun coming down with him.
import { actor, bleed, BENT, clamp, closeUp, crescent, ease, FLOAT, fill, H, HEEL, held, jolt, KICK, lerp, LIMP, mix, out, paintOf, PUNCH, RAISED, ramp, rays, sky, SMASHED, spark, spray, still, streaks, strobe, track, UPPER, W, wave, type Ink, type Scene, type Shot, type Who } from '../cinema';
import { canvas, glow } from '../downpour';
import { hash, once, poly, TAU, type Ctx } from '../paint';
import { open } from '../portrait';
import { strolling } from '../life';
import { FLINCH, STANCE, type Pose } from '../poses';
import { ELEMENT, flame } from '../powers';
import { bank, birdOfPrey, boom, FIRE, FIREBALL, firebird, FIRES, GOLD, INFERNO, lick, pyre, SMOKE, SUN, WHITE, wing } from '../sets';
import { facePunch, melee } from './melee';
import { joint } from './stage';

const [EMBER, FLAME, BRIGHT] = ELEMENT.ace;
const SOOT = '#140304';
/** Impact frames in his colors. */
const HEAT: Ink = { bg: SOOT, blot: EMBER, rays: BRIGHT, me: '#ffffff', foe: '#ffffff' }, ASH: Ink = { bg: '#fff7dc', blot: SOOT, rays: SOOT, me: EMBER, foe: '#fff7dc' }, FLARE: Ink = { bg: FLAME, blot: '#ffffff', rays: SOOT, me: SOOT, foe: SOOT };

function embers(c: Ctx, t: number, n: number, fall = 1, seed = 0) {
  for (let i = 0; i < n; i++) {
    const v = 0.35 + hash(i + seed) * 0.9, y = H + 10 - ((((t * v * fall + hash(i + seed + 40)) % 1) + 1) % 1) * (H + 20), x = hash(i + seed + 80) * W + Math.sin(t * 3 + i) * 14, r = 1 + hash(i + seed + 120) ** 3 * 5;
    c.fillStyle = i % 3 ? FLAME : BRIGHT;
    c.globalAlpha = 0.5 + 0.5 * hash(i + held(t, 7));
    c.beginPath(); c.ellipse(x, y, r, r * (1 + 0.8 * Math.abs(fall)), 0, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}

const ember: Shot = (c, t, _, me) => {
  fill(c, '#000000');
  const k = clamp(t / 0.62), x = 400 + Math.sin(t * 9) * 46 * (1 - k), y = lerp(-20, 226, k * k * 0.5 + k * 0.5), lit = clamp((t - 0.62) / 0.3);
  const p = paintOf(me), ink = { color: mix(SOOT, p.color, 0.22 + 0.7 * lit), shade: SOOT, light: FLAME, rim: BRIGHT };
  glow(c, FIRE, x, y, 60 + 90 * k + 420 * lit, 0.9);
  open(c, ink, 400, 330, 62, -Math.PI / 2, 0.25 - lit * 0.9);
  if (lit > 0) { for (let i = 0; i < 6; i++) boom(c, FIREBALL, 400 + (hash(i + held(t, 7)) - 0.5) * 60 * lit, 262 - i * 34 * out(lit), (50 + 120 * lit) * (1 - i * 0.11), 0.05 + i * 0.1, i + t * 2); pyre(c, H + 10, 420 * out((lit - 0.35) / 0.65), t); }
  else { glow(c, GOLD, x, y, 26, 1); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 3.4, 0, TAU); c.fill(); }
  if (lit > 0) embers(c, t, 26);
};
const eyes: Shot = (c, t, _, me, from) => {
  const u = t - from, k = ease(u / 0.8);
  fill(c, ramp(c, 0, 0, 0, H, '#090102', '#3c0806', '#b92f0a'));
  pyre(c, H + 20, 250 + 150 * k, t, 0.8);
  c.save();
  if (u > 0.5) jolt(c, t, 0.35 + 0.3 * k, 7);
  closeUp(c, me, 430 - 50 * k, 236, 176 + 34 * k, 'angry', -0.05);
  c.restore();
  pyre(c, H + 30, 120 + 130 * k, t, 1, 150);
  if (u > 0.5) { const f = Math.sin(clamp((u - 0.5) / 0.32) * Math.PI); for (const [x, y] of [[452, 218], [366, 220]]) spark(c, x, y, f, '255,150,40', 9); }
  embers(c, t, 40);
};
/** The ring he picked: a floor of coals, and nobody outside the ropes but fire. */
const RING = still((c) => {
  c.save(); c.drawImage(INFERNO(), 0, -60, W, 450); c.restore(); fill(c, 'rgba(40,4,8,0.45)');
  c.fillStyle = ramp(c, 0, 262, 0, H, '#5a1a0e', '#2c0a0a', '#0e0304'); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, 264 + 5 * Math.sin(x * 0.02) + 3 * hash(x)); c.lineTo(W, H); c.fill();
  for (let i = 0; i < 120; i++) { const k = hash(i) ** 1.5, x = hash(i + 200) * W, y = 268 + k * 116, l = 8 + k * 46; c.strokeStyle = i % 3 ? `rgba(255,120,30,${0.25 + 0.6 * hash(i + 7)})` : 'rgba(8,2,3,0.8)'; c.lineWidth = 0.7 + k * 2.4; c.beginPath(); c.moveTo(x - l, y + 3 * hash(i + 3)); c.lineTo(x - l * 0.2, y - 3 * k); c.lineTo(x + l * 0.4, y + 3 * k); c.lineTo(x + l, y - 2 * k); c.stroke(); }
});
const ring = (c: Ctx, t: number) => { c.drawImage(RING(), -W * 0.1, -H * 0.1 + 6, W * 1.2, H * 1.2); pyre(c, 276, 170, t, 0.8, 40, -80, 880); c.fillStyle = 'rgba(20,3,4,0.35)'; c.fillRect(-100, 268, 1000, 160); embers(c, t, 24); };
/** Six rounds in two seconds. */
const rounds = melee([
  { at: 0.26, move: 'a1', x: 330, way: 1, foe: 424, react: FLINCH.head },
  { at: 0.5, move: 'a1', x: 352, way: 1, foe: 446, react: FLINCH.belly },
  { at: 0.76, move: 'a2', x: 372, way: 1, foe: 480, react: FLINCH.head, rot: -0.1 },
  { at: 1.04, move: 'low', x: 420, way: 1, foe: 500, react: FLINCH.down, rot: 0.2 },
  { at: 1.34, move: 'up', x: 450, way: 1, foe: 500, lift: 46, react: FLINCH.lift, rot: -0.2, heavy: true },
  { at: 1.72, move: 'air', x: 470, y: 118, way: 1, foe: 540, lift: 120, react: LIMP, rot: -0.7 },
  { at: 2.06, move: 'dive', x: 560, y: 128, way: 1, foe: 600, lift: 60, react: FLINCH.down, rot: 0.6, heavy: true },
], { back: ring, front: (c, t) => pyre(c, H + 34, 92, t, 1, 90), from: 470, end: [640, -4, 1.45], dust: '#ff9a3a' });
const cross = facePunch({ back: (c, t) => { fill(c, ramp(c, 0, 0, W, 0, '#2a0406', '#8f1e08', '#ff8a24')); pyre(c, H + 30, 330, t, 0.75, 20); streaks(c, 40, held(t, 7), [0, 0, W, H], 260, 7, 'rgba(255,220,140,0.45)', -0.06); }, drawings: [HEAT, ASH], color: BRIGHT, hand: (c, x, y, r, t, k) => { for (const [dx, dy, q, a] of [[-10, -40, 0.62, -2.2], [-60, -34, 0.5, -2.5], [-110, -26, 0.4, -2.6], [10, 34, 0.46, 2.5], [-40, 40, 0.4, 2.7]]) lick(c, x + dx, y + dy, r * q * (1 - k * 0.5), a, t * 60 + dx, 2.6); } });
/** Down to the bones of it: his fist goes in, and the fire comes out of the other side. */
const gut: Shot = (c, t, foe, me, from) => {
  const u = t - from, fly = clamp((u - 0.2) / 0.5);
  strobe(c, u, [452, 214], [HEAT, ASH, FLARE], (ink) => {
    if (!ink) { for (let i = 0; i < 7; i++) boom(c, FIREBALL, 530 + i * 44 * (0.5 + fly), 190 - i * 20 * (0.4 + fly), 70 + i * 16, clamp(0.1 + fly * 0.8 - i * 0.03), i * 1.7 + t); glow(c, GOLD, 470, 212, 260, 0.8); }
    actor(c, foe, 520 + 26 * fly, 222 - 20 * fly, 4.1, BENT, -1, 0.12 + 0.1 * fly, ink?.foe);
    actor(c, me, 316, 240, 4.1, PUNCH, 1, -0.06, ink?.me);
    if (!ink) { bleed(c, 520, 120, -0.7, clamp((u - 0.2) / 0.6), 3, 0.9); spray(c, 470, 212, -0.2, 2.6, 420, 60, 9, clamp((u - 0.2) / 0.55), BRIGHT, 6); spark(c, 452, 214, 1 - fly, '255,140,40', 26); }
  }, () => { sky(c, INFERNO, 1.15); streaks(c, 60, held(t, 7), [0, 0, W, H], 260, 7, 'rgba(255,220,140,0.55)', -0.15); }, 4);
};
const rise: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = u / 0.8;
  fill(c, ramp(c, 0, 0, 0, H, '#12082a', '#4a0f38', '#c23a1a'));
  for (let i = 0; i < 6; i++) { const y = ((u * (900 + i * 120) + i * 170) % 760) - 260; bank(c, SMOKE, i % 2 ? -160 : 330, y, 700, 300, 0.55); }
  streaks(c, 50, held(t, 7), [0, 0, W, H], 300, 6, 'rgba(255,214,150,0.6)', Math.PI / 2);
  c.save();
  jolt(c, t, 0.5, 9);
  const y = lerp(300, 178, ease(k)), g = c.createLinearGradient(320, 0, 480, 0);
  for (const [q, col] of [[0, 'rgba(255,74,28,0)'], [0.25, EMBER], [0.42, FLAME], [0.5, '#ffffff'], [0.58, FLAME], [0.75, EMBER], [1, 'rgba(255,74,28,0)']] as const) g.addColorStop(q, col);
  c.fillStyle = g; poly(c, [398, y - 10], [402, y - 10], [470, y + 130], [490 + 14 * hash(held(t, 7)), H + 20], [310 - 14 * hash(held(t, 7)), H + 20], [330, y + 130]);
  for (let i = 9; i >= 0; i--) boom(c, FIREBALL, 398 + (hash(i + held(t, 7)) - 0.5) * 50, y + 70 + i * 34, 90 + i * 15, 0.06 + i * 0.07, i + t * 3);
  glow(c, GOLD, 400, y, 240, 0.9);
  actor(c, me, 392, y + 58, 3.1, UPPER, 1, 0.08);
  actor(c, foe, 420, y - 116, 3.1, LIMP, -1, 1.25 + Math.sin(t * 20) * 0.06);
  c.restore();
  if (k > 0.86) fill(c, `rgba(255,250,225,${(k - 0.86) / 0.14})`);
};
/** [his place and pose, theirs, where it lands, how the fire swings]. */
const BEATS: [number, number, Pose, number, number, number, Pose, number, number, number, number, number][] = [
  [250, 214, PUNCH, 1, 440, 190, BENT, -1, 356, 176, -2.6, 0.6],
  [560, 150, KICK, -1, 372, 178, LIMP, 1, 440, 158, -0.6, -3.6],
  [320, 268, UPPER, 1, 404, 126, LIMP, -1, 366, 180, 1.9, -1.4],
  [520, 116, HEEL, -1, 400, 222, BENT, 1, 440, 160, -2.6, 1.2],
  [270, 150, KICK, 1, 470, 176, LIMP, -1, 396, 150, 2.4, -0.9],
];
const BEAT = 0.2;
const flurry: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = Math.min(BEATS.length - 1, Math.floor(u / BEAT)), v = u - n * BEAT, [mx, my, mp, mw, vx, vy, vp, vw, hx, hy, a0, a1] = BEATS[n], ink = v < 0.0334 ? [FLARE, { ...FLARE, blot: SOOT, rays: '#ffffff', me: '#ffffff', foe: '#ffffff' }][n % 2] : null, k = clamp(v / BEAT);
  if (ink) { fill(c, ink.bg); rays(c, hx, hy, ink.rays!, n); }
  else {
    fill(c, ramp(c, 0, 0, 0, H, '#c4300a', '#ff8a1e', '#ffd35a'));
    c.save(); c.translate(400, 190); c.rotate(t * 0.3); c.drawImage(SUN(), -330, -330, 660, 660); c.restore();
    jolt(c, t, 1 - k, 14);
  }
  const push = 26 * out(k);
  crescent(c, (mx + hx) / 2, (my + hy) / 2, 168, a0, a1, 62, 1, k * 0.8, ink ? [ink.blot] : [EMBER, FLAME, '#ffffff']);
  for (let i = 2; i > 0; i--) if (!ink) { c.globalAlpha = 0.28; actor(c, me, mx - mw * i * 26, my + i * 6, 3.1, mp, mw, 0, '#7a1405'); c.globalAlpha = 1; }
  actor(c, me, mx, my, 3.1, mp, mw, 0, ink ? ink.me : '#2a0502');
  actor(c, foe, vx + mw * push, vy - 6 * k, 3.1, vp, vw, mw * 0.3 * k, ink ? ink.foe : '#4a0a05');
  if (!ink) { spray(c, hx, hy, mw > 0 ? -0.2 : Math.PI + 0.2, 1.2, 300, 26, n * 9, k, '#ffffff', 6); boom(c, FIREBALL, hx, hy, 120, 0.1 + k * 0.8, n); spark(c, hx, hy, 1 - k, '255,190,90', 14); }
};
const wings: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = ease((u - 0.12) / 0.55), z = 1.14 - 0.14 * out(u / 1);
  fill(c, ramp(c, 0, 0, 0, H, '#2a0610', '#a8240c', '#ff9a2a'));
  c.save();
  c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  glow(c, GOLD, 400, 186, 430, 1);
  c.save(); c.translate(400, 186); c.rotate(t * 0.2); c.drawImage(SUN(), -300, -300, 600, 600); c.restore();
  for (let i = 0; i < 3; i++) bank(c, SMOKE, -120 + i * 300, 268 + (i % 2) * 24, 520, 170, 0.8);
  for (const s of [-1, 1]) for (const [a, l] of [[-0.86, 330], [-0.42, 300], [0.02, 220]]) { c.save(); c.translate(400, 176); c.scale(s, 1); c.rotate(lerp(1.35, a, k)); wing(c, l * (0.25 + 0.75 * k), t * 60 + l); c.restore(); }
  glow(c, GOLD, 400, 180, 110, 1);
  actor(c, me, 400, 192, 1.9, FLOAT, 1, 0, SOOT);
  spark(c, 402, 128, Math.sin(clamp((u - 0.5) / 0.4) * Math.PI), '255,200,90', 13);
  c.restore();
  actor(c, foe, 610 + u * 20, 330 + u * 26, 1.3, LIMP, -1, 1.1 + u, '#3a0705');
  embers(c, t, 50, 1.6);
};
const dive: Shot = (c, t, foe, _me, from) => {
  const u = t - from, k = clamp(u / 0.72), s = 0.16 + 2.5 * k ** 3.2;
  fill(c, ramp(c, 0, 0, 0, H, '#ffb03a', '#e2470f', '#3a0709'));
  c.save(); c.translate(400, 120); c.rotate(-t); c.drawImage(SUN(), -210, -210, 420, 420); c.restore();
  rays(c, 400, 150, 'rgba(60,6,4,0.75)', held(t, 7), 620);
  jolt(c, t, k, 12);
  glow(c, WHITE, 400, 150, 120 + 260 * k, 0.8);
  birdOfPrey(c, 400, 150 + 60 * k, s, t * 60);
  if (k < 0.9) actor(c, foe, 400, 300 + 20 * k, 1.5 + k, LIMP, -1, 1.35, SOOT);
};
const swallowed: Shot = (c, t, foe, _me, from) => {
  const n = held(t - from, 15), i = [0, 4, 5, 1, 3, 2][Math.min(5, n)]; // the dark ones, then the light ones
  if (i === 2 || i === 5) { fill(c, i === 2 ? '#ffffff' : '#000000'); actor(c, foe, 400, 214, 3.2, SMASHED, -1, 0.5, i === 2 ? '#000000' : '#ffffff'); return; }
  const [bg, bird, body] = i % 2 ? ['#ffffff', ['#0a0203', '#0a0203', '#0a0203'], '#ffffff'] : [SOOT, [EMBER, FLAME, BRIGHT], '#ffffff'];
  fill(c, bg as string);
  rays(c, 400, 200, bird[0], n, 640);
  birdOfPrey(c, 400, 196, 1.5 + n * 0.12, t * 60, bird as string[], '#ffffff', i % 2 ? '#ffffff' : SOOT);
  actor(c, foe, 400, 262, 2.5, SMASHED, -1, 0.5, body as string);
};
const LAND = still((c) => {
  fill(c, ramp(c, 0, 0, 0, H, '#040512', '#0d1030', '#2c1d4a', '#5a2a3a'));
  for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + hash(i) * 0.7})`; c.fillRect(hash(i + 3) * W, hash(i + 7) * 230, 1 + hash(i + 11), 1 + hash(i + 11)); }
  for (const [y, h, col, seed] of [[286, 60, '#1c1633', 1], [304, 44, '#120e24', 5], [330, 26, '#0a0816', 9]] as const) {
    c.fillStyle = col;
    c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) c.lineTo(x, y - h * (0.5 + 0.5 * Math.sin(x * 0.013 + seed)) * hash(seed) - hash(x + seed) * h * 0.4);
    c.lineTo(W, H); c.fill();
  }
});
const strike: Shot = (c, t, _foe, _me, from) => {
  const u = t - from, hit = u - 0.17, x = 430, y = 296;
  c.drawImage(LAND(), 0, 0, W, H);
  if (hit < 0) {
    const k = clamp(u / 0.17), bx = lerp(150, x, k), by = lerp(-60, y, k);
    c.fillStyle = 'rgba(255,190,90,0.9)'; poly(c, [bx - 330, by - 520], [bx + 7, by], [bx - 7, by + 5]);
    firebird(c, bx, by, 0.34, 0.9, t * 60);
    glow(c, GOLD, bx, by, 130, 1);
    return;
  }
  const k = out(hit / 0.5), r = 330 * k;
  jolt(c, t, clamp(1 - hit / 0.6), 14);
  glow(c, FIRE, x, y, 760 * k, 1);
  c.save(); c.beginPath(); c.rect(-50, -50, W + 100, y + 56); c.clip();
  const heat = clamp(hit / 1.1);
  for (let i = 0; i < 9; i++) { const a = -Math.PI * ((i + 0.5) / 9); boom(c, FIREBALL, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.5, r * 0.62, 0.08 + heat * 0.7 + hash(i) * 0.1, i + hit); }
  boom(c, FIREBALL, x, y - r * 0.2, r * 0.9, heat * 0.6, hit);
  c.globalAlpha = clamp(1 - hit / 0.3); c.fillStyle = ramp(c, 0, y - r * 2.4, 0, y, 'rgba(255,240,200,0)', '#fff6dc'); poly(c, [x - r * 0.1, y - r * 2.4], [x + r * 0.1, y - r * 2.4], [x + r * 0.22, y], [x - r * 0.22, y]); c.globalAlpha = 1;
  c.restore();
  glow(c, WHITE, x, y, r * 0.9, 0.9 * (1 - heat));
  wave(c, x, y + 6, r * 1.7, 12 * (1 - k) + 2, '#fff3d0', 0.16); wave(c, x, y + 6, r * 2.3, 7 * (1 - k) + 1, FLAME, 0.13);
  c.fillStyle = '#0a0406'; c.fillRect(-50, y + 14, W + 100, 200);
  streaks(c, 40, held(t, 7), [0, y + 14, W, 90], 160, 5, 'rgba(255,150,60,0.6)');
  if (hit < 0.1) rays(c, x, y - 30, hit < 0.05 ? '#050308' : '#ffffff', held(t, 7), 760);
  if (u > 0.72) fill(c, `rgba(255,248,226,${clamp((u - 0.72) / 0.12)})`);
};
/** He doesn't look back at it. */
const leaving: Shot = (c, t, _foe, me, from) => {
  const u = t - from, shut = clamp((u - 1.5) / 0.12);
  if (u > 1.7) { // out
    fill(c, '#000000');
    c.fillStyle = '#ffffff'; poly(c, [-20, 214], [400, 210], [W + 20, 214], [400, 218]);
    glow(c, GOLD, 330, 214, 500, 1); spark(c, 330, 214, clamp(1.6 - (u - 1.7) * 1.6), '255,150,50', 22);
    actor(c, me, 226, 246, 3.3, STANCE.ace, -1, 0, SOOT);
    return;
  }
  fill(c, ramp(c, 0, 0, 0, H, '#1a0306', '#8f1e08', '#ff8f22', '#ffe08a'));
  glow(c, GOLD, 560, 330, 520, 1);
  bank(c, SMOKE, 300, -30, 700, 300, 0.9); bank(c, SMOKE, -200, 0, 640, 260, 0.6);
  boom(c, FIREBALL, 600, 290, 330, 0.3 + u * 0.2, 0.4); boom(c, FIREBALL, 720, 330, 240, 0.4 + u * 0.2, 2);
  pyre(c, H + 6, 330, t, 0.95);
  wave(c, 560, 330, 170 + u * 260, 6, 'rgba(255,240,200,0.6)', 0.5);
  const s = 3.3, far = 6 + u * 46, x = 520 - far * s, y = 246; // he doesn't look back at it, and he doesn't hurry
  glow(c, GOLD, x + 60, y, 200, 0.4);
  actor(c, me, x, y, s, strolling('ace', far), -1, 0, SOOT);
  const p = joint(me, strolling('ace', far), 6, x, y, s, -1); if (shut < 1) lick(c, p[0], p[1], 11 * (1 - shut), -1.2, t * 60, 2.6);
  pyre(c, H + 26, 120, t, 1, 90);
  embers(c, t, 60, 1.3);
};

const paper = once(() => canvas(1, 1));
/** The picture catches fire from the middle, and what is left curls up in smoke. */
function burn(ctx: Ctx, w: number, h: number, age: number, last: HTMLCanvasElement, k: number) {
  if (age < 0) return;
  const [cv, c] = paper(), pw = Math.min(1280, w), ph = Math.round((h * pw) / w);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, pw, ph);
  c.drawImage(last, 0, 0, pw, ph);
  const holes = new Path2D();
  for (let i = 0; i < 11; i++) {
    const x = pw * (i ? hash(i * 3 + 1) : 0.52), y = ph * (i ? hash(i * 5 + 2) : 0.5), r = Math.max(0, k * 1.5 - (i ? 0.1 + hash(i) * 0.3 : 0)) * pw * 0.42;
    if (r < 2) continue;
    for (let j = 0; j <= 40; j++) { const a = (j / 40) * TAU, d = r * (0.8 + 0.2 * Math.sin(a * 3 + i) + 0.16 * hash(i * 40 + (j % 40))); holes[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); }
  }
  c.lineJoin = 'round';
  for (const [col, lw] of [['rgba(30,4,2,0.75)', 0.05], [EMBER, 0.026], [FLAME, 0.014], ['#ffffff', 0.006]] as const) { c.strokeStyle = col; c.lineWidth = lw * pw; c.stroke(holes); }
  c.globalCompositeOperation = 'destination-out';
  c.fill(holes);
  ctx.globalAlpha = clamp((1 - k) * 4);
  ctx.drawImage(cv, 0, 0, w, h);
}

const ROUNDS = 2.5, MORE = ROUNDS + 0.85;
export const ACE: Scene = {
  shots: [[0.95, ember], [1.75, eyes], [1.75 + ROUNDS, rounds], [1.75 + MORE, cross], ...([[2.45, gut], [3.25, rise], [3.25 + BEAT * BEATS.length, flurry], [5.25, wings], [5.97, dive], [6.37, swallowed], [7.21, strike]] as [number, Shot][]).map(([at, shot]): [number, Shot] => [at + MORE, shot]), [Infinity, leaving]],
  parts: [RING, INFERNO, SMOKE, SUN, LAND, ...FIREBALL, ...FIRES],
  leave: burn,
};
