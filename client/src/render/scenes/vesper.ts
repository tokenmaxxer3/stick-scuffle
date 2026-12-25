// Evenfall: Vesper's cutscene. The clock over the causeway has no hour hand, because he carries it. As long as it is in its case it stays noon.
import { clamp, cut, dust, ease, fill, flow, glare, GOLD, H, held, jolt, lerp, mix, out, ramp, spark, spray, still, strobe, track, W, wave, type Ink, type Scene, type Shot, type Who } from '../cinema';
import { glow } from '../downpour';
import { tube, type Pt } from '../kj';
import { view } from '../lake';
import { blackSun, clockface, DARK, DAY, DUSK, ECLIPSE, EVENING, EVENING_SOFT, ECLIPSE_SOFT, NIGHT, NIGHT_SOFT, NOON, NOON_SOFT, ROAD, type Hour } from '../noon';
import { calm, hash, poly, TAU, type Ctx } from '../paint';
import { AFTERGLOW, BONE, BRASS, dial, EVEN, evenfall, flakes, gloam, GREEN, hourHand, MOSS, PITCH, SHADE } from '../vesper';
import { box, place, point, V, vesper, type Him } from './bellman';
import { DREAD, dread, mimic, play, type Draw, type Dread } from './drawn';
import { YOU } from './keys';
import { blade, claw, cutout, fist, frame, grab, hand, MAD, man, N, open, piece, ROAR, them } from './near';
import { foe as F } from './sheath';
import { look } from './stage';

const IVORY = EVEN[1], HOT = '#d99a3a', TOP = 48.6; // how high the case is, in his units
const T = {
  down: F(YOU.getup1, blade(), blade()), up: F(YOU.getup2, open(), fist()), guard: F(YOU.guard), uneasy: F(YOU.uneasy), jab: F(YOU.jab),
  run1: N([16, 72], [-4, 47], 0.1, 0.3, [30, 58, -1.1], fist(), [-20, 54, -1.1], fist(), [26, 12, 1.1], [-34, 14, 0.9]), run2: N([15, 74], [-4, 48], 0.1, 0.3, [2, 50, -1.1], fist(), [8, 56, -1.1], fist(), [2, 0, 0.9], [-12, 16, 1.2]),
  run3: N([16, 72], [-4, 47], 0.1, 0.3, [-22, 54, -1.1], fist(), [28, 58, -1.1], fist(), [-32, 14, 0.9], [26, 12, 1.1]),
  // Their hand has gone numb. That was only the box.
  numb: N([-9, 71], [0, 44], 0.4, 0.4, [13, 56, -1.1], claw(), [8, 49, -1], grab(), [15, 0, 0.7], [-17, 0, 0.7]),
  floor: N([7, 75], [0, 46], 0.8, 0.4, [20, 50, -1], open(0.3), [-10, 46, -0.9], open(0.3), [12, 0, 0.7], [-13, 0, 0.7]),
  sky: N([-9, 75], [1, 46], -0.7, -0.3, [10, 48, -0.9], open(0.3), [-20, 46, -0.9], open(0.3), [12, 0, 0.8], [-17, 0, 0.6]),
  shield: N([-13, 70], [1, 44], 0.1, -0.2, [14, 82, -1.3], open(0.2), [10, 68, -1.2], open(0.2), [18, 0, 1], [-20, 0, 0.6]),
  back: N([-30, 9], [2, 9], -0.3, -0.1, [-48, 3, 0.4], open(0.2), [-22, 0, -0.8], open(0.2), [46, 4, 0.2], [42, 0, 0.3]),
  blown: N([-22, 70], [-2, 46], -0.5, -0.6, [2, 92, 0.5], claw(), [-14, 96, 0.5], claw(), [28, 14, 0.8], [18, 0, 0.9]),
  tossed: F(YOU.tossed, claw(), claw()), arched: F(YOU.arched, claw(), claw()),
};
const RUN = [T.run1, T.run2, T.run3, T.run2], run = (x: number): Draw => { const k = ((x / 34) % 4 + 4) % 4, i = Math.floor(k); return play(k - i, [0, RUN[i]], [1, RUN[(i + 1) % 4]]); };
/** His walk, `x` how far he has come. The fourth drawing is the second with the other leg. */
const WALK: Draw[] = [V.walk1, V.walk2, V.walk3, [...V.walk2.slice(0, 12), ...V.walk2.slice(15, 18), ...V.walk2.slice(12, 15), ...V.walk2.slice(18)]];
const walk = (x: number): Draw => { const k = ((x / 15) % 4 + 4) % 4, i = Math.floor(k); return play(k - i, [0, WALK[i]], [1, WALK[(i + 1) % 4]]); };

/** His whole country, and the camera in it. */
const land = (c: Ctx, img: () => HTMLCanvasElement, a = 1) => { if (a <= 0) return; c.globalAlpha = Math.min(1, a); c.drawImage(img(), 0, 0, 1200, 390); c.globalAlpha = 1; };
/** The same road from a little higher up, for shadows to lie on. */
const yard = (img: () => HTMLCanvasElement, L: Hour) => still((c) => {
  view(c, img, 650, 1.25, 184);
  c.fillStyle = ramp(c, 0, 246, 0, H, mix(L.stone[0], L.stone[1], 0.35), L.stone[0]); c.fillRect(0, 246, W, H - 246);
  const line = mix(L.stone[0], L.stone[2], 0.3), y = (i: number) => 250 + 150 * (i / 7) ** 1.6; c.strokeStyle = line; c.lineWidth = 1.6; c.beginPath();
  for (let i = 0; i < 8; i++) { c.moveTo(0, y(i)); c.lineTo(W, y(i)); for (let j = -9; j < 10; j++) { const at = (h: number) => 400 + (j + (i % 2) * 0.5 + 0.16 * hash(i * 20 + j)) * 0.62 * (h - 160); c.moveTo(at(y(i)), y(i)); c.lineTo(at(y(i + 1)), y(i + 1)); } } c.stroke();
  c.fillStyle = L.stone[2]; c.fillRect(0, 246, W, 5); c.fillStyle = L.stone[1]; c.fillRect(0, 228, W, 18); c.fillStyle = L.stone[0]; c.fillRect(0, 224, W, 6);
});
const YARD = yard(NOON_SOFT, DAY), YARD_DUSK = yard(EVENING_SOFT, DUSK), YARD_DARK = yard(NIGHT_SOFT, DARK);
const pic = (c: Ctx, img: () => HTMLCanvasElement, a = 1) => { if (a <= 0) return; c.globalAlpha = Math.min(1, a); c.drawImage(img(), 0, 0, W, H); c.globalAlpha = 1; };
/** Somebody's shadow on the ground, pointing where the hand of a clock would: `turn` 0 is away from us. */
const lying = (c: Ctx, x: number, y: number, turn: number, long: number, draw: (q: Ctx) => void) => { c.save(); c.beginPath(); c.rect(-W, 252, W * 3, H); c.clip(); c.translate(x, y); c.scale(1, 0.3); c.rotate(turn); c.scale(1, long); draw(c); c.restore(); };
/** The light on everything. */
const tint = (c: Ctx, color: string) => { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = color; c.fillRect(-W, -H, W * 3, H * 3); c.restore(); };
const veil = (c: Ctx, color: string, a: number) => { if (a <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.fillStyle = color; c.fillRect(-W, -H, W * 3, H * 3); c.restore(); };
/** The sword on its way into the case or out of it: `x` where the case stands, `top` where it ends, `y` where his hand is. */
const half = (c: Ctx, x: number, top: number, y: number, s: number, seed: number) => { c.save(); c.beginPath(); c.rect(-W, -H, W * 3, H + top); c.clip(); c.translate(x, y); c.rotate(Math.PI / 2); c.scale(s * 0.94, s * 0.94); evenfall(c, { seed }); c.restore(); };
/** The picture in pieces, with `q` 0 whole and 1 gone. They fly away from (x, y). */
function shards(c: Ctx, q: number, x: number, y: number) {
  const at = (i: number, j: number): Pt => [(i - 0.5) * 100 + 58 * (hash(i * 9 + j) - 0.5), (j - 0.5) * 97 + 58 * (hash(i * 7 + j + 60) - 0.5)], k = q * q * (1.6 - 0.6 * q);
  c.lineJoin = 'round'; c.lineWidth = 2.4 * clamp(q * 12); c.strokeStyle = IVORY; c.fillStyle = PITCH;
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) for (const t of [0, 1]) {
    const p = t ? [at(i, j), at(i + 1, j), at(i + 1, j + 1)] : [at(i, j), at(i + 1, j + 1), at(i, j + 1)], mx = (p[0][0] + p[1][0] + p[2][0]) / 3, my = (p[0][1] + p[1][1] + p[2][1]) / 3, h = hash(i * 31 + j * 5 + t), a = Math.atan2(my - y, mx - x), s = Math.max(0, 1 - q * (0.55 + 0.7 * h));
    if (s <= 0) continue;
    c.save(); c.translate(mx + Math.cos(a) * 420 * k * (0.5 + h), my + Math.sin(a) * 300 * k * (0.5 + h) + 120 * k * k); c.rotate((h - 0.5) * 5 * k); c.scale(s, s); c.beginPath(); for (const [px, py] of p) c.lineTo(px - mx, py - my); c.closePath(); c.fill(); if (q > 0) c.stroke(); c.restore();
  }
}

// ---------- noon ----------

/** It has been noon for a long time. He is on his way home; somebody else isn't done yet. */
const noon: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = ease(u / 2.2), x = 588 - 40 * u, d = play(u, [0, T.down], [0.5, T.down], [1.05, T.up], [1.3, T.up], [1.7, T.guard]);
  c.save(); look(c, 668 - 26 * k, 206 - 4 * k, 1.36 + 0.06 * k); land(c, NOON);
  for (const [px, w] of [[x, 22], [772, 26]]) { c.fillStyle = 'rgba(70,44,40,0.45)'; c.beginPath(); c.ellipse(px, ROAD + 2, w, 3, 0, 0, TAU); c.fill(); } // straight under them: it is noon
  them(c, d, 772, ROAD + 1, 1.12, -1, foe, u > 1.2 ? ROAR : MAD, t);
  vesper(c, me, walk(40 * u / 1.12), x, ROAD + 1, 1.12, -1, { time: t, wind: [-0.35, 0], face: { eye: [0.2, 0.1] } });
  c.restore();
  for (let i = 0; i < 3; i++) { const bx = 560 - 46 * u + i * 34, by = 66 + i * 12 + 4 * Math.sin(t * 2 + i), f = Math.sin(t * 7 + i * 2) * 5; c.strokeStyle = '#2f5a62'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(bx - 8, by - f); c.quadraticCurveTo(bx - 3, by - 3, bx, by); c.quadraticCurveTo(bx + 3, by - 3, bx + 8, by - f); c.stroke(); }
  glare(c, 400 + (600 - 668 + 26 * k) * 1.4, -32, 60, 420, 3 + held(t, 3), 'rgba(255,253,232,0.16)', 9);
};
/** There is a paler place on the clock, in the shape of what is missing. */
const clock: Shot = (c, t, _f, _m, from) => {
  const u = t - from, step = Math.min(3, Math.floor((u + 0.06) / 0.34)), since = (u + 0.06) - step * 0.34, over = Math.exp(-since * 26) * Math.cos(since * 60), min = (57 + step - (step ? over : 0)) / 60, z = 1 + 0.05 * u + (step === 3 ? 0.04 * out(since / 0.2) : 0);
  fill(c, DAY.stone[1]); c.fillStyle = DAY.stone[0]; for (let j = 0; j < 8; j++) for (let i = -1; i < 7; i++) if (hash(j * 9 + i) > 0.2) { c.globalAlpha = 0.35 + 0.5 * hash(j * 5 + i); c.fillRect(i * 140 + (j % 2) * 70 + 3, j * 52 + 3, 134, 46); } c.globalAlpha = 1;
  c.save(); look(c, 400, 195, z); const [x, y, r] = [400, 262, 268];
  c.fillStyle = 'rgba(60,34,40,0.35)'; c.beginPath(); c.arc(x + 14, y + 20, r * 1.15, 0, TAU); c.fill();
  c.fillStyle = BRASS[0]; c.beginPath(); c.arc(x, y, r * 1.2, 0, TAU); c.fill(); c.fillStyle = BRASS[1]; c.beginPath(); c.arc(x - 2, y - 3, r * 1.17, 0, TAU); c.fill();
  clockface(c, x, y, r, min, ['#efe2c2', '#3a2c3c'], undefined, 4);
  c.save(); c.translate(x, y); c.rotate(-0.62); c.scale(1.7, 1.7); c.beginPath(); for (const p of hourHand) c.lineTo(...p); c.closePath(); c.strokeStyle = 'rgba(122,88,66,0.55)'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#fffef6'; c.fill(); c.restore();
  // The other one is still there, and still going.
  const minute = (dx: number, dy: number, color: string) => { c.save(); c.translate(x + dx, y + dy); c.rotate(min * TAU); c.fillStyle = color; poly(c, [-r * 0.034, r * 0.2], [-r * 0.026, -r * 0.5], [0, -r * 0.87], [r * 0.026, -r * 0.5], [r * 0.034, r * 0.2]); c.restore(); };
  minute(7, 10, 'rgba(60,34,40,0.35)'); minute(0, 0, '#2a1f2e'); c.fillStyle = '#2a1f2e'; c.beginPath(); c.arc(x, y, r * 0.08, 0, TAU); c.fill(); c.fillStyle = BRASS[1]; c.beginPath(); c.arc(x - 1, y - 1, r * 0.05, 0, TAU); c.fill();
  c.restore();
  if (step === 3) { const q = since / 0.36; if (q < 1) { c.globalAlpha = 1 - q; wave(c, 400, 38, 30 + 260 * out(q), 5 * (1 - q) + 0.5, '#fffdf0'); c.globalAlpha = 1; } }
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,253,232,0.4)'); g.addColorStop(0.4, 'rgba(255,253,232,0)'); g.addColorStop(1, 'rgba(60,24,40,0.35)'); fill(c, g);
};
/** They mean his back. He doesn't even put it down. */
const knock: Shot = (c, t, foe, me, from) => {
  const u = t - from, at = 0.66, hit = u - at, Y = 346, S = 2.15, x = 316 - 24 * ease(u / at) - (hit > 0 ? 7 * out(hit / 0.1) : 0), fx = track(u, [0, 860], [at - 0.04, 494], [1, 488], [1.3, 548], [1.8, 566])[0];
  const d = u < at - 0.12 ? run((860 - fx) / S) : play(u, [at - 0.12, run((860 - fx) / S)], [at, T.jab], [1, T.jab], [1.22, T.numb], [1.8, T.numb]), his = play(u, [0, V.walk2], [0.3, V.walk3], [at - 0.03, V.rest], [at + 0.04, V.braced], [1.05, V.braced], [1.5, V.rest]);
  const push = hit > 0 ? 0.05 * out(hit / 0.14) : 0, turn = track(u, [1.2, 24], [1.5, -14])[0], hum = hit > 0 ? hit : 0;
  c.save(); look(c, 420 - 12 * u, 200, 1.02 + push + 0.03 * u); jolt(c, t, clamp(1 - hit / 0.3) * (hit > 0 ? 1 : 0), 9);
  view(c, NOON, 560 - 6 * u, 1.6, Y - 151);
  c.fillStyle = 'rgba(70,44,40,0.45)'; for (const px of [x, fx]) { c.beginPath(); c.ellipse(px, Y + 3, 46, 5, 0, 0, TAU); c.fill(); }
  if (u < at) for (let i = 0; i < 3; i++) dust(c, fx + 40 + i * 50, Y, 26, clamp((u * 2.2 + i * 0.3) % 1), i, ['#fff3d2', '#d9b98a'], 5);
  if (hit < 0) them(c, d, fx, Y, S, -1, foe, ROAR, t);
  vesper(c, me, his, x, Y, S, -1, { time: t, wind: [-0.25 - (hit > 0 ? 0.9 * Math.exp(-hit * 5) : 0), 0], face: { yaw: turn, eye: [track(u, [1.1, 0.16], [1.45, 0.4])[0], 0.5] } });
  if (hit >= 0) them(c, d, fx, Y, S, -1, foe, hit < 0.3 ? ROAR : { eye: [0.95, -0.5], mouth: [0, 0.52, 0.26, 0.2, 0] }, t);
  if (hit >= 0) { // it rings, and it isn't empty
    const [px, py] = [x + 34 * S * 0.86, Y - 64 * S];
    if (hit < 0.1) spark(c, px + 14, py, 1 - hit * 6, IVORY, 34);
    for (let i = 0; i < 5; i++) { const q = (hum - i * 0.15) / 0.62; if (q > 0 && q < 1) { c.globalAlpha = 1 - q; wave(c, px, py, 20 + 250 * out(q), 5 * (1 - q) + 0.6, i % 2 ? BRASS[1] : IVORY); } } c.globalAlpha = 1;
    spray(c, px, py, 0, 1.2, 130, 12, 6, clamp(hit / 0.4), hit < 0.4 ? BRASS[2] : 'rgba(0,0,0,0)', 6);
    for (let i = 0; i < 4; i++) { const q = clamp((hum - 0.16 - i * 0.1) / 0.5), a = -1.2 + i * 0.36, l = 16 + 30 * q; if (q > 0) { const [sx, sy] = [px - 16 + i * 3, py - 22 + i * 24], bend = 8 * Math.sin(t * 6 + i); gloam(c, [[sx, sy - 4], [sx + Math.cos(a) * l * 0.6, sy + Math.sin(a) * l * 0.6 - 5 + bend * 0.4], [sx + Math.cos(a) * l * 1.5, sy + Math.sin(a) * l * 1.5 + bend], [sx + Math.cos(a) * l * 0.6, sy + Math.sin(a) * l * 0.6 + 5 + bend * 0.4], [sx, sy + 4]], 7 * q, held(t, 12) + i); } }
  }
  c.restore();
  if (hit > 0 && hit < 0.07 && !calm) veil(c, '#fffdf0', 0.7);
};

// ---------- it gets late ----------

/** He sets it down between them. Then the shadows start to move. */
const setDown: Shot = (c, t, foe, me, from) => {
  const u = t - from, land0 = 0.4, hit = u - land0, late = ease((u - 1.25) / 0.95), Y = 334, S = 1.95, X = 262, BX = X + 62 * S * 0.9, fx = 604 + 16 * ease((u - 1.2) / 0.8);
  const d = play(u, [0, T.guard], [0.9, T.guard], [1.25, T.floor], [2.2, T.floor]), his = u < land0 ? V.swing : play(u, [land0, V.set], [0.95, V.set], [1.5, V.lean]), standing = hit >= 0;
  c.save(); look(c, 400 + 12 * late, 200, 1.02 + 0.05 * ease(u / 2.2)); if (hit > 0) jolt(c, t, clamp(1 - hit / 0.32), 13);
  pic(c, YARD); pic(c, YARD_DUSK, late);
  const turn = 2.75 + 5.02 * clamp((u - 0.95) / 1.2) ** 1.5, long = lerp(0.42, 2.7, clamp((u - 0.95) / 1.25)), dark = mix(mix(DAY.stone[1], DAY.stone[2], 0.35), DUSK.stone[2], late);
  lying(c, fx, Y, turn, long, (q) => man(q, d, 0, 0, S, -1, cutout(foe, dark)));
  if (standing) lying(c, BX, Y, turn, long, (q) => box(q, 0, 0, S, { flat: dark }));
  lying(c, X, Y, turn, long, (q) => man(q, his, 0, 0, S, 1, cutout(me, dark)));
  them(c, d, fx, Y, S, -1, foe, u > 1.15 ? { eye: [0.95, -0.7], look: [0.02, 0.16], mouth: [0, 0.53, 0.24, 0.16, 0] } : MAD, t);
  if (standing) box(c, BX, Y, S);
  const o: Him = { time: t, wind: [-0.5 * clamp(1 - hit), 0], face: { eye: [0.3, 0.6], pitch: u > 1.1 ? -4 : 6 } };
  if (standing) vesper(c, me, his, X, Y, S, 1, { ...o, back: 'none' }); else vesper(c, me, his, X, Y, S, 1, { ...o, hand: 'casket', ang: 118 - 40 * ease(u / 0.3) });
  if (standing && hit < 0.9) { dust(c, BX, Y + 4, 84, clamp(hit / 0.9), 3, ['#fff3d2', '#e6cfa4', '#d9b98a'], 18); const q = clamp(hit / 0.45); c.globalAlpha = 1 - q; wave(c, BX, Y + 2, 20 + 330 * out(q), 6 * (1 - q) + 0.5, '#fffdf0', 0.24); c.globalAlpha = 1; }
  c.restore();
};
/** The whole afternoon goes over his face. */
const face: Shot = (c, t, _f, me, from) => {
  const u = t - from, late = ease((u - 0.2) / 1.1), dusk = ease((u - 1.1) / 0.7);
  view(c, NOON_SOFT, 540 + 10 * u, 1.8, 236); c.globalAlpha = late; view(c, EVENING_SOFT, 540 + 10 * u, 1.8, 236); c.globalAlpha = 1;
  const M = mimic<Dread>({ ...DREAD, yaw: 20, pitch: 8, eye: [0.08, 0.1], mouth: [0, 0.52, 0.26, 0, 0] }, u, [0, {}], [0.95, {}], [1.25, { eye: [0.3, 0.6], pitch: 3 }], [1.6, { eye: [0.42, 0.95], pitch: 0 }]);
  c.save(); look(c, 400, 195, 1 + 0.05 * u);
  const [x, y, r] = [400, 196, 128], near = { color: GREEN, shade: MOSS, light: '#a9dcbc', line: '#120a1c' };
  piece(c, tube([[x - 2.5 * r, y + 2.4 * r, 0.8 * r], [x - 1.2 * r, y + 1.74 * r, 0.7 * r], [x + 0.8 * r, y + 1.7 * r, 0.7 * r], [x + 2.2 * r, y + 2.4 * r, 0.8 * r]], 8), near, [3, -9], 6);
  piece(c, tube([[x - r * 0.1, y + r * 0.6, r * 0.6], [x - r * 0.14, y + r * 1.9, r * 0.9]], 6), { ...near, light: near.color }, [3, -6], 6);
  dread(c, me, x, y, r, M, held(t, 5));
  c.restore();
  tint(c, u < 0.7 ? mix('#ffffff', '#ffd77c', clamp(u / 0.7)) : u < 1.3 ? mix('#ffd77c', '#ff8a4a', (u - 0.7) / 0.6) : mix('#ff8a4a', '#a8405a', (u - 1.3) / 0.7));
  // The shadow of the edge of the hood comes down to his eyes, and they stay light.
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(18,8,26,0.85)'); g.addColorStop(clamp(0.1 + 0.42 * dusk), `rgba(18,8,26,${0.75 * dusk})`); g.addColorStop(clamp(0.24 + 0.5 * dusk), 'rgba(18,8,26,0)'); fill(c, g);
  if (dusk > 0.4) for (const ex of [-0.12, 0.62]) glow(c, AFTERGLOW, x + ex * r, y + 4, 46, 0.55 * (dusk - 0.4));
  const sun = 1 - clamp(u / 1.5); if (sun > 0) glare(c, W + 40, 40 + 260 * (1 - sun), 200, 900, 7, `rgba(255,236,170,${0.16 * sun})`, 9, Math.PI, 0.7);
};
/** Whatever light there is goes in where that comes out. */
const lid: Shot = (c, t, _f, _m, from) => {
  const u = t - from, take = ease(u / 0.42), pull = ease((u - 0.72) / 0.9), late = ease((u - 0.5) / 0.9), S = 7.4, X = 400, foot = 592, top = foot - (TOP + 6) * S * 0.9;
  view(c, EVENING_SOFT, 620, 1.9, 226); c.globalAlpha = late; view(c, ECLIPSE_SOFT, 620, 1.9, 226); c.globalAlpha = 1;
  c.save(); look(c, 400, 195, 1 + 0.06 * ease(u / 1.8)); if (u > 0.7 && u < 1) jolt(c, t, 1 - (u - 0.7) / 0.3, 5);
  const grip = top - 26 - pull * 250, near = { color: mix(GREEN, '#0b1512', late * 0.45), shade: mix(MOSS, '#0b1512', late * 0.5), light: mix('#ffd77c', IVORY, late), line: '#120a1c' };
  if (late > 0) glow(c, AFTERGLOW, X, top, 190 * late, 0.6);
  half(c, X, top + 10, u < 0.72 ? grip : grip + (hash(held(t, 20)) - 0.5) * 3, S * 0.74, held(t, 12));
  box(c, X, foot, S * 0.9, { full: false, open: clamp((u - 0.62) / 0.2) });
  // It runs along the stones and out of the sky, and it doesn't come back.
  if (u > 0.68) for (let i = 0; i < 26; i++) {
    const q = ((u - 0.68) / 0.6 + hash(i)) % 1, a = hash(i + 40) * TAU, far = 520, k = 1 - q, at = (m: number): number[] => { const d = far * Math.max(0, m), b = a + 0.9 * (m - 0.2); return [X + Math.cos(b) * d, top + 130 + Math.sin(b) * d * 0.72, 7 * Math.max(0, m) ** 0.7 * (0.5 + hash(i + 9))]; };
    c.globalAlpha = 0.8 * Math.sin(q * Math.PI) * clamp((u - 0.68) * 5); c.fillStyle = i % 3 ? HOT : IVORY; c.fill(tube([at(k + 0.16), at(k + 0.08), at(k), at(k - 0.05)], 4));
  }
  c.globalAlpha = 1;
  const come = 1 - take, [gx, gy] = [X + 2 + 90 * come, grip - 4 - 130 * come];
  piece(c, tube([[W + 60, gy - 170, 66], [W - 150, gy - 84, 50], [gx + 26, gy - 8, 34]], 7), near, [-2, -5], 6);
  hand(c, gx + 8, gy - 2, Math.PI - 0.32, S * 5.6, u < 0.36 ? claw(0.1) : fist(), near, [0.6, -3.4], 5);
  c.restore();
  veil(c, PITCH, 0.35 * ease((u - 1.2) / 0.6));
};
/** Twelve. */
const twelve: Shot = (c, t, foe, me, from) => {
  const u = t - from, up = ease(u / 0.5), shut = ease((u - 0.55) / 0.55), k = ease(u / 2.2), Y = ROAD + 1, S = 1.12, X = 600, his = play(u, [0, V.drawn], [0.5, V.twelve]), d = play(u, [0, T.uneasy], [0.5, T.sky]);
  c.save(); look(c, 612, 168 - 4 * k, 1.16 + 0.07 * k);
  land(c, EVENING); land(c, ECLIPSE, 0.55 + 0.45 * shut);
  const [sx, sy, r] = [X - 1, 38, 30 + 3 * shut];
  glow(c, GOLD, sx, sy, 150, 0.7 * (1 - 0.6 * shut)); glow(c, AFTERGLOW, sx, sy, 120 + 30 * shut, 0.7);
  blackSun(c, sx, sy, r, t, shut);
  // Twelve strokes in the sky: this is a clock now, and everybody stands on it.
  for (let i = 0; i < 12; i++) { const on = clamp((u - 0.9 - i * 0.04) / 0.16), a = (i / 12) * TAU - Math.PI / 2, [ca, sa] = [Math.cos(a), Math.sin(a)], far = 214, w = i % 3 ? 2.2 : 4, l = (i % 3 ? 15 : 27) * on, y = 200; if (i && on && y + sa * far < ROAD - 2) { c.globalAlpha = 0.8 * on; c.fillStyle = i % 3 ? HOT : IVORY; poly(c, [X + ca * far - sa * w, y + sa * far + ca * w], [X + ca * far + sa * w, y + sa * far - ca * w], [X + ca * (far - l), y + sa * (far - l)]); } } c.globalAlpha = 1;
  const o: Him = { hand: 'evenfall', ang: lerp(78, 90, up), both: up > 0.6, time: t, wind: [-0.4 - 0.2 * shut, -0.12 * shut], rim: IVORY, dusk: 0.35 + 0.5 * shut, face: { eye: [0.4, 0.9] } }, [px, py] = point(his, o, X - 1, Y, S, 1);
  if (shut > 0) { const w = 5 * shut; gloam(c, [[px - w, py + 8], [px - w * 0.7, lerp(py, sy + r * 0.7, shut)], [px + w * 0.7, lerp(py, sy + r * 0.7, shut)], [px + w, py + 8]], 7 * shut, held(t, 10), undefined, 5); }
  them(c, d, 744, Y, S, -1, foe, { eye: [0.95, -0.8], pitch: -14, mouth: [0, 0.52, 0.24, 0.2, 0] }, t); tintAround(c, 744, Y, shut);
  vesper(c, me, his, X - 1, Y, S, 1, o);
  for (let i = 0; i < 14; i++) { const q = (t * 0.22 + hash(i)) % 1, a = hash(i + 8) * TAU, w = 1.6 + 2 * hash(i + 3); c.globalAlpha = Math.sin(q * Math.PI) * shut; c.fillStyle = i % 2 ? PITCH : IVORY; poly(c, [X + Math.cos(a) * 170 - w, Y - 40 - 170 * q], [X + Math.cos(a) * 170, Y - 46 - 170 * q - w], [X + Math.cos(a) * 170 + w, Y - 40 - 170 * q], [X + Math.cos(a) * 170, Y - 36 - 170 * q + w]); } c.globalAlpha = 1;
  c.restore();
  veil(c, '#fff3cf', !calm && u < 0.12 ? 0.8 * (1 - u / 0.12) : 0);
};
/** Whoever stands in it gets dark with it. */
const tintAround = (c: Ctx, x: number, y: number, k: number) => { if (k > 0) glow(c, SHADE, x, y - 46, 74, 0.6 * k); };

// ---------- evening ----------

/** They understand. One stroke of the bell. */
const stroke: Shot = (c, t, foe, _m, from) => {
  const u = t - from, late = ease(u / 0.5), ring = u - 0.3, M = mimic<Partial<Dread>>({ yaw: 24, pitch: 6, roll: -4, eye: [0.62, -0.2], look: [0, -0.06], mouth: [0, 0.52, 0.3, 0.08, 0], teeth: 0.4 }, u, [0, {}], [0.28, {}], [0.42, { eye: [1, -0.8], roll: 2, mouth: [0, 0.54, 0.28, 0.26, 0] }], [0.7, { eye: [1.08, -0.9], look: [0.05, 0] }]);
  const d = N([-3 - 3 * ease(ring / 0.2), 76], [0, 46], -0.1, 0.2, [16, 60, -1], open(0.3), [22, 56, -1], open(0.3));
  view(c, ECLIPSE_SOFT, 700 - 10 * u, 1.9, 236); veil(c, PITCH, 0.3 + 0.3 * late);
  c.save(); look(c, 400, 195, 1 + 0.08 * u); if (ring > 0) jolt(c, t, clamp(1 - ring / 0.3), 6); them(c, d, 390, 1096, 10.2, -1, foe, M, t, { legs: false, wounds: 0.3 }); c.restore();
  tint(c, mix('#ffc27a', '#5d4a4c', late));
  if (ring > 0) for (let i = 0; i < 4; i++) { const q = (ring - i * 0.08) / 0.5; if (q > 0 && q < 1) { c.globalAlpha = 1 - q; wave(c, 400, 195, 90 + 560 * out(q), 9 * (1 - q) + 1, i % 2 ? HOT : IVORY); } } c.globalAlpha = 1;
};
/** Nothing moves any more. There is only a little light left at the edge of the sea. */
const still0: Shot = (c, t, foe, me, from) => {
  const u = t - from, Y = 318, S = 1.7, X = 268;
  fill(c, PITCH); c.save(); look(c, 400, 195, 1 + 0.02 * u);
  c.fillStyle = ramp(c, 0, -10, 0, Y, '#2c1c0d', '#7d4d17', HOT, IVORY); c.fillRect(-20, -20, W + 40, Y + 20); glow(c, GOLD, X + 4, 44, 250, 0.8); c.fillStyle = PITCH; c.fillRect(-20, Y, W + 40, 200);
  blackSun(c, X + 4, 40, 36, t); const o: Him = { flat: PITCH, hand: 'evenfall', ang: 90 + 24 * ease(u / 0.6), both: true, time: t, wind: [-0.35, 0] };
  man(c, T.sky, 604, Y + 1, S, -1, cutout(foe, PITCH)); vesper(c, me, play(u, [0, V.twelve], [0.6, V.coiled]), X, Y + 1, S, 1, o); c.restore();
};
const INKS: Ink[] = [{ bg: PITCH, blot: HOT, rays: IVORY, me: PITCH, foe: PITCH }, { bg: IVORY, blot: '#ffffff', rays: HOT, me: PITCH, foe: PITCH }];
/** From twelve to six. The hand of a clock does that every day; nobody ever stood under it. */
const fall: Shot = (c, t, foe, me, from) => {
  const u = t - from, S = 1.75, Y = 330, X = 236, fx = track(u, [0, 566], [0.14, 566], [0.5, 640], [1.6, 706])[0], o: Him = { hand: 'evenfall', ang: -38, both: true, time: t, wind: [-1, -0.25], amp: 9 };
  strobe(c, u, [330, 210], INKS, (ink) => {
    if (ink) { man(c, T.sky, 566, Y, S, -1, cutout(foe, ink.foe)); vesper(c, me, V.struck, X, Y, S, 1, { ...o, flat: ink.me }); return; }
    const v = u - 2 / 15, k = out(v / 0.2), seed = held(t, 12), grow = 1 + 0.16 * ease(v / 1.4), cx = X + 30, cy = Y - 96;
    const d = play(v, [0, T.shield], [0.16, T.shield], [0.4, T.arched], [1.4, T.arched]), far = 262 * grow;
    c.save(); look(c, 400 + 26 * v, 195, 1.04 - 0.06 * ease(v / 1.4));
    them(c, d, fx, Y - 26 * ease((v - 0.2) / 0.6), S, -1, foe, { eye: [1, -0.8], mouth: [0, 0.52, 0.4, 0.5, 0] }, t, { rot: 0.2 * ease((v - 0.2) / 0.8) });
    // What gets past its edge, and then it itself.
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI * k + 0.1 * hash(seed + i), l = 120 + 260 * hash(seed + i * 3); c.save(); c.translate(cx + Math.cos(a) * far, cy + Math.sin(a) * far); c.rotate(a + 1.1); c.fillStyle = i % 2 ? HOT : IVORY; c.globalAlpha = 0.85; poly(c, [0, -5], [l, 0], [0, 5]); c.restore(); }
    gloam(c, dial(cx, cy, far, -Math.PI / 2 - 0.5, Math.PI / 2 - 0.22, 196 * grow, k), 44, seed, undefined, 15);
    c.save(); c.globalAlpha = 0.9; for (const [m, w] of [[0.93, 3], [0.8, 2], [0.66, 1.4]] as const) { c.strokeStyle = m > 0.9 ? IVORY : HOT; c.lineWidth = w; c.beginPath(); c.arc(cx, cy, far * m, -1.2, -1.2 + 2.35 * k); c.stroke(); } c.restore();
    flakes(c, cx + far * 0.72, cy + 80, 34, 9, 0.3, 2.2, 430, 13, clamp(v / 1.3));
    vesper(c, me, play(v, [0, V.struck], [0.5, V.struck], [1.1, V.after]), X, Y, S, 1, { ...o, ang: -38 - 5 * ease(v), dusk: 0.6, rim: IVORY, face: { eye: [0.5, 1] } });
    c.restore();
    veil(c, PITCH, ease((v - 1.05) / 0.36));
  }, () => { pic(c, YARD_DARK); veil(c, PITCH, 0.62); glow(c, GOLD, 640, 236, 420, 0.42); }, 4);
};
/** The day comes apart along that line. */
const split: Shot = (c, t, foe, _m, from) => {
  const u = t - from, a = 1.12, [x, y] = [430, 195], slide = 30 * out((u - 0.2) / 0.16) + 10 * u, q = clamp((u - 0.42) / 0.56), [ca, sa] = [Math.cos(a), Math.sin(a)];
  if (q > 0) { pic(c, YARD_DARK); shards(c, q, x, y); if (u < 0.6) cut(c, x, y, a, 26, 1 - (u - 0.42) / 0.18, [HOT, IVORY, '#ffffff']); return; }
  const draw = (q0: Ctx) => { q0.fillStyle = IVORY; q0.fillRect(-W, -H, W * 3, H * 3); glare(q0, x, y, 70, 900, 5, HOT, 15); man(q0, T.arched, x, y + 122, 2.7, -1, cutout(foe, PITCH), { rot: 0.24 }); };
  if (u < 0.1) { fill(c, PITCH); cut(c, x, y, a, 9 + 60 * u, 1, [HOT, IVORY, '#ffffff']); return; }
  fill(c, PITCH);
  for (const s of [-1, 1]) { c.save(); c.beginPath(); const [nx, ny] = [-sa * s, ca * s], g = u > 0.2 ? 5 : 1.5; for (const [l, d] of [[-900, g], [900, g], [900, 900], [-900, 900]]) c.lineTo(x + ca * l + nx * d, y + sa * l + ny * d); c.closePath(); c.clip(); c.translate(ca * slide * s, sa * slide * s); draw(c); c.restore(); }
};
/** A real night, with stars. They had almost forgotten. */
const night: Shot = (c, t, foe, me, from) => {
  const u = t - from, Y = ROAD + 1, S = 1.3, X = 578, BX = X + 25 * S, down = ease((u - 0.35) / 0.65), shutAt = 1.22, his = play(u, [0, V.putBack], [0.35, V.putBack], [1, V.shut], [shutAt - 0.1, V.shut], [shutAt, V.lean], [2, V.lean]), k = ease(u / 2);
  const D = [...his]; D[6] = 25; D[7] = u < shutAt - 0.1 ? lerp(112, TOP + 13, down) : track(u, [shutAt - 0.1, TOP + 13], [shutAt, TOP + 11], [1.75, TOP + 14])[0];
  c.save(); look(c, 660 + 8 * k, 196, 1.42 + 0.05 * k); land(c, NIGHT);
  for (let i = 0; i < 26; i++) { const tw = 0.5 + 0.5 * Math.sin(t * (1 + 2 * hash(i)) + i * 2); c.globalAlpha = 0.35 + 0.65 * tw; c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(420 + 480 * hash(i + 5), 64 + 120 * hash(i + 25), 0.5 + 0.9 * hash(i + 45), 0, TAU); c.fill(); } c.globalAlpha = 1;
  const f = { eye: [0.12, -0.7], mouth: [0, 0.54, 0.2, 0.06, 0] } as Partial<Dread>; them(c, T.back, 752, Y, S, 1, foe, f, 0, { wounds: 0.5 }); c.globalAlpha = 0.5; tintAround(c, 752, Y + 40, 1); c.globalAlpha = 1;
  const top = Y - TOP * S * 0.98, p = place(frame(D).p1, X, Y, S, 1); if (u < shutAt) half(c, BX, top, p[1], S, held(t, 10));
  box(c, BX, Y, S, { full: u >= shutAt, open: u < shutAt ? 1 : 0 });
  vesper(c, me, D, X, Y, S, 1, { time: t, back: 'none', wind: [-0.28, 0.02], rim: '#cfeee0', dusk: 0.3, face: { eye: [0.16, 0], pitch: 6 } });
  if (u > shutAt) { const q = (u - shutAt) / 0.7; if (q < 1) { c.globalAlpha = 0.9 * (1 - q); wave(c, BX, top, 6 + 70 * out(q), 1.6, IVORY); c.globalAlpha = 1; } }
  c.restore();
  veil(c, PITCH, 1 - ease(u / 0.35) > 0 && u < 0.1 ? 0.2 : 0);
};
/** And because he shut it, there is all that light again, from everywhere it was, at once. */
const dawn: Shot = (c, t, foe, me, from) => {
  const u = t - from, Y = ROAD + 1, S = 1.3, X = 590, go = clamp((u - 0.62) / 0.5), edge = lerp(300, 1150, go * go * (1.5 - 0.5 * go)), hit = edge > 716, since = hit ? u - 1.02 : 0, k = ease(u / 1.4);
  const d = hit ? play(since, [0, T.shield], [0.08, T.blown], [0.4, T.blown]) : play(u, [0, T.down], [0.2, T.down], [0.55, T.up], [0.8, T.up], [0.95, T.shield]), fx = 742 + (hit ? 90 * clamp(since / 0.38) ** 1.4 : 0);
  c.save(); look(c, 668, 194, 1.47 + 0.05 * k); if (hit) jolt(c, t, 1, 7); land(c, NIGHT);
  if (go > 0) { c.save(); c.beginPath(); c.moveTo(-50, -50); c.lineTo(edge + 46, -50); for (let i = 0; i <= 12; i++) c.lineTo(edge + 46 - i * 8 + 26 * (hash(i + held(t, 15) * 3) - 0.5), -20 + i * 36); c.lineTo(-50, 440); c.closePath(); c.clip(); land(c, NOON); c.restore();
    for (const [w, color, a] of [[150, '#ffd77c', 0.35], [70, '#fff3cf', 0.6], [22, '#ffffff', 1]] as const) { c.globalAlpha = a; c.fillStyle = color; c.beginPath(); c.moveTo(edge + 46 - w, -50); for (let i = 0; i <= 12; i++) c.lineTo(edge + 52 - i * 8 + 26 * (hash(i + held(t, 15) * 3) - 0.5), -20 + i * 36); c.lineTo(edge - 60 - w, 440); c.closePath(); c.fill(); } c.globalAlpha = 1;
    for (let i = 0; i < 16; i++) { const y = 40 + 260 * hash(i + held(t, 15)), l = 90 + 200 * hash(i + 50); c.globalAlpha = 0.8; c.fillStyle = i % 3 ? '#ffffff' : '#ffe79c'; poly(c, [edge - l, y], [edge + 30, y - 2.4], [edge + 60, y], [edge + 30, y + 2.4]); } c.globalAlpha = 1; }
  const lit = edge > X - 20;
  them(c, d, fx, Y - (hit ? 12 * clamp(since / 0.3) : 0), S, -1, foe, hit ? { eye: [0.1, -1], mouth: [0, 0.52, 0.44, 0.5, 0] } : { eye: [0.7, -0.4], mouth: [0, 0.52, 0.24, 0.12, 0] }, t, { rot: hit ? 0.5 * clamp(since / 0.38) : 0, wounds: 0.5 });
  vesper(c, me, play(u, [0, V.rest], [0.5, V.rest], [0.72, V.braced]), X, Y, S, 1, { time: t, wind: lit ? [1.1, -0.1] : [-0.2, 0], rim: lit ? '#fffdf0' : '#cfeee0', dusk: lit ? 0 : 0.3, face: { eye: [0.14, 0.3], pitch: 12 } });
  c.restore();
  veil(c, '#fffdf0', hit ? 0.75 * clamp((since - 0.2) / 0.16) : 0);
};
/** Out of his evening, and out of his way. */
const gone: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = out(u / 0.9), x = lerp(330, 548, k), y = lerp(330, 252, k), s = lerp(1.8, 3.1, k);
  view(c, NOON_SOFT, 640 + 60 * k, 1.5, 224); veil(c, '#fffbe2', 0.35 * (1 - k) + 0.2);
  c.save(); jolt(c, t, clamp(1 - u / 0.5), 8);
  glow(c, GOLD, 130, 190, 380, 0.7); glow(c, AFTERGLOW, 130, 190, 240, 1); glare(c, 130, 190, 90, 1100, 3 + held(t, 10) % 3, 'rgba(255,255,255,0.75)', 15, 0, 0.8);
  vesper(c, me, V.rest, 150, 300, 1.15, 1, { time: t, wind: [1, -0.1], flat: '#2b5a49' });
  for (let i = 0; i < 18; i++) { const q = (u * 2.4 + hash(i)) % 1, py = 30 + 330 * hash(i + 12), l = 120 + 200 * hash(i + 31); c.globalAlpha = 0.85 * Math.sin(q * Math.PI); c.fillStyle = i % 3 ? '#ffffff' : '#ffe08a'; poly(c, [-60 + 900 * q - l, py], [-60 + 900 * q, py - 3], [-30 + 900 * q, py], [-60 + 900 * q, py + 3]); } c.globalAlpha = 1;
  them(c, play(u, [0, T.blown], [0.35, T.arched], [1.1, T.tossed]), x, y + 45 * s, s, -1, foe, { eye: [0.12, -1], mouth: [0, 0.52, 0.44, 0.52, 0], teeth: 0.2 }, t, { rot: 0.5 + 0.5 * k, wounds: 0.6 });
  flakes(c, x - 60, y, 16, 5, 0.1, 1.6, 340, 9, clamp(u / 1));
  c.restore();
  veil(c, '#ffffff', !calm && u < 0.14 ? 1 - u / 0.14 : 0);
};

/** The same light goes on over the fight and takes the last picture with it. */
const leave: Scene['leave'] = (ctx, w, h, age, last) => {
  if (age < 0) return;
  const k = clamp((age - 2) / 26), x = lerp(-0.15, 1.35, ease(k)) * w, lean = h * 0.22;
  if (k >= 1) return;
  const at = (dx: number, y: number): Pt => [x + dx + lean * (0.5 - y / h), y], strip = (from: number, to: number) => { ctx.beginPath(); ctx.moveTo(...at(from, 0)); ctx.lineTo(...at(to, 0)); ctx.lineTo(...at(to, h)); ctx.lineTo(...at(from, h)); ctx.closePath(); };
  ctx.save(); strip(0, w * 2.5); ctx.clip(); ctx.drawImage(last, 0, 0); ctx.restore();
  for (const [from, to, color, a] of [[-0.34, 0, '#ffd77c', 0.2], [-0.2, 0.01, '#fff3cf', 0.4], [-0.08, 0.02, '#ffffff', 0.8]] as const) { ctx.globalAlpha = a * clamp((1 - k) * 3); ctx.fillStyle = color; strip(from * w, to * w); ctx.fill(); }
  ctx.globalAlpha = 1;
};

export const EVENFALL: Scene = {
  shots: [[2.2, noon], [3.6, clock], [5.4, knock], [7.6, setDown], [9.6, face], [11.4, lid], [13.6, twelve], [14.3, stroke], [15, still0], [16.6, fall], [17.6, split], [19.5, night], [20.9, dawn], [22, gone]],
  parts: [NOON, NOON_SOFT, EVENING, EVENING_SOFT, ECLIPSE, ECLIPSE_SOFT, NIGHT, NIGHT_SOFT, YARD, YARD_DUSK, YARD_DARK],
  ahead: [4.3, 6.5, 8.5, 10.6, 12.8, 14.1, 14.8, 15.1, 15.5, 16.9, 17.3, 18, 20.5],
  leave,
};
