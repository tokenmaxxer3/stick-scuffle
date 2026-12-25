// Firebird: Ace's cutscene. He catches a spark, gets careless, and goes down. What gets up again has wings.
// It happens in a ring above the clouds, in one night: he goes to fetch the morning himself.
import { blot, clamp, crescent, ease, fill, H, held, jolt, lerp, mix, out, ramp, rays, spray, steady, streaks, track, W, wave, type Ink, type Scene, type Shot, type Who } from '../cinema';
import { canvas, glow, halo } from '../downpour';
import { burn, stream } from '../fire';
import { gush, POOL } from '../gore';
import { ink, tube, type Pt } from '../kj';
import { calm, hash, once, poly, TAU, type Ctx } from '../paint';
import { ELEMENT } from '../powers';
import { AFAR, AFAR_DAY, bird, bone, bowl, DECK, DECK_DAY, DEEP, feather, FEATHERS, FIRELIT, FIRELIT_SOFT, FL, MAT, MAT_H, MAT_W, MORNING, NIGHT, NIGHT_SOFT, place, ropes } from '../ring';
import { breath } from '../sen';
import { fireball, FIREBALL, FIRES } from '../sets';
import { ace, ACES, blazing, brand, HEAT, mien, pinions, SHINE, skin, tails, tape, tintOf, type Boxer, type Mien } from './corner';
import { between, mimic, play, type Draw, type Dread } from './drawn';
import { YOU } from './keys';
import { claw, cutout, fist, hand, loose, MAD, man, mouthOf, N, open, piece, ROAR, them, WARM, where, type Hand, type Tone } from './near';
import { foe as F } from './sheath';
import { look, PUFFS, smoke } from './stage';

const [EMBER, FLAME, BRIGHT] = ELEMENT.ace, SOOT = '#140304', INKY = '#0c0716', SUNNY = halo('255,226,150');
/** Impact frames: when it is his face, and when it is theirs. */
const NUMB: Ink[] = [{ bg: '#07060f', blot: '#1d2152', rays: '#3a4190', me: '#8f97d8', foe: '#ffffff' }, { bg: '#3a4190', blot: '#c9d0ff', rays: '#07060f', me: '#07060f', foe: '#ffffff' }, { bg: '#ffffff', blot: '#07060f', rays: '#07060f', me: '#ffffff', foe: '#8f97d8' }];
const HOT: Ink[] = steady([{ bg: SOOT, blot: EMBER, rays: BRIGHT, me: '#ffffff', foe: '#ffd9a0' }, { bg: EMBER, blot: FLAME, rays: BRIGHT, me: SOOT, foe: SOOT }, { bg: '#fff7dc', blot: EMBER, rays: SOOT, me: SOOT, foe: SOOT }]);
/** Their drawings that aren't in keys.ts. */
const WIND = N([-10, 74], [-2, 46], -0.1, 0.3, [-26, 54, -1], fist(), [8, 58, -1], fist(), [12, 32, 1.5], [-6, 0, 0.7]), SWING = N([18, 72], [0, 45], 0.1, 0.1, [6, 54, -1.2], fist(), [54, 74, 0], fist(), [20, 0, 1], [-28, 0, 0.4]);
const LOW = N([24, 46], [-10, 34], 0.5, 0.7, [-6, 24, -1], fist(), [18, 24, -0.9], fist(), [18, 0, 1.2], [-32, 0, 0.9]), HAUL = N([18, 70], [-2, 45], 0.1, 0.1, [56, 74, 0.35], fist(), [-6, 48, -1.1], fist(), [22, 0, 1], [-32, 2, 0.4]);
/** Around a fist, on the way down. */
const FOLD = N([14, 74], [-14, 46], 0.7, 0.1, [50, 92, 0.3], open(0.2), [30, 100, 0.3], open(0.2), [46, 30, 0.5], [40, 14, 0.6]);
const DEAD = N([-30, 9], [2, 9], -0.3, -0.1, [-48, 3, 0.4], loose(), [-22, 0, -0.8], loose(), [46, 4, 0.2], [42, 0, 0.3]);

/** Sparks on their way up, out of (x0, x1); a few of them, and small, so they stay behind what counts. */
function sparks(c: Ctx, t: number, n: number, [x0, x1]: Pt, y: number, high: number, size = 1, seed = 0) {
  for (let i = 0; i < n; i++) {
    const k = ((t * (0.35 + 0.5 * hash(i + seed)) + hash(i + seed + 40)) % 1 + 1) % 1, r = size * (0.8 + 2.2 * hash(i + seed + 120) ** 3) * (1 - k * 0.6);
    c.globalAlpha = clamp((1 - k) * 2) * clamp(k * 8); c.fillStyle = i % 3 ? FLAME : BRIGHT; c.beginPath(); c.arc(lerp(x0, x1, hash(i + seed + 80)) + Math.sin(t * 2.4 + i) * 12 * size, y - high * k, r, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}
/** The fires on the four posts, each as high as `k` says. */
const lamps = (c: Ctx, t: number, k: number[]) => k.forEach((q, n) => { if (q <= 0) return; const [x, y] = bowl(n), r = (n < 2 ? 6.4 : 9) * q; glow(c, SHINE, x, y - r, r * 11, 0.8); for (const [dx, m, l] of [[-0.6, 0.7, 3.4], [0.6, 0.66, 3.2], [0, 1, 4]]) burn(c, x + dx * r, y, r * m, -Math.PI / 2, t * 60 + n * 9 + dx * 10, l); });
/** A fist lands: a star of fire, sparks, and a ring in the air. */
function smack(c: Ctx, x: number, y: number, k: number, r: number, seed: number, ang = 0) {
  if (k < 0 || k >= 1) return;
  const q = 1 - k; glow(c, SHINE, x, y, r * 2.6 * q, 0.95);
  for (const [n, m] of [[0, 1.12], [1, 0.95], [2, 0.7], [3, 0.42]] as const) { c.fillStyle = HEAT[n]; for (let i = 0; i < 10; i++) { const a = ang + (i / 10) * TAU + hash(seed + i) * 0.4, l = r * m * (0.6 + 0.9 * hash(seed + i * 3) ** 1.6) * (0.5 + 0.6 * out(k * 4)), w = 0.3 * q; poly(c, [x + Math.cos(a) * l, y + Math.sin(a) * l], [x + Math.cos(a + w) * r * 0.3 * m, y + Math.sin(a + w) * r * 0.3 * m], [x + Math.cos(a - w) * r * 0.3 * m, y + Math.sin(a - w) * r * 0.3 * m]); } }
  spray(c, x, y, ang, 1.1, r * 2.6, 12, seed, k, FLAME, r * 0.07); c.globalAlpha = 0.8 * q; wave(c, x, y, r * (0.3 + 1.5 * out(k)), r * 0.05 * q + 0.3, BRIGHT); c.globalAlpha = 1;
}
/** What a fist leaves in the air behind it, from one place to the other. */
const trail = (c: Ctx, [x0, y0]: Pt, [x1, y1]: Pt, r: number, a: number, t: number) => { if (a <= 0) return; c.save(); c.globalAlpha = clamp(a); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); stream(c, 0, 0, Math.hypot(x1 - x0, y1 - y0), r, t * 60); c.restore(); };
const veil = (c: Ctx, color: string, a: number) => { if (a <= 0) return; const was = c.globalAlpha; c.globalAlpha = was * Math.min(1, a); c.fillStyle = color; c.fillRect(-W * 2, -H * 2, W * 6, H * 6); c.globalAlpha = was; };
/** A tone in the dark: `k` 0..1 how much light falls on it. */
const lamp = (t: Tone, k: number): Tone => (k >= 1 ? t : { color: mix('#0b0509', t.color, k), shade: mix('#070306', t.shade, k), light: mix('#170a10', t.light, k), line: '#050205' });

/**
 * His hand closes on a light. It is how he begins, and how he ends the night.
 * The wrist is at (x, y), `r` is how big the palm is, `shut` 0..1 how far it has closed, `lit` how much light there is to see it by, `leak` how much of that gets out between the fingers.
 */
function clutch(c: Ctx, x: number, y: number, r: number, shut: number, lit: number, leak: number) {
  const T = lamp(skin(1), lit), B = lamp(tape(1), lit), up: Pt = [r * 0.02, -r * 0.09], line = r * 0.07;
  piece(c, tube([[x - r * 0.5, y + r * 4, r * 1.7], [x - r * 0.2, y + r * 1.9, r * 1.55], [x, y - r * 0.05, r * 1.12]], 7), T, up, line);
  for (const [i, [a, b]] of [[2.05, 1.6], [1.62, 1.12], [1.16, 0.66], [0.7, 0.2]].entries()) { const w = r * (1.62 - i * 0.12), at = (k: number, s: number): Pt => [x - r * 0.1 * k + s * w * 0.5, y + r * k]; const p = new Path2D(); for (const [k, s] of [[a, -1], [a - 0.12, 1], [b - 0.12, 1], [b, -1]]) p.lineTo(...at(k, s)); p.closePath(); piece(c, p, B, up, line * 0.8); }
  const from = open(0, 1), to = [0, 0.05, 1.3, 1.25, 0.25, 0], h = shut > 0.72 ? fist() : (from.map((v, i) => lerp(v, to[i], ease(shut / 0.72))) as unknown as Hand);
  hand(c, x, y, -Math.PI / 2, r, h, T, up, line);
  if (leak > 0) { // through the gaps, and out of the top
    glow(c, SHINE, x, y - r * 1.2, r * 3.4 * leak, 0.7 * leak);
    for (const v of [-0.55, -0.03, 0.41]) { for (const [n, w] of [[1, 0.13], [2, 0.09], [3, 0.05]]) { c.fillStyle = HEAT[n]; c.globalAlpha = clamp(leak * 1.6); ink(c, [[x + v * r * 0.86, y - r * 0.92], [x + v * r * 0.9, y - r * 1.4], [x + v * r * 0.84, y - r * 2.02]], r * w * (0.6 + 0.6 * leak), 0.6); } c.globalAlpha = 1; }
  }
}
/** Neck, shoulders and face, for when nothing else is in the picture. */
function bust(c: Ctx, x: number, y: number, r: number, M: Partial<Mien>, tint: string, lit: number, t: number) {
  const T = skin(lit);
  tails(c, [x - r * 0.94, y - r * 0.5], r * 0.1, tint, t, [-0.85, -0.12], lit, lit);
  piece(c, tube([[x - 2.5 * r, y + 2.7 * r, 0.86 * r], [x - 1.3 * r, y + 1.86 * r, 0.86 * r], [x + 0.6 * r, y + 1.8 * r, 0.84 * r], [x + 1.9 * r, y + 2.6 * r, 0.86 * r]], 8), T, [r * 0.03, -r * 0.08], r * 0.055);
  piece(c, tube([[x - r * 0.08, y + r * 0.5, r * 0.66], [x - r * 0.12, y + r, r * 0.66], [x - r * 0.16, y + r * 1.4, r * 0.84], [x - r * 0.2, y + r * 2, r * 1.7]], 6), { ...T, light: T.color }, [r * 0.03, -r * 0.05], r * 0.055);
  mien(c, x, y, r, M, tint, lit, held(t, 6));
}

// ---------- the fight ----------

/** One spark falls out of the dark, and he takes it. */
const ember: Shot = (c, t) => {
  const k = clamp(t / 0.74), y = lerp(-8, 214, k ** 1.2), x = 400 + Math.sin(t * 7.5) * 40 * (1 - k) ** 1.2, shut = clamp((t - 0.8) / 0.2), fire = out((t - 1.26) / 0.16), lit = Math.max(ease((t - 0.18) / 0.55) * (1 - 0.9 * ease((t - 0.82) / 0.2)), 0.1 + 0.16 * ease((t - 0.98) / 0.3), fire), beat = 0.5 + 0.5 * Math.sin((t - 1) * 15);
  fill(c, '#050208'); if (fire > 0) { glow(c, SHINE, 400, 210, 560 * fire, 0.55); }
  c.save(); look(c, 400, 195, 1 + 0.05 * ease(t / 1.8)); if (fire > 0) jolt(c, t, 0.5 * (1 - clamp((t - 1.26) / 0.4)), 8);
  const rise = lerp(470, 312, out((t - 0.12) / 0.6)), wrist = rise - 6 * shut;
  if (fire > 0) blazing(c, 400, wrist - 66, 74, fire * (1 + 0.25 * Math.sin(clamp((t - 1.26) / 0.3) * Math.PI)), -Math.PI / 2, t, false);
  clutch(c, 400, wrist, 62, shut, lit, t > 1 ? (fire > 0 ? 1 : 0.35 + 0.35 * beat * (1 - calmly)) : 0);
  if (fire > 0) { blazing(c, 400, wrist - 66, 74, 0.62 * fire, -Math.PI / 2, t, true); sparks(c, t, 22, [330, 470], 300, 300, 1.4); }
  if (shut < 0.7) { glow(c, SHINE, x, y, 90, 0.9); glow(c, SUNNY, x, y, 26, 1); burn(c, x, y + 4, 5, -Math.PI / 2 + Math.cos(t * 7.5) * 0.5 * (1 - k), t * 60, 4.6); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 3.6, 0, TAU); c.fill(); }
  c.restore();
};
const calmly = calm ? 1 : 0;
/** One post after the other: there is a ring here, and somebody else in it. */
const lights: Shot = (c, t, foe, me, from) => {
  const u = t - from, on = (at: number) => { const q = clamp((u - at) / 0.16); return q <= 0 ? 0 : out(q) * (1 + 0.5 * Math.sin(Math.min(1, (u - at) / 0.3) * Math.PI)); }, k = [on(0.3), on(0.46), on(0.14), on(0.62)], z = lerp(0.7, 0.98, ease((u - 0.2) / 1.3)), day = k.reduce((s, v) => s + Math.min(1, v), 0) / 4;
  c.save(); look(c, 600, lerp(303, 356, ease((u - 0.2) / 1.3)), z);
  place(c, NIGHT); place(c, FIRELIT, day); lamps(c, t, [k[0], k[1], 0, 0]);
  const hop = 0.5 - 0.5 * Math.cos(u * TAU * 2.1), far = 744 - 6 * ease((u - 0.5) / 0.6);
  ace(c, between(ACES.guard, ACES.bounce, hop), 452, FL, 1.6, 1, { tint: tintOf(me), time: t, wind: [-0.45, 0.2 - 0.3 * hop], fire: [0.55, 0], lit: Math.max(0.6, day), halo: '#ffb060' });
  them(c, play(u, [0.3, F(YOU.lost, open(), open())], [0.55, F(YOU.uneasy)], [0.95, F(YOU.uneasy)], [1.2, F(YOU.guard)]), far, FL, 1.6, -1, foe, u < 0.8 ? { eye: [0.9, -0.5], mouth: [0, 0.52, 0.2, 0.1, 0] } : MAD, t, { wounds: 0 });
  veil(c, '#060824', 0.4 * (1 - day)); c.globalAlpha = 0.35 + 0.65 * day; ropes(c, day > 0.5 ? 1 : 0); c.globalAlpha = 1; lamps(c, t, [0, 0, k[2], k[3]]);
  sparks(c, t, 26, [120, 1080], 440, 300, 1.1);
  c.restore();
};
/** Ready? His fists say so before he does. */
const ready: Shot = (c, t, _f, me, from) => {
  const u = t - from, hit = u - 0.42, meet = ease((u - 0.12) / 0.26) - 0.14 * Math.sin(clamp((u - 0.42) / 0.3) * Math.PI) - 0.5 * ease((u - 0.86) / 0.3), R = 44, X = 396, Y = 336;
  const M = mimic<Partial<Mien>>({ yaw: 16, pitch: 16, roll: 0, open: 0.04, mean: 0.8, look: [0, 0], brow: 0, mouth: [0.03, 0.5, 0.4, 0, 0], smirk: 0, teeth: 1, under: 0.5 }, u, [0, {}], [0.36, { pitch: 18 }], [0.46, { pitch: 6, open: 0.8, under: 1 }], [0.62, { pitch: 2, open: 0.62, under: 0.8 }], [0.86, { pitch: 0, roll: 5, open: 0.55, mean: 0.9, mouth: [0.08, 0.47, 0.62, 0.26, 0.1], smirk: 1, under: 0.8 }]);
  c.save(); look(c, 560 + 10 * u, 330, 2.1); place(c, FIRELIT_SOFT); c.restore();
  c.save(); look(c, 400, 195, 1.02 + 0.05 * u); if (hit > 0) jolt(c, t, 0.5 * clamp(1 - hit / 0.3), 8);
  glow(c, SHINE, X, Y, 340, 0.45 + 0.3 * clamp(1 - hit / 0.4) * (hit > 0 ? 1 : 0));
  bust(c, 400, 142, 106, M, tintOf(me), 1, t);
  for (const s of [-1, 1]) { // both of them, together
    const gap = (1 - meet) * 150, wx = X + s * (R * 2.02 + gap), wy = Y + 30 * (1 - meet), T = skin(1, s > 0), B = tape(1), e: Pt = [wx + s * 190, wy + 120], q = (k: number): Pt => [lerp(wx, e[0], k), lerp(wy, e[1], k)];
    const up = -Math.PI / 2 + s * 0.85; blazing(c, wx - s * R * 0.5, wy - 6, R * 0.95, 0.85, up, t + s, false, 0.8);
    piece(c, tube([[...e, 88], [...q(0.5), 80], [...q(0), 54]], 6), T, [2, -7], 5); piece(c, tube([[...q(0.42), 80], [...q(0.22), 70], [...q(0.02), 57]], 5), B, [2, -7], 4.4); c.strokeStyle = B.shade; c.lineWidth = 3; c.beginPath(); for (const k of [0.12, 0.22, 0.32]) { const [a, b] = q(k); c.moveTo(a - s * 14, b - 31); c.lineTo(a + s * 17, b + 32); } c.stroke();
    hand(c, wx, wy, s < 0 ? 0 : Math.PI, R, fist(0, s < 0 ? 1 : -1), T, [1, -4.4], 4.6); blazing(c, wx - s * R * 0.4, wy, R * 0.95, 0.75, up, t + s, true, 0.7);
  }
  smack(c, X, Y, hit / 0.36, 92, 5); sparks(c, t, 20, [150, 650], 400, 380, 1.5);
  c.restore();
};
/** The same fire, seen from the other corner. */
const gulp: Shot = (c, t, foe, _m, from) => {
  const u = t - from, go = ease((u - 0.62) / 0.28), n = held(t, 12), M = mimic<Partial<Dread>>({ yaw: 24, pitch: 4, roll: 0, eye: [0.85, -0.5], look: [0.04, 0], mouth: [0, 0.52, 0.22, 0.06, 0.02], teeth: 0, squash: [1, 1] }, u, [0, {}], [0.2, { look: [-0.04, 0.06], pitch: 10 }], [0.34, { look: [0.02, 0], mouth: [0, 0.54, 0.16, 0, 0], pitch: 0 }], [0.52, { eye: [0.4, 0.9], roll: 4, mouth: [0, 0.5, 0.42, 0.13, 0.05], teeth: 1, pitch: 8 }], [0.72, { eye: [0.5, 1], roll: -3, pitch: 0, mouth: [0.02, 0.48, 0.54, 0.46, 0.05], teeth: 0.7 }]);
  c.save(); look(c, 660 - 40 * go, 330, 2.1); place(c, FIRELIT_SOFT); c.restore();
  c.save(); look(c, 400, 195, 1.02 + 0.03 * u + 0.22 * go); glow(c, SHINE, -40, 240, 420, 0.7);
  them(c, N([5, 76 + 0.7 * Math.sin(u * 11)], [0, 46], 0.12, 0.35, [28, 72, -1.1], fist(), [36, 64, -1.05], fist()), 510 - 210 * go + (hash(n) - 0.5) * 2, 1066, 10, -1, foe, M, t, { legs: false, wounds: 0 });
  const q = clamp((u - 0.1) / 0.5); if (u < 0.7) { const [x, y] = [470 + 6 * q, 118 + 110 * q * q]; c.fillStyle = INKY; c.beginPath(); c.ellipse(x, y, 6.4, 9.4, 0, 0, TAU); c.fill(); c.fillStyle = '#d5ecff'; c.beginPath(); c.ellipse(x, y, 4, 7, 0, 0, TAU); c.fill(); } // sweat
  c.restore();
};

/** When he hits them, with which hand, how big it is, and where on them it goes on burning: joint, and how far below it. */
const HITS: [at: number, hand: 'p1' | 'p2', r: number, joint?: 'mid' | 'neck', low?: number][] = [[0.62, 'p1', 26, 'mid', 6], [1.02, 'p2', 20], [1.28, 'p1', 34, 'neck', 7], [2.62, 'p1', 34]];
/** Two people box, and one of them is much better at it. That is how it happens. */
const round: Shot = (c, t, foe, me, from) => {
  const u = t - from, S = 1.62;
  const [fx, fr] = track(u, [0, 726, 0], [0.26, 716, 0], [0.38, 640, 0], [0.56, 644, 0], [0.7, 664, 0], [0.98, 690, 0], [1.1, 704, 0], [1.24, 712, 0], [1.56, 778, 0], [1.86, 770, 0], [2.02, 700, 0], [2.24, 692, 0], [2.36, 692, 0], [2.58, 696, 0], [2.86, 760, 0], [3.3, 744, 0]);
  const d = play(u, [0.06, F(YOU.guard)], [0.26, F(YOU.guard)], [0.36, F(YOU.jab)], [0.52, F(YOU.jab)], [0.6, F(YOU.guard)], [0.68, F(YOU.gutted, claw(), claw())], [0.84, F(YOU.gut, claw(), claw())], [0.98, F(YOU.guard)], [1.08, F(YOU.snap, open(), open())], [1.24, F(YOU.stagger1)], [1.34, F(YOU.arched, open(), open())], [1.6, F(YOU.stagger2)], [1.84, WIND], [2, SWING], [2.12, SWING], [2.26, F(YOU.kickUp)], [2.46, F(YOU.kickUp)], [2.58, F(YOU.lost)], [2.7, F(YOU.snap, open(), open())], [2.94, F(YOU.stagger2)], [3.08, F(YOU.stagger2)], [3.3, WIND]);
  const M: Partial<Dread> = u > 2.62 && u < 3.02 ? { eye: [0.2, -0.6], mouth: [0, 0.52, 0.34, 0.24, 0], teeth: 0.5 } : u > 3.02 ? { eye: [0.5, 1], pitch: -6, mouth: [0, 0.5, 0.44, 0.14, 0.05], teeth: 1 } : u > 1.66 ? ROAR : u > 0.62 ? { eye: [0.95, -0.7], mouth: [0, 0.54, 0.34, 0.42, 0], teeth: 0.2 } : MAD;
  const ax = track(u, [0, 500], [0.3, 502], [0.42, 498], [0.62, 564], [0.84, 566], [1.02, 586], [1.12, 586], [1.28, 606], [1.5, 608], [1.9, 600], [2.04, 580], [2.2, 582], [2.4, 584], [2.62, 612], [2.8, 606], [3.3, 584])[0];
  const hop = 0.5 - 0.5 * Math.cos(u * TAU * 2.3), a = u < 0.26 ? between(ACES.guard, ACES.bounce, hop) : play(u, [0.26, ACES.guard], [0.36, ACES.slip], [0.5, ACES.slip], [0.6, ACES.body], [0.78, ACES.body], [0.92, ACES.guard], [1, ACES.jab], [1.08, ACES.jab], [1.18, ACES.load], [1.27, ACES.cross], [1.48, ACES.cross], [1.62, ACES.guard], [1.76, ACES.bounce], [1.9, ACES.guard], [2, ACES.lean], [2.14, ACES.lean], [2.24, ACES.dip], [2.48, ACES.dip], [2.6, ACES.hook], [2.78, ACES.hook], [2.92, ACES.easy], [3.04, ACES.easy2], [3.16, ACES.easy], [3.3, ACES.easy2]);
  const face: Partial<Mien> = u > 2.8 ? { yaw: 20, open: 0.5, mean: 0.3, brow: 0.8, mouth: [0.05, 0.48, 0.62, 0.24, 0.1], smirk: 1 } : { yaw: 28, open: 0.6, mean: 0.9, mouth: [0.05, 0.5, 0.46, 0.1, 0.04], smirk: 0.6 };
  const near = Math.max(...HITS.map(([at, , r]) => (u >= at ? clamp(1 - (u - at) / 0.22) * (r / 36) : 0)));
  c.save(); look(c, track(u, [0, 606], [0.6, 610], [1.3, 656], [1.9, 666], [2.6, 650], [3.3, 648])[0], 351, 1.54 + 0.08 * ease((u - 2.7) / 0.6)); if (near > 0) jolt(c, t, near * 0.7, 9);
  place(c, FIRELIT); lamps(c, t, [1, 1, 0, 0]); for (const x of [ax, fx]) { c.fillStyle = 'rgba(50,12,18,0.4)'; c.beginPath(); c.ellipse(x, FL + 2, 46, 6, 0, 0, TAU); c.fill(); }
  const at1 = where(a, 'p1', ax, FL, S, 1), at2 = where(a, 'p2', ax, FL, S, 1), fly = (at: number, long = 0.24) => (u > at - 0.09 ? clamp(1 - (u - at) / long) : 0);
  trail(c, [ax + 6, FL - 72], at1, 11, fly(0.62), t); trail(c, [ax + 4, FL - 112], at2, 9, fly(1.02, 0.16), t); trail(c, [ax - 26, FL - 96], at1, 15, fly(1.28), t);
  them(c, d, fx, FL, S, -1, foe, M, t, { rot: fr, wounds: 0.1 + 0.1 * u });
  marks(c, d, fx, FL, S, -1, u);
  if (u > 2.52 && u < 2.9) crescent(c, ax + 30, FL - 104, 58, 1.7, -0.5, 20, clamp((u - 2.52) / 0.1), clamp((u - 2.62) / 0.26), HEAT);
  const busy = near > 0 ? 0.9 : 0.5; ace(c, a, ax, FL, S, 1, { tint: tintOf(me), time: t, wind: [-0.75, 0.05 - 0.2 * hop], fire: [busy, busy * 0.8], face });
  if (u > 1.94 && u < 2.2) { const k = (u - 1.94) / 0.26; c.globalAlpha = 1 - k; c.strokeStyle = 'rgba(255,240,220,0.8)'; c.lineWidth = 5 * (1 - k); c.lineCap = 'round'; for (const dy of [0, 9]) { c.beginPath(); c.moveTo(lerp(710, 616, out(k * 2)), FL - 116 + dy); c.lineTo(lerp(710, 580, out(k * 3)), FL - 113 + dy); c.stroke(); } c.globalAlpha = 1; } // so close
  for (const [i, [at, p, r]] of HITS.entries()) if (u >= at) { const [x, y] = where([ACES.body, ACES.jab, ACES.cross, ACES.hook][i], p, track(at, [0.62, 564], [1.02, 586], [1.28, 606], [2.62, 612])[0], FL, S, 1); smack(c, x + 9, y, (u - at) / 0.26, r, i * 9 + 3, -0.1); if (i % 2) spray(c, x + 8, y, -0.4, 0.8, 130, 9, i, clamp((u - at) / 0.45), BLOOD_RED, 4); }
  sparks(c, t, 20, [380, 860], 440, 220, 0.8);
  c.restore();
};
/** What of it stays on them, `u` seconds into that round; `k` how bright, if that is not simply how long ago it was. */
const marks = (c: Ctx, d: Draw, x: number, y: number, s: number, way: number, u = 9, k?: number) => { for (const [at, , , joint, low] of HITS) if (joint && u > at) { const [px, py] = where(d, joint, x, y, s, way), [nx, ny] = where(d, 'neck', x, y, s, way), [mx, my] = where(d, 'hip', x, y, s, way); brand(c, px, py + low! * s, s * 4.6, k ?? lerp(1.3, 0.45, clamp((u - at) / 0.5)), Math.atan2(my - ny, mx - nx) - Math.PI / 2); } };
/** And then he isn't looking. */
const caught: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = calm ? 0 : Math.floor(u * 15 + 1e-6), inked = u < 0.2 ? NUMB[Math.min(2, n)] : null, v = Math.max(0, u - 0.2), k = out(v / 0.4), S = 4.3, Y = 548, X = 640 - 34 * k;
  const p = where(HAUL, 'p1', X, Y, S, -1), [hx, hy] = where(ACES.struck, 'head', 0, 0, S, 1), d = between(ACES.struck, ACES.falling, 0.28 * k), x = p[0] - 34 - hx - 60 * k, y = p[1] + 2 - hy + 8 * k;
  if (inked) { fill(c, inked.bg); c.save(); look(c, p[0], p[1], 1.1 + 0.05 * n); c.translate(p[0] - W / 2, p[1] - H / 2); blot(c, p[0] - 20, p[1], 150, 104, 220, n * 7 + 2, inked.blot); rays(c, p[0] - 20, p[1], inked.rays!, n); ace(c, d, x, y, S, 1, { tint: '#fff', flat: inked.me, time: t, wind: [-0.9, -0.2] }); man(c, HAUL, X, Y, S, -1, cutout(foe, inked.foe)); c.restore(); return; }
  c.save(); look(c, 560 - 20 * k, 330, 2); place(c, FIRELIT_SOFT); c.restore(); veil(c, '#0a0a34', 0.5 * k);
  c.save(); jolt(c, t, clamp(1 - v / 0.3), 14);
  const end = ace(c, d, x, y, S, 1, { tint: tintOf(me), time: t * 0.6, wind: [-0.95, -0.2], band: 1 - k, lit: 1 - 0.5 * k, face: { yaw: -26, pitch: -8, open: 0.16, mean: -0.6, mouth: [0, 0.5, 0.4, 0.34, -0.08], teeth: 0.4, hurt: 1 } });
  for (let i = 0; i < 7; i++) { const q = clamp(v / 0.42) * (0.6 + 0.6 * hash(i)); burn(c, end[0] - 260 * q + 30 * hash(i + 4), end[1] - 60 * q * hash(i + 7) + 16 * (hash(i + 2) - 0.5), 17 * (1 - q) * (0.6 + 0.6 * hash(i + 9)), Math.PI + 0.3 * (hash(i) - 0.5), t * 60 + i * 9, 4); } // it is torn right off him
  them(c, HAUL, X, Y, S, -1, foe, ROAR, t, { wounds: 0.4 }); spray(c, p[0] - 60, p[1] + 20, Math.PI + 0.4, 0.6, 260, 14, 3, clamp(v / 0.4), BLOOD_RED, 7);
  c.restore();
};
const BLOOD_RED = '#8c0c17';

// ---------- out ----------

/** From above, the camera over his neck: the floor, the bird on it, and the light of the four posts. `k` how much each of them still gives. */
function floor(c: Ctx, k: number[], t: number) {
  c.drawImage(MAT(), -MAT_W / 2, -MAT_H / 2, MAT_W, MAT_H);
  const all = k.reduce((s, v) => s + Math.min(1, v), 0) / 4; veil(c, '#c2562a', 0.42 * all);
  k.forEach((q, n) => { const [x, y] = [n % 2 ? 372 : -372, n < 2 ? -142 : 204]; if (q > 0.02) glow(c, SHINE, x, y, 420 * q, 0.62); c.fillStyle = INKY; c.fillRect(x - 27, y - 27, 54, 54); c.fillStyle = '#39406f'; c.fillRect(x - 22, y - 22, 44, 44); c.fillStyle = INKY; c.beginPath(); c.arc(x, y, 17, 0, TAU); c.fill(); if (q > 0.02) fireball(c, x, y, 20 * q, t * 9 + n * 7); });
  veil(c, '#05061c', 0.66 * (1 - all));
}
/** His shadow on it. */
const SHADOW = once(() => { const [cv, c] = canvas(120, 120), g = c.createRadialGradient(60, 60, 8, 60, 60, 60); g.addColorStop(0, 'rgba(4,4,20,0.8)'); g.addColorStop(1, 'rgba(4,4,20,0)'); c.fillStyle = g; c.fillRect(0, 0, 120, 120); return cv; });
const under = (c: Ctx, off: number, a: number) => { c.globalAlpha = a; c.drawImage(SHADOW(), -88 + off, -92 + off, 200, 280); c.globalAlpha = 1; };
const LAID = 2.1, lying = (c: Ctx, d: Draw, me: Who, s: number, o: Partial<Boxer>) => ace(c, d, 0, 76 * s, s, 1, { tint: tintOf(me), wind: [-0.86, 0.3], still: true, ...o });
/** Down he goes, and one light after the other goes with him. */
const down: Shot = (c, t, _f, me, from) => {
  const u = t - from, fall = clamp(u / 0.2), hit = u - 0.2, off = (at: number) => 1 - ease((u - at) / 0.14), k = [off(0.72), off(0.94), off(0.52), off(1.16)], s = lerp(3.6, LAID, fall ** 0.7) + (hit > 0 ? 0.16 * Math.sin(clamp(hit / 0.26) * Math.PI) : 0);
  c.save(); look(c, 0, 26, 1.22 - 0.08 * ease(u / 1.6), -0.44 + 0.12 * ease(u / 1.6)); if (hit > 0) jolt(c, t, clamp(1 - hit / 0.35), 13);
  floor(c, k, t);
  under(c, 40 * (1 - fall), 0.9 * fall);
  if (hit > 0) for (const m of [1, 1.6]) { c.globalAlpha = clamp(1 - hit / 0.5) * 0.7; wave(c, 0, 40, 60 + 260 * m * out(hit / 0.5), 7 * clamp(1 - hit / 0.5), '#cfd6ff'); c.globalAlpha = 1; }
  if (hit > 0 && hit < 0.8) for (let i = 0; i < 14; i++) { const a = hash(i) * TAU, q = hit / 0.8; smoke(c, 'dust', Math.cos(a) * (60 + 190 * out(q)), 30 + Math.sin(a) * (70 + 120 * out(q)), 30 + 34 * hash(i + 5), 0.5 * (1 - q), i); }
  const all = k.reduce((q, v) => q + v, 0) / 4;
  lying(c, play(u, [0, ACES.falling], [0.2, ACES.spread], [0.34, ACES.lies]), me, s, { lit: lerp(0.06, 0.55, all), band: 0, time: 0, rot: 0.5 * (1 - fall) - 0.05, face: { yaw: -34, open: 0, brow: 0, mouth: [0, 0.52, 0.24, 0.05, -0.04], hurt: 1 } });
  c.restore();
  k.forEach((q, n) => { if (q < 0.9 && q >= 0) { const g = clamp((u - [0.72, 0.94, 0.52, 1.16][n]) / 0.8), [x, y] = [n % 2 ? 800 : 0, n < 2 ? 10 : 384]; for (let i = 0; i < 4; i++) smoke(c, 'soot', x + (n % 2 ? -1 : 1) * (20 + 50 * g + i * 14), y + (hash(i + n) - 0.5) * 60, 34 + 70 * g, 0.55 * (1 - g), i + n); } });
  c.drawImage(EDGES(), 0, 0, W, H);
};
/** The dark around a picture that has only one small light in it. */
const EDGES = once(() => { const [cv, c] = canvas(400, 195), g = c.createRadialGradient(200, 98, 60, 200, 98, 250); g.addColorStop(0, 'rgba(3,3,16,0)'); g.addColorStop(1, 'rgba(3,3,16,0.94)'); c.fillStyle = g; c.fillRect(0, 0, 400, 195); return cv; });

/** They can't believe it either. */
const T1 = N([4, 77], [0, 46], 0.3, 0.2, [22, 76, -1.2], fist(0.2), [-8, 46, -0.9], loose()), T2 = N([1, 79], [0, 46], -0.05, -0.05, [21, 70, -1.2], fist(0.1), [-8, 47, -0.9], fist()), T3 = N([-3, 80], [0, 47], -0.2, -0.35, [20, 112, 0.7], fist(), [-22, 108, -0.7], fist()), T4 = N([-2, 82], [0, 48], -0.25, -0.4, [23, 118, 0.6], fist(), [-25, 114, -0.6], fist());
const glee: Partial<Dread> = { yaw: 14, pitch: -8, eye: [0.34, -0.5], mouth: [0.02, 0.46, 0.58, 0.46, -0.12], teeth: 0.55 };
const won: Shot = (c, t, foe, _m, from) => {
  const u = t - from, S = 4.5, hop = u > 0.86 ? 0.5 - 0.5 * Math.cos((u - 0.86) * TAU * 2.4) : 0, d = play(u, [0, T1], [0.42, T1], [0.56, T2], [0.7, T2], [0.88, T3]), D = hop ? between(T3, T4, hop) : d;
  const M = mimic<Partial<Dread>>({ yaw: 22, pitch: 18, roll: 0, eye: [0.95, -0.4], look: [0.05, 0.08], mouth: [0, 0.54, 0.22, 0.14, 0], teeth: 0.2, squash: [1, 1] }, u, [0, {}], [0.34, {}], [0.5, { eye: [0.8, -0.2], pitch: 2, look: [0, 0], mouth: [0, 0.5, 0.3, 0.1, -0.06], teeth: 1 }], [0.74, glee]);
  c.save(); look(c, 560 - 8 * u, 336, 1.9 + 0.06 * u); place(c, NIGHT_SOFT); c.restore(); veil(c, '#060824', 0.25);
  c.save(); look(c, 400, 195, 1 + 0.04 * u);
  them(c, D, 410, 556 - 9 * hop, S, 1, foe, M, t, { wounds: 0.45 }); veil(c, '#101a5c', 0.34);
  marks(c, D, 410, 556 - 9 * hop, S, 1, 9, 0.42 + 0.12 * Math.sin(t * 6)); // they haven't noticed
  c.restore(); c.drawImage(EDGES(), 0, 0, W, H);
};

// ---------- and up ----------

/** One spark is left, at the end of his headband. It falls on the paint, and the paint remembers what it is. */
const kindle: Shot = (c, t, _f, me, from) => {
  const u = t - from, B = 1.55, beat = Math.sin(clamp((u % 0.36) / 0.3) * Math.PI), drop = clamp((u - 0.68) / 0.16), back = clamp((u - 0.84) / 0.2), run = clamp((u - 0.98) / 0.6), burst = ease((u - 1.54) / 0.28), wide = ease((u - 0.74) / 0.8), s = LAID + 0.34 * burst;
  const E: Pt = [-69, -14], P: Pt = [-78, 3], z = lerp(3.7, 1.04, wide) + 0.05 * burst;
  c.save(); look(c, lerp(E[0] + 26, 0, wide), lerp(E[1] + 8, 26, wide), z, -0.32 * (1 - wide)); if (burst > 0) jolt(c, t, 0.6 * clamp(1 - (u - 1.54) / 0.4), 9);
  floor(c, [0, 0, 0, 0], t); if (run > 0) glow(c, SHINE, 0, 0, 130 + 330 * run, 0.35 * run + 0.4 * burst);
  /** The first `q` of a painted feather or bone, on fire. */
  const catches = (p: Pt[], w: number[], q: number) => {
    if (q <= 0) return; const l = Array.from({ length: 10 }, (_, i) => { const k = (i / 9) * q * (p.length - 1), j = Math.min(p.length - 2, Math.floor(k)); return [lerp(p[j][0], p[j + 1][0], k - j) * B, lerp(p[j][1], p[j + 1][1], k - j) * B, lerp(w[j], w[j + 1], k - j) * B]; });
    for (const [n, m] of [[1, 1], [2, 0.62], [3, 0.24]]) { c.fillStyle = HEAT[n]; c.fill(tube(l.map(([a, b, r], i) => [a, b, r * m * (q < 1 ? 1 - 0.75 * (i / 9) ** 2 : 1)]), 2)); } if (q < 1) { glow(c, SUNNY, l[9][0], l[9][1], 16, 0.8); burn(c, l[9][0], l[9][1], 5, -Math.PI / 2, t * 60 + p[0][0], 3.4); }
  };
  if (back > 0 && burst < 1) { const w = [7, 5, 3]; for (const [n, m] of [[1, 1], [2, 0.6], [3, 0.3]]) { c.fillStyle = HEAT[n]; c.fill(tube([P, [lerp(P[0], -46, back), lerp(P[1], 9, back)], [lerp(P[0], -6, back), lerp(P[1], -6, back)]].map(([a, b], i) => [a, b, w[i] * m]), 6)); } } // under him, and out on both sides
  if (run > 0 && burst < 1) for (const side of [-1, 1]) {
    for (let i = 0; i < FEATHERS; i++) catches(feather(side, i), [9, 14, 12, 1], clamp((run * 1.6 - (i + 0.5) / FEATHERS) / 0.6));
    catches(Array.from({ length: 9 }, (_, i) => bone(side, i / 8)), [9, 11, 12, 12, 11, 10, 8, 6, 4], clamp(run * 1.6));
  }
  if (burst > 0) pinions(c, 0, 0, B * (1 + 0.1 * burst), 0.6 + 0.4 * burst, t);
  under(c, 0, 0.9 * (1 - burst));
  const lit = lerp(0.06, 1, clamp(0.5 * run + burst)), M = mimic<Partial<Mien>>({ yaw: -34, pitch: 0, open: 0, mean: 0.9, brow: 0, look: [0, 0], mouth: [0, 0.52, 0.24, 0.05, -0.04], teeth: 1, hurt: 1, under: 0 }, u, [0, {}], [1.5, {}], [1.62, { open: 1, yaw: -6, mean: 0.7, mouth: [0, 0.5, 0.4, 0, 0], under: 0.4 }], [1.9, { open: 0.75, yaw: 0, mean: 1, mouth: [0, 0.5, 0.5, 0.2, 0], under: 0.6 }]);
  lying(c, play(u, [1.52, ACES.lies], [1.8, ACES.spread]), me, s, { lit, band: burst, time: burst > 0 ? t : 0, rot: -0.05 * (1 - burst), still: burst <= 0, wind: burst > 0 ? [-0.6, -0.5] : [-0.86, 0.3], fire: [0.8 * burst, 0.8 * burst], face: M });
  if (back < 1) { const x = lerp(E[0], P[0], drop), y = lerp(E[1], P[1], drop ** 2), a = 1 - back; glow(c, SHINE, x, y, 16 + 14 * beat + 20 * drop, 0.9 * a); glow(c, SUNNY, x, y, 5 + 4 * beat, a); c.fillStyle = '#ffffff'; c.globalAlpha = a; c.beginPath(); c.arc(x, y, 1.1 + 0.7 * beat, 0, TAU); c.fill(); c.globalAlpha = 1; }
  c.restore();
  c.globalAlpha = 1 - 0.75 * run - 0.25 * burst; c.drawImage(EDGES(), 0, 0, W, H); c.globalAlpha = 1; if (burst > 0) sparks(c, t, 34, [120, 680], 380, 380, 1.5);
};
/** It is getting warm in here. */
const behind: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = ease((u - 0.1) / 0.55), S = 4.5, d = play(u, [0, T3], [0.12, T4], [0.3, T3], [0.44, T3], [0.72, N([1, 78], [0, 46], 0, -0.1, [33, 66, -0.5], open(0.2), [-31, 62, 0.5], open(0.2))], [0.98, N([5, 75], [0, 46], 0.1, 0.1, [19, 66, -1.2], open(0.4), [-19, 62, 1.1], open(0.4))]);
  const M = mimic<Partial<Dread>>({ roll: 0, look: [0, 0], squash: [1, 1], ...glee } as Dread, u, [0, {}], [0.3, {}], [0.48, { eye: [0.7, -0.4], pitch: 10, look: [0.02, 0.12], mouth: [0.02, 0.48, 0.5, 0.24, -0.06], teeth: 1 }], [0.66, { eye: [1, -0.8], pitch: 14, look: [0.02, 0.16], mouth: [0, 0.54, 0.26, 0.14, 0.04], teeth: 1 }], [0.8, { eye: [1, -0.9], yaw: 4, pitch: 0, mouth: [0, 0.55, 0.2, 0.1, 0.03], teeth: 1 }], [1.05, { eye: [1, -0.9], yaw: -26, pitch: -4, look: [-0.08, 0], mouth: [0, 0.55, 0.24, 0.2, 0.03], teeth: 0.8 }]);
  c.save(); look(c, 560, 336, 2 + 0.04 * u); place(c, NIGHT_SOFT); place(c, FIRELIT_SOFT, k); c.restore(); veil(c, SOOT, 0.35 * k);
  c.save(); look(c, 400, 195, 1.04 + 0.05 * u); glow(c, SHINE, 270, 180, 520 * k, 0.8);
  if (k > 0) { // nothing of him but his wings, and two eyes
    const [x, y, s] = [272, 470 - 26 * k, 3.7]; pinions(c, x, y - 78 * s, 2, 0.12 + 0.88 * k, t); ace(c, ACES.float, x, y, s, 1, { tint: tintOf(me), time: t, wind: [-0.3, -0.7], flat: '#2c0710', halo: BRIGHT });
    const [hx, hy] = where(ACES.float, 'head', x, y, s, 1), e = clamp((u - 0.4) / 0.12); for (const q of [-1, 1]) { glow(c, SUNNY, hx + 5 + q * 13, hy, 30 * e, 0.8); c.fillStyle = '#ffffff'; poly(c, [hx + 5 + q * 5, hy + 3], [hx + 5 + q * 8, hy + 3 - 3 * e], [hx + 5 + q * 22, hy + 3 - 11 * e], [hx + 5 + q * 20, hy + 3 + 2 * e], [hx + 5 + q * 11, hy + 3 + 4 * e]); }
  }
  const X = 540 + 14 * ease((u - 0.8) / 0.3), Y = 556; them(c, d, X, Y, S, 1, foe, M, t, { wounds: 0.45 }); veil(c, '#101a5c', 0.3 * (1 - k));
  marks(c, d, X, Y, S, 1, 9, 0.4 + 0.7 * k); sparks(c, t, Math.round(30 * k), [40, 760], 400, 400, 1.5);
  c.restore(); c.globalAlpha = 1 - k; c.drawImage(EDGES(), 0, 0, W, H); c.globalAlpha = 1;
};
/** Everything he has, from the floor up. */
const upper: Shot = (c, t, foe, me, from) => {
  const u = t - from, hit = u - 0.42, S = 2.5, Y = 366, fly = hit > 0.1 ? (hit - 0.1) / 0.38 : 0, lift = 330 * clamp(fly) ** 2.1, ax = track(u, [0, 226], [0.26, 226], [0.42, 352], [0.9, 372])[0], fx = track(u, [0, 470], [0.24, 478], [0.42, 434], [0.52, 440], [0.9, 432])[0], turn = u < 0.12 ? 1 : -1;
  const a = play(u, [0, ACES.guard], [0.16, ACES.coil], [0.3, ACES.coil], [0.42, ACES.upper], [0.54, ACES.upper], [0.8, ACES.soar]), d = play(u, [0, F(YOU.uneasy, open(), open())], [0.16, F(YOU.lost, open(), open())], [0.4, F(YOU.uneasy, open(), open())], [0.46, F(YOU.snap, open(), open())], [0.56, F(YOU.arched, open(), open())], [0.8, F(YOU.back, open(), open())]);
  c.save(); look(c, 600, 336 - lift * 0.22, 1.62); place(c, FIRELIT); lamps(c, t, [1, 1, 0, 0]); c.restore();
  c.save(); look(c, 400, 195 - 40 * clamp(fly), 1.02 + 0.06 * clamp(hit / 0.1)); if (hit > 0) jolt(c, t, clamp(1 - hit / 0.4), 14);
  glow(c, SHINE, ax, Y - 100, 330, 0.55);
  if (hit > 0) { glow(c, SUNNY, 440, 130, 300 * clamp(1 - hit / 0.3), 0.9); }
  if (fly > 0) for (const [dx, r] of [[-26, 34], [30, 30], [0, 46]]) { c.save(); c.translate(ax + 20 + dx, Y - lift - 40); c.rotate(Math.PI / 2); stream(c, 0, 0, 90 + lift, r * clamp(fly * 2), t * 60 + dx); c.restore(); }
  { const [nx, ny] = where(a, 'neck', ax, Y - lift, S, 1); pinions(c, nx - 6, ny, 1.25, track(u, [0, 0.9], [0.18, 0.3], [0.32, 0.3], [0.56, 1])[0], t, { squash: 0.8, ang: hit > 0 ? -0.3 : 0.25 }); }
  them(c, d, fx, Y - lift * 1.06, S, turn, foe, hit > 0 ? { eye: [0.16, -0.8], pitch: -14, mouth: [0, 0.5, 0.36, 0.4, 0], teeth: 0.8 } : { eye: [1, -0.9], mouth: [0, 0.54, 0.26, 0.2, 0.02], teeth: 0.5 }, t, { rot: hit > 0 ? 0.14 * clamp(hit * 5) : 0, wounds: 0.5 });
  marks(c, d, fx, Y - lift * 1.06, S, turn, 9, hit > 0 ? 0.4 : 0.8);
  if (hit > -0.06 && hit < 0.3) crescent(c, ax + 2, Y - 190, 112, 1.1, -0.95, 30, clamp((hit + 0.06) / 0.08), clamp(hit / 0.28), HEAT);
  ace(c, a, ax, Y - lift, S, 1, { tint: tintOf(me), time: t, wind: fly > 0 ? [-0.2, 0.9] : [-0.8, -0.1], fire: [1.1, 0.7], blow: hit > -0.1 ? Math.PI / 2 + 0.4 : -Math.PI / 2, face: { yaw: 30, pitch: hit > 0 ? -10 : 6, open: 0.7, mean: 1, mouth: [0.04, 0.5, 0.56, hit > -0.1 ? 0.46 : 0.12, 0.02], teeth: hit > -0.1 ? 0.5 : 1 } });
  if (hit > 0) { const [x, y] = where(ACES.upper, 'p1', 352, Y, S, 1); smack(c, x + 8, y - 6, hit / 0.34, 78, 8, -Math.PI / 2); gush(c, x + 24, y - 14, -0.9, 110, clamp(hit / 0.4), 2); }
  if (fly > 0.4) streaks(c, 30, held(t, 7), [0, 0, W, H], 200, 5, 'rgba(255,226,170,0.5)', Math.PI / 2);
  sparks(c, t, 26, [80, 720], 400, 400, 1.4);
  c.restore();
};
/** Out of the night, through the clouds, to where it is already day. */
const rise: Shot = (c, t, foe, me, from) => {
  const u = t - from, h = u / 1.3, day = ease((u - 0.56) / 0.3), S = 2.05, sway = Math.sin(u * 5) * 10, y = lerp(352, 334, ease(h)), low = -40 + 1500 * (u - 0.3), top = -150 + 520 * out((u - 0.7) / 0.6);
  fill(c, ramp(c, 0, 0, 0, H, ...[['#050720', '#122a6a'], ['#141648', '#3f8ac0'], ['#3a2a66', '#ffd27a']].map(([a, b]) => mix(a, b, u > 0.6 ? 1 : 0))));
  if (u > 0.6) glow(c, SUNNY, 400, lerp(-60, 30, h), 620, 0.7);
  else { for (let i = 0; i < 60; i++) { const q = (hash(i + 30) + u * 1.5 * (0.6 + hash(i) * 0.4)) % 1; c.globalAlpha = 0.8; c.fillStyle = '#dfe6ff'; c.fillRect(hash(i + 60) * W, q * (H + 40) - 20, 1.4, 6 + 26 * hash(i + 9)); } c.globalAlpha = 1; }
  // Through the roof of the night: first its underside, then nothing but cloud, then the top of it, in the sun.
  if (u > 0.2 && u < 0.72) { c.fillStyle = mix(DEEP[0], DEEP[1], day); c.fillRect(0, -10, W, low + 12); c.save(); c.translate(0, low + 300); c.scale(1, -1); c.drawImage(DECK(), 0, 0, 800, 300); c.restore(); if (day > 0) veil(c, DEEP[1], day); }
  if (u >= 0.72) { c.drawImage(DECK_DAY(), 0, top, 800, 300); c.fillStyle = DEEP[1]; c.fillRect(0, top + 298, W, H); }
  if (u > 0.42 && u < 0.8) for (let i = 0; i < 9; i++) { const q = (hash(i + 5) + u * 2.6) % 1; smoke(c, 'dust', hash(i + 17) * W, -120 + q * 640, 90 + 60 * hash(i), 0.3 * Math.sin(clamp((u - 0.42) / 0.38) * Math.PI), i); }
  c.save(); look(c, 400, 195, 1 + 0.06 * h);
  for (const [dx, r, a] of [[-20, 34, 0.04], [22, 30, -0.05], [0, 52, 0]]) { c.save(); c.translate(396 + sway + dx, y - 70); c.rotate(Math.PI / 2 + a); stream(c, 0, 0, 360, r, t * 60 + dx * 3); c.restore(); }
  glow(c, SHINE, 400 + sway, y - 120, 260, 0.4);
  pinions(c, 392 + sway, y - 78 * S, 1.3, 0.5 + 0.2 * Math.sin(u * 9), t, { squash: 0.9 });
  const d = between(F(YOU.back, open(), open()), F(YOU.crumple, open(), open()), 0.5 + 0.5 * Math.sin(u * 4)); them(c, d, 440 + sway, y - 78 * S + 16, S, -1, foe, { eye: [0.9, -0.9], pitch: -10, mouth: [0, 0.52, 0.34, 0.5, 0], teeth: 0.4 }, t, { rot: 0.5 + 0.1 * Math.sin(u * 5), wounds: 0.5 });
  ace(c, ACES.soar, 392 + sway, y, S, 1, { tint: tintOf(me), time: t, wind: [-0.1, 0.98], fire: [1, 0.5], blow: Math.PI / 2, face: { yaw: 26, pitch: -16, open: 0.7, mean: 1, mouth: [0.04, 0.5, 0.56, 0.44, 0.02], teeth: 0.5 } });
  c.restore();
  streaks(c, 26, held(t, 7), [0, 0, W, H], 220, 4, `rgba(255,244,214,${0.4 * (1 - 0.6 * h)})`, Math.PI / 2);
};
/** The sky up there: the sun, and the clouds far below it. `gone` 0..1 is how much of its light somebody has taken away. */
function heights(c: Ctx, gone: number, x: number, y: number, r: number) {
  fill(c, ramp(c, 0, 0, 0, H, ...[['#0e2a66', '#0a0512'], ['#3f86c4', '#1c0a1e'], ['#ffd98a', '#4a1420'], ['#ffb056', '#7a2414']].map(([a, b]) => mix(a, b, gone))));
  if (r > 0) { for (const [m, a] of [[5.2, 0.8], [2.7, 0.9]]) glow(c, SUNNY, x, y, r * m, a * (1 - 0.4 * gone)); c.fillStyle = '#ffd56e'; c.beginPath(); c.arc(x, y, r * 1.06, 0, TAU); c.fill(); c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(x, y, r * 0.97, 0, TAU); c.fill(); }
}
/** Up here it is quiet. */
const sun: Shot = (c, t, foe, me, from) => {
  const u = t - from, wide = ease((u - 0.12) / 0.62), z = 1.12 - 0.1 * ease(u / 1.3);
  heights(c, 0, 400, 172, 168);
  c.save(); look(c, 400, 195, z);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + 0.05 * u, w = 0.035 + 0.03 * hash(i), l = 210 + 60 * hash(i + 5) + 14 * Math.sin(t * 3 + i * 2); c.globalAlpha = 0.5; c.fillStyle = '#fff3c4'; poly(c, [400 + Math.cos(a - w) * 178, 172 + Math.sin(a - w) * 178], [400 + Math.cos(a) * l, 172 + Math.sin(a) * l], [400 + Math.cos(a + w) * 178, 172 + Math.sin(a + w) * 178]); } c.globalAlpha = 1;
  c.drawImage(DECK_DAY(), -40, 300 + 8 * u, 880, 330);
  pinions(c, 400, 172, 1.46, 0.3 + 0.7 * wide, t * 0.8); glow(c, SUNNY, 402, 196, 150, 1); glow(c, SUNNY, 402, 172, 80, 0.8);
  ace(c, between(ACES.soar, ACES.float, wide), 400, 172 + 78 * 1.62, 1.62, 1, { tint: tintOf(me), time: t * 0.7, wind: [-0.35, -0.6], fire: [0.5 * wide, 0.5 * wide], halo: '#fff6d2', face: { yaw: 14, pitch: 6, open: 0.7 * wide, mean: 0.9, mouth: [0, 0.5, 0.36, 0, 0] } });
  const X = 652 + 12 * u, Y = 268 - 30 * Math.sin(clamp(u / 1.3) * Math.PI) + 12 * u; them(c, between(F(YOU.falling, open(), open()), F(YOU.spread, open(), open()), ease(u / 1.3)), X, Y + 60, 1.35, -1, foe, { eye: [1, -0.9], look: [0.06, -0.06], mouth: [0, 0.54, 0.24, 0.3, 0], teeth: 0.1 }, t, { rot: 0.5 + 0.5 * u, wounds: 0.5 });
  for (let i = 0; i < 9; i++) { const q = hash(i + 3), px = X - 40 + 70 * hash(i + 20), py = Y - 20 - 46 * q - 14 * u * q; c.fillStyle = BLOOD_RED; c.beginPath(); c.ellipse(px, py, 1.4 + 2 * hash(i), 1.8 + 2 * hash(i), 0, 0, TAU); c.fill(); } // nothing weighs anything
  c.restore(); sparks(c, t * 0.6, 26, [60, 740], 360, 300, 1.2);
};
/** He has done this before. */
const grasp: Shot = (c, t, _f, _m, from) => {
  const u = t - from, shut = clamp((u - 0.34) / 0.2), gone = ease((u - 0.36) / 0.2), y = lerp(400, 306, out(u / 0.36));
  heights(c, gone, 404, 178, 46 * (1 - clamp((shut - 0.4) / 0.4)));
  if (gone < 1) { c.globalAlpha = 1 - gone; c.drawImage(DECK_DAY(), -60, 306, 920, 345); c.globalAlpha = 1; }
  c.save(); look(c, 400, 195, 1.02 + 0.06 * u); if (u > 0.54) jolt(c, t, 0.4 * clamp(1 - (u - 0.54) / 0.3), 7);
  const lit = Math.max(0.8 * (1 - gone) + 0.24, ease((u - 0.72) / 0.2)); if (u > 0.7) { const q = out((u - 0.7) / 0.22); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.2 * hash(i), w = 0.05 + 0.05 * hash(i + 4); c.globalAlpha = 0.34 * q; c.fillStyle = i % 2 ? FLAME : BRIGHT; poly(c, [404, 214], [404 + Math.cos(a - w) * 760 * q, 214 + Math.sin(a - w) * 760 * q], [404 + Math.cos(a + w) * 760 * q, 214 + Math.sin(a + w) * 760 * q]); } c.globalAlpha = 1; glow(c, SUNNY, 404, 214, 330 * q, 0.9); }
  clutch(c, 404, y, 62, shut, Math.min(1, lit), u > 0.5 ? 0.5 + 0.5 * ease((u - 0.6) / 0.3) : 0);
  if (u > 0.7) sparks(c, t, 24, [300, 500], 320, 320, 1.5);
  c.restore();
};
/** With it, and with them, all the way back. */
const dive: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = u / 0.8, S = 2.3, a = 0.62, ca = Math.cos(a), sa = Math.sin(a), at = (px: number, py: number): Pt => [px * ca - py * sa, px * sa + py * ca];
  fill(c, ramp(c, 0, 0, 0, H, mix('#4a1420', '#050720', k), mix('#7a2414', '#141648', k), mix('#c4501e', '#3a2a66', k)));
  for (const [from2, seed] of [[0.1, 0], [0.46, 300]]) { const v = u - from2, y = H + 40 - 1500 * v; if (v > 0 && v < 0.34) { c.save(); c.globalAlpha = clamp((0.34 - v) / 0.1); c.drawImage(DECK(), -seed, y, 1100, 340); c.fillStyle = DEEP[0]; c.fillRect(0, y + 338, W, 900); c.restore(); } }
  c.save(); c.translate(W / 2, H / 2); jolt(c, t, 0.3 + 0.3 * k, 10); c.scale(1 + 0.1 * k, 1 + 0.1 * k); const [fx, fy] = [96 + 20 * k, 46 + 14 * k]; // his fist
  const go = (x: number, y: number): Pt => { const [p, q] = at(x, y); return [fx + p, fy + q]; };
  c.save(); c.translate(fx, fy); c.rotate(a);
  for (const [color, m, x] of [[HEAT[0], 1, 0], [HEAT[1], 0.95, -3], [HEAT[2], 0.89, -7], [HEAT[3], 0.82, -12], ['#6b1410', 0.76, -20], ['#3a0a16', 0.66, -40]] as const) { c.fillStyle = color; c.beginPath(); c.moveTo(-900, -176 * m); c.bezierCurveTo(-240, -176 * m, 150 + x, -150 * m, 152 + x, 0); c.bezierCurveTo(150 + x, 150 * m, -240, 176 * m, -900, 176 * m); c.fill(); } // the air burns around them
  for (const [dy, r, l] of [[-128, 34, 700], [126, 34, 700]]) { c.save(); c.translate(-40, dy); c.rotate(Math.PI); stream(c, 0, 0, l, r, t * 60 + dy); c.restore(); }
  c.restore();
  const [nx, ny] = go(-92, -4); pinions(c, nx, ny, 1.32, 0.3 + 0.06 * Math.sin(u * 14), t, { ang: a + Math.PI / 2, squash: 0.95 });
  const [mx, my] = go(-64 * S - 6, 0), [ex, ey] = go(34, 0);
  them(c, FOLD, ex, ey + 45 * S, S, -1, foe, { eye: [1, -0.9], mouth: [0, 0.54, 0.36, 0.5, 0], teeth: 0.3 }, t, { rot: a, wounds: 0.6 });
  ace(c, ACES.dive, mx, my + 45 * S + 20, S, 1, { tint: tintOf(me), time: t, rot: a, wind: [-0.86, -0.5], fire: [0.8, 0.5], blow: Math.PI + a, face: { yaw: 34, open: 0.8, mean: 1, mouth: [0.04, 0.5, 0.6, 0.5, 0.02], teeth: 0.5 } });
  c.restore();
  streaks(c, 14, held(t, 5), [0, 0, W, H], 300, 3, 'rgba(255,220,160,0.3)', a);
};
/** Down. */
const pound: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = calm ? 0 : Math.floor(u * 15 + 1e-6), i = Math.min(2, n), S = 2.7, X = 300, Y = 344, q = where(ACES.pound, 'p1', X, Y, S, 1), v = u - 0.2;
  const under = F(YOU.arched, open(), open()), cast = (o: Ink) => { man(c, under, q[0] + 26, q[1] + 45 * S + 30, S, -1, cutout(foe, o.foe), { rot: 1.36 }); ace(c, ACES.pound, X, Y, S, 1, { tint: '#fff', flat: o.me, time: t, wind: [-0.7, -0.6] }); };
  const o = HOT[i]; fill(c, o.bg); c.save(); look(c, q[0], q[1], 1.06 + 0.05 * i + 0.1 * clamp(v / 0.2)); c.translate(q[0] - W / 2, q[1] - H / 2);
  blot(c, q[0], q[1] + 16, 230 + 60 * i, 70, 260, i * 7 + 4, o.blot); rays(c, q[0], q[1], o.rays!, i);
  bird(c, X - 10, 200, 2.1, v > 0 ? EMBER : o.blot, 1); // for as long as it takes to land
  cast(o); c.fillStyle = o.me; for (let j = 0; j < 9; j++) { const a = Math.PI + (j / 8) * Math.PI, l = 60 + 90 * hash(j + i * 9); poly(c, [q[0] + Math.cos(a - 0.05) * 44, q[1] + 16 + Math.sin(a - 0.05) * 20], [q[0] + Math.cos(a) * l * 1.6, q[1] + 16 + Math.sin(a) * l], [q[0] + Math.cos(a + 0.05) * 44, q[1] + 16 + Math.sin(a + 0.05) * 20]); }
  c.restore(); if (v > 0) veil(c, '#fff7dc', ease(v / 0.2) * 0.9);
};
/** From far away it is only a star that falls. And then it is morning. */
const strike: Shot = (c, t, _f, _m, from) => {
  const u = t - from, fall = clamp(u / 0.26), hit = u - 0.26, k = ease(hit / 0.62), [x, y] = [400, 228];
  c.save(); look(c, 400, 195, 1.05 + 0.03 * u); if (hit > 0) jolt(c, t, 0.7 * clamp(1 - hit / 0.5), 11);
  c.drawImage(AFAR(), 0, 0, W, H); veil(c, '#fff7dc', 0.9 * (1 - ease(u / 0.12)));
  if (hit < 0) { const px = lerp(150, x, fall), py = lerp(-60, y, fall); for (const [n, w] of [[1, 9], [2, 6], [3, 3]] as const) { c.fillStyle = HEAT[n]; const l = 330 - n * 60; poly(c, [px - l * 0.66, py - l * 0.76], [px + w * 0.7, py - w * 0.6], [px + 2, py + 3], [px - w * 0.7, py + w * 0.6]); } glow(c, SUNNY, px, py, 90, 1); c.restore(); return; }
  const r = 26 + 760 * k, ring = (m: number) => { c.beginPath(); c.ellipse(x, y + 12, r * m, r * m * 0.62, 0, 0, TAU); };
  c.save(); ring(1); c.clip(); c.drawImage(AFAR_DAY(), 0, 0, W, H); c.restore(); // it runs out over the clouds
  for (const [n, m, w] of [[0, 1.03, 20], [1, 1.015, 14], [2, 1, 9], [3, 0.985, 4]] as const) { ring(m); c.strokeStyle = HEAT[n]; c.lineWidth = w * (1.2 - 0.6 * k); c.globalAlpha = clamp((1 - k) * 4); c.stroke(); } c.globalAlpha = 1;
  for (let i = 0; i < 54; i++) { const a = ((i + 0.5 * hash(i)) / 54) * TAU, q = r * (0.985 + 0.05 * hash(i + 7)), size = (8 + 20 * k) * (0.55 + 0.9 * hash(i + 3) ** 2); if (k < 0.96) burn(c, x + Math.cos(a) * q, y + 12 + Math.sin(a) * q * 0.62, size, Math.atan2(Math.sin(a) * 0.5 - 0.75, Math.cos(a)), t * 60 + i * 7, 3.4); }
  const beam = clamp(1 - hit / 0.5); if (beam > 0) for (const [n, w] of [[1, 46], [2, 30], [3, 15]] as const) { c.globalAlpha = beam; c.fillStyle = HEAT[n]; poly(c, [x - w * 0.5 * beam, -40], [x + w * 0.5 * beam, -40], [x + w * beam, y + 6], [x - w * beam, y + 6]); } c.globalAlpha = 1;
  glow(c, SUNNY, x, y, 240 * (1 - 0.7 * k) + 40, 0.9 * (1 - 0.6 * k)); smackRing(c, x, y, hit);
  c.restore();
};
const smackRing = (c: Ctx, x: number, y: number, hit: number) => { for (const m of [1, 1.8]) { const k = hit / 0.7; if (k > 0 && k < 1) { c.globalAlpha = 1 - k; wave(c, x, y + 4, 40 + 190 * m * out(k), 5 * (1 - k) + 1, '#fff7dc', 0.22); c.globalAlpha = 1; } } };
/** He doesn't look back at it. He has something in his hand that he doesn't need any more. */
const morning: Shot = (c, t, foe, me, from) => {
  const u = t - from, S = 1.62, w = u * 2.6, i = Math.floor(w), go = [ACES.walk1, ACES.walk2, ACES.walk3, ACES.walk2], x = track(u, [0, 640], [1, 716], [2.4, 716])[0], z = 1.62 + 0.1 * ease(u / 2.4), cx = lerp(668, 694, ease(u / 1.4)), cy = 342;
  const PALM = N([4, 78], [0, 47], 0.36, 0.12, [24, 66, -1], open(-0.5), [-6, 46, -0.8], loose(), [8, 0, 0.6], [-9, 0, 0.7]), BLOW = N([7, 77], [0, 47], 0.3, 0.2, [25, 68, -1], open(-0.5), [-7, 46, -0.8], loose(), [8, 0, 0.6], [-9, 0, 0.7]);
  const d = u < 0.92 ? between(go[i % 4], go[(i + 1) % 4], w - i) : play(u, [0.92, go[2]], [1.16, ACES.look], [1.36, ACES.look], [1.52, PALM], [1.7, PALM], [1.82, BLOW]);
  const M = mimic<Partial<Mien>>({ yaw: 24, pitch: 0, roll: 0, open: 0.5, mean: 0.5, brow: 0, look: [0, 0], mouth: [0.04, 0.5, 0.36, 0, 0.01], smirk: 0, teeth: 1, under: 0, hurt: 0.6 }, u, [0, {}], [1, {}], [1.2, { pitch: 12, open: 0.42 }], [1.66, { pitch: 12, open: 0.42, under: 0.4 }], [1.8, { pitch: 8, open: 0.2, mouth: [0.1, 0.5, 0.14, 0.1, 0], teeth: 0 }], [2, { pitch: 0, open: 0.5, mean: 0.3, mouth: [0.05, 0.49, 0.5, 0, 0.09], smirk: 1 }]);
  c.save(); look(c, cx, cy, z); place(c, MORNING);
  c.globalAlpha = 0.8; c.drawImage(POOL[1](), 0, 0, 160, 46, 470, FL - 6, 150, 20); c.globalAlpha = 1;
  them(c, DEAD, 542, FL + 4, S, -1, foe, { eye: [0.1, -0.8], mouth: [0, 0.54, 0.22, 0.08, 0] }, 0, { wounds: 0.8 }); marks(c, DEAD, 542, FL + 4, S, -1, 9, 0.16);
  for (let j = 0; j < 5; j++) { const q = (t * 0.32 + j / 5) % 1; smoke(c, 'soot', 520 + j * 14 + 24 * q, FL - 10 - 110 * q, 10 + 26 * q, 0.34 * (1 - q), j); }
  c.fillStyle = 'rgba(110,50,40,0.35)'; c.beginPath(); c.ellipse(x, FL + 2, 40, 6, 0, 0, TAU); c.fill(); glow(c, SUNNY, x, FL - 120, 150, 0.35);
  const fire = 1 - ease((u - 1.36) / 0.14); ace(c, d, x, FL, S, 1, { tint: tintOf(me), time: t * 0.8, wind: [-0.62 - 0.1 * Math.sin(t * 2), 0.1], fire: [fire, 0], face: M });
  c.restore();
  // The spark goes back to where it came from.
  const p = where(d, 'p1', x, FL, S, 1), P: Pt = [(p[0] - cx) * z + W / 2, (p[1] - cy) * z + H / 2 - 12], q = clamp((u - 1.84) / 0.56);
  if (u > 1.4) { const X = lerp(P[0], 416, ease(q)), Y = lerp(P[1], 195, ease(q)) - 60 * Math.sin(q * Math.PI), r = 1 + 2.4 * q ** 2; glow(c, SHINE, X, Y, 46 * r, 0.8 * clamp((u - 1.4) / 0.1)); burn(c, X, Y + 3 * r, 4 * r, -Math.PI / 2 + 0.7 * Math.cos(q * Math.PI) * clamp(q * 5), t * 60, 4); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X, Y, 2.4 * r, 0, TAU); c.fill(); }
  if (u > 1.8) breath(c, P[0] - 40, P[1] - 24, 0.1, 30, (u - 1.8) / 0.6, 4, 0.5);
};

const paper = once(() => canvas(1, 1));
/** The picture catches fire from the middle, and what is left curls up in smoke. */
function scorch(ctx: Ctx, w: number, h: number, age: number, last: HTMLCanvasElement, k: number) {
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

export const ACE: Scene = {
  shots: [[1.8, ember], [3.3, lights], [4.5, ready], [5.4, gulp], [8.7, round], [9.3, caught], [10.9, down], [12.3, won], [14.5, kindle], [15.7, behind], [16.6, upper], [17.9, rise], [19.2, sun], [20.2, grasp], [21, dive], [21.4, pound], [22.7, strike], [Infinity, morning]],
  parts: [NIGHT, FIRELIT, MORNING, NIGHT_SOFT, FIRELIT_SOFT, AFAR, AFAR_DAY, MAT, DECK, DECK_DAY, EDGES, SHADOW, WARM, ...PUFFS, POOL[1], ...FIREBALL, ...FIRES],
  ahead: [8.72, 8.8, 8.86, 21.02, 21.1, 21.16],
  leave: scorch,
};
