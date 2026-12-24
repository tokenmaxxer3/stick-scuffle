// No More Games: hands first, then an elbow, then three words, and after that nobody gets to hit him any more.
// Drawn shot by shot after "Combat Gods II", 9:25 to 9:45, on that clip's own clock: second 0 here is 565.0 there.
import { ROSTER } from '../../sim/characters';
import { bleed, clamp, claws, cut, ease, fill, H, held, jolt, lerp, LIGHT, mix, out, ramp, rays, spray, still, streaks, torn, track, W, wave, type Scene, type Shot, type Who } from '../cinema';
import { glow, halo } from '../downpour';
import { BLOOD, cloud } from '../gore';
import { AMBER, brushed, CREAM, EMBER, glyph, INK, PUFF, puff, RING, WASH } from '../jun';
import { blob, flare, ink, tube, type Pt } from '../kj';
import { calm, canvas, hash, once, poly, TAU, type Ctx } from '../paint';
import { between, mimic, play, smear, type Dread, type Draw } from './drawn';
import { CURLED, DOUBLED, DRIVEN, HELD_ON, HOLD, HUNG, HURL, HURLED, KATA, KNEES, LOST, LOWDOWN, LUNGED, NAPE, NAPED, PANTING, PLANTED, RAISE, RAKE, RAKED, READ, RETURN, ROOTED, RUN_A, RUN_B, STANCE, STORM, SWING, TUMBLE, UP, type Keys } from './grips';
import { ELBOW_A, ELBOW_G, ELBOW_R, FILM, fissures, GREEN, RIBS, RIBS_K, RIBS_OUT, SKULL, SKULL_A, SKULL_C, SKULL_K, SKULL_R } from './film';
import { land, slide, under } from './land';
import { claw, cutout, frame, hand, locked, man, piece, prey, RED, REDDER, SNARL, snarl, STAR, where, wolf, type Flesh, type Snarl, type Way } from './near';
import { burst, look, smoke } from './stage';

// ---------- the place ----------

const SKY = ['#141019', '#1e1922', '#332a31'], DIRT = ['#6d5140', '#523a2d', '#35241c'];
/** Seen from close by, from far off, and from so far that there is a city. */
const NEAR = land(262, SKY, '#1a1519', DIRT, 0, 21, { soft: true }), MID = land(150, SKY, '#231b20', DIRT, 0, 33, { city: 30, blood: 3 }), FAR = land(122, ['#1c161d', '#2c232a', '#5a4a4e'], '#1b1419', DIRT, 0, 47, { city: 104, blood: 0 });
const plain = (c: Ctx, img: () => HTMLCanvasElement, x = 0) => slide(c, img, x, '#141019', '#35241c');
const HAZE = halo('200,170,150'), HEAT = halo('255,120,60');

// ---------- light ----------

/** What it looks like when a blow is in: a crown of white splinters that opens around it. `k` 0..1. */
function crown(c: Ctx, x: number, y: number, r: number, k: number, seed: number, color = '#ffffff', squash = 1, tilt = 0) {
  if (k <= 0 || k >= 1) return;
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(squash, 1); c.globalAlpha *= clamp((1 - k) * 1.7); c.fillStyle = color;
  const open = r * (0.3 + 0.7 * out(k));
  for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU + (hash(seed + i) - 0.5) * 0.1, l = r * (0.18 + 0.62 * hash(seed + i + 50) ** 1.6) * (1 - 0.55 * k), w = 0.035 + 0.03 * hash(seed + i + 90), d = open * (0.92 + 0.16 * hash(seed + i + 130)); poly(c, [Math.cos(a) * (d + l), Math.sin(a) * (d + l)], [Math.cos(a + w) * d, Math.sin(a + w) * d], [Math.cos(a) * (d - l * 0.35), Math.sin(a) * (d - l * 0.35)], [Math.cos(a - w) * d, Math.sin(a - w) * d]); }
  c.restore();
}
/** The same, with the light in the middle of it and a ring that runs ahead. */
function landed(c: Ctx, x: number, y: number, r: number, u: number, seed: number, long = 0.24, squash = 1) {
  if (u < 0 || u > long) return;
  const k = u / long; glow(c, LIGHT, x, y, r * 1.5 * (1 - k), 0.85 * (1 - k)); crown(c, x, y, r, 0.12 + 0.88 * k, seed, '#ffffff', squash);
  c.save(); c.globalAlpha *= 1 - k; wave(c, x, y, r * (0.6 + 1.3 * out(k)), 5 * (1 - k) + 0.6, '#ffffff', 1.08); c.restore();
}
/** An arm that went faster than the eye: the drawings just before this one, fainter and fainter. */
function blur(c: Ctx, keys: Keys, t: number, color: string, x: number, y: number, s: number, way: number, who: Who) {
  const now = frame(play(t, ...keys)), k = cutout(who, color);
  for (const only of ['back', 'front'] as const) for (const [i, a] of [[3, 0.12], [2, 0.18], [1, 0.26]]) {
    const d = play(t - i * 0.014, ...keys), was = frame(d), j = only === 'front' ? 'h1' : 'h2', far = Math.hypot(was[j][0] - now[j][0], was[j][1] - now[j][1]);
    if (far < 2.5 * i) continue;
    c.save(); c.globalAlpha *= a; man(c, d, x, y, s, way, k, { only }); c.restore();
  }
}

// ---------- hands ----------

const AT = 5.2, FLOOR = 612;
/** Their face at every moment of it, and his. */
const TAKEN = (t: number): Dread => mimic<Dread>({ yaw: 26, pitch: 0, roll: 0, eye: [0.55, 0.7], look: [0, 0], mouth: [0, 0.52, 0.36, 0, 0.02], teeth: 1, squash: [1, 1] }, t,
  [0, { mouth: [0, 0.52, 0.42, 0.14, 0.03] }], [0.42, { mouth: [0, 0.52, 0.46, 0.18, 0.03], eye: [0.5, 0.9] }], [0.6, { eye: [0.8, 0.1] }], [0.77, { mouth: [0, 0.52, 0.44, 0.34, 0], teeth: 0.4 }], [1.0, { eye: [0.7, 0.3] }], [1.17, { eye: [0.8, 0] }], [1.2, { eye: [1.15, -0.7], mouth: [0, 0.5, 0.34, 0.5, 0.02], teeth: 0.2 }], [1.34, { eye: [0.9, -0.5], mouth: [0, 0.5, 0.36, 0.4, 0.02], teeth: 0.3 }], [1.48, { eye: [0.45, 0.8], mouth: [0, 0.52, 0.4, 0.12, 0.03] }], [1.74, { eye: [0.7, 0.4] }], [1.78, { eye: [0.14, 0.3], mouth: [0, 0.5, 0.4, 0.26, 0.04] }], [1.94, { eye: [0.6, 1], mouth: [0, 0.52, 0.5, 0.36, 0.04], teeth: 0.6 }], [2.2, { eye: [0.6, 1], mouth: [0, 0.52, 0.4, 0.1, 0.03] }], [2.27, { mouth: [0, 0.52, 0.54, 0.44, 0.03], teeth: 0.4 }], [2.4, { eye: [1.05, -0.4], mouth: [0, 0.52, 0.3, 0.2, 0], teeth: 0.4 }]);
const TAKES = (t: number): Snarl => mimic(SNARL, t, [0, { mouth: [0, 0.54, 0.42, 0, 0.02], open: 0.45 }], [0.42, { crease: 0.4, mouth: [0, 0.54, 0.5, 0.12, 0.04], fangs: 1 }], [0.6, { crease: 0, mouth: [0, 0.54, 0.4, 0, 0.02] }], [1.12, { open: 0.7 }], [1.2, { open: 0.9, crease: 0.8, mouth: [0, 0.54, 0.6, 0.2, 0.06], fangs: 1 }], [1.45, { mouth: [0, 0.54, 0.42, 0, 0.03] }], [1.93, { open: 0.5 }], [1.97, { open: 0.25, wake: 0.7, mouth: [0, 0.54, 0.46, 0.22, 0], fangs: 1 }], [2.1, { open: 0.6, crease: 0.6, mouth: [0, 0.54, 0.5, 0.1, 0.05], fangs: 1 }], [2.3, { open: 0.5, mouth: [0, 0.54, 0.42, 0, 0.05] }], [2.45, { open: 1, crease: 1, mouth: [0, 0.54, 0.66, 0.2, 0.08], fangs: 1 }]);
const trap: Shot = (c, t, foe, me) => {
  const n = held(t, 8), gap = track(t, [0, 58], [2.36, 58], [2.52, 44])[0], [z, cx, cy, roll] = track(t, [0, 1.06, 400, 205, 0], [0.28, 1.1, 400, 210, 0], [0.42, 1.46, 392, 218, 0.02], [0.62, 1.3, 400, 205, 0.01], [0.84, 1.05, 400, 200, -0.015], [1.14, 1.1, 410, 214, 0], [1.24, 1.26, 430, 236, 0.02], [1.5, 1.4, 404, 214, 0], [1.74, 1.24, 420, 190, -0.02], [1.9, 1.16, 390, 214, 0], [2.02, 1.28, 370, 230, -0.02], [2.24, 1.08, 400, 200, 0], [2.52, 1.24, 410, 222, 0.03]);
  look(c, cx, cy, z, roll); jolt(c, t, 0.8 * clamp(1 - (t - 1.18) / 0.16) * (t > 1.18 ? 1 : 0) + 0.8 * clamp(1 - (t - 1.94) / 0.16) * (t > 1.94 ? 1 : 0), 12);
  plain(c, NEAR, 260 + 26 * t);
  const x0 = 400 - (gap / 2) * AT, x1 = 400 + (gap / 2) * AT, j = play(t, ...HOLD), f = play(t, ...HELD_ON);
  blur(c, HELD_ON, t, prey(foe, {}).near.color, x1, FLOOR, AT, -1, foe); blur(c, HOLD, t, '#8e1d2a', x0, FLOOR, AT, 1, me);
  locked(c, () => [c, j, x0, FLOOR, AT, 1, wolf(TAKES(t), n)], () => [c, f, x1, FLOOR, AT, -1, prey(foe, TAKEN(t), n)], (t > 0.72 && t < 0.88) || (t > 1.9 && t < 2.1));
  const at1 = where(HOLD[12][1], 'p1', x0, FLOOR, AT, 1), at2 = where(HELD_ON[20][1], 'p1', x1, FLOOR, AT, -1);
  landed(c, at1[0] + 14, at1[1], 74, t - 1.18, 3); landed(c, at2[0] - 14, at2[1], 66, t - 1.94, 8);
  if (t > 1.18 && t < 1.5) spray(c, at1[0] + 60, at1[1] - 90, 0.4, 0.8, 120, 12, 5, clamp((t - 1.2) / 0.3), '#ffffff', 3);
  for (let i = 0; i < 22; i++) { const q = (hash(i) + t * (0.1 + 0.2 * hash(i + 3))) % 1; c.fillStyle = 'rgba(236,206,180,0.28)'; c.fillRect(60 + hash(i + 8) * 700 + 30 * q, 400 - q * 300, 1.6, 1.6); }
  if (t < 0.05) fill(c, `rgba(6,4,10,${1 - t / 0.05})`);
};
/** Over his back and down. */
const hurl: Shot = (c, t, foe, me) => {
  const s = 4.2, y = 500, [fx, fy, turn] = track(t, [2.52, 515, 318, 0], [2.62, 500, 300, -0.55], [2.72, 452, 226, -1.5], [2.82, 352, 206, -2.45], [2.93, 252, 330, -3.05], [3.0, 226, 420, -3.2]), [z, cx, cy] = track(t, [2.52, 1.24, 440, 300], [2.7, 1.12, 420, 290], [3.0, 0.86, 380, 330]), n = held(t, 10);
  look(c, cx, cy, z, lerp(0.03, -0.05, (t - 2.52) / 0.48)); c.save(); c.translate(0, 130); plain(c, NEAR, 320); c.restore();
  const f = play(t, ...HURLED), j = play(t, ...(t < 2.56 ? HOLD : HURL)), way = t < 2.56 ? 1 : -1, F = prey(foe, { eye: [1.1, -0.6], mouth: [0, 0.5, 0.36, t > 2.66 ? 0.5 : 0.1, 0], teeth: 0.2 }, n), J = wolf({ open: 0.9, crease: 1, mouth: [0, 0.54, 0.66, t > 2.66 ? 0.34 : 0.16, 0.08], fangs: 1 }, n), x = t < 2.56 ? 392 : 430;
  under(c, x, 130, y + 6, 0.4);
  if (t > 2.66) smear(c, 4, 70, -60, 0.2, () => man(c, f, fx, fy + 45 * s, s, -1, cutout(foe, F.near.color), { rot: turn + 0.2 }));
  const back = t > 2.56;
  if (back) man(c, j, x, y, s, way, J, { only: 'back' });
  man(c, f, fx, fy + 45 * s, s, -1, F, { rot: turn });
  if (back) { man(c, j, x, y, s, way, J, { only: 'middle' }); man(c, j, x, y, s, way, J, { only: 'front' }); } else man(c, j, x, y, s, way, J);
  if (t > 2.72) streaks(c, 14, held(t, 15), [80, 60, 420, 360], 130, 5, 'rgba(255,240,226,0.34)', 1.1);
};
/** Head first. He is not there to look at it. */
const planted: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 2.7, y = 330, x = 262, n = held(t, 10), [z, cx, cy] = track(t, [3.0, 1.3, 330, 236], [3.2, 1.06, 400, 210], [3.56, 1.14, 420, 214]), mx = track(t, [3.0, 400], [3.24, 610], [3.4, 632], [3.5, 626], [3.56, 560])[0], home = t > 3.24;
  look(c, cx, cy, z, 0.012); jolt(c, t, clamp(1 - u / 0.2), 17); plain(c, MID, 200);
  burst(c, x, y + 6, 150, clamp(u / 0.62), 5, 22, 'earth'); under(c, mx, 60, y + 2);
  const J = wolf({ open: 0.8, streak: home ? 2.6 : 1.4, mouth: [0, 0.54, 0.5, home ? 0.14 : 0, 0.05], fangs: 1, crease: home ? 0.8 : 0 }, n);
  if (!home || t > 3.52) smear(c, 5, home ? 200 : -130, 0, 0.32, () => man(c, play(t, ...(home ? RAISE : RETURN)), mx, y, s, home ? -1 : 1, cutout(me, '#b5404a')));
  if (t < 3.55) man(c, play(t, ...(home ? RAISE : RETURN)), mx, y, s, home ? -1 : 1, J);
  c.save();
  if (t < 3.24) { // what is left of them above the ground
    c.beginPath(); c.rect(-200, -200, 1200, 200 + y - 2); c.clip(); man(c, play(t, ...PLANTED), x, y + 17 * s, s, -1, prey(foe, {}, n), { rot: Math.PI + 0.05 * Math.sin(t * 40) });
  } else { under(c, x + 10, 74, y + 2); man(c, play(t, ...UP), x, y, s, 1, prey(foe, { eye: t < 3.4 ? [0.14, -0.4] : [0.9, -0.5], mouth: [0, 0.52, 0.34, 0.24, 0.02], teeth: 0.5, pitch: t < 3.4 ? 14 : 0 }, n, 0.6)); }
  c.restore();
  if (t < 3.24) { c.fillStyle = '#3d291f'; for (let i = 0; i < 9; i++) { const a = -Math.PI * hash(i + 2), d = 26 + 16 * hash(i); poly(c, [x + Math.cos(a) * d * 1.7 - 12, y + 6], [x + Math.cos(a) * d * 1.7 - 4, y - 14 - 10 * hash(i + 6)], [x + Math.cos(a) * d * 1.7 + 9, y - 4], [x + Math.cos(a) * d * 1.7 + 14, y + 6]); } }
  for (let i = 0; i < 12; i++) smoke(c, 'earth', x - 70 + 150 * hash(i) + 20 * u * (hash(i + 3) - 0.5), y - 6 - 34 * hash(i + 5) * (0.4 + u), 26 + 40 * hash(i + 9) + 40 * u, (t < 3.24 ? 0.9 : 0.75) - Math.abs(t - 3.24) * 1.5, i);
  if (home && t < 3.5) spray(c, mx + 20, y, -0.6, 0.8, 90, 14, 6, clamp((t - 3.24) / 0.3), '#4a3225', 5);
};
/** Where is he? */
const lost: Shot = (c, t, foe, me, from) => {
  const u = t - from, look0 = track(u, [0, 40], [0.06, 44], [0.13, -46], [0.2, -50])[0], n = held(t, 12);
  look(c, 392, 204, 1.12 + 0.3 * u, -0.01); plain(c, NEAR, 420 + 60 * u);
  if (u > 0.1) { const q = (u - 0.1) / 0.1; c.save(); c.globalAlpha = 0.85 * q; smear(c, 5, 160, -60, 0.4, () => man(c, RAISE[2][1], 640 - 60 * q, 560, 5.6, -1, cutout(me, '#4a0a14'))); c.restore(); } // too late to turn around again
  man(c, play(t, ...LOST), 384, 604, 5.4, look0 < 0 ? -1 : 1, prey(foe, { yaw: Math.abs(look0), eye: [1.05, -0.4], look: [0.06, 0], mouth: [0, 0.52, 0.3, 0.14, 0], teeth: 0.6 }, n, 0.7));
};
/** The elbow, in the back of the neck. */
const elbow: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 6.1, first = u < 0.05 && !calm, n = held(t, 9), f = play(t, ...NAPED), j = play(t, ...NAPE), x = 330 - 20 * out(u / 0.12), y = 640, neck = where(f, 'neck', x, y, s, -1), at: Pt = [neck[0] + 30, neck[1] - 26], [ex, ey] = where(j, 'e1', 0, 0, s, -1);
  look(c, 372, 190, 1.02 + 0.1 * u, 0.02); jolt(c, t, clamp(1 - u / 0.26), 18);
  const F = first ? cutout(foe, '#5b8ff2') : prey(foe, { eye: [u < 0.2 ? 1.2 : 1.05, -0.9], look: [0.08, 0.05], mouth: [0, 0.5, 0.42, 0.56 - 0.3 * u, 0.02], teeth: 0.15, pitch: 6 }, n, 0.7), J = first ? cutout(me, '#bdf6ff') : wolf({ open: 0.9, streak: 2.6, crease: 1, mouth: [0, 0.54, 0.74, 0.26, 0.1], fangs: 1, pitch: 8 }, n);
  if (first) { c.fillStyle = '#e4e8e6'; c.fillRect(-300, -300, 1400, 1000); c.fillStyle = '#a9bcc4'; c.fillRect(-300, 262, 1400, 600); } else plain(c, NEAR, 470 + 20 * u);
  man(c, f, x, y, s, -1, F);
  man(c, j, at[0] - ex, at[1] - ey, s, -1, J);
  if (first) return;
  if (u < 0.3) bleed(c, neck[0] - 92, neck[1] - 40, Math.PI - 0.3, clamp((u - 0.05) / 0.5), 4, 0.5);
  landed(c, at[0], at[1], 92, u - 0.05, 12, 0.34); streaks(c, 12, 4, [0, 0, W, H], 300, 4, `rgba(255,250,244,${0.4 * clamp(1 - u * 3)})`);
};

// ---------- what it does to them ----------

const BACK = still((c) => { fill(c, '#0d0302'); c.fillStyle = ramp(c, 0, 0, W, H, '#120403', '#54200c', '#120403'); c.fillRect(0, 0, W, H); streaks(c, 40, 8, [0, 0, W, H], 280, 5, 'rgba(0,0,0,0.3)'); streaks(c, 30, 90, [0, 0, W, H], 240, 3, 'rgba(255,170,80,0.08)'); for (let i = 0; i < 70; i++) { const r = 3 + 26 * hash(i) ** 4; c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(hash(i + 90) * W, hash(i + 190) * H, r * 1.6, r, 0, 0, TAU); c.fill(); } });
const bone: Shot = (c, t, _f, _m, from) => {
  const u = t - from, stage = calm ? 3 : u < 0.084 ? 0 : u < 0.167 ? 1 : u < 0.25 ? 2 : 3, v = Math.max(0, u - 0.25), shake = Math.exp(-v * 9), push = 14 * out(u / 0.1), dx = 58 - push, dy = -12;
  const skull = (img: () => HTMLCanvasElement, ox = 0, oy = 0) => c.drawImage(img(), dx + ox, dy + oy, 500, 390), arm = (img: () => HTMLCanvasElement, ox = 0) => c.drawImage(img(), ox - push * 0.4, 0, W, H), cracks = (color: string, w: number) => fissures(c, dx + 402, dy + 214, Math.PI + 0.42, 1.15, 11, 210, 3, clamp(0.35 + u * 2.2), w, color);
  if (stage < 3) {
    jolt(c, t, 0.8, 14);
    if (stage === 0) { c.drawImage(BACK(), 0, 0, W, H); skull(SKULL); c.save(); c.globalAlpha = 0.3; skull(SKULL_A); c.restore(); arm(ELBOW_A); cracks('#7c2a0a', 2.4); glow(c, HEAT, dx + 392, dy + 214, 150, 0.9); }
    else { fill(c, '#160103'); rays(c, dx + 400, dy + 214, '#5c0309', 2, 780); skull(SKULL_K, -5, 3); skull(SKULL); c.save(); c.globalAlpha = 0.34; skull(SKULL_R); c.restore(); arm(ELBOW_R); cracks('#2a0204', 3); }
    if (stage === 2) { c.fillStyle = ramp(c, 0, 0, W, 0, 'rgba(255,30,20,0.15)', 'rgba(255,60,34,0.95)', 'rgba(255,30,20,0.6)'); poly(c, [-40, 178], [420, 150], [W + 40, 172], [W + 40, 258], [420, 262], [-40, 232]); c.fillStyle = 'rgba(255,226,206,0.9)'; poly(c, [-40, 206], [430, 196], [W + 40, 208], [430, 222]); }
    return;
  }
  // The film: everything in it still ringing, in three colors that slowly come together again.
  c.drawImage(FILM(), 0, 0, W, H); const ring = Math.sin(v * 95) * 13 * shake;
  c.translate(ring, 5 * Math.cos(v * 80) * shake); look(c, 400, 195, 1.06 + 0.03 * v);
  glow(c, GREEN, dx + 300, 190, 300, 0.35);
  if (shake > 0.05) { c.save(); c.globalAlpha = 0.6 * Math.min(1, shake * 2); skull(SKULL_R, -15 * shake); skull(SKULL_C, 15 * shake); arm(ELBOW_G, 18 * shake); c.restore(); }
  skull(SKULL); arm(ELBOW_G); cracks('#1d0f08', 2.6);
  if (v < 0.22) { c.save(); c.globalAlpha = 1 - v / 0.22; wave(c, dx + 400, dy + 214, 40 + 200 * out(v / 0.22), 14 * (1 - v / 0.22), '#d8ffe2', 1.15); cut(c, 400, dy + 214, 0, 12 * (1 - v / 0.22), 1, ['#7dffa8', '#ffffff'], 760); c.restore(); }
  for (let i = 0; i < 15; i++) { const a = Math.PI + 0.42 + (hash(i) - 0.5) * 2, d = 150 + 210 * out(clamp(v * 1.4 + 0.1)) * hash(i + 4), q = 3 + 8 * hash(i + 7), x = dx + 402 + Math.cos(a) * d, y = dy + 214 + Math.sin(a) * d; c.fillStyle = i % 3 ? '#efe6c4' : '#1d3a26'; poly(c, [x - q, y], [x, y - q * 0.7], [x + q * 1.3, y + q * 0.3], [x + q * 0.1, y + q * 0.7]); }
  if (u > 0.79) fill(c, `rgba(255,255,255,${clamp((u - 0.79) / 0.03)})`);
};
/** A long way, on their face. */
const flung: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 2.05, y = 318, k = clamp(u / 0.36), fx = lerp(470, 172, out(k)) - 14 * clamp((u - 0.36) / 0.2), up = 46 * Math.sin(Math.PI * clamp(u / 0.32)), turn = u < 0.3 ? -5.9 * out(u / 0.3) : -TAU * (u < 0.36 ? 1 : 1), n = held(t, 12), jx = 596 + 14 * out(u / 0.3);
  look(c, lerp(430, 392, out(u / 0.4)), 214, 1.16 - 0.08 * out(u / 0.4), -0.012); jolt(c, t, clamp(1 - u / 0.24), 15); plain(c, FAR, 120 - 50 * out(k));
  if (u < 0.2) { c.save(); c.globalAlpha = 1 - u / 0.2; cut(c, 440, 232, 0, 16 * (1 - u / 0.2), 1, ['#ffd9b0', '#ffffff'], 900); c.restore(); }
  for (let i = 0; i < 20; i++) { const q = i / 20, x = lerp(500, 190, q); if (k > q * 0.9) smoke(c, 'earth', x + 26 * (hash(i) - 0.5), y - 4 - 26 * hash(i + 3), 16 + 26 * hash(i + 6) + 50 * u, 0.85 - 1.2 * Math.abs(u - q * 0.24), i); }
  bleed(c, lerp(500, 330, k), y - 74, Math.PI + 0.25, clamp(u / 0.5), 6, 0.6);
  under(c, fx, 62, y + 2); under(c, jx, 60, y + 2);
  if (u < 0.22) smear(c, 5, 150, -10, 0.3, () => man(c, play(t, ...TUMBLE), fx, y - up, s, -1, cutout(foe, mix(prey(foe, {}).near.color, '#ffffff', 0.3)), { rot: turn }));
  man(c, play(t, ...TUMBLE), fx, y - up, s, -1, prey(foe, { eye: [0.1, -0.3], mouth: [0, 0.5, 0.36, 0.3, 0], teeth: 0.4 }, n, 0.8), { rot: turn });
  if (u < 0.16) smear(c, 5, -110, 0, 0.35, () => man(c, play(t, ...LOWDOWN), jx, y, s, -1, cutout(me, '#a52734')));
  man(c, play(t, ...LOWDOWN), jx, y, s, -1, wolf({ streak: 3, open: 0.8, mouth: [0, 0.54, 0.4, 0, 0.04] }, n));
  spray(c, 540, y, -2.6, 0.7, 210, 20, 3, clamp(u / 0.5), '#4a3225', 6);
  if (u < 0.07) fill(c, `rgba(255,255,255,${1 - u / 0.07})`);
};

// ---------- three words ----------

const WORDS = ['NO', 'MORE', 'GAMES.'].map((word) => once(() => {
  const [cv, c] = canvas(1200, 360);
  c.scale(3, 3); c.translate(200, 60);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.font = '900 italic 63px "Arial Black", Impact, "Segoe UI Black", sans-serif';
  c.strokeStyle = INK; c.lineWidth = 15; c.strokeText(word, 0, 0); c.fillStyle = '#5a0710'; c.fillText(word, 5, 6); c.fillStyle = '#e3202a'; c.fillText(word, 0, 0);
  return cv;
}));
/** Him from the front, down to the chest: a head of radius `r` around (x, y), shoulders that come forward, arms that hang. `turn` -1..1 is which way he faces, `up` how high his shoulders are, `lit` the light from below. */
function front(c: Ctx, x: number, y: number, r: number, turn: number, up: number, lit: number, boil: number) {
  const P = (...p: Pt[]) => p.map(([u, v]) => [x + u * r, y + v * r] as Pt), way: Pt = [2, -r * 0.075], line = r * 0.09, pen = (color: string, w: number, ...p: Pt[]) => { c.fillStyle = color; ink(c, P(...p), r * w); }, o = -turn * 0.16;
  let over: CanvasGradient | undefined; if (lit > 0) { over = c.createLinearGradient(x - r * 2.2, y + r * 3.4, x + r * 1.1, y + r * 0.9); over.addColorStop(0, 'rgba(255,190,140,0.95)'); over.addColorStop(0.42, 'rgba(255,84,50,0.6)'); over.addColorStop(1, 'rgba(255,60,40,0)'); }
  for (const q of [-1, 1]) piece(c, tube([[x + (q * 1.32 + o) * r, y + (1.72 - up) * r, r * 0.86], [x + (q * 1.66 + o) * r, y + (2.6 - up) * r, r * 0.8], [x + (q * 1.62 + o) * r, y + 4.2 * r, r * 0.66]], 7), q * turn > 0 ? REDDER : RED, way, line, undefined, over, q < 0 ? lit : lit * 0.35);
  piece(c, blob(P([-0.36 + o * 0.4, 0.55], [-0.42 + o * 0.6, 0.98], [-0.86 + o, 1.2 - up], [-1.42 + o, 1.36 - up], [-1.66 + o, 1.8 - up], [-1.24 + o, 2.5], [-1.0 + o, 3.4], [-1.02 + o, 5], [1.02 + o, 5], [1.0 + o, 3.4], [1.24 + o, 2.5], [1.66 + o, 1.8 - up], [1.42 + o, 1.36 - up], [0.86 + o, 1.2 - up], [0.42 + o * 0.6, 0.98], [0.36 + o * 0.4, 0.55]), 6), RED, way, line, undefined, over, lit);
  c.fillStyle = 'rgba(16,2,6,0.5)'; c.fill(blob(P([-0.6 + o * 0.5, 0.5], [o * 0.5, 1.3], [0.6 + o * 0.5, 0.5], [0.44 + o * 0.5, 1.16], [o * 0.6, 1.56], [-0.44 + o * 0.5, 1.16]), 5)); // what his head keeps from the light
  for (const q of [-1, 1]) { pen(SHADED, 0.055, [q * 0.14 + o, 1.5 - up * 0.5], [q * 0.55 + o, 1.52 - up * 0.8], [q * 1.08 + o, 1.5 - up]); pen(SHADED, 0.07, [q * 1.16 + o, 1.96 - up * 0.6], [q * 0.72 + o, 2.34], [q * 0.12 + o, 2.22]); pen(SHADED, 0.04, [q * 0.5 + o, 2.72], [q * 0.28 + o, 2.8], [q * 0.08 + o, 2.72]); }
  pen(SHADED, 0.045, [o, 1.62], [o, 2.3], [o, 3.6]); void boil;
}
const SHADED = '#3d0710';
/** He says it once. Then he shows what he means. */
const SAYS: [number, Partial<Snarl>][] = [
  [0, { yaw: -58, pitch: 12, wake: 0.5, open: 0.25, streak: 0.8, mouth: [0, 0.55, 0.4, 0, 0] }], [0.2, { yaw: -52, pitch: 12, wake: 0.7, open: 0.3, streak: 1, mouth: [0, 0.55, 0.4, 0, 0] }], [0.42, { yaw: -4, pitch: 6, wake: 1, open: 0.5, streak: 2, mouth: [0, 0.55, 0.4, 0, 0.02] }],
  [0.5, { yaw: 0, pitch: 4, mouth: [0, 0.54, 0.36, 0.06, 0], fangs: 0.7, streak: 1.8 }], [0.58, { yaw: 0, pitch: -2, open: 0.7, mouth: [0, 0.5, 0.36, 0.42, 0], fangs: 0.2, crease: 0.4, streak: 1.8 }], [0.68, { yaw: 0, pitch: 3, mouth: [0, 0.54, 0.26, 0.16, 0], fangs: 0.2, streak: 1.8 }], // no
  [0.72, { yaw: 2, pitch: 5, mouth: [0, 0.56, 0.46, 0, 0], streak: 1.8 }], [0.8, { yaw: 2, pitch: -2, open: 0.7, mouth: [0, 0.5, 0.46, 0.44, 0.02], fangs: 0.3, crease: 0.5, streak: 1.8 }], [0.9, { yaw: 1, pitch: 3, mouth: [0, 0.54, 0.4, 0.12, 0], fangs: 1, crease: 0.4, streak: 1.8 }], // more
  [0.95, { yaw: 0, pitch: 4, mouth: [0, 0.54, 0.6, 0.12, 0.05], fangs: 1, crease: 0.8, streak: 1.8 }], [1.03, { yaw: 0, pitch: -6, open: 1, mean: 1, mouth: [0, 0.48, 0.84, 0.5, 0.08], fangs: 0.9, crease: 1, streak: 2 }], [1.12, { yaw: 0, pitch: 2, open: 0.8, mean: 1, mouth: [0, 0.55, 0.5, 0.03, 0.02], fangs: 1, crease: 0.7, streak: 2 }], [1.2, { yaw: 0, pitch: 0, open: 0.8, mean: 1, mouth: [0, 0.54, 0.74, 0.16, 0.06], fangs: 1, crease: 1, streak: 2 }], // games
  [1.28, { yaw: -6, pitch: 4, open: 0.8, mean: 1, star: 0, mouth: [0, 0.54, 0.7, 0.12, 0.08], fangs: 1, crease: 1, streak: 2 }], [1.3, { yaw: -8, pitch: 6, open: 1.2, wake: 1.4, mean: 1, star: 1, under: 1, mouth: [0, 0.54, 0.8, 0.2, 0.1], fangs: 1, crease: 1, streak: 3 }], [1.42, { yaw: -8, pitch: 6, open: 1, wake: 1.2, mean: 1, star: 0.35, under: 0.8, mouth: [0, 0.54, 0.8, 0.18, 0.1], fangs: 1, crease: 1, streak: 3 }], [1.6, { yaw: -9, pitch: 7, open: 0.8, mean: 1, star: 0, under: 0.45, mouth: [0, 0.55, 0.66, 0.1, 0.1], fangs: 1, crease: 0.8, streak: 2.4 }], [1.75, { yaw: -10, pitch: 8, open: 0.7, mean: 1, star: 0, under: 0.35, mouth: [0, 0.56, 0.6, 0.04, 0.1], fangs: 1, crease: 0.6, streak: 2.2 }],
];
const games: Shot = (c, t, _f, _m, from) => {
  const u = t - from, n = held(t, 10), M = mimic(SNARL, u, ...SAYS), r = 84 + 7 * u + 5 * ease((u - 1.28) / 0.1), x = 404, y = 150 + 2.4 * Math.sin(u * 5), breath = 0.05 * Math.sin(u * 5), up = 0.06 + breath + 0.12 * ease((u - 1.2) / 0.12), hot = u < 1.28 ? 0 : Math.max(0.34, 1 - (u - 1.28) * 1.7), came = out((u - 1.2) / 0.12);
  look(c, 400, 195, 1 + 0.05 * u, 0.012 - 0.012 * u); if (u > 1.28) jolt(c, t, 0.55 * clamp(1 - (u - 1.28) / 0.24), 12);
  plain(c, NEAR, 700 + 14 * u); c.fillStyle = 'rgba(10,4,10,0.3)'; c.fillRect(-100, -100, W + 200, H + 200);
  if (hot > 0) { glow(c, HAZE, 190, 250, 430, 0.5 * hot); glow(c, HEAT, 190, 260, 260, 0.6 * hot); for (const [i, q] of [0.02, 0.1].entries()) if (u - 1.28 > q) wave(c, 190, 250, 60 + 360 * out((u - 1.28 - q) / 0.4), 10 * clamp(1 - (u - 1.28 - q) / 0.4), `rgba(255,226,206,${0.5 - i * 0.2})`, 0.96); }
  for (let i = 0; i < 9; i++) { const q = (hash(i) + u * (0.12 + 0.16 * hash(i + 4))) % 1; smoke(c, 'earth', W * 1.2 * q - 90, 372 - 40 * hash(i + 2), 60 + 60 * hash(i + 6), 0.3 * Math.sin(Math.PI * q), i); }
  front(c, x, y, r, M.yaw / 60, up, hot, n);
  snarl(c, x, y, r, M, n);
  if (u > 0.5 && u < 1.24) for (let i = 0; i < 5; i++) { const q = (u * 2.2 + i / 5) % 1, a = Math.sin(Math.PI * q) * 0.3; smoke(c, 'steam', x + (i % 2 ? 1 : -1) * 10 * q + (hash(i) - 0.5) * 16, y + r * 0.55 + 54 * q, 8 + 22 * q, a, i); } // it is cold, and he is not
  if (came > 0) { // his hand comes up, too bright to look at
    const hx = lerp(120, 196, came), hy = lerp(520, 318, came) + 2 * Math.sin(u * 9), R = 50, over = c.createLinearGradient(hx, hy, hx - 60, 480); over.addColorStop(0, 'rgba(255,130,90,0.95)'); over.addColorStop(0.5, 'rgba(230,44,34,0.6)'); over.addColorStop(1, 'rgba(180,20,20,0)');
    glow(c, LIGHT, hx + 4, hy - 80, 150 * hot, 0.6 * hot);
    hand(c, hx, hy, -1.42, R, claw(0.02 * Math.sin(u * 40), -1), RED, [2, -4], 8, undefined, Math.min(1, hot * 1.3));
    piece(c, tube([[hx - 70, 520, 92], [hx - 34, 420, 88], [hx - 2, hy + 4, 58]], 7), RED, [2, -5], 8, undefined, over, hot);
    for (let i = 0; i < 12; i++) { const q = (u * 1.5 + i / 12) % 1, f = i % 4; if (u < 1.32) continue; smoke(c, 'steam', hx - 34 + f * 24 + 14 * Math.sin(q * 5 + i), hy - 92 - Math.abs(f - 1.5) * -8 - 110 * q, 7 + 20 * q, 0.42 * Math.sin(Math.PI * q) * (0.4 + hot), i); }
  }
  for (const [i, [at, wx, wy]] of [[0.52, 640, 92], [0.74, 646, 156], [0.97, 632, 222]].entries()) {
    const q = clamp((u - at) / 0.09); if (!q) continue;
    c.save(); c.translate(wx + (hash(n + i) - 0.5) * 3, wy + (hash(n + i + 5) - 0.5) * 3); c.rotate(-0.09); c.scale(1.6 - 0.6 * out(q), 1.6 - 0.6 * out(q)); c.globalAlpha = q; c.drawImage(WORDS[i](), -200, -60, 400, 120); c.restore();
  }
};
/** He gets down, and the ground knows it. */
const drop: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 2.0, y = 316, n = held(t, 10), hit = u - 0.46, dome = hit < 0 ? 0 : clamp(1 - (hit - 0.1) / 0.5), run = clamp((u - 1.06) / 0.29), fx = 176 + 250 * run ** 1.7, jx = 590;
  look(c, lerp(404, 430, ease(u / 1.3)), 218, 1.12 + 0.12 * ease(u / 1.3), 0.008); if (hit > 0) jolt(c, t, 0.9 * clamp(1 - hit / 0.24), 14); plain(c, FAR, 330);
  if (dome > 0) { // nothing gets in here
    const R = 112 * (0.5 + 0.5 * out(hit / 0.1)) + 5 * Math.sin(t * 46);
    glow(c, HAZE, jx, y - 40, 260, 0.8 * dome); c.save(); c.beginPath(); c.rect(-200, -200, 1300, y + 200); c.clip(); c.globalAlpha = dome;
    c.fillStyle = 'rgba(255,214,170,0.26)'; c.beginPath(); c.arc(jx, y - 14, R, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,196,140,0.22)'; c.beginPath(); c.arc(jx, y - 14, R * 0.76, 0, TAU); c.fill(); c.strokeStyle = '#fff0d8'; c.lineWidth = 3; c.beginPath(); c.arc(jx, y - 14, R, 0, TAU); c.stroke(); c.restore();
  }
  if (hit > 0) { for (const q of [0, 0.09]) { const k = (hit - q) / 0.7; if (k > 0 && k < 1) { c.save(); c.globalAlpha = 1 - k; wave(c, jx, y + 2, 60 + 330 * out(k), 10 * (1 - k) + 1, '#e9c6a4', 0.13); c.restore(); } } for (let i = 0; i < 22; i++) { const q = i % 2 ? 1 : -1, d = (50 + 250 * out(hit / 0.7)) * (0.7 + 0.4 * hash(i)); smoke(c, 'earth', jx + q * d, y - 8 - 24 * hash(i + 3), 18 + 26 * hash(i + 7), 0.9 - hit * 1.25, i); } spray(c, jx, y, -Math.PI / 2, 1.4, 190, 26, 5, clamp(hit / 0.6), '#4a3225', 6); }
  under(c, fx, 58, y + 2); under(c, jx, 60, y + 2);
  if (run > 0) for (let i = 0; i < 10; i++) smoke(c, 'earth', fx - 30 - 150 * run * hash(i), y - 8 - 22 * hash(i + 3), 14 + 24 * hash(i + 5), 0.8 * run, i);
  if (run > 0.1) smear(c, 4, -70, 0, 0.26, () => man(c, play(t, ...KNEES), fx, y, s, 1, cutout(foe, prey(foe, {}).near.color)));
  man(c, run > 0 ? between(RUN_A, RUN_B, 0.5 - 0.5 * Math.cos(run * 9)) : play(t, ...KNEES), fx, y - 8 * Math.abs(Math.sin(run * 9)), s, 1, prey(foe, { eye: u < 0.6 ? [0.2, -0.2] : [0.5, 0.9], mouth: [0, 0.52, 0.42, u < 0.6 ? 0.2 : 0.14, 0.03], teeth: 0.9, pitch: u < 0.4 ? 16 : 0 }, n, 0.8));
  const J = wolf({ open: 0.8, wake: hit > 0 ? 1.2 : 0.8, star: hit > 0 ? 0.7 * clamp(1 - hit / 0.2) : 0, streak: hit > 0 ? 3 : 1.5, mouth: [0, 0.54, 0.5, hit > 0 ? 0.12 : 0, 0.05], fangs: 1 }, n);
  man(c, play(t, ...STANCE), jx, y, s, -1, J, { hot: [hit > -0.1 ? 0.9 * clamp(1.2 - Math.abs(hit) * 1.3) : 0, 0] });
  for (let i = 0; i < 16; i++) { const q = (u * 1.4 + hash(i)) % 1; if (hit < 0) break; c.globalAlpha = (1 - q) * clamp(1.2 - hit); c.fillStyle = i % 3 ? '#c79d76' : AMBER; c.fillRect(jx + (hash(i + 3) - 0.5) * 230, y - 120 * q, 3, 3); } c.globalAlpha = 1;
};

// ---------- he has seen it all now ----------

const TRIES = (t: number): Dread => mimic<Dread>({ yaw: 26, pitch: 0, roll: 0, eye: [0.5, 1], look: [0, 0], mouth: [0, 0.52, 0.42, 0.12, 0.03], teeth: 1, squash: [1, 1] }, t,
  [8.75, { mouth: [0, 0.52, 0.5, 0.36, 0.03], teeth: 0.4 }], [9.0, { mouth: [0, 0.52, 0.52, 0.42, 0.03], teeth: 0.4 }], [9.1, { eye: [0.8, 0.2], mouth: [0, 0.52, 0.42, 0.14, 0.02] }], [9.34, { eye: [0.9, 0] }], [9.37, { eye: [0.14, 0.4], mouth: [0, 0.5, 0.4, 0.3, 0.02], teeth: 0.3 }], [9.5, { eye: [0.6, 0.6] }], [9.6, { eye: [0.55, 1], mouth: [0, 0.52, 0.52, 0.4, 0.03], teeth: 0.5 }], [9.75, { eye: [0.9, -0.1], mouth: [0, 0.52, 0.34, 0.16, 0], teeth: 0.8 }], [10.02, { eye: [0.8, 0.1] }], [10.18, { eye: [0.6, 1], mouth: [0, 0.52, 0.56, 0.22, 0.05], teeth: 1 }], [10.27, { eye: [0.7, 1], mouth: [0, 0.5, 0.62, 0.56, 0.04], teeth: 0.35 }], [10.4, { eye: [1, -0.3], mouth: [0, 0.52, 0.3, 0.14, 0], teeth: 0.8 }], [10.55, { eye: [0.7, 0.8] }], [10.66, { eye: [1.15, -0.6], mouth: [0, 0.52, 0.26, 0.2, 0], teeth: 0.2 }]);
const SEES = (t: number): Snarl => mimic({ ...SNARL, streak: 2.2, open: 0.42, mouth: [0, 0.54, 0.4, 0, 0.04] as Snarl['mouth'] }, t, [8.75, {}], [9.36, { open: 0.7, crease: 0.4 }], [9.5, {}], [10.2, { open: 0.5 }], [10.27, { open: 0.3 }], [10.5, { mouth: [0, 0.54, 0.5, 0.06, 0.07], fangs: 1 }], [10.62, { open: 1, crease: 1, mouth: [0, 0.54, 0.72, 0.2, 0.1], fangs: 1, streak: 3 }]);
const FIRE = halo('255,226,40');
const read: Shot = (c, t, foe, me) => {
  const n = held(t, 8), x1 = 400 + 29 * AT, x0 = 400 - 29 * AT - 330 * (1 - out((t - 8.75) / 0.2)), j = play(t, ...READ), f = play(t, ...SWING), lit = track(t, [10.1, 0], [10.17, 1], [10.36, 1], [10.44, 0.7], [10.58, 0.6], [10.66, 0])[0], [z, cx, cy, roll] = track(t, [8.75, 1.02, 386, 200, 0], [9.0, 1.08, 400, 204, 0.01], [9.2, 1.2, 412, 194, -0.015], [9.36, 1.24, 380, 200, 0.02], [9.6, 1.1, 400, 204, 0], [9.86, 1.26, 400, 206, -0.01], [10.12, 1.12, 404, 200, 0], [10.27, 1.0, 420, 190, 0.03], [10.5, 1.12, 400, 206, 0], [10.68, 1.26, 420, 196, -0.02]);
  look(c, cx, cy, z, roll); if (t > 9.35) jolt(c, t, 0.45 * clamp(1 - (t - 9.35) / 0.12), 10); plain(c, NEAR, 960 + 20 * (t - 8.75));
  blur(c, SWING, t, prey(foe, {}).near.color, x0, FLOOR, AT, 1, foe); blur(c, READ, t, '#8e1d2a', x1, FLOOR, AT, -1, me);
  if (t < 9.0) smear(c, 4, -90, 0, 0.2, () => man(c, f, x0, FLOOR, AT, 1, cutout(foe, prey(foe, {}).near.color)));
  const [hx, hy] = where(f, 'p1', x0, FLOOR, AT, 1);
  if (lit > 0) { glow(c, FIRE, hx, hy, 170, 0.75 * lit); if (t > 10.2 && t < 10.36) { const [ox, oy] = where(play(t - 0.05, ...SWING), 'p1', x0, FLOOR, AT, 1); for (const [w, a] of [[60, 0.35], [34, 0.8]] as const) { c.fillStyle = `rgba(255,${a > 0.5 ? 240 : 190},60,${a * lit})`; ink(c, [[lerp(hx, ox, 2.2), lerp(hy, oy, 1.6)], [ox, oy], [hx, hy]], w, 0.8); } } } // everything they have left is in that hand
  locked(c, () => [c, f, x0, FLOOR, AT, 1, prey(foe, TRIES(t), n, 0.6), { hot: [lit, 0] }], () => [c, j, x1, FLOOR, AT, -1, wolf(SEES(t), n)], t > 9.3 && t < 9.44);
  if (lit > 0) { glow(c, FIRE, hx, hy, 60, 0.6 * lit); for (let i = 0; i < 12; i++) { const q = (t * 3 + hash(i)) % 1, a = hash(i + 5) * TAU; c.fillStyle = i % 2 ? '#ffe04a' : '#ffffff'; c.globalAlpha = (1 - q) * lit; c.fillRect(hx + Math.cos(a) * 60 * q, hy + Math.sin(a) * 46 * q - 30 * q, 3, 3); } c.globalAlpha = 1; }
  const [px, py] = where(READ[6][1], 'p1', x1, FLOOR, AT, -1); landed(c, px - 8, py, 44, t - 9.35, 21, 0.16);
};
/** Four fingers, once across the face. */
const rake: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = held(t, 10), first = u < 0.05 && !calm, x0 = 400 - 29 * AT, x1 = 400 + 29 * AT - 110 * out((u - 0.2) / 0.12), j = play(t, ...RAKE), f = play(t, ...RAKED), v = u - 0.12, [hx, hy] = where(RAKED[0][1], 'head', x0, FLOOR, AT, 1);
  look(c, lerp(390, 372, u * 3), 204, 1.16 + 0.1 * u, 0.02 - 0.12 * u); jolt(c, t, clamp(1 - u / 0.2), 16);
  if (first) { c.fillStyle = '#dcd6dc'; c.fillRect(-300, -300, 1400, 1000); c.fillStyle = '#fbf5e4'; c.fillRect(-300, 262, 1400, 600); } else plain(c, NEAR, 1000 + 30 * u);
  if (!first && u < 0.32) bleed(c, hx - 26, hy, Math.PI - 0.35, clamp(u / 0.4), 9, 0.55);
  man(c, f, x0, FLOOR, AT, 1, first ? cutout(foe, '#f4ee5a') : prey(foe, { eye: u < 0.18 ? [0.1, -0.5] : [0.8, -0.7], mouth: [0, 0.5, 0.4, 0.42 - u * 0.6, 0.02], teeth: 0.3, roll: -10 }, n, 1));
  if (u > 0.2) smear(c, 6, 170, -34, 0.34, () => man(c, j, x1, FLOOR, AT, -1, cutout(me, '#a52734')));
  man(c, j, x1, FLOOR, AT, -1, first ? cutout(me, '#ff8488') : wolf({ open: 1, crease: 1, streak: u > 0.2 ? 4 : 2.6, mouth: [0, 0.54, 0.76, 0.24, 0.1], fangs: 1 }, n));
  // What his fingers leave in the air: over from behind him, and then down and out again.
  const k = out(u / 0.07), gone = clamp((u - 0.06) / 0.1); if (gone < 1) for (let i = 0; i < 4; i++) crescent2(c, 452, 262 + i * 11, 176 - i * 7, -0.36, -2.72 + i * 0.05, 9, k, gone, first ? '#ffffff' : '#fff6ee');
  if (v > -0.02) { const k2 = out((v + 0.02) / 0.09), g2 = clamp((v - 0.06) / 0.13); if (g2 < 1) for (let i = 0; i < 4; i++) crescent2(c, 470, 92 - i * 9, 236 + i * 13, 2.62, 1.0, 8, k2, g2, '#fff6ee'); }
  landed(c, hx + 16, hy, 86, u - 0.05, 31, 0.26);
};
/** One thin arc of light. */
function crescent2(c: Ctx, x: number, y: number, r: number, from: number, to: number, w: number, k: number, gone: number, color: string) {
  const a0 = lerp(from, to, gone), a1 = lerp(from, to, k), p: number[][] = []; if (Math.abs(a1 - a0) < 0.02) return;
  for (let i = 0; i <= 12; i++) { const q = i / 12, a = lerp(a0, a1, q); p.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, w * Math.sin(Math.PI * (0.04 + 0.92 * q)) ** 0.8]); }
  c.fillStyle = color; c.fill(tube(p, 2));
}

// ---------- the places where it hurts ----------

/** [where the fingers go in, from which side the arm comes, how big, where the body's edge is, and how it lies]. */
const PRESSES: [number, number, number, number, number, number][] = [[372, 206, 2.62, 74, 560, 0.1], [330, 236, 2.9, 84, 470, -0.14], [452, 178, 2.42, 80, 650, 0.2], [300, 250, -0.3, 82, 480, -0.05]];
const points: Shot = (c, t, foe, _m, from) => {
  const u = t - from, each = 0.1375, i = Math.min(3, Math.floor(u / each)), q = (u - i * each) / each, [x, y, a, r, edge, roll] = PRESSES[i], F = prey(foe, {}), n = held(t, 14), push = out(q / 0.35), deep = 1 - 0.35 * clamp((q - 0.6) / 0.4), way = Math.cos(a) < 0 ? -1 : 1;
  look(c, 400 + 14 * q, 195, 1.08 + 0.07 * q, roll); jolt(c, t, 0.7 * clamp(1 - q / 0.4), 11); plain(c, NEAR, 1100 + i * 170);
  // A lot of somebody: their side, and the arm that is not quick enough.
  const E = way < 0 ? edge : 800 - edge, side = way < 0 ? 1 : -1, wall = blob([[E - side * 900, -200], [E - side * 60, -200], [E + side * 26, -40], [E - side * 6, 120], [E - side * 34, 230], [E + side * 6, 340], [E + side * 40, 640], [E - side * 900, 640]], 7);
  piece(c, wall, F.near, [side * -5, -8], 9);
  const p: Pt = [x, y], back = a + Math.PI, dent = (k: number, w: number, color: string, wide = 1) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.ellipse(p[0], p[1], r * k * (0.7 + 0.3 * push), r * k * 0.8 * (0.7 + 0.3 * push), a, -wide, wide); c.stroke(); };
  c.save(); c.clip(wall); // the skin gives, and runs in rings
  c.fillStyle = F.near.shade; c.globalAlpha = 0.8 * push * deep; c.beginPath(); c.ellipse(p[0], p[1], r * 1.12, r * 0.92, a, 0, TAU); c.fill(); c.globalAlpha = push;
  dent(1.3, 5, F.near.shade, 1.5); dent(1.62 + 0.3 * q, 3.4, F.near.shade, 1.1); dent(2.0 + 0.6 * q, 2.2, F.near.shade, 0.8);
  for (let k = 0; k < 9; k++) { const b = a + (k - 4) * 0.34, d0 = r * 1.2, d1 = r * (1.7 + 0.7 * hash(k + i * 9)); c.fillStyle = F.near.line; c.globalAlpha = 0.75 * push; ink(c, [[p[0] + Math.cos(b) * d0, p[1] + Math.sin(b) * d0 * 0.86], [p[0] + Math.cos(b + 0.05) * (d0 + d1) / 2, p[1] + Math.sin(b + 0.05) * (d0 + d1) * 0.43], [p[0] + Math.cos(b) * d1, p[1] + Math.sin(b) * d1 * 0.86]], 5); }
  c.restore();
  const arm = (hx: number, hy: number, ang: number, R: number, far: number, tone: typeof RED, h: ReturnType<typeof claw>, bend: number) => { const ex = hx - Math.cos(ang) * far, ey = hy - Math.sin(ang) * far; piece(c, tube([[ex - Math.cos(ang + bend) * far, ey - Math.sin(ang + bend) * far, R * 2.1], [ex, ey, R * 1.95], [hx, hy, R * 1.2]], 7), tone, [2, -8], 9); hand(c, hx, hy, ang, R, h, tone, [2, -7], 9); };
  // Theirs, grabbing at it; and his, up to the second joint.
  if (i === 0) arm(x - 210 + 26 * q, y + 90, -0.5 + 0.2 * q, 58, 260, F.far, claw(0.1), 0.3);
  const go = 1 - push, jx = x + Math.cos(back) * (r * (1.55 + 1.3 * go) + 8 * (1 - deep)), jy = y + Math.sin(back) * (r * (1.55 + 1.3 * go) + 8 * (1 - deep));
  arm(jx, jy, a, r, 330, RED, [0.03 * (n % 2 ? 1 : -1), 0.5 * way, 0.06 + 0.22 * push * deep, 0.34 + 0.4 * push * deep, 1.3, 0], way * -0.18);
  if (i === 1 || i === 2) arm(jx + Math.cos(back) * 96 + 10, jy + Math.sin(back) * 96 - 92 + 26 * out(q * 1.4), 1.2, 60, 230, F.near, [0, 0.12, 0.5, 0.55, 0.9, 0], -0.3); // it doesn't move him
  if (q < 0.42) { glow(c, LIGHT, x, y, r * 1.5 * (1 - q * 2), 0.6 * (1 - q * 2)); }
  if (i === 3) { arm(x - 150, y + 120, -0.7, 60, 260, RED, claw(0, 1), 0.2); }
};

// ---------- the storm ----------

const BEAT = 0.166, STORMS = 11.55, PALE = '#e3a79c';
/** What is coming off their back: black shreds, thrown along `ang`. */
function shreds(c: Ctx, x: number, y: number, ang: number, far: number, seed: number, k: number, n = 74) {
  c.fillStyle = '#080204'; const [ca, sa] = [Math.cos(ang), Math.sin(ang)];
  for (let i = 0; i < n; i++) { const d = far * hash(seed + i) ** 1.5 * k, off = (hash(seed + i + 80) - 0.5) * (52 + d * 0.5), q = (1.6 + 11 * hash(seed + i + 160) ** 2.4) * (1 - 0.6 * (d / (far + 1))), l = q * (1.2 + 2.6 * hash(seed + i + 240)), px = x + ca * d - sa * off, py = y + sa * d + ca * off; poly(c, [px - ca * l, py - sa * l], [px - sa * q * 0.6, py + ca * q * 0.6], [px + ca * l * 1.6, py + sa * l * 1.6], [px + sa * q * 0.6, py - ca * q * 0.6]); }
}
/** The red behind it, the way the brush went. */
const redWorld = (c: Ctx, turn: number, k: number) => { c.save(); c.translate(400, 195); c.rotate(turn); c.scale(1.62 + 0.1 * k, 1.5 + 0.1 * k); c.drawImage(WASH(), -400, -250, 800, 500); c.restore(); c.fillStyle = 'rgba(150,12,20,0.24)'; c.fillRect(0, 0, W, H); };
const GOLD3 = ['#ff7a12', '#ffc21c', '#fff6c0'];
/** Cuts of light with fire at their edges. */
const slashes = (c: Ctx, x: number, y: number, r: number, from: number, to: number, w: number, k: number, gone: number) => { for (const [i, color] of GOLD3.entries()) for (let j = 0; j < 3; j++) crescent2(c, x + j * 5, y + j * 12, r - j * 15, from + j * 0.06, to - j * 0.06, w * [1.7, 1, 0.4][i] * (1 - j * 0.12), k, gone, color); };
const storm: Shot = (c, t, foe, me, from) => {
  const u = t - STORMS, i = Math.min(9, Math.floor(u / BEAT)), v = u - i * BEAT, red = v < BEAT / 2 && !calm, s = 2.75, y = 334, [j, f, [ax, ay, ar, a0, a1]] = STORM[i], [pj, pf] = STORM[Math.max(0, i - 1)], n = held(t, 14), mx = 474, fx = 474 - 56 * s, turn = [0.06, 0, -0.4, 0.04, 0.5, -0.5, 0, 0.35, -0.3, 0][i], zoom = 1.12 + 0.03 * (i % 3) + (red ? 0.05 : 0), cx = lerp((mx + fx) / 2, 400, 0.4) + (ax - 30) * 0, cy = y - 58 * s, hx = fx + 14, hy = y - 66 * s;
  void from;
  if (red) redWorld(c, turn, v * 8);
  look(c, cx, cy + 14, zoom, turn * 0.12); jolt(c, t, clamp(1 - v / 0.1), 11);
  const K = '#080204';
  if (red) {
    const k = out(v / 0.05);
    smear(c, 2, 34, 0, 0.5, () => man(c, j, mx, y, s, -1, cutout(me, '#c2182a')));
    shreds(c, hx - 20, hy, Math.PI + turn * 0.7, 190, i * 31, 0.4 + 0.6 * k); man(c, f, fx, y, s, 1, cutout(foe, K)); man(c, j, mx, y, s, -1, cutout(me, K));
    slashes(c, fx + ax + 26, y - 62 * s - ay + 20, ar, a0, a1, 11, k, 0);
    c.fillStyle = '#ffffff'; const m = turn * 1.5 + (i % 2 ? 0.12 : -0.2), l = 60 + 130 * k; ink(c, [[hx - Math.cos(m) * l, hy - Math.sin(m) * l], [hx, hy], [hx + Math.cos(m) * l * 0.6, hy + Math.sin(m) * l * 0.6]], 4.6, 0.5);
    return;
  }
  const w = calm ? v : v - BEAT / 2, k = out(w / (BEAT / 2)), next = STORM[Math.min(9, i + 1)][0];
  plain(c, FAR, 480 + i * 7); under(c, fx, 58, y + 2); under(c, mx, 66, y + 2);
  // Where he has just been, twice.
  for (const [d, dx, a] of [[pj, 64, 0.26], [j, 26, 0.5]] as const) { c.save(); c.globalAlpha = a * (1 - 0.4 * k); man(c, d, mx + dx, y, s, -1, cutout(me, PALE)); c.restore(); }
  bleed(c, hx - 10, hy, Math.PI + 0.3 * Math.sin(i * 2.1), 0.14 + w * 3, 40 + i, 0.5);
  man(c, between(pf, f, 0.7 + 0.3 * k), fx - 3 * i * 0.4, y, s, 1, prey(foe, { eye: i % 3 ? [0.12, -0.4] : [1.1, -0.9], mouth: [0, 0.5, 0.36, 0.2 + 0.24 * hash(i), 0.02], teeth: 0.3, roll: (hash(i + 4) - 0.5) * 50 }, n, 1));
  man(c, between(j, next, 0.6 * k), mx - 6 * k, y, s, -1, wolf({ open: 1, crease: 1, streak: 2.6, mouth: [0, 0.54, 0.7, 0.16 + 0.1 * (i % 2), 0.1], fangs: 1 }, n));
  for (let q = 0; q < 4; q++) crescent2(c, fx + ax + 40, y - 62 * s + ay * 0.5 + q * 9, ar * 0.86 - q * 6, a1 + 0.5, a0 + 1.9, 5, out(w / 0.05), clamp((w - 0.02) / 0.06), '#ffffff'); // on their way to the next one
  if (i % 2 === 0) glow(c, FIRE, hx + 6, hy, 46 * (1 - k), 0.8 * (1 - k));
};
/** Both hands at once. */
const crossed: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 2.95, y = 344, mx = 470, fx = 470 - 54 * s, [j, f] = STORM[9], hx = fx + 30, hy = y - 62 * s, k = out(u / 0.06), gone = clamp((u - 0.1) / 0.09), hold = clamp((u - 0.16) / 0.2);
  if (u > 0.345 && !calm) { fill(c, '#0c0a0d'); streaks(c, 20, 5, [0, 0, W, H], 500, 14, '#1c191e'); look(c, 400, 176, 1.2); smear(c, 2, 18, 0, 0.5, () => { man(c, f, fx, y, s, 1, cutout(foe, '#ffffff')); man(c, j, mx, y, s, -1, cutout(me, '#ffffff')); }); man(c, f, fx, y, s, 1, cutout(foe, '#ffffff')); man(c, j, mx, y, s, -1, cutout(me, '#ffffff')); return; }
  redWorld(c, 0, u); look(c, 400, 176, 1.18 + 0.12 * u, 0); jolt(c, t, clamp(1 - u / 0.16), 17);
  if (u < 0.2) { c.save(); c.globalAlpha = 1 - u / 0.2; c.fillStyle = 'rgba(255,50,30,0.9)'; ink(c, [[-60, hy], [hx, hy], [W + 60, hy]], 34, 0.4); c.restore(); }
  smear(c, 2, 22, 0, 0.35, () => man(c, j, mx, y, s, -1, cutout(me, '#c2182a')));
  shreds(c, hx - 30, hy - 6, Math.PI, 240 + 60 * hold, 400, 0.55 + 0.45 * out(u / 0.2), 150);
  man(c, f, fx, y, s, 1, cutout(foe, '#080204')); man(c, j, mx, y, s, -1, cutout(me, '#080204'));
  if (gone < 1) for (const q of [-1, 1]) for (let i = 0; i < 4; i++) for (const [m, color] of GOLD3.entries()) { // two hands, eight cuts, one cross
    const o = (i - 1.5) * 21, l = 180 * k, bend = 34 * q, w = [19, 11.5, 4.6][m] * (1 - gone); c.fillStyle = color; ink(c, [[hx - l * 0.8 + o * 0.3, hy - q * l + o], [hx + bend * 0.3 + o * 0.5, hy + bend * 0.5 + o], [hx + l * 1.15 + o * 0.3, hy + q * l * 0.86 + o]], w, 0.45);
  }
  c.fillStyle = '#ffffff'; if (u < 0.3) ink(c, [[hx - 330 * k, hy], [hx, hy], [hx + 330 * k, hy]], 8 * (1 - u / 0.3), 0.5);
};

// ---------- both palms ----------

/** Red on one side, violet on the other: what a blow does to the picture. */
const fringe = (c: Ctx, d: number, a: number, draw: (flat?: string) => void) => { c.save(); c.globalAlpha *= a; c.save(); c.translate(-d, 0); draw('#ff3a2a'); c.restore(); c.translate(d, 0); draw('#6a3cff'); c.restore(); draw(); };
/** Dust on its way out of the picture, low over the ground. */
const wake = (c: Ctx, x0: number, x1: number, y: number, k: number, seed: number, n: number, big: number, a = 0.8) => { for (let i = 0; i < n; i++) { const q = hash(seed + i); smoke(c, 'earth', lerp(x0, x1, q) + 60 * k * (hash(seed + i + 9) - 0.5), y - (6 + 60 * hash(seed + i + 3) ** 2) * (0.5 + k), big * (0.5 + 0.9 * hash(seed + i + 6)) * (0.7 + 0.8 * k), a * (1 - k * 0.7), i); } };
const skid: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = held(t, 12);
  if (u < 0.34) {
    const s = 2.1, y = 316, k = out(u / 0.34), fx = lerp(330, 188, k), jx = lerp(500, 520, k);
    look(c, lerp(410, 380, k), 212, 1.16 - 0.06 * k, 0.01); jolt(c, t, clamp(1 - u / 0.2), 15); plain(c, FAR, 700 - 260 * k);
    streaks(c, 18, n, [-40, 150, 900, 220], 240, 5, `rgba(255,236,214,${0.34 * (1 - k)})`); if (u < 0.16) cut(c, 400, 208, 0, 15 * (1 - u / 0.16), 1, ['#ffb884', '#ffffff'], 900);
    wake(c, fx + 20, jx - 20, y, k, 3, 20, 34); wake(c, jx + 20, 900, y, k, 40, 16, 40, 0.6); under(c, fx, 52, y + 2); under(c, jx, 70, y + 2);
    fringe(c, 9 * clamp(1 - u / 0.14), u < 0.14 ? 0.6 : 0, (flat) => { man(c, play(t, ...CURLED), fx, y - 26 * (1 - k), s, 1, flat ? cutout(foe, flat) : prey(foe, { eye: [0.12, -0.4], mouth: [0, 0.5, 0.4, 0.44, 0.02], teeth: 0.3 }, n, 1)); man(c, play(t, ...LUNGED), jx, y, s, -1, flat ? cutout(me, flat) : wolf({ streak: 3, open: 0.9, mouth: [0, 0.54, 0.6, 0.12, 0.08], fangs: 1 }, n), { hot: [1 - k, 1 - k] }); });
    if (u < 0.05) fill(c, `rgba(255,244,232,${1 - u / 0.05})`); return;
  }
  // They have stopped. He hasn't.
  const v = u - 0.34, near = clamp((v - 0.13) / 0.1), s = 7.6, y = 742;
  look(c, 400, 200, 1 + 0.12 * v, -0.015); plain(c, NEAR, 1250 + 150 * out(v / 0.2));
  man(c, play(t, ...PANTING), 356 - 20 * out(v / 0.2), y, s, 1, prey(foe, { eye: v < 0.12 ? [0.3, -0.5] : [1.15, -0.8], look: [0.05, 0], mouth: [0, 0.5, 0.34, 0.3 + 0.08 * Math.sin(v * 40), 0], teeth: 0.3, pitch: v < 0.1 ? 14 : 0 }, n, 1));
  wake(c, 80, 900, 392, v * 2, 70, 10, 50, 0.6);
  if (near > 0) { c.save(); c.globalAlpha = 0.5 + 0.5 * near; smear(c, 5, 190, 0, 0.4, () => snarl(c, 900 - 150 * near, 210, 74, { ...SNARL, yaw: -30, open: 1, mean: 1, streak: 0 }, n)); snarl(c, 900 - 150 * near, 210, 74, { ...SNARL, yaw: -30, open: 1, mean: 1, streak: 3, crease: 1, mouth: [0, 0.54, 0.76, 0.2, 0.1], fangs: 1 }, n); c.restore(); }
};
const maul: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = held(t, 10), k = out(u / 0.1), heat = track(u, [0, 1], [0.06, 1], [0.24, 0.35], [0.28, 0.35])[0];
  if (u < 0.27) { // so close that there is nothing else
    const s = 7.8, at: Pt = [362 - 16 * k, 206], j = play(t, ...DRIVEN), f = play(t, ...DOUBLED), [hx, hy] = where(j, 'h1', 0, 0, s, -1), [mx, my] = where(f, 'mid', 0, 0, s, 1), jx = at[0] - hx, jy = at[1] - 36 - hy, fx = at[0] - 58 - mx, fy = at[1] - my;
    look(c, 408, 200, 1.0 + 0.1 * u, 0); jolt(c, t, clamp(1 - u / 0.2), 20); plain(c, NEAR, 1400 - 50 * k);
    c.fillStyle = `rgba(255,230,206,${0.75 * clamp(1 - u / 0.12)})`; ink(c, [[-60, 206], [at[0], 206], [W + 260, 200]], 190 * (1 - 0.5 * u), 0.7);
    glow(c, LIGHT, at[0] - 10, at[1], 330 * heat, 0.9 * heat);
    man(c, f, fx, fy, s, 1, prey(foe, { eye: [1.2, -0.9], mouth: [0, 0.48, 0.44, 0.62, 0.02], teeth: 0.2, pitch: -4 }, n, 1), { only: 'back' }); man(c, f, fx, fy, s, 1, prey(foe, { eye: [1.2, -0.9], mouth: [0, 0.48, 0.44, 0.62, 0.02], teeth: 0.2, pitch: -4 }, n, 1), { only: 'middle' });
    if (u < 0.1) smear(c, 5, 260, 0, 0.3, () => man(c, j, jx, jy, s, -1, cutout(me, '#c2404a')));
    man(c, j, jx, jy, s, -1, wolf({ open: 1.1, wake: 1.2, star: 0.6 * clamp(1 - u / 0.12), streak: 3.4, crease: 1, mouth: [0, 0.54, 0.8, 0.24, 0.12], fangs: 1, under: 0.5 * heat }, n), { hot: [heat, heat] });
    man(c, f, fx, fy, s, 1, prey(foe, {}), { only: 'front' });
    glow(c, LIGHT, at[0] - 8, at[1], 150 * heat, 0.95 * heat); crown(c, at[0] - 4, at[1], 150, u / 0.22, 51, '#fff4e6', 0.6);
    bleed(c, fx + 34 * s, fy - 78 * s, -0.3, clamp(0.1 + u * 2.4), 14, 0.7);
    if (u < 0.034) fill(c, 'rgba(255,240,226,0.75)'); return;
  }
  const v = u - 0.27, s = 2.5, y = 326, q = out(v / 0.16), fx = lerp(330, -180, clamp(v / 0.14)), jx = 486;
  look(c, 400, 210, 1.1, 0); jolt(c, t, clamp(1 - v / 0.24), 18); plain(c, NEAR, 1500 - 500 * q); c.fillStyle = `rgba(255,214,186,${0.5 * (1 - q)})`; c.fillRect(-100, 262, 1000, 300);
  cut(c, 400, 196, 0, 22 * (1 - clamp(v / 0.2)), 1, ['#ff9a70', '#ffe9d2', '#ffffff'], 1000);
  if (v < 0.15) fringe(c, 13 * (1 - v / 0.15), 0.7, (flat) => smear(c, 4, 180 * q, 0, 0.3, () => man(c, CURLED[0][1], fx, y - 20, s, 1, flat ? cutout(foe, flat) : cutout(foe, prey(foe, {}).near.color))));
  if (v < 0.15) man(c, CURLED[1][1], fx, y - 20, s, 1, prey(foe, { eye: [0.1, -0.4], mouth: [0, 0.5, 0.4, 0.5, 0], teeth: 0.2 }, n, 1));
  fringe(c, 12 * clamp(1 - v / 0.2), 0.6, (flat) => man(c, LUNGED[0][1], jx, y, s, -1, flat ? cutout(me, flat) : wolf({ streak: 3.4, open: 1, crease: 1, mouth: [0, 0.54, 0.7, 0.14, 0.1], fangs: 1 }, n), { hot: [1 - q, 1 - q] }));
  // The dust stands up like a wall and rolls away over everything.
  for (let i = 0; i < 30; i++) { const a = hash(i + 200), b = hash(i + 230), rise = out(v / 0.26), x = lerp(520, i % 3 ? -80 : 900, a * rise * 1.1); smoke(c, 'earth', x, y + 20 - 100 * b * rise * (1 - 0.4 * a), 50 + 62 * hash(i + 260) * rise, clamp(v * 14) * 0.95, i); }
};

// ---------- everything he has been taught ----------

const kata: Shot = (c, t, _f, _m, from) => {
  const u = t - from, n = held(t, 10), s = 4.1, x = 392, y = 520, d = play(t, ...KATA), P = (q: number, j: 'p1' | 'p2') => where(play(Math.max(from, t - q), ...KATA), j, x, y, s, 1), slow = clamp(u / 0.42), z = lerp(0.98, 1.2, ease((u - 0.2) / 0.25));
  look(c, 400, lerp(206, 214, slow), z, 0.02 - 0.04 * slow); plain(c, NEAR, 1560 + 26 * u); c.fillStyle = 'rgba(10,4,10,0.36)'; c.fillRect(-200, -200, 1200, 900);
  glow(c, HAZE, 400, 210, 360, 0.42);
  for (const [r, w, sp, a] of [[196, 26, 0.9, 0.13], [168, 9, -1.4, 0.24], [226, 5, 0.6, 0.18], [120, 3, 2, 0.14]]) { // circles that go around because he does
    c.strokeStyle = `rgba(255,222,186,${a})`; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.ellipse(400, 206, r, r * 0.96, 0, 0, TAU); c.stroke(); c.strokeStyle = `rgba(255,240,214,${a * 1.7})`; c.beginPath(); c.ellipse(400, 206, r, r * 0.96, 0, t * sp * 5, t * sp * 5 + 1.1); c.stroke();
  }
  for (const [i, id] of RING.entries()) { const k = clamp((u - 0.03 - i * 0.04) / 0.05); if (!k) continue; const a = -2.2 + i * 0.785 + u * 0.35, gx = 400 + Math.cos(a) * 176, gy = 204 + Math.sin(a) * 158, big = lerp(66, 40, out(k)); glow(c, EMBER, gx, gy, 44, 0.5 * k); glyph(c, id, gx + 1.5, gy + 2, big, 'rgba(60,14,6,0.8)', 1, 13); glyph(c, id, gx, gy, big, mix('#ffffff', '#ffd79a', k), 1, 12); }
  under(c, x, 100, y + 4, 0.4);
  for (const j of ['p1', 'p2'] as const) { const pts = [0, 0.018, 0.036, 0.054, 0.072, 0.09].map((q) => P(q, j)); for (const [w, a] of [[30, 0.2], [13, 0.6]]) { c.fillStyle = `rgba(255,${a > 0.5 ? 236 : 150},${a > 0.5 ? 214 : 110},${a})`; c.fill(tube(pts.map(([a0, b0], i) => [a0, b0, w * (1 - i / 6)]), 4)); } }
  man(c, d, x, y, s, 1, wolf({ open: 0.6, streak: 2, wake: 1.1, yaw: u < 0.18 ? 10 : 30, mouth: [0, 0.54, 0.4, 0, 0.04] }, n), { hot: [0.85, 0.85] });
  for (const j of ['p1', 'p2'] as const) glow(c, HEAT, ...P(0, j), 58, 0.7);
  if (u < 0.05) fill(c, `rgba(90,64,50,${1 - u / 0.05})`);
};
/** A wolf, as a brush would have it, looking along +x. `gape` is how far its mouth is open. */
function brushWolf(c: Ctx, x: number, y: number, s: number, color: string, gape: number, seed: number, eye = AMBER) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = color;
  torn(c, [[8, 10], [40, -4], [88, -2], [121, -4], [126, -18], [112, -29], [66, -40], [34, -58], [24, -72], [16, -118], [-8, -72], [-26, -112], [-44, -62], [-96, -66], [-168, -30], [-190, 40], [-150, 84], [-60, 70], [-16, 42]], 16, seed, [-1, 0.25], 6);
  poly(c, [94, -6], [102, 32], [111, -6]); poly(c, [74, -6], [79, 14], [86, -6]); poly(c, [54, -6], [58, 10], [64, -6]);
  c.save(); c.translate(2, 18); c.rotate(gape);
  torn(c, [[-30, 6], [0, -6], [44, 4], [92, 6], [102, 14], [90, 26], [44, 34], [-10, 44], [-46, 50]], 9, seed + 3, [-0.6, 0.6], 6);
  poly(c, [80, 8], [89, -26], [95, 10]); poly(c, [62, 8], [67, -9], [73, 8]); poly(c, [44, 6], [48, -7], [54, 6]);
  c.restore();
  c.fillStyle = eye; poly(c, [30, -44], [54, -34], [44, -28], [32, -33]);
  c.restore();
}
/** Two hands make a mouth. */
const jaws: Shot = (c, t, _f, _m, from) => {
  const u = t - from, k = out(u / 0.12), n = held(t, 16), shut = 0.5 - 0.12 * k;
  look(c, 400, 200, 1 + 0.5 * u, -0.02); jolt(c, t, 0.35, 8); plain(c, NEAR, 1640); c.fillStyle = 'rgba(10,3,8,0.45)'; c.fillRect(-100, -100, 1000, 700);
  streaks(c, 20, n, [420, 40, 420, 320], 150, 4, 'rgba(255,220,180,0.2)'); front(c, 300, 128 + 8 * (1 - k), 128, 0.55, 0.1, 0.5, n);
  glow(c, HEAT, 612, 226, 260, 0.75); glow(c, FIRE, 612, 226, 130, 0.8);
  c.save(); c.globalAlpha = 0.9; brushWolf(c, 604, 230, 0.86 + 0.1 * k, '#ffd36a', shut, n, '#ffffff'); c.restore();
  snarl(c, 306, 128 + 8 * (1 - k), 124, { ...SNARL, yaw: 30, pitch: 8, open: 1.1, mean: 1, wake: 1.2, star: 0.7 * k, streak: 1.6, crease: 1, under: 0.5, mouth: [0, 0.54, 0.76, 0.22, 0.12], fangs: 1 }, n);
  const paw = (hx: number, hy: number, a: number, side: number, ax: number, ay: number) => { const over = c.createLinearGradient(hx, hy, lerp(hx, ax, 0.7), lerp(hy, ay, 0.7)); over.addColorStop(0, 'rgba(255,140,96,0.95)'); over.addColorStop(1, 'rgba(190,20,20,0)'); piece(c, tube([[ax, ay, 104], [lerp(ax, hx, 0.55) + 14, lerp(ay, hy, 0.55), 94], [hx, hy, 58]], 7), RED, [2, -6], 9, undefined, over, 1); hand(c, hx, hy, a, 52, claw(0.02 * (n % 2), side), RED, [2, -5], 8, undefined, 1); };
  paw(708 - 16 * k, 112 + 22 * k, 2.7, -1, 900, -20); paw(700 - 14 * k, 344 - 26 * k, -2.72, 1, 880, 520);
};

// ---------- what is behind the ribs ----------

const bellows: Shot = (c, t, foe, _m, from) => {
  const u = t - from, F = prey(foe, {}), n = held(t, 12), v = u - 0.13, stage = u < 0.13 ? 0 : v < 0.315 ? 1 : calm ? 6 : v < 0.36 ? 2 : v < 0.41 ? 3 : v < 0.46 ? 4 : v < 0.51 ? 5 : v < 0.56 ? 7 : 6, w = v - 0.56, cave = stage === 0 ? 0 : stage === 6 ? 74 * out(w / 0.07) : 16 * out(v / 0.05), heat = stage === 1 ? track(v, [0, 1], [0.05, 1], [0.2, 0.3], [0.32, 0.25])[0] : stage === 6 ? 1 : 0, came = stage === 0 ? clamp((u - 0.085) / 0.045) : 1;
  const X = 396 + 5 * Math.sin(u * 9) * (stage ? 0 : 1), body = blob([[-90, -160], [250, -160], [X - 66, -30], [X - 26, 60], [X - cave * 0.6, 130], [X - cave, 200], [X - 6 - cave * 0.6, 270], [X - 44, 380], [X - 60, 560], [60, 560], [30, 340], [-30, 150]], 7);
  const forearms = (tone: typeof RED, flat: string | undefined, hot: number, dx = 0) => { for (const q of [-1, 1]) { const wy = 202 + q * 43, wx = X - cave + 30 + dx, over = c.createLinearGradient(wx, 0, wx + 260, 0); over.addColorStop(0, '#ffffff'); over.addColorStop(0.4, 'rgba(255,60,30,0.85)'); over.addColorStop(1, 'rgba(180,10,10,0)'); const p = tube([[W + 160, wy + q * 34, 118], [wx + 250, wy + q * 18, 106], [wx, wy, 62]], 7); if (flat) { c.fillStyle = flat; c.fill(p); } else piece(c, p, tone, [0, -8], 9, undefined, over, hot); hand(c, wx + 2, wy, q * 1.53, 45, [0, -0.2 * q, -0.1, -0.05, 1.1, 0], tone, [0, -7], 8, flat, hot); } };
  if (stage === 0 || stage === 1 || stage === 6) {
    look(c, 400, 200, 1.02 + 0.12 * u, 0); if (stage === 1) jolt(c, t, clamp(1 - v / 0.18), 17); if (stage === 6) jolt(c, t, 1, 18); plain(c, NEAR, 1800 + 20 * u);
    if (heat > 0) { c.fillStyle = `rgba(255,232,206,${0.6 * heat})`; ink(c, [[X - 60, 202], [W * 0.7, 202], [W + 200, 202]], 200 * heat, 0.2); glow(c, LIGHT, X - cave, 202, 330 * heat, 0.9 * heat); }
    piece(c, body, F.near, [3, -9], 9, undefined, heat > 0 ? ramp(c, X - 330, 0, X, 0, 'rgba(255,220,60,0)', 'rgba(255,214,40,0.55)', '#fff27a') : undefined, heat * 0.85);
    const arm = tube([[140, 10, 116], [70 - cave * 0.4, 190, 98], [150 + cave * 0.9, 372, 76], [190 + cave * 0.9, 470, 60]], 7); piece(c, arm, F.near, [3, -8], 8);
    c.fillStyle = F.near.shade; ink(c, [[X - 120, 40], [X - 60, 84], [X - 34, 70]], 7); for (const yy of [150, 250, 316]) ink(c, [[X - 74 - cave * 0.4, yy], [X - 46 - cave * 0.7, yy + 6], [X - 22 - cave * 0.7, yy - 2]], 5);
    if (cave > 20) { c.fillStyle = F.near.line; for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * 0.3; ink(c, [[X - cave + Math.cos(a) * 40, 202 + Math.sin(a) * 60], [X - cave + Math.cos(a) * 80, 202 + Math.sin(a) * 104], [X - cave + Math.cos(a) * 130, 202 + Math.sin(a) * 150]], 6); } }
    if (came > 0) { if (stage === 0) { c.save(); c.globalAlpha = came; smear(c, 4, 150, 0, 0.4, () => forearms(RED, '#d8a0b4', 0, 300 * (1 - came))); for (let i = 0; i < 8; i++) glow(c, halo2(), 640 + 30 * i * (1 - came), 130 + 150 * hash(i), 90, 0.4); c.restore(); } else forearms(RED, undefined, Math.max(0.25, heat), stage === 6 ? 120 * out(w / 0.07) : 0); }
    if (stage === 1) { glow(c, LIGHT, X - 8, 202, 170 * heat, 0.9 * heat); crown(c, X - 4, 202, 170, v / 0.2, 61, '#fff6e2', 0.62); }
    if (stage === 6 && w > 0.045) fill(c, `rgba(255,250,240,${clamp((w - 0.045) / 0.05)})`);
    return;
  }
  // Six pictures of what that does.
  if (stage === 5) { fill(c, '#ffffff'); return; }
  jolt(c, t, 0.8, 15); const ribs = (img: () => HTMLCanvasElement) => c.drawImage(img(), 40, 0, W, H);
  if (stage === 2) { fill(c, '#c0130c'); glow(c, FIRE, X - 60, 200, 420, 0.8); c.fillStyle = 'rgba(255,60,20,0.75)'; c.fill(body); glow(c, FIRE, X - 90, 200, 260, 0.9); forearms(REDDER, '#7a0709', 0); }
  if (stage === 3) { fill(c, '#050308'); blotches(c, 21, '#ffffff', 0.25); c.fillStyle = '#ffffff'; c.fill(body); ribs(RIBS_K); forearms(RED, '#ffffff', 0); }
  if (stage === 4) { fill(c, '#07140a'); glow(c, GREEN, 620, 190, 420, 0.5); blotches(c, 22, '#0a1f10', 0.8); c.fillStyle = 'rgba(16,6,4,0.8)'; c.fill(body); glow(c, HEAT, 250, 200, 260, 0.9); ribs(RIBS); forearms(RED, '#050a06', 0); }
  if (stage === 7) { fill(c, '#1a0103'); rays(c, X, 202, '#6d0508', 3, 800); c.fillStyle = 'rgba(60,2,4,0.8)'; c.fill(body); ribs(RIBS_OUT); c.save(); c.globalCompositeOperation = 'multiply'; fill(c, '#ff4a34'); c.restore(); forearms(RED, '#0a0203', 0); c.fillStyle = 'rgba(255,40,24,0.9)'; ink(c, [[-60, 204], [X - 40, 204], [W + 160, 204]], 80, 0.55); c.fillStyle = '#ffe2d2'; ink(c, [[60, 204], [X - 40, 204], [W + 120, 204]], 16, 0.55); }
};
const VIOLET = halo('150,90,190'), halo2 = () => VIOLET;
/** Spots on old film. */
const blotches = (c: Ctx, seed: number, color: string, a: number) => { c.save(); c.globalAlpha = a; c.fillStyle = color; for (let i = 0; i < 60; i++) { const r = 2 + 24 * hash(seed + i) ** 5; c.beginPath(); c.ellipse(W * (0.5 + 0.5 * hash(seed + i + 70)), H * hash(seed + i + 140), r * 1.4, r, hash(i), 0, TAU); c.fill(); } c.restore(); };

// ---------- the moment that does not pass ----------

const FROZEN = { s: 3.0, y: 338, fx: 246, jx: 566 };
/** The two of them the way they hang there. */
const tableau = (c: Ctx, foe: Who, me: Who, n: number, a?: string, b?: string, M: Partial<Snarl> = {}, o: Way = {}) => { const { s, y, fx, jx } = FROZEN; man(c, HUNG, fx, y - 30, s, 1, a ? cutout(foe, a) : prey(foe, { eye: [1.15, -0.9], mouth: [0, 0.48, 0.42, 0.6, 0.02], teeth: 0.2 }, n, 1)); man(c, ROOTED, jx, y, s, -1, b ? cutout(me, b) : wolf({ open: 0.8, streak: 3.4, mouth: [0, 0.54, 0.5, 0, 0.06], ...M }, n), o); };
const frozen: Shot = (c, t, foe, me, from) => {
  const u = t - from, { y, fx, jx } = FROZEN, ring = Math.exp(-u * 11), glint = 0.5 + 0.5 * Math.sin(u * 7), n = 3;
  look(c, 404, lerp(214, 208, u / 1.9), 1.04 + 0.075 * ease(u / 1.9), 0); if (u < 0.24) jolt(c, t, ring, 20); plain(c, NEAR, 1900 - 80 * ring); c.fillStyle = `rgba(8,3,10,${0.18 + 0.2 * ease(u / 1.4)})`; c.fillRect(-200, -200, 1300, 900);
  if (u < 0.3) { c.save(); c.globalAlpha = 1 - u / 0.3; glow(c, LIGHT, 380, 160, 300, 0.9); cut(c, 380, 160, 0, 20 * (1 - u / 0.3), 1, ['#ffcf9a', '#ffffff'], 900); c.restore(); }
  under(c, fx, 80, y + 4, 0.34); under(c, jx, 130, y + 2, 0.4);
  fringe(c, 16 * ring, ring > 0.08 ? 0.7 * Math.min(1, ring * 1.6) : 0, (flat) => tableau(c, foe, me, n, flat, flat, { wake: 0.9 + 0.25 * glint, streak: 3 + 0.8 * glint }, { hot: [0.55 + 0.2 * ring, 0.55 + 0.2 * ring] }));
  // Nothing moves but what is already in the air, and that hardly.
  for (let i = 0; i < 60; i++) { const a = hash(i) * W, b = 40 + hash(i + 80) * 300, d = 6 * u * (hash(i + 9) - 0.5); c.fillStyle = i % 5 ? 'rgba(232,206,180,0.42)' : BLOOD[i % 3]; const q = 1 + 3.4 * hash(i + 50) ** 3; if (i % 5) c.fillRect(a + d, b + d * 0.6, q, q); else { c.beginPath(); c.ellipse(170 + a * 0.18 + d, 60 + b * 0.5, q * 1.3, q, hash(i) * 3, 0, TAU); c.fill(); } }
  for (let i = 0; i < 7; i++) smoke(c, 'earth', 90 + i * 110 + 5 * u, y + 14 - 14 * hash(i), 30 + 26 * hash(i + 4), 0.3, i);
  if (u > 1.84 && !calm) { c.fillStyle = 'rgba(255,120,20,0.2)'; c.fillRect(-200, -200, 1300, 900); glow(c, FIRE, 300, 170, 340, 0.8); tableau(c, foe, me, n, '#ffb02a', undefined); }
};
/** And then it does. */
const release: Shot = (c, t, foe, me, from) => {
  const u = t - from, i = calm ? 4 : Math.min(9, Math.floor(u / 0.04)), dark = '#0a0a2a', { y, jx } = FROZEN, at: Pt = [300, 172];
  const cam = () => look(c, 404, 208, 1.115 + 0.04 * u, 0), sky = () => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); glow(c, BLUE, 20, 380, 420, 0.9); glow(c, BLUE, 790, 20, 380, 0.7); };
  void y; void jx;
  if (i < 2) { sky(); cam(); tableau(c, foe, me, 3, i ? dark : undefined, i ? dark : undefined); c.fillStyle = '#ffd400'; c.fillRect(-60, 170, 920, 3.4); return; }
  if (i === 2) { sky(); cam(); tableau(c, foe, me, 3, '#8fb8f0', '#7ea0ea'); for (const [w, color] of [[44, '#ffd400'], [17, '#fffbd0']] as const) { c.fillStyle = color; ink(c, [[at[0], -260], at, [at[0], 660]], w * 1.7, 0.5); ink(c, [[-260, at[1]], at, [1060, at[1]]], w, 0.4); } glow(c, LIGHT, ...at, 210, 1); return; }
  if (i < 6) { sky(); cam(); tableau(c, foe, me, 3, dark, dark); c.save(); c.globalCompositeOperation = 'source-atop'; c.restore(); for (let q = 0; q < 11 + (i - 3) * 5; q++) { const side = q % 3 === 0, x = side ? jx - 40 + 90 * (hash(q) - 0.3) : at[0] - 50 + 100 * hash(q + 4), yy = side ? 130 + 190 * hash(q + 8) : 110 + 150 * hash(q + 12), a = hash(q + 20) * 3, l = 12 + 40 * hash(q + 25) + (i - 3) * 9; c.fillStyle = q % 2 ? '#ffd400' : '#ff9a12'; ink(c, [[x - Math.cos(a) * l, yy - Math.sin(a) * l], [x, yy], [x + Math.cos(a) * l, yy + Math.sin(a) * l]], 6 + 8 * hash(q + 30), 0.4); } return; } // it comes out of them
  if (i < 8) { const k = (u - 0.24) / 0.08; fill(c, '#5a0d0a'); glow(c, HEAT, at[0], at[1], 460, 1); streaks(c, 24, 5, [0, 0, W, H], 300, 9, 'rgba(20,0,0,0.35)'); cam(); for (const [w, a] of [[26, 0.35], [12, 0.9]] as const) { c.fillStyle = `rgba(255,${a > 0.5 ? 250 : 150},${a > 0.5 ? 226 : 60},${a})`; for (let q = 0; q < 5; q++) ink(c, [[at[0] - 260 * k - 60, 120 + q * 34], [at[0] + 40, 122 + q * 32], [at[0] + 420 * k, 120 + q * 34]], w * (0.5 + 0.6 * hash(q)), 0.4); } glow(c, FIRE, at[0], at[1], 190, 0.9); tableau(c, foe, me, 3, '#fffdf2', '#fffdf2'); return; }
  fill(c, '#ffffff');
};
const BLUE = halo('90,170,250');

// ---------- four characters ----------

/** Each written once, in its own color, with light on its edge. */
const LETTERS = ([['狼', '#d81a1e', '#ff6a4a', '#5c060a', 12], ['牙', '#1fa544', '#a8f04a', '#06401c', 15], ['拳', '#d40fd8', '#ff8cf6', '#3c0a66', 10], ['击', '#ff6a0a', '#ffc04a', '#7a2404', 14]] as const).map(([id, color, light, dark, w], i) => once(() => {
  const [cv, c] = canvas(720, 720); c.scale(1.5, 1.5);
  glyph(c, id, 248, 252, 330, 'rgba(10,2,6,0.55)', 1, w * 1.12); glyph(c, id, 243, 244, 330, dark, 1, w * 1.16); glyph(c, id, 237, 236, 330, light, 1, w * 1.06); glyph(c, id, 240, 240, 330, color, 1, w);
  c.globalCompositeOperation = 'destination-out'; for (let q = 0; q < 40; q++) { const x = 60 + 360 * hash(i * 50 + q), y = 60 + 360 * hash(i * 50 + q + 40), l = 16 + 40 * hash(q + 80); c.fillStyle = `rgba(0,0,0,${0.5 + 0.5 * hash(q)})`; ink(c, [[x - l, y + l * 0.3], [x, y], [x + l, y - l * 0.3]], 0.8 + 2.4 * hash(q + 120), 0.5); } c.globalCompositeOperation = 'source-over'; // a dry brush
  c.fillStyle = color; for (let q = 0; q < 34; q++) { const a = hash(i * 70 + q) * TAU, d = 130 + 95 * hash(i * 70 + q + 40), r = 1 + 7 * hash(i * 70 + q + 80) ** 3; c.beginPath(); c.ellipse(240 + Math.cos(a) * d, 240 + Math.sin(a) * d, r * 1.5, r, a, 0, TAU); c.fill(); }
  return cv;
}));
const TINTS = [brushed('#8e0f18', ['#c81c22', '#e03a2c', '#6a0a14', '#a81420'], false, 21), brushed('#0a4a24', ['#12873a', '#3bc848', '#083a1c', '#0e6e2e'], false, 34), brushed('#7a0c7c', ['#b314b3', '#dc3ae0', '#4a0a6a', '#9610a0'], false, 47), brushed('#b34a06', ['#e8720e', '#ffa02a', '#8c3604', '#d05c08'], false, 58)];
const TURNS = [0, 0.17, 0.34, 0.51, 0.93];
const told: Shot = (c, t, foe, me, from) => {
  const u = t - from, i = u < TURNS[1] ? 0 : u < TURNS[2] ? 1 : u < TURNS[3] ? 2 : 3, v = u - TURNS[i], last = i === 3, s = 2.0, y = 318, jx = 606, n = held(t, 10), strong = Math.max(last ? 0.32 : 0.4, 0.94 - v * 4.6), wipe = i > 0 ? clamp(v / 0.05) : 1, gone = clamp((u - TURNS[4]) / 0.07), left = clamp(1 - gone);
  look(c, 400, 200, 1.06 + 0.03 * u, 0); jolt(c, t, 0.8 * clamp(1 - v / 0.12) * left, 13); plain(c, FAR, 1100 + 10 * u);
  for (let q = 0; q < 26; q++) { const a = hash(q + 300), k = (a + u * 0.14) % 1; smoke(c, 'earth', 900 - 560 * k, y + 26 - (30 + 110 * hash(q + 320)) * (1 - k * 0.6), 44 + 50 * hash(q + 340), 0.62 * Math.sin(Math.PI * (0.1 + 0.9 * k)), q); }
  if (left > 0) { c.save(); c.globalAlpha = strong * left; c.translate(400, 195); c.scale(i % 2 ? -1.4 : 1.4, 1.2); c.drawImage(TINTS[i](), -400, -250, 800, 500); c.restore(); }
  under(c, jx, 78, y + 2); man(c, ROOTED, jx, y, s, -1, wolf({ open: 0.8, streak: 3.6, mouth: [0, 0.54, 0.5, 0, 0.06] }, n), { hot: [0.5 * clamp(1 - u), 0.5 * clamp(1 - u)] });
  if (i === 0 && u < 0.14) { const k = u / 0.14, x = lerp(380, -200, k), F = prey(foe, {}).near.color; for (const [w, color] of [[70, 'rgba(255,190,40,0.5)'], [38, '#ffd83a'], [15, '#ffffff']] as const) { c.fillStyle = color; ink(c, [[x - 80, 186], [x + 30, 190], [x + 460, 196]], w, 0.24); } c.save(); c.globalAlpha = 0.9; man(c, CURLED[0][1], x - 10, 250, 1.7, 1, cutout(foe, F), { rot: -1.2 }); c.restore(); } // there they go
  const sign = (k: number, grow: number) => c.drawImage(LETTERS[k](), 330 - 200 * grow, 190 - 200 * grow, 400 * grow, 400 * grow);
  const slant = (q: number, keep: boolean) => { const e = lerp(420, -60, q); c.beginPath(); if (keep) { c.moveTo(-100, -100); c.lineTo(900, -100); c.lineTo(900, e - 90); c.lineTo(-100, e + 90); } else { c.moveTo(-100, 700); c.lineTo(900, 700); c.lineTo(900, e - 90); c.lineTo(-100, e + 90); } c.closePath(); c.clip(); };
  if (i > 0 && wipe < 1) { c.save(); slant(wipe, true); sign(i - 1, 1); c.restore(); } // one is wiped into the next
  if (left > 0) { c.save(); if (wipe < 1) slant(wipe, false); if (gone > 0) slant(gone, true); sign(i, 1 + 0.16 * (1 - out(v / 0.08))); c.restore(); }
  if (wipe < 1 || (gone > 0 && gone < 1)) { const e = lerp(420, -60, wipe < 1 ? wipe : gone); c.fillStyle = '#ffffff'; ink(c, [[-60, e + 82], [400, e], [860, e - 82]], 7, 0.5); }
  if (u < 0.05) fill(c, `rgba(255,255,255,${1 - u / 0.05})`);
};
/** Three claws go through the picture, and the pieces slide off each other. */
function rip(ctx: Ctx, w: number, h: number, age: number, last: HTMLCanvasElement, k: number) {
  if (age < 0) return;
  const apart = out(k * 1.15), tall = w + h;
  for (let i = 0; i < 4; i++) { // strips along the slash
    const way = i % 2 ? 1 : -1, y0 = -tall / 2 + (i === 0 ? 0 : tall / 2 + (i - 2) * h * 0.2), y1 = i === 3 ? tall / 2 : (i - 1) * h * 0.2;
    ctx.save();
    ctx.globalAlpha = clamp((1 - k) * 2.6);
    ctx.translate(w / 2, h / 2); ctx.rotate(-0.42);
    ctx.translate(way * apart * w * (i % 3 ? 1.1 : 0.9), (i - 1.5) * apart * h * 0.34);
    ctx.beginPath(); ctx.rect(-tall, y0, tall * 2, y1 - y0); ctx.clip();
    ctx.save(); ctx.rotate(0.42); ctx.drawImage(last, -w / 2, -h / 2); ctx.restore();
    ctx.fillStyle = AMBER; const e = h * 0.012; ctx.fillRect(-tall, y0, tall * 2, i ? e : 0); ctx.fillStyle = '#ffffff'; if (i < 3) ctx.fillRect(-tall, y1 - e, tall * 2, e);
    ctx.restore();
  }
  if (age < 9) { ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-0.42); for (const i of [-1, 0, 1]) cut(ctx, 0, i * h * 0.2, 0, h * 0.05 * (1 - age / 9), 1, [AMBER, '#ffffff'], tall); ctx.restore(); }
}

export const JUN: Scene = {
  shots: [[2.52, trap], [3.0, hurl], [3.56, planted], [3.76, lost], [4.26, elbow], [5.1, bone], [5.65, flung], [7.4, games], [8.75, drop], [10.68, read], [11.0, rake], [11.55, points], [13.21, storm], [13.58, crossed], [14.15, skid], [14.72, maul], [15.17, kata], [15.32, jaws], [16.12, bellows], [18.05, frozen], [18.45, release], [Infinity, told]],
  parts: [NEAR, MID, FAR, WASH, BACK, FILM, SKULL, SKULL_K, SKULL_R, SKULL_C, SKULL_A, ELBOW_A, ELBOW_R, ELBOW_G, RIBS, RIBS_OUT, RIBS_K, ...WORDS, ...LETTERS, ...TINTS, ...PUFF, ...[0, 1, 2].flatMap((n) => [() => cloud('earth', n), () => cloud('steam', n)])],
  leave: rip,
};
