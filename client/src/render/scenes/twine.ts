// Curtain Call: tonight's leading part has not been told how it ends.
import { strolling } from '../life';
import { facePunch, melee } from './melee';
import { joint, shade } from './stage';
import { actor, BENT, bleed, blot, clamp, closeUp, CROSS, cut, ease, fill, H, held, jolt, lerp, LIMP, out, ramp, rays, SMASHED, spark, steady, still, streaks, strobe, W, type Ink, type Scene, type Shot, type Who } from '../cinema';
import { glow } from '../downpour';
import { type Pt } from '../kj';
import { hash, poly, TAU, type Ctx } from '../paint';
import { solvePose } from '../figure';
import { ROSTER } from '../../sim/characters';
import { lerpPose } from '../motion';
import { FLINCH, STANCE, type Pose } from '../poses';
import { ELEMENT, thread } from '../powers';
import { CHANDELIER, DRAPE, glove, GREEN, shears, THEATRE, WHITE } from '../sets';

const [MOSS, SILK] = ELEMENT.twine;
const BLACK = '#06030b', VELVET = '#4a0a22';
const STAGE: Ink = { bg: BLACK, blot: SILK, rays: '#ffffff', me: '#ffffff', foe: '#ffffff' }, PLAY: Ink = { bg: '#f6f1e4', blot: BLACK, rays: BLACK, me: MOSS, foe: '#f6f1e4' }, ENCORE: Ink = { bg: '#c3142a', blot: '#ffffff', rays: BLACK, me: BLACK, foe: BLACK };

/** Where their hands, feet and head are on screen when they are drawn with `actor`. */
function joints(w: Who, x: number, y: number, s: number, pose: Pose, way: number, rot = 0): Pt[] {
  const p = solvePose(pose, ROSTER[w.char].body, true), [ca, sa] = [Math.cos(rot), Math.sin(rot)];
  return [4, 6, 0, 8, 10].map((i) => { const [px, py] = [p[i][0] * way * s, (30 - p[i][1]) * s]; return [x + px * ca - py * sa, y + px * sa + py * ca]; });
}
/** Threads from `ends` down to them; `pull` 1 is as tight as they go. */
function strung(c: Ctx, on: Pt[], ends: Pt[], pull: number, t: number, w = 1.8, n = 5) { on.slice(0, n).forEach((p, i) => { const e = ends[i % ends.length]; thread(c, e[0], e[1], p[0], p[1], (1 - pull) * 30 * Math.sin(t * 6 + i), w); }); }
/** The stalls: heads in rows, and here and there a pair of eyes. */
function house(c: Ctx, t: number, y = H - 26, n = 13, awake = 0.6, color = BLACK) {
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n) * W + (hash(i) - 0.5) * 16, r = 21 + hash(i + 3) * 5, b = y + Math.sin(t * 2.4 + i * 1.7) * 2;
    c.fillStyle = color; c.beginPath(); c.arc(x, b, r, 0, TAU); c.rect(x - r * 1.35, b + r * 0.7, r * 2.7, 60); c.fill();
    if (hash(i + 7) < awake && hash(i + held(t, 2)) > 0.12) { c.fillStyle = SILK; for (const d of [-7, 7]) poly(c, [x + d - 5, b - 1], [x + d, b - 5], [x + d + 5, b - 1], [x + d, b + 2]); }
  }
}
/** A cone of light from above. */
function lamp(c: Ctx, x0: number, x1: number, y: number, w: number, a = 1, rgb = '255,246,214') {
  c.save(); c.globalAlpha *= a; c.globalCompositeOperation = 'lighter';
  c.fillStyle = ramp(c, 0, -10, 0, y, `rgba(${rgb},0.55)`, `rgba(${rgb},0.12)`); poly(c, [x0 - 12, -10], [x0 + 12, -10], [x1 + w, y], [x1 - w, y]);
  c.fillStyle = `rgba(${rgb},0.4)`; c.beginPath(); c.ellipse(x1, y, w, w * 0.17, 0, 0, TAU); c.fill();
  c.restore();
}
const drapes = (c: Ctx, open: number) => { for (const s of [-1, 1]) { c.save(); c.translate(400, 0); c.scale(s, 1); c.drawImage(DRAPE(), 400 * open - 4, -14, 440, 430); c.restore(); } };
const BOARDS = still((c) => {
  fill(c, ramp(c, 0, 0, 0, H, '#08040f', '#160b22', '#2b1626'));
  c.fillStyle = ramp(c, 0, 286, 0, H, '#5a3426', '#1c0d12'); c.fillRect(0, 286, W, H);
  c.strokeStyle = 'rgba(8,3,10,0.7)'; c.lineWidth = 2;
  c.beginPath(); for (let i = -16; i <= 16; i++) { c.moveTo(400 + i * 34, 286); c.lineTo(400 + i * 92, H); } c.stroke();
});

const lights: Shot = (c, t, foe) => {
  const on = t > 0.2, k = clamp((t - 0.2) / 0.12), look: Pose = [2, -14, 24, 20, 30, -10, 6, 12, 8];
  fill(c, '#000000');
  if (on) {
    c.globalAlpha = hash(held(t, 7)) > 0.4 || k >= 1 ? 1 : 0.3;
    c.drawImage(BOARDS(), 0, 0, W, H); fill(c, 'rgba(4,1,8,0.55)');
    lamp(c, 400, 400, 330, 150);
    c.globalAlpha = 1;
    actor(c, foe, 400, 246, 2.7, t > 0.7 ? [-8, -50, 60, 70, 70, -14, 12, 20, 24] : look, t > 0.62 ? -1 : 1);
    if (k < 1) glow(c, WHITE, 400, 0, 260, 1 - k);
  }
  house(c, t, H - 22, 13, on ? 0.7 : 1);
};
const HANG: Pose = [0, -106, 8, 106, 8, -14, 14, 14, 20], SLACK: Pose = [4, -20, 20, 24, 20, -10, 8, 12, 10];
/** One after another they find their places. */
const attach: Shot = (c, t, foe, _, from) => {
  const u = t - from, n = Math.min(5, Math.floor(u / 0.13)), v = (u - n * 0.13) / 0.13, up = ease((u - 0.65) / 0.16);
  const lifted = (i: number) => (n > i ? 1 : 0), pose = SLACK.map((q, i) => lerp(q, HANG[i], i < 3 ? lifted(0) : i < 5 ? lifted(1) : up)) as Pose, y = 250 - 34 * up;
  c.drawImage(BOARDS(), 0, 0, W, H); fill(c, 'rgba(4,1,8,0.4)');
  lamp(c, 400, 400, 334, 170);
  const on = joints(foe, 400, y, 3.5, pose, 1), tops: Pt[] = [[250, -20], [550, -20], [400, -20], [330, -20], [470, -20]];
  if (u < 0.65 && v < 0.25 && n) { const p = on[n - 1]; rays(c, p[0], p[1], SILK, n, 420); }
  jolt(c, t, u < 0.65 ? 1 - v : 1 - clamp((u - 0.65) / 0.2), 7);
  actor(c, foe, 400, y, 3.5, pose, 1);
  strung(c, on, tops, u > 0.65 ? 1 : 0.7, t, 2.4, n);
  if (n < 5) { const p = on[n], e = tops[n], q = clamp(v * 1.4); thread(c, e[0], e[1], lerp(e[0], p[0], q), lerp(e[1], p[1], q), 26 * (1 - q), 2.4); }
  for (let i = 0; i < n; i++) { glow(c, GREEN, ...on[i], 34, 0.9); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(...on[i], 4, 0, TAU); c.fill(); }
  if (u > 0.65) { spark(c, 400, 60, 1 - clamp((u - 0.65) / 0.2), '80,255,160', 14); for (const p of on) spark(c, ...p, (1 - clamp((u - 0.65) / 0.2)) * 0.4, '80,255,160', 9); }
};
/** The bar he works them with. */
function bar(c: Ctx, x: number, y: number, tilt: number): Pt[] {
  c.save(); c.translate(x, y); c.rotate(tilt);
  for (const [col, w] of [['#12080a', 34], ['#8a5230', 24], ['#d99a5a', 7]] as const) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(-230, col === '#d99a5a' ? -6 : 0); c.lineTo(230, col === '#d99a5a' ? -6 : 0); if (w !== 7) { c.moveTo(0, -34); c.lineTo(0, 40); } c.stroke(); }
  c.restore();
  return [-220, 220, 0, -110, 110].map((d) => [x + Math.cos(tilt) * d, y + Math.sin(tilt) * d + 14]);
}
const maestro: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = ease(u / 0.75), tilt = Math.sin(t * 5) * 0.1 * k;
  c.save(); const z = 1.5 - 0.46 * k; c.translate(400, 330); c.scale(z, z); c.translate(-400, -330);
  c.drawImage(THEATRE(), -20, -40, W + 40, 473);
  fill(c, 'rgba(6,3,11,0.45)');
  glow(c, GREEN, 400, 90, 420, 0.7);
  // He has been behind the scenery all along.
  c.save(); c.globalAlpha = clamp(k * 1.6);
  closeUp(c, me, 372, 92, 142, 'angry', 0.02, false, { color: '#0d1a14', shade: '#04080a', light: '#1f5a3e', rim: SILK });
  for (const x of [452, 360]) glow(c, GREEN, x, 86, 60, 0.9);
  c.restore();
  const by = 196 - 10 * k, ends = bar(c, 400, by, tilt), y = 306 + Math.sin(t * 5) * 6, pose = HANG.map((q, i) => q + (i === 2 || i === 4 ? 20 * Math.sin(t * 9 + i) : 0)) as Pose;
  strung(c, joints(foe, 400, y, 1, pose, 1), ends, 1, t, 1.3);
  actor(c, foe, 400, y, 1, pose, 1);
  for (const s of [-1, 1]) { c.save(); c.translate(400 + s * 226, by - 62 + s * tilt * 220); c.scale(0.95, 0.95); glove(c, 0, 0, s, t * 60, 0.6); c.restore(); }
  c.restore();
  c.globalAlpha = 1 - k * 0.9; drapes(c, 0.35 + 0.6 * k); c.globalAlpha = 1;
  house(c, t, H - 12, 13, 1);
  if (u > 0.5) for (const x of [452, 360]) spark(c, 400 + (x - 400) * 1.06, 80, Math.sin(clamp((u - 0.5) / 0.35) * Math.PI) * 0.8, '80,255,160', 8);
};
const rigged = (c: Ctx) => { c.drawImage(BOARDS(), -W * 0.1, -H * 0.1 + 4, W * 1.2, H * 1.2); c.save(); c.globalAlpha = 0.95; for (const s of [-1, 1]) { c.save(); c.translate(400, -10); c.scale(s * 1.1, 1.1); c.drawImage(DRAPE(), 300, 0, 440, 430); c.restore(); } c.restore(); lamp(c, 180, 330, 336, 150, 0.9, '94,255,160'); lamp(c, 640, 490, 336, 150, 0.9, '255,90,130'); };
/** He doesn't have to touch them for it. */
const why = facePunch({ own: true, at: 0.24, back: (c, t) => { fill(c, ramp(c, 0, 0, W, 0, '#0a0610', VELVET, '#1a0a1c')); lamp(c, 640, 560, 420, 260, 0.9); for (let i = 0; i < 7; i++) thread(c, 60 + i * 120, -20, 40 + i * 122, H + 20, 14 * Math.sin(t * 5 + i), 1.6); }, drawings: [STAGE, PLAY], color: SILK, hand: (c, x, y, _r, t, k) => { for (const [dx, dy, tx] of [[-4, -30, 250], [-84, -34, 120], [-170, -20, -10], [-280, 4, -150]]) { thread(c, tx, -20, x + dx, y + dy, 10 * Math.sin(t * 30 + dx) * (1 - k), 3.4); glow(c, GREEN, x + dx, y + dy, 34, 1); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x + dx, y + dy, 4.5, 0, TAU); c.fill(); } } });
/** The part of the evening he plays himself. */
const duet = melee([
  { at: 0.26, move: 'a1', x: 290, way: 1, foe: 400, react: FLINCH.head },
  { at: 0.48, move: 'a2', x: 312, way: 1, foe: 424, react: FLINCH.belly },
  { at: 0.74, move: 'low', x: 330, way: 1, foe: 440, react: FLINCH.down, rot: 0.2 },
  { at: 1.02, move: 'rush', x: 540, way: -1, foe: 440, react: FLINCH.head },
  { at: 1.3, move: 'up', x: 520, way: -1, foe: 430, lift: 70, react: FLINCH.lift, rot: 0.2, heavy: true },
  { at: 1.6, move: 'dive', x: 340, y: 150, way: 1, foe: 430, lift: 30, react: FLINCH.down, rot: 0.6, heavy: true },
], { back: rigged, front: (c, t) => house(c, t * 3, H - 8, 13, 1), end: [520, -6, 1.45], dust: '#5a3426' });
const STEPS: [Pose, number, number, string][] = [
  [[-26, -140, 10, 60, 80, -60, 20, 60, 10], 1, -0.16, '255,80,120'], [[24, 110, 60, 150, 20, 30, 90, -40, 10], -1, 0.2, '90,255,170'],
  [[-34, -100, 90, 160, 10, 80, 100, -20, 6], 1, 0.12, '120,140,255'], [[10, 170, 10, -170, 10, -70, 6, 70, 6], -1, -0.1, '255,200,90'],
  [[40, 60, 90, 130, 60, -90, 40, 20, 60], 1, 0.26, '255,80,120'], [[-20, -60, 120, 120, 90, 60, 100, 30, 100], -1, -0.24, '90,255,170'],
];
const STEP = 0.26;
/** On the beat. What happens to them happens on the wall behind, much bigger. */
const dance: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = Math.min(STEPS.length - 1, Math.floor(u / STEP)), v = u - n * STEP, k = clamp(v / STEP), [pose, way, rot, rgb] = STEPS[n], x = 400 + (n % 2 ? 90 : -90) * (1 - 0.16 * k), y = 238 - 26 * Math.sin(k * Math.PI);
  if (v < 0.034) { const ink = [STAGE, { ...STAGE, rays: '#c3142a', blot: '#ffffff', foe: BLACK }][n % 2]; fill(c, ink.bg); blot(c, x, 200, 150, 110, 220, n * 3, ink.blot); rays(c, x, 200, ink.rays!, n, 700); actor(c, foe, x, y, 3, pose, way, rot, ink.foe); return; }
  c.drawImage(BOARDS(), 0, 0, W, H);
  fill(c, `rgba(${rgb},0.34)`);
  // The shadows: a huge hand in it, or a blade.
  c.save(); c.globalAlpha = 0.72;
  const hx = 400 + (n % 2 ? 230 : -230);
  actor(c, me, hx, 160, 5.2, n % 2 ? [30, -60, 100, 96, 0, -40, 10, 46, 40] : [-20, 160, 0, 150, 14, -26, 20, 40, 30], n % 2 ? -1 : 1, 0, BLACK);
  actor(c, foe, 400 + (n % 2 ? -110 : 110), 176, 4.6, n % 3 ? BENT : LIMP, n % 2 ? 1 : -1, (n % 2 ? -1 : 1) * 0.3 * k, BLACK);
  if (n % 3 === 2) cut(c, 400, 160, 0.7, 13, 1 - k, [BLACK], 500);
  c.restore();
  lamp(c, 400 + (n % 2 ? 300 : -300), x, 336, 130, 1, rgb); lamp(c, 400, x, 336, 90, 0.7);
  jolt(c, t, 1 - k, 9);
  const on = joints(foe, x, y, 3, pose, way, rot), ends: Pt[] = [[x - 130, -10], [x + 130, -10], [x, -10], [x - 60, -10], [x + 60, -10]];
  strung(c, on, ends, 1 - 0.7 * k, t, 2);
  actor(c, foe, x, y, 3, pose, way, rot);
  if (n % 2) bleed(c, x, y - 60, way > 0 ? -0.4 : Math.PI + 0.4, k, n, 0.6);
  house(c, t * 3, H - 14 - 10 * Math.sin(k * Math.PI), 13, 1);
};
const tighten: Shot = (c, t, foe, _, from) => {
  const u = t - from, k = clamp((u - 0.2) / 0.45);
  strobe(c, u, [400, 190], [STAGE, ENCORE, PLAY], (ink) => {
    const s = 4.1, on = joints(foe, 400, 226, s, CROSS, 1, 0), ends: Pt[] = [[-20, 60], [W + 20, 60], [400, -20], [-20, H + 10], [W + 20, H + 10]];
    if (ink) { c.strokeStyle = ink.foe; c.lineWidth = 3; c.beginPath(); on.forEach((p, i) => { for (const d of [0, 16]) { c.moveTo(ends[i][0], ends[i][1] + d); c.lineTo(...p); } }); c.stroke(); }
    else for (const d of [0, 14, -14]) strung(c, on, ends.map(([a, b]) => [a, b + d * 3] as Pt), 1, t, 2);
    actor(c, foe, 400, 226, s, CROSS, 1, ink ? 0 : Math.sin(t * 70) * 0.012, ink?.foe);
    if (!ink) for (const p of on) { spark(c, ...p, 1 - k, '80,255,160', 12); }
  }, () => { fill(c, ramp(c, 0, 0, 0, H, '#12040f', VELVET, '#12040f')); glow(c, GREEN, 400, 190, 420, 0.8); streaks(c, 40, held(t, 7), [0, 0, W, H], 220, 5, 'rgba(94,255,160,0.4)'); }, 3);
};
/** The game children play with a loop of string. */
const CRADLE: [Pt, Pt][] = [[[-1, -0.8], [1, 0.7]], [[-1, 0.8], [1, -0.7]], [[-1, -0.35], [1, 0.95]], [[-1, 0.35], [1, -0.95]], [[-1, -1], [1, -0.2]], [[-1, 1], [1, 0.2]], [[-1, 0], [1, 0]]];
const cradle: Shot = (c, t, foe, _, from) => {
  const u = t - from, k = ease(u / 0.6), w = lerp(180, 292, k), hum = Math.sin(t * 90) * 3 * (1 - clamp((u - 0.7) / 0.25));
  fill(c, ramp(c, 0, 0, 0, H, '#04070a', '#0b3322', '#04070a'));
  glow(c, GREEN, 400, 196, 460, 0.8);
  for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(200,255,225,0.5)'; c.fillRect(hash(i) * W, (hash(i + 4) * H + t * 20) % H, 1.6, 1.6); }
  const line = ([a, b]: [Pt, Pt]): [Pt, Pt] => [[400 + a[0] * w, 196 + a[1] * 118], [400 + b[0] * w, 196 + b[1] * 118]];
  CRADLE.forEach((l, i) => { const [a, b] = line(l); if (i % 2) thread(c, ...a, ...b, hum * (i % 3 ? 1 : -1), 2.6); });
  actor(c, foe, 400, 216, 2.1, CROSS, 1, 0.24 * Math.sin(u * 3));
  CRADLE.forEach((l, i) => { const [a, b] = line(l); if (!(i % 2)) thread(c, ...a, ...b, hum * (i % 3 ? 1 : -1), 2.6); });
  for (const s of [-1, 1]) { c.save(); c.translate(400 + s * (w + 118), 196); c.rotate((s * Math.PI) / 2); c.scale(1.5, 1.5); glove(c, 0, -44, s, t * 30, 0.4); c.restore(); }
  const blade = clamp((u - 0.62) / 0.3);
  if (blade > 0) { c.save(); c.translate(lerp(980, 560, ease(blade)), lerp(-140, 60, ease(blade))); c.rotate(-0.55); c.scale(0.92, 0.92); shears(c, 0, 0, 0.34); c.restore(); spark(c, 360, 170, Math.sin(blade * Math.PI) * 0.7, '255,255,255', 8); }
};
const snip: Shot = (c, t, foe, _, from) => {
  const u = t - from, n = held(u, 15);
  if (u < 0.2) { // both blades, right in front of the eye
    const k = clamp(u / 0.14) ** 2;
    fill(c, BLACK); glow(c, GREEN, 400, 195, 400, 1);
    for (let i = 0; i < 9; i++) thread(c, -20, 60 + i * 34, W + 20, 90 + i * 26, 0, 3);
    for (const s of [-1, 1]) { c.save(); c.translate(400, 195); c.scale(1, s); c.translate(0, -lerp(230, 0, k)); c.fillStyle = BLACK; poly(c, [-460, -300], [460, -300], [460, 10], [-460, -46]); c.fillStyle = ramp(c, 0, -220, 0, 0, '#4a5068', '#dfe6f4', '#ffffff'); poly(c, [-460, -300], [460, -300], [460, 0], [-460, -56]); c.restore(); }
    return;
  }
  const ink = steady([STAGE, { ...PLAY, blot: '#c3142a', foe: BLACK }, ENCORE, { ...PLAY, blot: MOSS, foe: BLACK }, STAGE])[(n - 3) % 5];
  fill(c, ink.bg);
  cut(c, 400, 190, -0.12, 26, 1, [ink.blot]);
  rays(c, 400, 190, ink.rays!, n, 720);
  for (let i = 0; i < 16; i++) { const a = hash(i) * TAU, d = 70 + (n - 2) * 46 * hash(i + 3), x = 400 + Math.cos(a) * d * 1.5, y = 190 + Math.sin(a) * d; c.strokeStyle = ink.foe; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 40 * Math.cos(i), y + 40 * Math.sin(i * 2), x + Math.cos(a) * 90, y + Math.sin(a) * 90); c.stroke(); }
  actor(c, foe, 400, 214 + (n - 3) * 5, 3.3, n % 2 ? SMASHED : LIMP, -1, 0.3 * n, ink.foe);
};
/** He takes his bow. */
const bow: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = ease(u / 0.35), up = ease((u - 0.85) / 0.25);
  c.drawImage(BOARDS(), 0, 0, W, H);
  c.save(); c.globalAlpha = 0.9; c.drawImage(CHANDELIER(), 310, -30, 180, 180); c.restore();
  fill(c, 'rgba(6,2,12,0.35)');
  lamp(c, 230, 400, 338, 140); lamp(c, 570, 400, 338, 140); lamp(c, 640, 636, 344, 90, 0.5, '120,255,180');
  actor(c, foe, 636, 318, 1.9, [86, 118, -20, 150, -24, -84, 10, -92, 26], -1);
  strung(c, joints(foe, 636, 318, 1.9, [86, 118, -20, 150, -24, -84, 10, -92, 26], -1), [[560, 356], [720, 350], [690, 366], [600, 372], [750, 362]], 0, 1, 1.8);
  const pose = lerpPose(STANCE.twine, [64, -96, 14, 76, 88, -20, 6, 16, 14], k * (1 - up));
  actor(c, me, 386, 236, 3, pose, 1);
  for (let i = 0; i < 34; i++) { const y = ((t * (110 + hash(i) * 150) + hash(i + 4) * 500) % 460) - 30, x = hash(i + 8) * W + Math.sin(t * 3 + i) * 18, r = 3 + hash(i + 2) * 4; c.save(); c.translate(x, y); c.rotate(t * 3 + i); c.fillStyle = i % 4 ? '#e0243f' : '#ffd9df'; c.beginPath(); c.ellipse(0, 0, r * 1.5, r * Math.abs(Math.sin(t * 4 + i)) + 0.6, 0, 0, TAU); c.fill(); c.restore(); }
  drapes(c, lerp(0.98, 0.3, ease((u - 0.75) / 0.5)));
  house(c, t * 4, H - 16, 13, 1);
};

/** In front of the curtain, on his way out. The other half of the act comes along whether it can or not. */
const exit: Shot = (c, t, foe, me, from) => {
  const u = t - from, far = 4 + u * 46, s = 2.9, x = 330 + far * s, y = 326 - 30 * s, dx = x - 214, look2 = ease((u - 0.75) / 0.2) * (1 - ease((u - 1.25) / 0.2));
  fill(c, BLACK); drapes(c, 0);
  c.fillStyle = ramp(c, 0, 318, 0, H, '#6b3e2a', '#1c0d12'); c.fillRect(0, 318, W, H); c.fillStyle = 'rgba(255,200,120,0.5)'; c.fillRect(0, 317, W, 2.4);
  fill(c, 'rgba(6,2,12,0.42)');
  lamp(c, 400 + (x - 400) * 0.4, x - 40, 340, 170); glow(c, GREEN, x, y, 170, 0.35);
  shade(c, x, 62, 329); shade(c, dx, 90, 336);
  const limp: Pose = [84, 150 + 4 * Math.sin(t * 9), 10, 128, 20, -80, 14, -92, 22], held2 = joint(foe, limp, 6, dx, 296, 2.1, 1, 0), walk = strolling('twine', far), pose = walk.map((q, i) => (i === 1 ? -34 : i === 2 ? 14 : i === 10 ? q - 8 * look2 : q)) as Pose, hand = joint(me, pose, 4, x, y, s, 1);
  actor(c, foe, dx, 296, 2.1, limp, 1);
  for (const d of [-3, 0, 3]) thread(c, hand[0], hand[1], held2[0] + d * 2, held2[1], 8 * Math.sin(t * 11 + d), 2.4);
  actor(c, me, x, y, s, pose, 1);
  for (let i = 0; i < 26; i++) { const ry = ((t * (90 + hash(i) * 130) + hash(i + 4) * 500) % 460) - 30, rx = hash(i + 8) * W + Math.sin(t * 3 + i) * 18, r = 3 + hash(i + 2) * 4; c.save(); c.translate(rx, ry); c.rotate(t * 3 + i); c.fillStyle = i % 4 ? '#e0243f' : '#ffd9df'; c.beginPath(); c.ellipse(0, 0, r * 1.5, r * Math.abs(Math.sin(t * 4 + i)) + 0.6, 0, 0, TAU); c.fill(); c.restore(); }
  house(c, t * 4, H + 6, 13, 1);
};

/** Painted on a cloth, held up by two strings. One goes, then the other. */
function drop(ctx: Ctx, w: number, h: number, age: number, last: HTMLCanvasElement) {
  if (age < 0) return;
  const swing = age < 4 ? 0 : 0.5 * (1 - Math.cos(Math.min(1, (age - 4) / 13) * Math.PI)) * 0.62, f = Math.max(0, age - 17), y = (f * f * 0.7 * h) / 900;
  ctx.save();
  ctx.translate(w * 0.94, h * 0.05 + y); ctx.rotate(-swing - f * 0.004); ctx.translate(-w * 0.94, -h * 0.05);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'rgba(6,2,12,0.55)'; ctx.fillRect(w * 0.012, h * 0.02, w, h);
  ctx.drawImage(last, 0, 0);
  ctx.strokeStyle = '#8a5230'; ctx.lineWidth = h * 0.018; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.moveTo(0, h); ctx.lineTo(w, h); ctx.stroke();
  ctx.restore();
  if (age < 17) thread(ctx, w * 0.94, -h * 0.1, w * 0.94, h * 0.05, 0, w / 700);
  for (const [at, x] of [[4, 0.06], [17, 0.94]]) if (age >= at && age < at + 14) { const q = (age - at) / 14; thread(ctx, w * x, -h * 0.1, w * (x + 0.05 * Math.sin(q * 9)), h * (0.05 - 0.16 * q), 30 * q, w / 700); }
}

export const TWINE: Scene = {
  shots: [[0.95, lights], [1.86, attach], [2.96, maestro], [3.76, why], [5.66, duet], [5.66 + STEP * STEPS.length, dance], [7.86, tighten], [8.84, cradle], [9.42, snip], [10.62, bow], [Infinity, exit]],
  parts: [THEATRE, DRAPE, CHANDELIER, BOARDS],
  leave: drop,
};
