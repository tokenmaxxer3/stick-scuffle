// One Breath: Sen's cutscene. He takes one before they come, and it is still in him when they are done.
// All of it happens on a lake that is as still as he is. Whoever moves makes rings in it; he makes none.
import { bleed, BLOOD, clamp, cut, ease, H, held, lerp, out, spray, track, W, wave, type Scene, type Shot, type Who } from '../cinema';
import { glow, halo } from '../downpour';
import { gush, POOL } from '../gore';
import { ink, tube, type Pt } from '../kj';
import { bead, DAWN, DAWN_SOFT, HELD, HELD_SOFT, mirror, MORNING, RED, REEDS, ring, rings, SHORE, splash, view, WET } from '../lake';
import { calm, hash, TAU, type Ctx } from '../paint';
import { between, mimic, play, type Draw, type Dread } from './drawn';
import { YOU } from './keys';
import { blade, claw, cutout, fist, hand, loose, man, N, open, piece, prey, type Way } from './near';
import { breath, DEEP, EDGE, foe as F, gaze, INKY, LIME, near, RIM, ribbon, scabbard, SEN, sen, sword, sweep, tip, type Gaze, type Him } from './sheath';
import { look } from './stage';

/** Where they stand in the wide shots. */
const FL = 300, SOFT = halo('214,244,230');
const them = (c: Ctx, d: Draw, x: number, y: number, s: number, way: number, w: Who, M: Partial<Dread> = {}, t = 0, o: Way & { wounds?: number } = {}) => man(c, d, x, y, s, way, prey(w, M, held(t, 5), o.wounds ?? 0.2), o);
const MAD: Partial<Dread> = { eye: [0.42, 0.9], mouth: [0, 0.5, 0.42, 0.12, 0.05], teeth: 1 }, ROAR: Partial<Dread> = { eye: [0.5, 1], mouth: [0.02, 0.5, 0.52, 0.42, 0.05], teeth: 0.7 };
/** Their key drawings that aren't in keys.ts. */
const WIND = N([-10, 74], [-2, 46], -0.1, 0.3, [-26, 54, -1], fist(), [8, 58, -1], fist(), [12, 32, 1.5], [-6, 0, 0.7]);
const HIGH = N([18, 72], [0, 45], 0.1, 0.1, [6, 54, -1.2], fist(), [54, 74, 0], fist(), [20, 0, 1], [-28, 0, 0.4]);
const T = {
  down: F(YOU.getup1, blade(), blade()), up: F(YOU.getup2, open(), fist()), guard: F(YOU.guard), uneasy: F(YOU.uneasy),
  run1: N([16, 72], [-4, 47], 0.1, 0.3, [30, 58, -1.1], fist(), [-20, 54, -1.1], fist(), [26, 12, 1.1], [-34, 14, 0.9]), run2: N([15, 74], [-4, 48], 0.1, 0.3, [2, 50, -1.1], fist(), [8, 56, -1.1], fist(), [2, 0, 0.9], [-12, 16, 1.2]), run3: N([16, 72], [-4, 47], 0.1, 0.3, [-22, 54, -1.1], fist(), [28, 60, -1.1], fist(), [-34, 14, 0.9], [26, 12, 1.1]),
  heels: N([-16, 68], [2, 42], 0.3, 0.3, [-6, 44, -1], claw(), [16, 46, -1], claw(), [26, 0, 0.4], [6, 0, 0.9]),
  leap: N([18, 74], [-6, 50], 0.2, 0.2, [10, 104, 0.9], fist(), [38, 66, -0.8], open(), [20, 22, 1.2], [-38, 26, 0.7]),
  look: N([6, 76], [0, 46], 0.7, 0.4, [28, 62, -1.1], open(0.3), [33, 56, -1], open(0.3), [9, 0, 0.6], [-9, 0, 0.6]),
  peer: N([9, 73], [-4, 46], 0.85, 0.6, [10, 44, -0.9], open(), [16, 47, -0.8], open(), [9, 0, 0.8], [-10, 0, 0.7]),
  knees: N([2, 50], [-6, 23], 0.6, 0.6, [12, 24, -0.8], loose(), [2, 22, -0.8], loose(), [14, 0, 1.5], [-26, 2, 1]),
  face: N([28, 14], [-6, 15], 0.9, 0.4, [48, 4, -0.5], loose(), [36, 2, -0.7], loose(), [-46, 4, 0.2], [-40, 2, 0.2]),
  back: N([-30, 9], [2, 9], -0.3, -0.1, [-48, 3, 0.4], loose(), [-22, 0, -0.8], loose(), [46, 4, 0.2], [42, 0, 0.3]),
};
/** Running: `x` how far they have come, in their own units. */
const RUN = [T.run1, T.run2, T.run3, F(T.run2)], run = (x: number): Draw => { const k = ((x / 34) % 4 + 4) % 4, i = Math.floor(k); return between(RUN[i], RUN[(i + 1) % 4], k - i); };
/** Rings and splashes where they have put a foot: [when, where, how wide]. */
const steps = (c: Ctx, u: number, y: number, s: number, list: number[][], colors?: readonly string[]) => { for (const [at, x, w, lean = 0] of list) { rings(c, x, y, u - at, w * 1.3 * s, 3); if (w > 30) splash(c, x, y + 1, w * s, (u - at) / 0.55, at * 90, lean, colors); } };
/** Out of breath already. */
const pant = (c: Ctx, x: number, y: number, way: number, u: number, r: number, every = 0.5, a = 0.45) => { for (let i = 0; i < 9; i++) breath(c, x, y, way > 0 ? -0.1 : Math.PI + 0.1, r, (u - i * every) / 0.8, i, a); };
/** The head of somebody drawn by `man`. */
const mouthOf = (d: Draw, x: number, y: number, s: number, way: number): Pt => [x + (d[0] + 13) * s * way, y - (d[1] + 9) * s];
const reeds = (c: Ctx, x: number, y: number, s: number, t: number, flip = 1) => { c.save(); c.translate(x, y); c.scale(s * flip, s); c.rotate(0.012 * Math.sin(t * 0.9)); c.drawImage(REEDS(), 0, -300, 300, 300); c.restore(); };
/** Light through mist, over everything. */
const mist = (c: Ctx, color: string, a: number) => { if (a <= 0) return; const was = c.globalAlpha; c.globalAlpha = was * a; c.fillStyle = color; c.fillRect(-W, -H, W * 3, H * 3); c.globalAlpha = was; };

// ---------- before ----------

/** They get up again. He hasn't even turned around. */
const quiet: Shot = (c, t, foe, _, from) => {
  const u = t - from, d = play(u, [0, T.down], [0.4, T.down], [0.85, T.up], [1.15, T.up], [1.55, T.guard]), x = track(u, [0.4, 236], [1.55, 250])[0];
  c.save(); look(c, 400 + 14 * ease(u / 1.9), 196, 1.05 + 0.05 * ease(u / 1.9));
  view(c, DAWN, 625);
  const he = (q: Ctx) => sen(q, SEN.rest, 560, FL, 1.5, 1, { steady: true, time: t, eyes: { open: 0 } }), they = (q: Ctx) => them(q, d, x, FL, 1.5, 1, foe, MAD, t);
  mirror(c, FL, t, 0, he); mirror(c, FL, t, 2.2, they);
  steps(c, u + 0.7, FL, 1.5, [[0.1, 250, 28], [1.1, 262, 34], [1.5, 236, 26], [2.05, 266, 30]]);
  they(c); he(c); pant(c, ...mouthOf(d, x, FL, 1.5, 1), 1, u, 20);
  c.restore();
  reeds(c, -60, H + 30, 1.15, t); reeds(c, W + 70, H + 60, 1, t + 2, -1);
};
/** Neck and shoulders, for when only his face is in the picture. */
function bust(c: Ctx, x: number, y: number, r: number, e: Partial<Gaze>) {
  piece(c, tube([[x - 2.3 * r, y + 2.5 * r, 0.74 * r], [x - 1.15 * r, y + 1.78 * r, 0.7 * r], [x + 0.75 * r, y + 1.72 * r, 0.7 * r], [x + 2 * r, y + 2.4 * r, 0.74 * r]], 8), near, [r * 0.03, -r * 0.07], r * 0.05);
  piece(c, tube([[x - r * 0.08, y + r * 0.5, r * 0.58], [x - r * 0.1, y + r * 0.95, r * 0.57], [x - r * 0.13, y + r * 1.3, r * 0.72], [x - r * 0.16, y + r * 1.9, r * 1.5]], 6), { ...near, light: near.color }, [r * 0.03, -r * 0.05], r * 0.05);
  gaze(c, x, y, r, e);
}
/** In. */
const inhale: Shot = (c, t, _f, _m, from) => {
  const u = t - from, up = 1 - 0.018 * Math.sin(clamp(u / 0.8) * Math.PI * 0.5);
  const e = mimic<Partial<Gaze>>({ yaw: 24, pitch: 6, roll: 0, open: 0, look: [0, 0], lit: 0.3, lid: 1 }, u, [0, {}], [0.86, {}], [1.02, { open: 0.44, lit: 1 }], [1.14, { open: 0.4, lit: 1, look: [0, 0] }], [1.26, { open: 0.38, lit: 1, look: [-1.7, 0.2] }]);
  view(c, DAWN_SOFT, 560 + 12 * u, 1.75, 232);
  c.save(); look(c, 400, 195, 1 + 0.05 * u); bust(c, 400, 176 * up, 132, e);
  if (u < 0.85) for (let i = 0; i < 5; i++) { // the mist comes to him
    const q = clamp(u / 0.74 - i * 0.07), bow = (i - 2) * 44, at = (k: number): number[] => { const m = 1 - k; return [488 + 330 * m, 236 + bow * Math.sin(m * 2.4) + 16 * m, (3 + 15 * m) * Math.sin(clamp(m * 1.15) * Math.PI) ** 0.5]; }; if (q <= 0 || q >= 1) continue;
    c.globalAlpha = 0.34 * Math.sin(q * Math.PI); c.fillStyle = '#eafcf2'; c.fill(tube([0, 0.12, 0.24, 0.36].map((d) => at(clamp(q * 1.36 - d))), 6)); c.globalAlpha = 1;
  }
  c.restore();
};
/** And out, out, out: everybody else. */
const sour: Shot = (c, t, foe, _m, from) => {
  const u = t - from, go = ease((u - 0.82) / 0.3), M = mimic<Partial<Dread>>({ yaw: 24, pitch: 8, roll: 4, eye: [0.36, 0.7], look: [0.02, 0], mouth: [0, 0.5, 0.36, 0.14, 0.03], teeth: 1, squash: [1, 1] }, u, [0, {}], [0.5, { eye: [0.3, 1], roll: 7 }], [0.72, { eye: [0.3, 1], roll: 8, mouth: [0, 0.5, 0.4, 0.1, 0.06] }], [0.86, { eye: [0.55, 1], roll: -4, pitch: 0, mouth: [0.02, 0.48, 0.52, 0.46, 0.05], teeth: 0.7 }]);
  const n = held(t, 12), puff = Math.abs(Math.sin(u * 7)), d = N([5, 76 + puff * 0.8], [0, 46], 0.18, 0.45, [27, 74 + puff, -1.1], fist(), [35, 67 + puff, -1.05], fist());
  view(c, DAWN_SOFT, 420 + 200 * go, 1.75, 236);
  c.save(); look(c, 400, 195, 1 + 0.03 * u + 0.25 * go); them(c, d, 300 + 260 * go + (hash(n) - 0.5) * 2, 1116, 10.6, 1, foe, M, t, { legs: false, wounds: 0.34 });
  for (let i = 0; i < 4; i++) breath(c, 480 + 260 * go, 232, 0.05, 46, (u - i * 0.27) / 0.5, i + 20, 0.32);
  c.restore();
};
/** Three times, and three times there is nobody there. He never looks. */
const misses: Shot = (c, t, foe, _m, from) => {
  const u = t - from, Y = 338, S = 2.05;
  const [fx, fr] = track(u, [0, 96, 0], [0.4, 344, 0], [0.5, 382, 0.03], [0.72, 388, 0], [0.98, 376, 0], [1.14, 392, 0], [1.36, 392, 0], [1.66, 420, 0], [1.98, 590, 0.1], [2.24, 610, 0], [2.52, 560, 0], [2.6, 566, 0], [3.1, 720, 0]);
  const d = u < 0.36 ? run((fx - 96) / S) : play(u, [0.36, run((344 - 96) / S)], [0.46, HIGH], [0.7, HIGH], [0.94, WIND], [1.1, F(YOU.kickUp)], [1.34, F(YOU.kickUp)], [1.56, F(YOU.guard)], [1.76, F(YOU.wild)], [2.02, F(YOU.wild)], [2.2, F(YOU.lost, open(), open())], [2.36, F(YOU.guard)], [2.5, F(YOU.jab)], [2.56, F(YOU.jab)], [2.64, F(YOU.gutted, claw(), claw())], [2.94, F(YOU.gut, claw(), claw())], [3.1, F(YOU.buckle, claw(), claw())]);
  const flip = (k: number) => Math.sign(k || 1) * Math.max(0.8, Math.abs(k)); // nobody is made of paper
  const back = flip(track(u, [2.16, 1], [2.3, -1])[0]), M = u > 2.56 ? { eye: [0.9, -0.6], mouth: [0, 0.52, 0.36, 0.4, 0], teeth: 0.2 } as Partial<Dread> : u > 1.98 && u < 2.3 ? { eye: [0.7, -0.3], mouth: [0, 0.52, 0.24, 0.12, 0] } as Partial<Dread> : u > 0.4 ? ROAR : MAD;
  // He gives way by as much as it takes.
  const e = track(u, [0, 482], [0.36, 482], [0.48, 508], [0.72, 508], [0.98, 486], [1.1, 470], [1.36, 470], [1.6, 470], [1.96, 316], [2.46, 312], [2.54, 326], [3.1, 326])[0], turn = flip(track(u, [0.84, 1], [0.98, -1])[0]);
  const p = play(u, [0.32, SEN.rest], [0.44, SEN.bow], [0.72, SEN.bow], [0.94, SEN.turn], [1.08, SEN.duck], [1.36, SEN.duck], [1.58, SEN.past], [1.76, SEN.walk1], [1.98, SEN.turn], [2.44, SEN.rest], [2.52, SEN.jab], [2.72, SEN.jab], [2.95, SEN.rest]);
  const poke = track(u, [2.44, 0], [2.52, 1], [2.72, 1], [2.92, 0])[0], v = track(u, [0.32, 0], [0.44, 0.5], [0.7, 0], [1, 0.5], [1.3, 0], [1.6, 0.8], [1.98, 0])[0];
  const o: Him = { steady: true, time: t, wind: [-v, 0.1], eyes: { open: 0.34 }, sheath: [11 - 20 * poke, 4 + 4 * poke, 14 - 11 * poke] };
  const hit = u - 2.54, shake = hit > 0 && hit < 0.3 && !calm ? (1 - hit / 0.3) * 5 : 0, cam = track(u, [0, 408], [0.4, 430], [1.4, 430], [2, 452], [2.5, 452], [3.1, 500])[0];
  c.save(); look(c, cam + shake * Math.sin(u * 90), 196 + shake * Math.cos(u * 70), 1.04 + 0.04 * u / 3.1);
  view(c, DAWN, 610 + (cam - 430) * 0.3, 1.3, 214);
  const he = (q: Ctx) => sen(q, p, e, Y, S, turn, o), they = (q: Ctx) => them(q, d, fx, Y, S, back, foe, M, t, { rot: fr });
  mirror(c, Y, t, 0.15, he); mirror(c, Y, t, 2.6, they);
  steps(c, u, Y, 1.35, [[0.02, 130, 50, 0.4], [0.16, 210, 60, 0.5], [0.3, 300, 60, 0.5], [0.44, 420, 74, 0.5], [0.94, 370, 40, -0.2], [1.5, 420, 40], [1.74, 470, 76, 0.7], [1.96, 640, 84, 0.8], [2.34, 580, 46, -0.4], [2.5, 520, 50, -0.4], [2.62, 610, 90, 1], [2.86, 700, 70, 0.8]]);
  const dodging = u > 1.58 && u < 1.98;
  if (dodging) for (const i of [2, 1]) { c.globalAlpha = 0.2 / i; sen(c, p, e + i * 30, Y, S, turn, { ...o, flat: '#23418a' }); } c.globalAlpha = 1;
  if (u > 1.6 && u < 2.4) { he(c); they(c); } else { they(c); he(c); }
  // What their blows would have done.
  const whoosh = (at: number, x: number, y: number, r: number, a0: number, a1: number, sq = 1) => { const k = (u - at) / 0.3; if (k > 0 && k < 1) { c.save(); c.translate(x, y); c.scale(1, sq); c.globalAlpha = 0.85; for (const [m, w] of [[1, 9], [0.93, 5]] as const) { c.strokeStyle = m === 1 ? 'rgba(255,255,255,0.75)' : 'rgba(210,244,236,0.6)'; c.lineWidth = w * (1 - k); c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r * m, lerp(a0, a1, clamp(k * 1.6 - 0.5)), lerp(a0, a1, clamp(k * 3)), a1 < a0); c.stroke(); } c.restore(); } };
  whoosh(0.42, 380, 214, 122, -0.9, 0.05, 0.5); whoosh(1.02, 380, 236, 112, 0.9, -0.75); whoosh(1.68, 470, 236, 128, -1.6, 0.8, 0.8);
  if (hit > 0 && hit < 0.36) { const x = 508, y = 236, k = hit / 0.36; for (const m of [1, 1.7]) { c.globalAlpha = 1 - k; wave(c, x, y, 16 + 70 * m * out(k), 6 * (1 - k), m > 1 ? RIM : '#ffffff', 1); } c.globalAlpha = 1; spray(c, x, y, 0.1, 0.7, 150, 12, 4, k, '#ffffff', 6); }
  pant(c, ...mouthOf(d, fx, Y, S, back), back, u - 0.4, 26, 0.6);
  c.restore();
};
/** From where his hand is. */
const charge: Shot = (c, t, foe, _m, from) => {
  const u = t - from, k = ease((u - 0.62) / 0.72), far = lerp(0.8, 1.5, k * k), y = 214 + far * 62, x = track(u, [0, 622], [0.3, 660], [0.62, 660])[0] - 34 * k * k, d = u < 0.3 ? T.heels : u < 0.62 ? play(u, [0.3, T.heels], [0.44, F(YOU.buckle)], [0.62, F(YOU.wild)]) : run(u * 330);
  view(c, DAWN, 640 + 6 * u, 1.3, 214);
  const they = (q: Ctx) => them(q, d, x, y, far, -1, foe, u > 0.36 ? ROAR : MAD, t);
  mirror(c, y, t, 2, they, { deep: 90 });
  if (u < 0.34) for (let i = 0; i < 3; i++) splash(c, x + 16 - i * 24, y + 1, 40, clamp((u + 0.1 * i) / 0.42), i + 3, 0.7);
  if (u > 0.62) for (let i = 0; i < 6; i++) { const at = 0.62 + i * 0.12, q = (u - at) / 0.42, p = ease((at - 0.62) / 0.72) ** 2; splash(c, 676 - 20 * p, 214 + lerp(0.8, 1.5, p) * 62, 54 + 56 * p, q, i * 7, 0.7, undefined, 1.25); }
  they(c); if (u > 0.36 && u < 0.7) breath(c, ...mouthOf(d, x, y, far, -1), Math.PI, 26, (u - 0.36) / 0.5, 3, 0.4);
  // And in front of all that, a hand that has nothing to do yet.
  const S = 11.5, near = ease((u - 0.98) / 0.26), P = play(u, [0, SEN.rest], [0.95, SEN.rest]), D = [...P]; D[6] = lerp(13, 19, near); D[7] = lerp(51, 54, near);
  const h = u < 0.98 ? open(0.35) : claw(0.1); for (let i = 0; i < 6; i++) D[18 + i] = lerp(loose(0.2)[i], h[i], ease((u - 0.5) / 0.3));
  c.save(); c.translate(0, 3 * Math.sin(u * 2)); sen(c, D, 104, 196 + 52 * S, S, 1, { steady: true, time: t, sheath: [12, 6, 10] }); c.restore();
};
/** Something moves after all: a thumb. */
const thumb: Shot = (c, t, _f, _m, from) => {
  const u = t - from, dark = ease(u / 0.42), push = out((u - 0.42) / 0.09) * 5.4, k = 13.5, ang = -0.12, X = 430, Y = 176;
  view(c, DAWN_SOFT, 640 + 8 * u, 1.8, 250); c.globalAlpha = dark; view(c, HELD_SOFT, 640 + 8 * u, 1.8, 250); c.globalAlpha = 1;
  const at = (px: number, py: number): Pt => [X + (px * Math.cos(ang) - py * Math.sin(ang)) * k, Y + (px * Math.sin(ang) + py * Math.cos(ang)) * k], lit = clamp((u - 0.42) / 0.1);
  c.save(); look(c, 400, 195, 1 + 0.05 * u);
  const arm = (pts: number[][], shift = -0.05) => piece(c, tube(pts, 7), near, [4, shift * 60 - 4], 6);
  arm([[10, 470, 62], [120, 330, 54], [...at(-10.5, 6.5), 40]]);
  c.save(); c.translate(X, Y); c.rotate(ang); c.scale(k, k);
  if (lit > 0) { glow(c, LIME, push * 0.5, -1, 12 * lit, 0.95); }
  c.save(); c.translate(push, 0); c.scale(-1, -1); sword(c, lit); c.restore(); scabbard(c);
  c.restore();
  hand(c, ...at(-10.5, 6.6), -1.45 + ang, k * 5.6, fist(), near, [0.6, -3.4], 5);
  const [ax, ay] = at(-9.5, 0.2), [bx, by] = at(push - 1.8, 3.4); piece(c, tube([[ax - 6, ay + 26, 25], [lerp(ax, bx, 0.5), lerp(ay, by, 0.5) + 10, 23], [bx - 8, by, 19]], 6), near, [0.6, -3.4], 5); // the thumb
  // The other hand closes, finger by finger.
  const come = ease((u - 0.1) / 0.5), [gx, gy] = at(push + 13 + 5 * (1 - come), 6.4 + 9 * (1 - come));
  arm([[W + 60, 480, 70], [W - 90, 370, 58], [gx + 4, gy + 14, 40]]);
  ribbon(c, at(push + 21.5, 0.4), k * 0.9, t, [0, 0]);
  hand(c, gx, gy, -1.62 + ang, k * 5.6, come < 0.8 ? claw(0.1, -1) : fist(), near, [0.6, -3.4], 5);
  if (lit > 0) { const f = clamp(1 - (u - 0.42) / 0.5); cut(c, ...at(push * 0.5, -1.6), ang, 7 * f + 2, 1, [...EDGE], 60 + 900 * f); }
  // And a drop that has been hanging there all along.
  const q = clamp((u - 0.5) / 0.5), [dx, dy] = at(push, 6.3); if (q > 0) bead(c, dx, dy + 6 * q + 420 * clamp((u - 1.02) / 0.1) ** 2, 2 + 6 * q, '#d9fff0');
  c.restore();
};
/** The lake sees it before anybody else does. */
const drop: Shot = (c, t, foe, _m, from) => {
  const u = t - from, hit = u - 0.62, x = lerp(560, 500, u / 0.9), rise = Math.sin(clamp(u / 1.1) * Math.PI) * 16;
  c.save(); c.translate(0, H); c.scale(1, -1); view(c, HELD, 610 + 10 * u, 1.24, 176); c.restore();
  c.save(); look(c, 400, 195, 1.02 + 0.06 * u);
  c.save(); c.translate(0, -392); mirror(c, 384, t, hit > 0 ? 4 + 20 * clamp(hit / 0.28) : 0.5, (q) => { sen(q, SEN.low, 236, 384, 2.9, 1, { grip: true, steady: true, out: 0.085, time: t, halo: '#5fb3ae', eyes: { open: 0.4 } }); them(q, T.leap, x + 40, 384 - rise, 2.9, -1, foe, { ...ROAR, eye: [0.8, 1] }, t); }, { a: 0.95, deep: 420, fade: 0.0012 }); c.restore();
  c.globalAlpha = 0.14; c.fillStyle = '#9fd8d2'; for (let i = 0; i < 26; i++) { const y = H * hash(i + 3), l = 60 + 190 * hash(i + 40), px = W * hash(i + 80) + 10 * u; ink(c, [[px - l, y], [px, y + 1], [px + l, y]], 0.8 + 1.4 * hash(i), 0.4); } c.globalAlpha = 1;
  const [px, py] = [404, 212];
  if (hit < 0) { const y = lerp(-70, py, clamp(u / 0.62) ** 1.25); glow(c, SOFT, px, y - 4, 46, 0.5); bead(c, px, y, 12, '#e6fff6'); c.fillStyle = 'rgba(12,30,48,0.55)'; c.beginPath(); c.arc(px + 2, y + 1, 7, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px - 4, y - 5, 3, 0, TAU); c.fill(); }
  else { for (let i = 0; i < 4; i++) { const q = hit / 0.3 - i * 0.16; if (q > 0) ring(c, px, py, 330 * out(q * 0.7), 1.2 - q * 0.5, 7 * (1 - q * 0.6) + 1, '#eafff6', 'rgba(3,8,22,0.8)', 0.42); } splash(c, px, py + 4, 90, 0.16 + hit * 1.6, 8, 0, ['#16314a', '#8fcfca', '#ffffff'], 1.1); }
  mist(c, INKY, clamp((u - 0.8) / 0.1) * 0.8);
  c.restore();
};

/** He has never opened them this far. */
const eye: Shot = (c, t, foe, _m, from) => {
  const u = t - from, open = lerp(0.36, 1, out((u - 0.08) / 0.1)), r = 640, z = 1 + 0.12 * u;
  c.fillStyle = DEEP; c.fillRect(0, 0, W, H);
  c.save(); look(c, 400, 200, z); gaze(c, 400 - 0.37 * r, 178, r, { open, lit: 0.9 + 0.3 * open, lid: 1 });
  const [x, y, R] = [400, 178 + r * 0.02, r * 0.21];
  c.save(); c.beginPath(); c.ellipse(x, y, r * 0.225, r * 0.255, 0, Math.PI, 0); c.ellipse(x, y, r * 0.225, r * 0.17, 0, 0, Math.PI); c.clip(); c.beginPath(); c.rect(0, 178 + r * (0.035 + 0.96 * lerp(0.192, -0.29, open)), W, H); c.clip(); // as far as the lid lets it
  for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU + 0.05 * hash(i), n = R * (0.46 + 0.14 * hash(i + 9)), f = R * (0.72 + 0.4 * hash(i + 30)), v = 0.012 + 0.02 * hash(i + 60); c.fillStyle = i % 3 ? 'rgba(28,125,43,0.75)' : 'rgba(246,255,224,0.7)'; c.beginPath(); c.moveTo(x + Math.cos(a) * n, y + r * 0.03 + Math.sin(a) * n); c.lineTo(x + Math.cos(a - v) * f, y + r * 0.03 + Math.sin(a - v) * f); c.lineTo(x + Math.cos(a + v) * f, y + r * 0.03 + Math.sin(a + v) * f); c.fill(); }
  c.fillStyle = EDGE[2]; c.beginPath(); c.ellipse(x, y - r * 0.005, R * 0.52, R * 0.6, 0, 0, TAU); c.fill(); c.clip();
  man(c, T.leap, x + 8 - 22 * u, y + r * 0.09, 1.05 + 0.6 * u, -1, cutout(foe, INKY)); // and there they are
  c.restore();
  c.restore();
};

// ---------- now ----------

/** The only thing he does. */
const now: Shot = (c, t, foe, _m, from) => {
  const u = t - from, n = calm ? 3 : Math.min(3, Math.floor(u * 15 + 1e-6)), y = 206, long = [out((u + 0.02) / 0.06), 1, 1, 1][n];
  const [bg, me, you, line] = [[INKY, '', '', EDGE], [INKY, '#ffffff', EDGE[1], EDGE], [EDGE[0], INKY, EDGE[2], ['#ffffff', EDGE[2], '#ffffff']], [EDGE[2], INKY, '#12331a', [INKY, INKY, INKY]]][n] as [string, string, string, readonly string[]];
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.save(); look(c, 400, 195, 1.02 + 0.035 * n + 0.05 * u);
  if (n === 2) for (let i = 0; i < 34; i++) { const yy = H * hash(i + 5), l = 120 + 380 * hash(i + 60); c.fillStyle = i % 2 ? '#2ba23a' : '#12601d'; c.save(); c.translate(W * hash(i + 90), yy); c.beginPath(); c.moveTo(-l, 0); c.lineTo(0, -2 - 7 * hash(i)); c.lineTo(l, 0); c.lineTo(0, 2); c.fill(); c.restore(); }
  if (me) { man(c, between(T.leap, F(YOU.arched, open(), open()), 0.35), 262 - 14 * u, 316, 2.05, -1, cutout(foe, you)); sen(c, SEN.drawn, 512 + 34 * u, 330, 2.05, 1, { ang: 4, flat: me, time: t, wind: [-1, 0] }); }
  const w = [5, 13, 20, 5][n]; if (n === 0) { c.save(); c.beginPath(); c.rect(-100, 0, 1000 * long, H); c.clip(); } cut(c, 400, y, 0, w, 1, line, 1400); if (n === 0) c.restore();
  c.restore();
};
/** Nothing has happened yet, as far as anybody can tell. */
const past: Shot = (c, t, foe, _m, from) => {
  const u = t - from, go = clamp((u - 0.75) / 1.05), slow = go * go * 0.9, X = 556;
  const d = play(slow * 1.2, [0, T.leap], [0.28, F(YOU.stagger2, open(), open())], [0.62, F(YOU.buckle, open(), open())], [1.02, F(YOU.lost, open(), open())]), x = 286 - 34 * out(slow), lift = 20 * (1 - ease(go * 1.8));
  c.save(); look(c, lerp(430, 412, u / 1.8), 196, 1.12 - 0.05 * ease(u / 1.8));
  view(c, DAWN, 640);
  const he = (q: Ctx) => sen(q, SEN.after, X, FL, 1.5, 1, { ang: -4, time: t * (0.12 + 0.9 * go), wind: [-0.95 * (1 - ease(go * 0.95)), 0.05 + 0.1 * go], eyes: { open: 0.34 }, lit: 1 }), they = (q: Ctx) => them(q, d, x, FL - lift, 1.5, -1, foe, { eye: [0.8, -0.2], mouth: [0, 0.52, 0.3, 0.2 * (1 - go), 0], teeth: 0.4 }, 0);
  mirror(c, FL, t * go, 0.3, he); mirror(c, FL, t * go, 1 + 2 * go, they);
  // The water he went through is still standing open.
  const shut = 1 - ease(go * 1.1); if (shut > 0) for (const s of [-1, 1]) for (const [color, w, off] of [[WET[0], 7, 0], [WET[1], 4, -1.5], [WET[2], 1.6, -2.5]] as const) { c.fillStyle = color; c.globalAlpha = 0.95; ink(c, [[90, FL + 5], [300, FL + 5 + s * 6 * shut + off], [470, FL + 5 + s * 9 * shut + off], [X - 34, FL + 5 + s * 3]], w * shut, 0.7); } c.globalAlpha = 1;
  they(c); he(c);
  for (let i = 0; i < 60; i++) { // every drop where it was
    const k = hash(i + 3), px = lerp(170, 700, hash(i + 50)), top = FL - 12 - 118 * hash(i + 90) * Math.sin(clamp((px - 150) / 580) * Math.PI), y = top + 190 * slow * slow * (0.8 + 0.5 * k), r = 1.2 + 3.4 * hash(i + 130) ** 2; if (y > FL) { if (y < FL + 40) ring(c, px, FL + 4 + 12 * k, (y - FL) * 0.5, 0.7 * (1 - (y - FL) / 40), 1); continue; }
    for (const [color, m] of [[WET[0], 1.35], [WET[2], 1]] as const) { c.fillStyle = color; c.beginPath(); c.ellipse(px, y, r * m, r * m * 1.15, 0, 0, TAU); c.fill(); }
  }
  if (go > 0.3) rings(c, x + 8, FL, (go - 0.3) * 1.2, 90);
  c.restore();
  mist(c, EDGE[2], 0.92 * (1 - ease(u / 0.8)));
};
/** All there. Two arms, a head. */
const check: Shot = (c, t, foe, _m, from) => {
  const u = t - from, d0 = N([3, 77], [0, 46], 0.12, 0.2, [19, 58, -1.1], open(0.4), [24, 60, -1], open(0.4)), d1 = N([1, 78], [0, 46], 0, 0, [13, 62, -1.2], open(0.3), [26, 54, -1], open(0.3)), d2 = N([-3, 79], [0, 46], -0.12, -0.3, [15, 58, -1.2], open(0.5), [20, 52, -1], loose()), d3 = N([5, 76], [0, 46], 0.3, 0.4, [16, 52, -1], open(0.5), [21, 48, -1], loose());
  const d = play(u, [0, T.look], [0.24, T.look], [0.36, d0], [0.42, d1], [0.5, d0], [0.56, d1], [0.72, d2], [0.98, d2], [1.14, d3]);
  const M = mimic<Partial<Dread>>({ yaw: 22, pitch: 16, roll: 0, eye: [0.95, -0.6], look: [0.06, 0.12], mouth: [0, 0.54, 0.2, 0.1, 0], teeth: 0, squash: [1, 1] }, u, [0, {}], [0.3, {}], [0.44, { eye: [0.8, -0.3], pitch: 6, look: [0, 0.02] }], [0.62, { eye: [0.5, 0.1], pitch: -4, look: [0.04, 0], mouth: [0.02, 0.46, 0.5, 0.2, -0.13], teeth: 1 }], [0.92, { eye: [0.46, 0.1], pitch: -4, roll: -5, look: [0.04, 0], mouth: [0.02, 0.46, 0.54, 0.22, -0.15], teeth: 1 }], [1.02, { eye: [0.8, -0.4], pitch: 8, look: [0.02, 0.16], mouth: [0.02, 0.5, 0.36, 0.14, -0.02], teeth: 1 }], [1.14, { eye: [1, -0.8], pitch: 18, look: [0.04, 0.2], mouth: [0, 0.54, 0.24, 0.16, 0.02], teeth: 0.4 }]);
  view(c, DAWN_SOFT, 470 - 10 * u, 1.75, 250);
  c.save(); look(c, 400, 195, 1.02 + 0.04 * u); them(c, d, 470, 826, 7.6, -1, foe, M, t, { legs: false, wounds: 0.3 });
  const [mx, my] = mouthOf(d, 470, 826, 7.6, -1);
  if (u > 0.6) { const q = clamp((u - 0.6) / 0.6); bead(c, mx + 128 - 4 * q, my + 6 + 44 * q * q, 7, '#e9fffa'); } // cold sweat
  breath(c, mx - 10, my, Math.PI + 0.1, 48, (u - 0.62) / 0.6, 7, 0.5);
  c.restore();
};
/** What is standing in the water isn't all there. */
const truth: Shot = (c, t, foe, _m, from) => {
  const u = t - from, Y = 46, S = 3.45, slide = ease((u - 0.45) / 0.7), line = clamp((u - 0.22) / 0.14), cutY = Y + 60 * S, M: Partial<Dread> = { eye: [1, -0.9], look: [0.02, 0.1], mouth: [0, 0.54, 0.26 + 0.1 * slide, 0.14 + 0.4 * slide, 0], teeth: 0.3, pitch: 10 };
  c.save(); c.translate(0, H); c.scale(1, -1); view(c, DAWN, 470, 1.7, 300); c.restore(); mist(c, '#14465a', 0.34);
  c.save(); look(c, 400, 195, 1 + 0.07 * ease(u / 1.4));
  const X = 400, base = 384, ang = -0.1, up = (q: Ctx, dx: number, dy: number, over: boolean) => { q.save(); q.beginPath(); const m = base - 60 * S, l = 700, tan = Math.tan(-ang); q.moveTo(X - l, m - l * tan); q.lineTo(X + l, m + l * tan); q.lineTo(X + l, over ? -900 : 1400); q.lineTo(X - l, over ? -900 : 1400); q.clip(); q.translate(dx, dy); them(q, T.peer, X, base, S, -1, foe, M, t, { wounds: 0.3 }); q.restore(); };
  c.save(); c.translate(0, Y - base);
  for (const [px, py, r, a] of [[X + 60, Y + 236, 90, 0.8], [X - 40, Y + 190, 120, 0.7], [X + 10, Y + 150, 80, 0.5]]) glow(c, BLOOD, px, py + (base - Y), r * (0.3 + 0.9 * slide), a * slide);
  mirror(c, base, t, 0.5 + 0.3 * slide, (q) => {
    const m = base - 60 * S, tan = Math.tan(-ang), go = 78 * slide, gap = 15 * slide, face = (px: number, py: number) => { q.save(); q.translate(px, py); q.rotate(-ang); for (const [color, k] of [['#3d040a', 1], ['#a50f1b', 0.72]] as const) { q.fillStyle = color; q.beginPath(); q.ellipse(0, 0, 48 * k, 9 * k, 0, 0, TAU); q.fill(); } q.restore(); };
    up(q, 0, 0, false); if (slide > 0.02) { face(X - 12, m - 1); face(X - 12 + go, m + go * tan - gap); q.fillStyle = '#8c0c17'; for (let i = 0; i < 4; i++) { const l = (40 + 80 * hash(i + 4)) * slide, px = X - 40 + i * 19; q.fill(tube([[px, m - 2, 8], [px + 2, m + l * 0.5, 4], [px + 1, m + l, 5.5]], 5)); } }
    up(q, go, go * tan - gap, true);
  }, { a: 0.94, deep: 420, fade: 0.0006 });
  c.restore();
  if (line > 0) { const f = clamp(1 - (u - 0.36) / 0.5), k = out(line); c.save(); c.beginPath(); c.rect(X - 700, 0, 1400 * k, H); c.clip(); cut(c, X, cutY, ang, 2.4 + 5 * f, 1, EDGE, 150 + 700 * f); c.restore(); }
  // The one standing on it is still in one piece.
  c.save(); c.beginPath(); c.rect(-100, -300, W + 200, 300 + Y + 14); c.clip(); them(c, T.peer, X, Y, S, -1, foe, M, t); c.restore();
  for (let i = 0; i < 4; i++) { const q = ((u * 1.1 + i / 4) % 1); ring(c, X + (i % 2 ? 22 : -26), Y + 4, 150 * q, 0.85 * (1 - q), 1.8, undefined, undefined, 0.24); }
  c.restore();
};
/** It goes back in, and takes its light with it. */
const click: Shot = (c, t, _f, _m, from) => {
  const u = t - from, k = 12.5, ang = -0.1, X = 296, Y = 186, pull = u < 0.94 ? 64 * (1 - ease(u / 0.98)) * 0.92 + 5.5 * clamp((0.94 - u) / 0.94) : 0, shut = u - 0.94, lit = clamp(pull / 26);
  view(c, DAWN_SOFT, 700 - 8 * u, 1.8, 250); mist(c, '#0b2330', 0.42);
  const at = (px: number, py: number): Pt => [X + (px * Math.cos(ang) - py * Math.sin(ang)) * k, Y + (px * Math.sin(ang) + py * Math.cos(ang)) * k];
  c.save(); look(c, 400, 195, 1.02 + 0.04 * u); if (shut > 0 && shut < 0.12) c.translate(-4 * (1 - shut / 0.12), 0);
  piece(c, tube([[-60, 480, 62], [40, 340, 54], [...at(-10.5, 6.5), 40]], 7), near, [4, -7], 6);
  if (pull > 0.4) { const [hx, hy] = at(pull * 0.5, -1.4); glow(c, LIME, hx, hy, 60 + 5 * pull, 0.55 * lit); }
  c.save(); c.translate(X, Y); c.rotate(ang); c.scale(k, k); c.save(); c.translate(pull, 0); c.scale(-1, -1); sword(c, lit); c.restore(); scabbard(c); c.restore();
  hand(c, ...at(-10.5, 6.6), -1.45 + ang, k * 5.6, fist(), near, [0.6, -3.4], 5);
  const [ax, ay] = at(-9.5, 0.2), [bx, by] = at(-2.6, 2.6); piece(c, tube([[ax - 6, ay + 26, 25], [lerp(ax, bx, 0.5), lerp(ay, by, 0.5) + 8, 23], [bx, by, 18]], 6), near, [0.6, -3.4], 5);
  const [gx, gy] = at(pull + 12, 6.4); piece(c, tube([[gx + 420, gy + 330, 70], [gx + 210, gy + 170, 58], [gx + 4, gy + 14, 40]], 7), near, [4, -7], 6);
  ribbon(c, at(pull + 21.5, 0.4), k * 0.9, t, [0.35 * clamp(pull / 40), 0.05]);
  hand(c, gx, gy, -1.62 + ang, k * 5.6, fist(), near, [0.6, -3.4], 5);
  if (shut >= 0) { const [x, y] = at(0.6, -5.6), f = clamp(1 - shut / 0.26); c.globalAlpha = f; for (const m of [1, 1.7]) wave(c, x, y + 50, 40 + 170 * m * out(shut / 0.26), 5 * f, m > 1 ? RIM : '#ffffff'); glow(c, SOFT, x, y + 40, 90, f); c.globalAlpha = 1; }
  c.restore();
};
/** And now it has. */
const opens: Shot = (c, t, foe, _m, from) => {
  const u = t - from, LINE = 214, burst = u - 0.44, x = 268, X = 560, inks = calm ? 1 : 3, n = Math.floor(burst * 15 + 1e-6);
  const scene = (q: Ctx, img: () => HTMLCanvasElement, d: Draw, fx: number, fy: number, M: Partial<Dread>, stir: number, rot = 0, wounds = 0.3) => { view(q, img, 640); const he = (p: Ctx) => sen(p, SEN.rest, X, FL, 1.5, 1, { steady: true, time: t, eyes: { open: 0.3 }, rim: img === RED ? '#ff9a5c' : undefined }), they = (p: Ctx) => them(p, d, fx, fy, 1.5, -1, foe, M, t, { rot, wounds }); mirror(q, FL, t, 0, he); mirror(q, FL, t, stir, they); return { he, they }; };
  c.save(); look(c, 405, 197, 1.1 + 0.02 * u);
  if (burst < 0) { // the mountains first
    const s = 78 * ease((u - 0.16) / 0.26), half = (over: boolean) => { c.save(); c.beginPath(); c.rect(-300, over ? -300 : LINE, W + 600, over ? 300 + LINE : 600); c.clip(); if (over) c.translate(s, 0); const { he, they } = scene(c, DAWN, T.peer, x, FL, { eye: [1, -0.9], mouth: [0, 0.54, 0.3, 0.34, 0], teeth: 0.3 }, 0.6); they(c); if (!over) he(c); c.restore(); if (over) he(c); };
    half(false); half(true); const k = out(u / 0.13), f = clamp(1 - (u - 0.13) / 0.4); c.save(); c.beginPath(); c.rect(-100, 0, 1000 * k, H); c.clip(); cut(c, 400, LINE, 0, 2.6 + 6 * f, 1, EDGE, 1500); c.restore(); c.restore(); return;
  }
  if (n < inks) { // from the brightest to the darkest
    const [bg, blot, who, him] = [['#fff1dc', '#c3142a', INKY, INKY], ['#c3142a', '#3a0310', '#fff1dc', '#fff1dc'], ['#1b020b', '#c3142a', '#fff1dc', '#fff1dc']][n]; c.fillStyle = bg; c.fillRect(-300, -300, 1400, 1000);
    c.fillStyle = blot; for (let i = 0; i < 15; i++) { const a = -0.55 + (i / 14) * 1.1 + (hash(i + n * 20) - 0.5) * 0.12, l = 300 + 420 * hash(i + n * 31), w = 0.02 + 0.045 * hash(i + n * 7); c.beginPath(); c.moveTo(x, LINE); c.lineTo(x - Math.cos(a - w) * l, LINE + Math.sin(a - w) * l); c.lineTo(x - Math.cos(a) * l * 1.2, LINE + Math.sin(a) * l * 1.2); c.lineTo(x - Math.cos(a + w) * l, LINE + Math.sin(a + w) * l); c.fill(); }
    cut(c, 400, LINE, 0, [16, 9, 5][n], 1, [who, bg], 1500); man(c, F(YOU.arched, open(), open()), x, FL, 1.5, -1, cutout(foe, who)); sen(c, SEN.rest, X, FL, 1.5, 1, { steady: true, flat: him }); c.restore(); return;
  }
  const v = burst - inks / 15, sit = track(v, [0, x, 0], [0.3, x - 8, 0], [0.95, x - 14, 0])[0], d = play(v, [0, F(YOU.arched, open(), open())], [0.12, F(YOU.arched, open(), open())], [0.42, T.knees], [0.58, T.knees], [0.8, T.face]);
  const { he, they } = scene(c, RED, d, sit, FL, { eye: [v > 0.4 ? 0.3 : 0.9, -0.9], mouth: [0, 0.54, 0.3, v > 0.4 ? 0.1 : 0.4, 0] }, 2.4, 0, 0.8);
  const run = out(v / 0.95), stain = 40 + 185 * run; c.save(); c.globalAlpha = 0.92; c.drawImage(POOL[1](), 0, 0, 160, 46, sit - stain * 0.95, FL - 7, stain * 2, 34); c.drawImage(POOL[3](), 0, 0, 160, 46, sit - stain * 0.6, FL - 2, stain * 1.4, 26); c.restore(); // it comes as far as his heels, and no farther
  if (v < 0.6) { bleed(c, sit - 6, LINE + 4, Math.PI + 0.22, clamp(v / 0.6), 9, 0.9); gush(c, sit, LINE + 2, Math.PI - 0.5, 230, clamp(v / 0.55), 5); }
  const WINE = ['#4a0716', '#d9563a', '#ffe0b0'], fell = (v - 0.68) / 0.6; if (fell > 0) splash(c, sit - 30, FL - 4, 170, fell, 12, -0.15, WINE, 0.85);
  they(c); he(c); steps(c, v, FL, 1.4, [[0.3, sit, 40, 0]], WINE); if (fell > 0) { splash(c, sit - 60, FL + 6, 80, fell * 1.1, 31, -0.5, WINE, 0.6); rings(c, sit - 30, FL + 4, v - 0.7, 210, 3, 0.8, 1.7, '#ffe0b0', '#4a0716'); }
  c.restore();
};
/** Out. */
const exhale: Shot = (c, t, foe, _m, from) => {
  const u = t - from, Y = 366, S = 2.55, x = track(u, [0, 300], [0.8, 384], [1.6, 384])[0], w = u * 2.5, i = Math.floor(w), go = [SEN.walk1, SEN.walk2, SEN.walk3, SEN.walk2], d = u < 0.8 ? between(go[i % 4], go[(i + 1) % 4], w - i) : play(u, [0.8, go[2]], [1, SEN.rest]);
  const e = mimic<Partial<Gaze>>({ yaw: 32, open: 0.36, pitch: 0, lit: 1 }, u, [0, {}], [0.86, {}], [1.04, { open: 0, pitch: 6 }]);
  c.save(); look(c, 400 + 10 * ease(u / 1.5), 196, 1.05 + 0.025 * ease(u / 1.5));
  view(c, MORNING, 700, 1.22, 214);
  const lie = (q: Ctx) => them(q, T.back, 150, 262, 0.72, -1, foe, { eye: [0.12, -0.8], mouth: [0, 0.54, 0.2, 0.06, 0] }, 0, { wounds: 0.6 });
  c.globalAlpha = 0.55; c.drawImage(POOL[1](), 0, 0, 160, 46, 74, 255, 160, 18); c.globalAlpha = 1; mirror(c, 262, t, 1.2, lie, { deep: 40 }); for (let j = 0; j < 3; j++) { const q = (u * 0.45 + j / 3) % 1; ring(c, 150, 263, 120 * q, 0.7 * (1 - q), 1.1); } lie(c);
  const wind: Pt = [-0.12 - 0.34 * ease((u - 0.7) / 0.7), 0.1], he = (q: Ctx) => sen(q, d, x, Y, S, 1, { steady: true, time: t * 0.8, wind, eyes: e, rim: '#fff3bf' });
  mirror(c, Y, t, 0.2, he); he(c);
  if (u > 0.92) for (let j = 0; j < 3; j++) breath(c, ...mouthOf(d, x, Y, S, 1), -0.1 + j * 0.07, 84, (u - 0.92 - j * 0.06) / 1.7, j + 30, 0.62); // so that is where it was
  c.restore();
};

/** A drop falls on the last picture, and the ring it makes takes it away. */
const leave: Scene['leave'] = (ctx, w, h, age, last) => {
  if (age < 0) return;
  const k = clamp((age - 5) / 27), [x, y] = [w * 0.52, h * 0.56], far = Math.hypot(w, h) * 0.62, r = far * ease(k) ** 1.15, squash = lerp(0.3, 1, ease(k));
  if (k >= 1) return;
  const oval = (q: number) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, q), Math.max(0.01, q * squash), 0, 0, TAU); };
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); if (r > 0) ctx.ellipse(x, y, r, r * squash, 0, 0, TAU); ctx.clip('evenodd'); ctx.drawImage(last, 0, 0);
  if (r > 0) for (const [m, z] of [[1.42, 1.02], [1.28, 0.975], [1.14, 1.045]] as const) { ctx.save(); oval(r * m); ctx.clip(); ctx.translate(x, y); ctx.scale(z, z); ctx.translate(-x, -y); ctx.drawImage(last, 0, 0); ctx.restore(); } // water bends what is in it
  ctx.restore();
  if (age < 6) { const q = age / 5; bead(ctx, x, lerp(-h * 0.1, y, q * q), h * 0.016, '#ffffff'); }
  for (const [m, lw] of [[1, 0.012], [1.14, 0.006], [1.28, 0.004], [1.42, 0.0025]] as const) if (r > 0) { ctx.globalAlpha = clamp((1 - k) * 3); wave(ctx, x, y, r * m, h * lw, m === 1 ? '#ffffff' : 'rgba(240,255,248,0.8)', squash); }
  ctx.globalAlpha = 1;
};

export const SEN_SCENE: Scene = {
  shots: [[1.9, quiet], [3.3, inhale], [4.5, sour], [7.6, misses], [8.9, charge], [10, thumb], [10.9, drop], [11.35, eye], [11.95, now], [13.75, past], [14.95, check], [16.35, truth], [17.55, click], [19.25, opens], [21, exhale]],
  parts: [DAWN, DAWN_SOFT, HELD, HELD_SOFT, RED, MORNING, REEDS, POOL[1], POOL[3]],
  ahead: [5, 9.5, 10.6, 11.2, 11.65, 11.8, 18.05, 18.4],
  leave,
};
export type { Him };
void sweep; void tip; void SHORE;
