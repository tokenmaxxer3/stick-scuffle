// Colossus: somebody hits him, and he does not move. Then he lets go of what holds things down, and puts all of it back at once. In the end the mountain gets up.
import { ROSTER } from '../../sim/characters';
import { arm, knuckles } from '../bust';
import { actor, bleed, blot, BLOOD_INK, bones, clamp, closeUp, ease, fill, FLOAT, H, held, jolt, K, lerp, LIMP, net, out, paintOf, ramp, rays, SLAM, SMASHED, spark, spray, steady, still, streaks, strobe, track, W, wave, wire, type Ink, type Scene, type Shot, type Who } from '../cinema';
import { field, glow, texture } from '../downpour';
import type { Pt } from '../kj';
import { idleAt, strolling } from '../life';
import { hewn, stoneFist, stoneHand, stoneLimb, BUILDS } from '../looks';
import { canvas, hash, once, poly, TAU, type Ctx } from '../paint';
import { head, type Paint } from '../portrait';
import { KNEEL as KNEELING, ON_BACK, type Pose } from '../poses';
import { GRAVITY } from '../powers';
import { bank, boom, boulder, BOULDERS, CANYON, CRUSH, DUST, MOON, VIOLET, WHITE } from '../sets';
import { burst, bust, CRAWL, G, joint, PUFFS, look, on, shade, smoke, stamp } from './stage';

const [DEEP, MID, PALE] = GRAVITY;
const PIT = '#0d0718';
const HEAVY: Ink = { bg: PIT, blot: MID, rays: PALE, me: '#ffffff', foe: '#ffffff' }, CHALK: Ink = { bg: '#f6efff', blot: PIT, rays: PIT, me: '#f6efff', foe: '#f6efff' }, CLAY: Ink = { bg: '#c98f5c', blot: '#ffffff', rays: PIT, me: PIT, foe: PIT };
const body = ROSTER.find((r) => r.id === 'brick')!.body;

// ---------- the place ----------

/** Rock with light on it from above. */
const STONE = once(() => {
  const w = 512, big = field(w, w, 5, 1), fine = field(w, w, 13, 1, true), at = (x: number, y: number) => { const i = ((y + w) % w) * w + ((x + w) % w); return big[i] * 0.7 + fine[i] * 0.55; };
  return texture(w, w, (x, y) => { const k = clamp(0.42 + (at(x, y) - at(x - 3, y - 5)) * 5 + (big[y * w + x] - 0.5) * 1.1), cr = clamp((0.1 - fine[y * w + x]) * 12); return [lerp(38, 206, k) * (1 - cr * 0.7), lerp(26, 156, k) * (1 - cr * 0.7), lerp(44, 128, k) * (1 - cr * 0.6), 255]; });
});
/** The floor of the canyon, all plates and gaps. */
const gorge = (tint: [string, GlobalCompositeOperation][]) => still((c) => {
  c.drawImage(CANYON(), 0, 60, 1280, 560, 0, -70, W, 350);
  c.fillStyle = ramp(c, 0, 236, 0, H, '#8f5c48', '#5e3a3c', '#241326'); c.fillRect(0, 236, W, H);
  c.save(); c.beginPath(); c.rect(0, 236, W, H); c.clip();
  c.globalAlpha = 0.5; c.globalCompositeOperation = 'overlay'; for (let i = 0; i < 4; i++) c.drawImage(STONE(), 0, i * 60, 512, 128, 0, 236 + 154 * (i / 4) ** 1.5, W, 154 * (((i + 1) / 4) ** 1.5 - (i / 4) ** 1.5) + 1);
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  for (let j = 0; j < 9; j++) { // cracks run together toward the horizon
    const y0 = 238 + 150 * (j / 9) ** 1.5, y1 = 238 + 150 * ((j + 1) / 9) ** 1.5, n = 22 - j * 1.6, jag = (i: number, q: number) => (hash(i * 7 + q * 31) - 0.5) * (30 + j * 10);
    for (const [dy, col, w] of [[1.4, 'rgba(255,206,160,0.3)', 0.8 + j * 0.12], [0, 'rgba(20,8,24,0.8)', 0.7 + j * 0.26]] as const) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * W; c[i ? 'lineTo' : 'moveTo'](x, y1 + dy + (hash(i + j * 9) - 0.5) * (4 + j)); }
      for (let i = 0; i < n; i++) if (hash(i + j * 5) > 0.3) { const x = 400 + ((i / (n - 1)) * W - 400) * (1 + j * 0.05); c.moveTo(x + jag(i, j) * 0.3, y0 + dy); c.lineTo(x + jag(i, j + 1) * 0.3, (y0 + y1) / 2 + dy); c.lineTo(x + jag(i, j + 1) * 0.4, y1 + dy); }
      c.stroke();
    }
  }
  for (let i = 0; i < 46; i++) { const k = hash(i + 40) ** 1.2, x = hash(i + 60) * W, y = 244 + k * 140, r = 1.5 + k * 9; c.fillStyle = '#1d0f1e'; poly(c, [x - r, y], [x - r * 0.4, y - r * 0.9], [x + r * 0.5, y - r * 0.6], [x + r, y]); c.fillStyle = 'rgba(255,214,176,0.5)'; poly(c, [x - r * 0.4, y - r * 0.9], [x + r * 0.5, y - r * 0.6], [x + r * 0.1, y - r * 0.4]); }
  c.restore();
  const g = c.createRadialGradient(400, 220, 180, 400, 210, 520); g.addColorStop(0, 'rgba(10,4,16,0)'); g.addColorStop(1, 'rgba(10,4,16,0.75)'); fill(c, g);
  for (const [color, how] of tint) { c.globalCompositeOperation = how; fill(c, color); }
  c.globalCompositeOperation = 'source-over';
});
const DAY = gorge([]), HUSH = gorge([['#8a5cff', 'multiply'], ['rgba(40,10,90,0.35)', 'source-over']]);
const back = (c: Ctx, img: () => HTMLCanvasElement) => c.drawImage(img(), -W * 0.12, -H * 0.12, W * 1.24, H * 1.24);
const rubble = (c: Ctx, n: number, seed: number, at: (i: number) => [number, number, number, number]) => { for (let i = 0; i < n; i++) { const [x, y, r, turn] = at(i); if (r > 0.5) boulder(c, seed + i, x, y, r, turn); } };
/** The weight itself: everything between here and the sky, coming down. */
function weight(c: Ctx, t: number, x: number, y: number, wide: number, a: number) {
  c.save(); c.globalAlpha = a;
  const g = c.createLinearGradient(x - wide, 0, x + wide, 0); g.addColorStop(0, 'rgba(120,50,240,0)'); g.addColorStop(0.2, 'rgba(120,50,240,0.45)'); g.addColorStop(0.5, 'rgba(210,170,255,0.5)'); g.addColorStop(0.8, 'rgba(120,50,240,0.45)'); g.addColorStop(1, 'rgba(120,50,240,0)');
  c.fillStyle = g; c.fillRect(x - wide, -80, wide * 2, y + 80);
  for (let i = 0; i < 26; i++) { const q = (hash(i) + t * (1.6 + hash(i + 3))) % 1, px = x + (hash(i + 9) - 0.5) * wide * 1.7, l = 60 + 110 * hash(i + 5), py = -100 + q * (y + 100); c.fillStyle = i % 3 ? 'rgba(243,226,255,0.6)' : 'rgba(180,107,255,0.9)'; poly(c, [px - 1.6, py - l], [px + 1.6, py - l], [px + 0.6, Math.min(y, py)], [px - 0.6, Math.min(y, py)]); }
  c.restore();
}
/** A bowl pressed into the ground at (x, y): the rim breaks up, plate by plate. */
function bowl(c: Ctx, x: number, y: number, r: number, k: number) {
  const g = c.createRadialGradient(x, y + 4, 4, x, y + 4, r); g.addColorStop(0, '#0c0514'); g.addColorStop(0.7, '#2a1530'); g.addColorStop(1, '#120819');
  c.save(); c.translate(x, y); c.scale(1, 0.2); c.fillStyle = 'rgba(12,5,20,0.95)'; c.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, d = r * (0.92 + 0.12 * hash(i * 3)); c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.fill(); c.restore();
  c.save(); c.translate(0, y * 0.8); c.scale(1, 0.2); c.fillStyle = g; c.beginPath(); c.arc(x, y + 14, r * 0.9, 0, TAU); c.fill(); c.restore();
  wire(c, net(x, y, [r * 0.5, r * 0.96, r * 1.5, r * 2.1], 11, 3, 0.2), [['rgba(16,6,24,0.9)', 3.4], [`rgba(180,107,255,${0.9 * k})`, 1.4]]);
  for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + 0.2, d = r * 1.02, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.2, h = r * (0.1 + 0.14 * hash(i + 4)) * k * (Math.sin(a) > 0 ? 0.7 : 1), w = r * 0.17; c.fillStyle = '#3a2230'; poly(c, [px - w, py + 2], [px - w * 0.6 + Math.cos(a) * h, py - h], [px + w * 0.6 + Math.cos(a) * h, py - h * 0.8], [px + w, py + 2]); c.fillStyle = 'rgba(255,206,168,0.55)'; poly(c, [px - w * 0.6 + Math.cos(a) * h, py - h], [px + w * 0.6 + Math.cos(a) * h, py - h * 0.8], [px + w * 0.4, py - h * 0.6], [px - w * 0.5, py - h * 0.74]); }
}

// ---------- the two of them ----------

const stone = (me: Who): Paint => paintOf(me);
const facing = (c: Ctx, x: number, paint: () => void) => { c.save(); c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0); paint(); c.restore(); };
const FIGHT: Pose = [22, -40, 112, 58, 88, -34, 26, 40, 30], HAND_OUT: Pose = [2, -14, 24, 92, 4, -14, 8, 18, 10], HAND_UP: Pose = [-4, -20, 30, 128, 14, -14, 8, 18, 10];

// ---------- shots ----------

const JABS = [0.06, 0.36, 0.68];
/** Three punches, as hard as they can. */
const wall: Shot = (c, t, foe, me) => {
  const caught = clamp((t - 0.7) / 0.06), grip = clamp((t - 0.72) / 0.2), lit = clamp((t - 1.0) / 0.12), z = 1.02 + 0.05 * t + 0.1 * lit, since = Math.min(...JABS.filter((j) => t >= j).map((j) => t - j), 1);
  c.save(); look(c, 440, 190, 1.5); back(c, DAY); fill(c, 'rgba(30,12,30,0.35)'); c.restore();
  if (since < 0.16) jolt(c, t, 0.55 * (1 - since / 0.16), 9);
  look(c, 430, 196, z, -0.02);
  glow(c, VIOLET, 560, 210, 330, 0.3 + 0.6 * lit);
  facing(c, 566, () => bust(c, me, 566, 176, 1.5, lit ? 'angry' : 'calm', 0.05 - 0.05 * lit, stone(me), 1, 1.12));
  const p = paintOf(foe), n = t < 0.32 ? 0 : t < 0.62 ? 1 : 2, u = t - JABS[n], reach = n === 2 ? out((u + 0.09) / 0.09) : u < 0 ? out((u + 0.09) / 0.09) : 1 - ease((u - 0.1) / 0.14), hx = lerp(120, [452, 446, 440][n], reach) - 10 * grip, hy = lerp(330, [226, 252, 262][n], reach);
  if (t > 0.6 || n < 2) {
    if (u > -0.07 && u < 0.02) streaks(c, 12, n * 9, [hx - 330, hy - 40, 260, 80], 130, 7, 'rgba(255,255,255,0.7)');
    arm(c, p, [-90, 470], [120, 380 - 20 * n], [hx - 50, hy + 12], 118, 1); knuckles(c, p, hx, hy, 58, -0.1);
  }
  if (u >= 0 && u < 0.26 && n < 2) { // it is their hand that breaks
    const k = u / 0.26; wave(c, hx + 54, hy, 90 * out(k), 7 * (1 - k), '#ffffff', 1.4); spray(c, hx + 40, hy, Math.PI, 0.9, 210, 18, n * 40 + 3, k, '#c3142a', 6); spray(c, hx + 50, hy, Math.PI * 0.9, 1.4, 150, 14, n * 40 + 9, k, '#cdc1ab', 8);
    if (u < 0.07) { c.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + n, r = 60 + 40 * hash(i + n); poly(c, [hx + 52 + Math.cos(a) * r, hy + Math.sin(a) * r], [hx + 52 + Math.cos(a + 0.2) * 18, hy + Math.sin(a + 0.2) * 18], [hx + 52 + Math.cos(a - 0.2) * 18, hy + Math.sin(a - 0.2) * 18]); } }
  }
  if (caught) { // and that is enough
    stoneLimb(c, stone(me), [700, 480], [lerp(660, hx + 118, caught), lerp(430, hy + 50, caught)], 150, 100, 3, 9);
    stoneHand(c, stone(me), lerp(640, hx + 52, caught), lerp(400, hy + 14, caught), 86, Math.PI + 0.24, 0.24 + 0.5 * grip, -1);
    if (grip > 0.3) { const k = clamp((t - 0.78) / 0.4); spray(c, hx, hy + 10, 2.6, 0.9, 230, 20, 77, k, '#c3142a', 7); glow(c, VIOLET, hx + 10, hy, 150 * grip, 0.7 * lit); if (t < 0.9) wave(c, hx, hy, 130 * out((t - 0.78) / 0.12), 5, PALE, 0.8); }
  }
};
/** One hand, turned over. */
const palm: Shot = (c, t, _f, me, from) => {
  if (t - from > 0.62) colossus(me); // painted while nobody misses a picture
  const u = t - from, turn = ease(u / 0.34), push = clamp((u - 0.44) / 0.08), x = 400, y = 196 + 62 * out(push) - 12 * ease((u - 0.3) / 0.14) * (1 - push), after = clamp((u - 0.5) / 0.3);
  fill(c, ramp(c, 0, 0, 0, H, '#0a0416', '#2a1250', '#4a1f66'));
  if (push) jolt(c, t, 1 - after, 13);
  glow(c, VIOLET, x, y, 320, 0.9);
  for (let i = 0; i < 5; i++) { const q = (u * 1.3 + i / 5) % 1; c.globalAlpha = Math.sin(q * Math.PI) * 0.8; wave(c, x, push ? y + 60 + 200 * q : y, push ? 120 + 330 * q : 430 * (1 - q) + 50, 2 + 6 * q, i % 2 ? MID : PALE, push ? 0.22 : 0.62, push ? 0 : 0.2); }
  c.globalAlpha = 1;
  rubble(c, 26, 0, (i) => { const a = i * 1.9 + u * 1.3, d = (330 - 90 * turn) * (0.5 + hash(i)), fall = push ? ((u - 0.44) * (900 + 700 * hash(i + 3))) : 0; return [x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 0.7 + fall, 8 + hash(i + 4) ** 2 * 32, a * 1.4]; });
  if (push) streaks(c, 50, 4, [0, -60, W, H + 100], 150, 5, 'rgba(243,226,255,0.55)', Math.PI / 2);
  const ang = lerp(-Math.PI / 2, 0.1, turn), k = stone(me);
  stoneLimb(c, k, [x - 420, y + 150 - 70 * turn], [x - 96 * Math.cos(ang * 0.6), y + 60 - 52 * turn], 190, 128, 4, 5);
  stoneHand(c, k, x, y, 118, ang, 0.16 - 0.3 * turn, 1);
  if (u < 0.05) fill(c, 'rgba(243,226,255,0.5)');
};
const WORD = 'KNEEL.'.split('').map((ch, i) => once(() => { // cut from the same rock he is
  const layer = (paint: (c: Ctx) => void) => { const [cv, c] = canvas(420, 460); c.scale(3, 3); c.translate(70, 78); c.rotate((hash(i + 4) - 0.5) * 0.14); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'miter'; c.miterLimit = 2.6; c.font = '900 96px Impact, "Arial Black", "Segoe UI Black", sans-serif'; paint(c); return cv; };
  const face = layer((c) => {
    c.fillStyle = '#d9cdb8'; c.fillText(ch, 0, 0); c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = 0.5; c.drawImage(STONE(), i * 60, 0, 300, 320, -70, -78, 140, 153); c.globalAlpha = 1;
    const g = c.createLinearGradient(0, -46, 0, 46); g.addColorStop(0, 'rgba(255,244,222,0.85)'); g.addColorStop(0.5, 'rgba(255,240,214,0.1)'); g.addColorStop(1, 'rgba(40,12,80,0.75)'); c.fillStyle = g; c.fillRect(-70, -78, 140, 153);
    wire(c, net((hash(i) - 0.5) * 30, (hash(i + 3) - 0.5) * 40, [14, 34, 60], 5, i + 2).filter((_, j) => hash(i * 9 + j) > 0.4), [['#12071c', 2.6], [MID, 1.1]]);
  });
  return layer((c) => {
    c.strokeStyle = '#0b0514'; for (let q = 9; q >= 0; q -= 3) { c.lineWidth = 8; c.strokeText(ch, q * 0.8, q); }
    c.fillStyle = '#3a2c40'; for (let q = 8; q > 0; q--) c.fillText(ch, q * 0.8, q);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(face, 0, 0);
  });
}));
/** And the ground gives way under somebody. */
const kneel: Shot = (c, t, foe, me, from) => {
  const u = t - from, x = 292, s = 2.5, press = [0.2, 0.56, 0.98].map((at) => clamp((u - at) / 0.14)), depth = press.reduce((a, b) => a + out(b), 0), last = Math.min(...[0.2, 0.56, 0.98].filter((a) => u >= a).map((a) => u - a), 1);
  const pose = depth < 1 ? KNEELING : depth < 2 ? ([48, 60, 20, 84, 20, -20, 112, 74, 100] as Pose) : CRAWL;
  const set = (ink?: Ink | null) => {
    if (!ink) { bowl(c, x, G + 6, 62 + 34 * depth, clamp(depth)); shade(c, 610, 60); }
    actor(c, me, 610, on(2.7) + 1, 2.7, HAND_OUT, -1, 0, ink?.me);
    if (!ink) weight(c, t, x, G + 10, 78 + 30 * depth, 0.9);
    actor(c, foe, x + (u > 0.2 ? (hash(held(t, 15)) - 0.5) * 2.4 : 0), on(s) + 3 + 7 * depth, s, u < 0.02 ? FIGHT : pose, 1, 0, ink?.foe);
    if (!ink) {
      glow(c, VIOLET, 610 - 78, on(2.7) - 34, 80, 0.9);
      if (last < 0.4) { const k = last / 0.4; wave(c, x, G + 8, 340 * out(k), 9 * (1 - k), PALE, 0.16); burst(c, x, G + 10, 130, k, 7, 9, 'dust', '#4a2c34'); rubble(c, 14, 2, (i) => { const side = hash(i) - 0.5, d = out(k); return [x + side * (120 + 380 * d), G - 90 * Math.sin(Math.PI * k) * hash(i + 4), 3 + 9 * hash(i + 6) * (1 - k * 0.4), k * 7 + i]; }); }
    }
  };
  look(c, lerp(400, 372, ease(u / 1.5)), lerp(200, 214, ease(u / 1.5)), 1.08 + 0.1 * ease(u / 1.5));
  strobe(c, u, [x, 250], [HEAVY, CHALK, CLAY], (ink) => set(ink), () => { back(c, HUSH); if (last < 0.3) jolt(c, t, 0.8 * (1 - last / 0.3), 12); }, 4);
  for (let i = 0; i < 6; i++) { const k = clamp((u - 0.62 - i * 0.07) / 0.09); if (!k) continue; const lx = 190 + i * 54 - (i === 5 ? 14 : 0), ly = 104 - 190 * (1 - k ** 2); c.drawImage(WORD[i](), lx - 56, ly - 62, 112, 124); if (k === 1 && u - 0.71 - i * 0.07 < 0.12) { c.globalAlpha = 0.7; burst(c, lx, ly + 44, 30, (u - 0.71 - i * 0.07) / 0.12, i, 5); c.globalAlpha = 1; } }
};
/** He is in no hurry. */
const steps: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 8.6, far = u * 47, floor = 344, x = 1120 - far * s * 0.98, beats = [0.42, 1.06, 1.7], last = Math.min(...beats.filter((b) => u >= b).map((b) => u - b), 1);
  c.save(); look(c, 400, 250, 1.9); back(c, HUSH); c.restore();
  if (last < 0.26) jolt(c, t, 0.9 * (1 - last / 0.26), 12);
  c.fillStyle = ramp(c, 0, floor - 26, 0, H, '#5a3a48', '#1a0c1e'); c.fillRect(-40, floor - 26, W + 80, 120);
  wire(c, net(150, floor, [40, 120, 230, 380, 620], 13, 5, 0.12), [['#12071a', 4], ['rgba(180,107,255,0.8)', 1.5]]);
  weight(c, t, 150, floor, 190, 0.75);
  glow(c, VIOLET, x - 90, 150, 420, 0.4);
  for (const b of beats) { const k = clamp((u - b) / 0.5); if (k > 0 && k < 1) { const px = 1120 - b * 47 * s * 0.98 - 118; wave(c, px, floor, 360 * out(k), 12 * (1 - k), PALE, 0.1); burst(c, px, floor, 150, k, Math.round(b * 10), 10, 'dust', '#4a2c34'); } }
  c.fillStyle = 'rgba(8,3,14,0.6)'; c.beginPath(); c.ellipse(x - 40, floor + 4, 190, 14, 0, 0, TAU); c.fill();
  actor(c, me, x, floor - 30 * s, s, strolling('brick', far), -1);
  // Somebody's face against the stone.
  const shiver = (hash(held(t, 15)) - 0.5) * 3;
  c.fillStyle = '#6a0a16'; c.beginPath(); c.ellipse(176, floor + 6, 92 * clamp(u + 0.3), 9, 0, 0, TAU); c.fill();
  closeUp(c, foe, 150 + shiver, floor - 62 + (last < 0.1 ? -5 : 0), 66, 'hurt', 1.12);
  rubble(c, 12, 5, (i) => { const hop = Math.max(0, Math.sin(clamp(last / 0.3) * Math.PI)); return [40 + i * 66 + 20 * hash(i), floor + 14 + 26 * hash(i + 2) - hop * (20 + 50 * hash(i + 8)), 4 + 9 * hash(i + 4), i + last * 5]; });
  fill(c, ramp(c, 0, 0, 0, H, 'rgba(8,3,16,0.55)', 'rgba(8,3,16,0)', 'rgba(8,3,16,0.35)'));
};
/** Now the other way. */
const lift: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = ease(u / 0.8), s = 2.5;
  look(c, 400, 196 - 60 * k, 1.06, 0.03 * k);
  back(c, HUSH);
  bowl(c, 292, G + 6, 164, 1);
  shade(c, 470, 60); glow(c, VIOLET, 292, G - 60, 300, 0.8);
  for (let i = 0; i < 5; i++) { const q = (u * 1.4 + i / 5) % 1; c.globalAlpha = Math.sin(q * Math.PI) * 0.8; wave(c, 292, G - q * 330, 130 + 40 * q, 3, PALE, 0.18); }
  c.globalAlpha = 1;
  rubble(c, 34, 3, (i) => { const v = 0.3 + hash(i) * 0.9, w = clamp(u * 1.6 - hash(i + 7) * 0.4); return [292 + (hash(i + 9) - 0.5) * 460, G + 6 - w * w * v * 380, 4 + hash(i + 3) ** 2 * 26, u * (hash(i) - 0.5) * 8 + i]; });
  actor(c, me, 470, on(2.7) + 1, 2.7, u < 0.16 ? HAND_OUT : HAND_UP, -1);
  glow(c, VIOLET, 470 - 60, on(2.7) - 74, 90, 1);
  actor(c, foe, 292 + 6 * Math.sin(t * 9), G - 40 - 190 * k * k, s, u < 0.2 ? CRAWL : FLOAT, 1, -0.4 - k * 2.1);
};
const BLOWS: [at: number, from: number, r: number, rot: number, pose: Pose][] = [[0.14, 0.3, 58, 0.4, LIMP], [0.4, 3.5, 66, -0.7, FLOAT], [0.62, 1.8, 60, 0.9, SMASHED], [0.82, 5.2, 72, -1.6, LIMP], [0.98, 2.7, 64, 1.2, FLOAT], [1.12, 0, 70, -0.3, SMASHED], [1.24, 4.2, 78, 2.2, LIMP], [1.34, 1.1, 84, 0.2, SMASHED]];
/** Everything loose falls toward them, one piece at a time. */
const barrage: Shot = (c, t, foe, _me, from) => {
  const u = t - from, n = BLOWS.filter((b) => u >= b[0]).length - 1, hit = BLOWS[Math.max(0, n)], since = n < 0 ? 1 : u - hit[0], next = BLOWS[n + 1], away = n < 0 ? 0 : Math.sin(clamp(since / 0.24) * Math.PI) * 26, x = 400 - Math.cos(hit[1]) * away, y = 198 - Math.sin(hit[1]) * away;
  if (u > 1.42) { const ink = steady([HEAVY, CHALK])[held(u - 1.42, 15) % 2]; fill(c, ink.bg); rays(c, 400, 200, ink.rays!, 1); blot(c, 400, 200, 190, 130, 230, 5, ink.blot); bones(c, foe, 400, 204, 3.6, SMASHED, 1, 0.2, ink.foe); return; }
  c.save(); look(c, 400 + 30 * Math.sin(u), 90, 1.34 + 0.1 * u, 0.12 * Math.sin(u * 1.3)); back(c, HUSH); c.restore();
  if (since < 0.2) jolt(c, t, 1 - since / 0.2, 13);
  const z = 1 + 0.14 * clamp(u / 1.4); look(c, 400, 195, z, -0.05 + 0.1 * clamp(u));
  glow(c, VIOLET, 400, 200, 330, 0.7);
  const ring = (front: boolean) => rubble(c, 26, 2, (i) => { const a = i * 0.55 + u * (1.4 + hash(i) * 1.2) + i, d = 210 + 190 * hash(i + 3), yy = Math.sin(a) * d * 0.34; return [400 + Math.cos(a) * d, 200 + yy - 24 * Math.cos(a), (yy > 0) === front ? 7 + 20 * hash(i + 5) ** 1.6 * (1 + yy / 200) : 0, a * 2]; });
  ring(false);
  if (next) { const q = clamp((u - next[0] + 0.13) / 0.13), d = 620 * (1 - q ** 1.5) + 30, [px, py] = [400 + Math.cos(next[1]) * d, 198 + Math.sin(next[1]) * d]; if (q > 0) { c.save(); c.globalAlpha = 0.8; c.fillStyle = ramp(c, px, py, px + Math.cos(next[1]) * 260, py + Math.sin(next[1]) * 260, MID, 'rgba(106,43,217,0)'); const [nx, ny] = [-Math.sin(next[1]) * next[2] * 0.8, Math.cos(next[1]) * next[2] * 0.8]; poly(c, [px + nx, py + ny], [px - nx, py - ny], [px + Math.cos(next[1]) * 300, py + Math.sin(next[1]) * 300]); c.restore(); boulder(c, n + 4, px, py, next[2], u * 5); } }
  actor(c, foe, x, y, 3, n < 0 ? FLOAT : hit[4], n % 2 ? -1 : 1, n < 0 ? -2.4 : hit[3] + since * 1.4);
  if (n >= 0 && since < 0.36) {
    const k = since / 0.36, [dx, dy] = [Math.cos(hit[1]), Math.sin(hit[1])], hx = x + dx * 34, hy = y + dy * 34;
    if (since < 0.067) { c.fillStyle = '#ffffff'; for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + n, r = 90 + 90 * hash(i + n * 3); poly(c, [hx + Math.cos(a) * r, hy + Math.sin(a) * r], [hx + Math.cos(a + 0.16) * 26, hy + Math.sin(a + 0.16) * 26], [hx + Math.cos(a - 0.16) * 26, hy + Math.sin(a - 0.16) * 26]); } }
    rubble(c, 11, n * 3, (i) => { const a = hit[1] + (hash(i + n) - 0.5) * 3.4, d = 40 + 330 * out(k) * (0.4 + hash(i + 2)); return [hx + Math.cos(a) * d, hy + Math.sin(a) * d + 90 * k * k, hit[2] * (0.16 + 0.32 * hash(i + 5)) * (1 - k * 0.5), k * 8 + i]; });
    bleed(c, x, y, hit[1] + Math.PI, k, n + 3, 0.8); wave(c, hx, hy, 190 * out(k), 9 * (1 - k), PALE, 0.9);
  }
  ring(true);
};
const STRATA = once(() => {
  const [cv, c] = canvas(620, 700);
  c.beginPath(); c.moveTo(0, 0); for (let i = 0; i <= 22; i++) c.lineTo(566 + 50 * hash(i + 3) - (i % 5 === 2 ? 26 : 0), (i / 22) * 700); c.lineTo(0, 700); c.closePath(); c.save(); c.clip();
  c.drawImage(STONE(), 0, 0, 620, 700);
  for (let i = 0; i < 9; i++) { c.fillStyle = ['rgba(60,20,70,0.5)', 'rgba(190,96,40,0.34)', 'rgba(20,8,40,0.55)', 'rgba(230,170,90,0.24)'][i % 4]; c.beginPath(); c.moveTo(0, i * 80); for (let x = 0; x <= 620; x += 31) c.lineTo(x, i * 80 + (hash(i * 30 + x / 31) - 0.5) * 22); for (let x = 620; x >= 0; x -= 31) c.lineTo(x, i * 80 + 80 + (hash((i + 1) * 30 + x / 31) - 0.5) * 22); c.fill(); }
  const g = c.createLinearGradient(300, 0, 620, 0); g.addColorStop(0, 'rgba(8,3,16,0.72)'); g.addColorStop(0.75, 'rgba(8,3,16,0)'); g.addColorStop(1, 'rgba(255,220,180,0.4)'); c.fillStyle = g; c.fillRect(0, 0, 620, 700);
  c.restore(); c.strokeStyle = '#0a0412'; c.lineWidth = 7; c.stroke();
  return cv;
});
/** Two walls of the canyon, and somebody between them. */
const cliffs: Shot = (c, t, foe, _me, from) => {
  const u = t - from, near = clamp(u / 0.42), gap = 380 * (1 - near ** 2.6) + 4;
  const walls = (flat?: string) => { for (const s of [-1, 1]) { c.save(); c.translate(400 + s * gap, 0); c.scale(-s, 1); if (flat) { c.fillStyle = flat; c.beginPath(); c.moveTo(-620, -60); for (let i = 0; i <= 12; i++) c.lineTo(-6 - 26 * hash(i * 3 + s), -60 + i * 44); c.lineTo(-620, 470); c.fill(); } else c.drawImage(STRATA(), -590, -60, 590, 520); c.restore(); } };
  if (near < 1) {
    jolt(c, t, 0.4 * near, 9);
    fill(c, ramp(c, 0, 0, 0, H, '#160830', '#5a2c8a', '#c98a7a')); bank(c, DUST, -100, 230, 520, 190, 0.8);
    glow(c, VIOLET, 400, 190, 260, 1);
    streaks(c, 34, 6, [200, -40, 400, H + 80], 130, 5, 'rgba(243,226,255,0.6)', Math.PI / 2);
    actor(c, foe, 400, 196, 2.3, LIMP, 1, 0.2 + u);
    walls();
    rubble(c, 20, 8, (i) => { const s = i % 2 ? 1 : -1; return [400 + s * (gap + 20 + 60 * hash(i)), ((hash(i + 3) * H + u * 600) % 440) - 20, 5 + 16 * hash(i + 5), i + u * 6]; });
    return;
  }
  strobe(c, u - 0.42, [400, 196], [HEAVY, CHALK, BLOOD_INK], (ink) => {
    if (ink) { bones(c, foe, 400, 200, 3.4, [4, -10, 6, 8, 6, -4, 6, 6, 4], 1, 0.06, ink.foe); walls(ink === CHALK ? PIT : ink === HEAVY ? MID : '#5a0812'); return; }
    walls();
    const k = clamp((u - 0.62) / 0.5);
    const seam: Pt[] = Array.from({ length: 14 }, (_, i) => [400 + (hash(i + 3) - 0.5) * 24, -20 + i * 34]);
    wire(c, [seam], [['#0a0412', 13], ['#6a0a18', 7], ['#c3142a', 3]]); wire(c, net(400, 196, [60, 150, 270], 9, 13), [['#0a0412', 5], [MID, 2.4], ['#ffffff', 0.8]]);
    bleed(c, 400, 150, -Math.PI / 2, k, 5, 1.1); bleed(c, 400, 230, Math.PI / 2 - 0.2, k, 8, 0.8); boom(c, CRUSH, 400, 196, 290, 0.1 + k * 0.85, 1); spark(c, 400, 196, 1 - k * 1.3, '180,110,255', 24);
    for (const m of [1, 1.6]) wave(c, 400, 196, 420 * out(k) * m, 12 * (1 - k), PALE, 1.1);
    rubble(c, 24, 8, (i) => { const a = -Math.PI * hash(i), d = 60 + 420 * out(k) * hash(i + 4); return [400 + Math.cos(a) * d, 190 + Math.sin(a) * d * 0.8 + 260 * k * k, 6 + 18 * hash(i + 6), k * 6 + i]; });
  }, () => fill(c, '#160830'), 7);
};
const NIGHT = still((c) => {
  fill(c, ramp(c, 0, 0, 0, H, '#04020c', '#140a30', '#341a52'));
  for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + hash(i) * 0.7})`; const r = 0.6 + 1.6 * hash(i + 50) ** 5; c.fillRect(hash(i + 2) * W, hash(i + 6) * 300, r, r); }
});
/** What the canyon is made of remembers whose it is. */
const gather: Shot = (c, t, _foe, me, from) => {
  const u = t - from, k = clamp(u / 1.25), s = 2.6, x = 400, y = on(s) + 22; [MID, PIT, '#c3142a'].forEach((ink, i) => { if (held(u, 5) === i) frontIn(ink); });
  c.drawImage(NIGHT(), 0, 0, W, H); bank(c, DUST, -200, 200, 900, 220, 0.35);
  look(c, 400, 214, 1 + 0.16 * k); if (u > 0.3) jolt(c, t, 0.25 + 0.4 * k, 8);
  glow(c, VIOLET, x, y - 10, 130 + 330 * k, 0.55 + 0.45 * k);
  c.fillStyle = '#0c0616'; c.beginPath(); c.moveTo(-60, H + 60); for (let q = -60; q <= 860; q += 20) c.lineTo(q, G + 22 + 26 * ((q - 400) / 400) ** 2 + hash(q) * 6); c.lineTo(860, H + 60); c.fill();
  for (let i = 0; i < 7; i++) { const q = (u * 1.7 + i / 7) % 1; c.globalAlpha = Math.sin(q * Math.PI) * 0.8; wave(c, x, y, 520 * (1 - q) + 30, 2 + 5 * q, i % 2 ? MID : PALE, 0.7, 0.3 * Math.sin(i)); } c.globalAlpha = 1;
  const flying = (front: boolean) => { for (let i = 0; i < 64; i++) { // from everywhere, onto him
    if ((i % 2 === 0) !== front) continue;
    const go = clamp((u - hash(i) * 0.95) / 0.34) ** 2, a = hash(i + 20) * TAU, sit = [Math.cos(a) * (16 + 86 * k * hash(i + 4)), Math.sin(a) * (30 + 104 * k * hash(i + 6))], d = 560 * (1 - go), r = (7 + 26 * hash(i + 8) ** 1.5) * (0.5 + 0.7 * k);
    boulder(c, i, x + sit[0] + Math.cos(a) * d, y - 10 - 60 * k + sit[1] + Math.sin(a) * d * 0.7, r, (1 - go) * 6 + i);
    if (go > 0.2 && go < 1) { c.strokeStyle = 'rgba(180,107,255,0.5)'; c.lineWidth = r * 0.4; c.beginPath(); c.moveTo(x + sit[0] + Math.cos(a) * d, y - 10 + sit[1] + Math.sin(a) * d * 0.7); c.lineTo(x + sit[0] + Math.cos(a) * (d + 90), y - 10 + sit[1] + Math.sin(a) * (d + 90) * 0.7); c.stroke(); }
  } };
  flying(false);
  actor(c, me, x, y - 34 * k, s * (1 + 0.24 * k), [-14 - 6 * k, -64, -24, 70, 26, -20, 14, 22, 14], 1);
  flying(true);
  if (k > 0.8) fill(c, `rgba(243,226,255,${(k - 0.8) * 4.4})`);
};
/** The mountain, once: 760 x 800, his head around (376, 290). */
const colossus = (me: Who) => stamp(`colossus ${me.char} ${me.color}`, 760, 800, 1.9, (c) => {
  const k = stone(me); c.translate(40, 54);
  BUILDS.brick(c, k, false); head(c, me.char, 336, 236, 106, k, '', 'angry', 0.04, false, 1); BUILDS.brick(c, k, true);
  c.setTransform(1.9, 0, 0, 1.9, 0, 0); c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = 0.34; for (const x of [0, 512]) for (const y of [0, 512]) c.drawImage(STONE(), x, y);
  c.globalAlpha = 1; const g = c.createLinearGradient(0, 120, 0, 800); g.addColorStop(0, 'rgba(20,6,50,0)'); g.addColorStop(0.5, 'rgba(20,6,50,0.3)'); g.addColorStop(1, 'rgba(12,4,34,0.95)'); c.fillStyle = g; c.fillRect(0, 0, 760, 800);
});
const EYES: Pt[] = [[376 + 0.62 * 106, 288], [376 - 0.02 * 106, 285]];
/** Two lights in the dark that turn out to be eyes. */
const wake: Shot = (c, t, _f, me, from) => {
  const u = t - from, k = clamp((u - 0.16) / 0.08), z = 3.3 + 0.35 * u, cx = 416, cy = 284;
  fill(c, '#05020a');
  if (k) jolt(c, t, 0.7 * (1 - clamp((u - 0.16) / 0.5)), 10);
  c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-cx, -cy); c.drawImage(colossus(me), 0, 0, 760, 800);
  c.fillStyle = `rgba(5,2,12,${0.9 - 0.5 * k})`; c.fillRect(0, 0, 760, 800);
  if (k) for (const [x, y] of EYES) { glow(c, VIOLET, x, y, 74, 1); glow(c, WHITE, x, y, 26, 0.9); }
  c.restore();
  if (k) for (const [x, y] of EYES) spark(c, W / 2 + (x - cx) * z, H / 2 + (y - cy) * z, 1 - clamp((u - 0.16) / 0.5) * 0.75, '180,110,255', 26);
  rubble(c, 16, 2, (i) => [hash(i) * W, ((u * (380 + hash(i) * 500) + hash(i + 3) * 400) % 470) - 40, 6 + hash(i + 6) * 20, u * 4 + i]);
};
const moonrise = (c: Ctx, z: number, y = 0) => { c.save(); look(c, 400, 195 + y, z); c.drawImage(NIGHT(), -40, -20, W + 80, H + 40); glow(c, VIOLET, 400, 170, 420, 0.7); c.drawImage(MOON(), 210, -20, 380, 380); c.restore(); };
const ridge = (c: Ctx, y: number, seed: number, color: string, rough: number) => { c.fillStyle = color; c.beginPath(); c.moveTo(-40, H + 60); for (let x = -40; x <= 840; x += 12) c.lineTo(x, y - rough * (0.5 * Math.sin(x * 0.011 + seed) + 0.5 * Math.sin(x * 0.031 + seed * 2)) - hash(x + seed) * 7); c.lineTo(840, H + 60); c.fill(); };
/** It stands up. */
const rise: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = ease(u / 1.2), y = lerp(330, -146, k), z = 1.02 + 0.05 * u;
  moonrise(c, z, -20 * k);
  jolt(c, t, 0.5 * (1 - k * 0.5), 8);
  glow(c, VIOLET, 400, y + 230, 460, 0.8);
  c.save(); c.translate(400, y); c.scale(0.8, 0.8); c.drawImage(colossus(me), -380, 0, 760, 800); for (const [ex, ey] of EYES) { glow(c, VIOLET, ex - 380, ey, 70, 1); glow(c, WHITE, ex - 380, ey, 20, 0.9); } c.restore();
  rubble(c, 34, 6, (i) => { const f = (u * (0.5 + hash(i)) + hash(i + 9)) % 1; return [400 + (hash(i + 2) - 0.5) * 560, y + 180 + 420 * f * f, 5 + 20 * hash(i + 4) ** 2, f * 6 + i]; }); // it was lying down for a long time
  bank(c, DUST, -160, 236 + 24 * k, 640, 150, 0.75); bank(c, DUST, 330, 250 + 26 * k, 640, 140, 0.75);
  ridge(c, 338, 2, '#1c0e2c', 26); ridge(c, 368, 5, '#0a0414', 18);
  const fy = 96 + 10 * Math.sin(t * 5); glow(c, VIOLET, 176, fy, 74, 0.9); actor(c, foe, 176, fy, 0.92, LIMP, 1, 0.8 + u);
};
/** From below, there is only this. */
const FRONT = once(() => {
  const [cv, c] = canvas(1000, 860), k: Paint = { color: '#7d7268', shade: '#1e1826', light: '#cfc3ae', rim: MID }; c.translate(500, 430);
  const B = (seed: number, ...p: Pt[]) => hewn(c, k, p, seed, 9);
  B(3, [-430, -250], [-300, -390], [280, -400], [430, -260], [450, 40], [330, 330], [-300, 340], [-450, 60]);
  for (let i = 0; i < 4; i++) { const x = -330 + i * 220, up = [18, -26, -20, 30][i]; B(10 + i, [x - 104, -210 + up], [x - 66, -320 + up], [x + 62, -326 + up], [x + 106, -214 + up], [x + 100, -40 + up], [x + 52, 4 + up], [x - 54, 6 + up], [x - 104, -36 + up]); B(20 + i, [x - 98, 6 + up], [x + 96, 2 + up], [x + 104, 90 + up], [x + 70, 176 + up], [x - 66, 180 + up], [x - 102, 96 + up]); }
  B(33, [-390, 150], [-250, 96], [90, 110], [236, 176], [230, 268], [80, 330], [-260, 330], [-400, 262]); B(37, [90, 116], [236, 178], [228, 262], [120, 300], [40, 220]);
  c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.3; for (const x of [-500, 12]) for (const y of [-430, 82]) c.drawImage(STONE(), x, y); c.globalAlpha = 1;
  const g = c.createRadialGradient(0, -60, 60, 0, 0, 560); g.addColorStop(0, 'rgba(255,240,220,0.22)'); g.addColorStop(0.5, 'rgba(30,8,60,0.08)'); g.addColorStop(1, 'rgba(10,3,30,0.85)'); c.fillStyle = g; c.fillRect(-500, -430, 1000, 860); c.globalCompositeOperation = 'source-over';
  c.save(); c.globalCompositeOperation = 'source-atop'; const cracks: Pt[][] = [[[-430, -90], [-330, -30], [-222, -34], [-214, 60], [-120, 96]], [[-6, -330], [2, -190], [-8, -20], [4, 90], [-40, 150]], [[430, -120], [330, -24], [218, -30], [226, 80]], [[-222, -34], [-6, -14], [218, -30]]]; wire(c, cracks, [['rgba(140,60,255,0.4)', 34], ['#14081f', 17], [MID, 8], ['#ffffff', 2.8]]); c.restore();
  return cv;
});
const FRONT_FLAT = new Map<string, HTMLCanvasElement>();
const frontIn = (color: string) => { let cv = FRONT_FLAT.get(color); if (!cv) { const [w, c] = canvas(1000, 860); c.drawImage(FRONT(), 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, 1000, 860); FRONT_FLAT.set(color, (cv = w)); } return cv; };
/** The moon goes out behind it. */
const eclipse: Shot = (c, t, foe, _me, from) => {
  const u = t - from, k = clamp(u / 1.05), s = 0.2 + 1.25 * k ** 3.2, cy = 150 + 48 * k;
  moonrise(c, 1.1 + 0.1 * k);
  jolt(c, t, 0.2 + k * 0.8, 12);
  for (const side of [-1, 1]) { c.save(); c.translate(400 + side * (90 + 240 * k), 130); c.scale(side, 1); bank(c, DUST, -40, -60, 420, 150, 0.6); c.restore(); } // the clouds make way
  if (k > 0.35) { c.globalAlpha = clamp((k - 0.35) * 2); for (let i = 0; i < 5; i++) { const q = (u * 2.4 + i / 5) % 1; wave(c, 400, cy, (300 + 260 * q) * s * 1.2, 10 * (1 - q), i % 2 ? PALE : MID, 0.86); } c.globalAlpha = 1; rays(c, 400, cy, 'rgba(180,107,255,0.65)', held(t, 7), 680); }
  c.save(); c.translate(400, cy); c.rotate((1 - k) * -0.16); glow(c, VIOLET, 0, 0, 620 * s, 1); c.drawImage(FRONT(), -500 * s, -430 * s, 1000 * s, 860 * s); c.restore();
  rubble(c, 20, 1, (i) => { const a = i * 2.1, d = (120 + 540 * k * k) * (0.6 + hash(i)); return [400 + Math.cos(a) * d, 180 + Math.sin(a) * d * 0.7, (6 + hash(i + 4) * 20) * (0.5 + k), u * 3 + i]; });
  actor(c, foe, 400, 312 + k * 12, 1.5 + k * 0.8, LIMP, -1, 1.3, '#07030f');
  streaks(c, 30, held(t, 7), [0, -40, W, H + 80], 190, 6, `rgba(243,226,255,${0.5 * k})`, Math.PI / 2);
};
const crush: Shot = (c, t, foe, _me, from) => {
  const n = Math.min(4, held(t - from, 12)), ink = steady([HEAVY, BLOOD_INK, CLAY, CHALK, { bg: '#ffffff', blot: '#ffffff', me: PIT, foe: PIT }])[n], s = 1.0 + n * 0.09;
  fill(c, ink.bg);
  if (n < 4) { rays(c, 400, 250, ink.rays ?? PIT, n, 720 - n * 20); blot(c, 400, 300, 330 + n * 20, 70, 200, n * 11, ink.blot); }
  const face = n === 4 ? PIT : ink.blot === '#ffffff' ? PIT : ink.blot;
  c.save(); c.translate(400, 60 + n * 16); c.drawImage(frontIn(face), -500 * s * 0.62, -430 * s * 0.62, 1000 * s * 0.62, 860 * s * 0.62); c.strokeStyle = ink.bg; c.lineWidth = 9; c.lineJoin = 'round'; c.scale(s * 0.62, s * 0.62); for (let i = 0; i < 3; i++) { const x = -220 + i * 220; c.beginPath(); c.moveTo(x, -320); c.lineTo(x + 6, -20); c.lineTo(x - 4, 170); c.stroke(); } c.beginPath(); c.moveTo(-400, 20); c.lineTo(400, 14); c.stroke(); c.restore();
  if (n < 4) bones(c, foe, 400, 330, 2.5, [80, 100, 10, 130, 20, -70, 20, 80, 30], 1, 0.1, ink.foe);
};
/** From the other side of the country. */
const valley: Shot = (c, t, _foe, me, from) => {
  const u = t - from, k = clamp((u - 0.05) / 1.3), x = 440, y = 318, grow = out(k);
  moonrise(c, 1);
  jolt(c, t, clamp(1 - k * 1.3), 15);
  glow(c, VIOLET, x, y, 700 * grow, 1);
  c.globalAlpha = 1 - k; c.fillStyle = ramp(c, 0, -20, 0, y, 'rgba(180,107,255,0)', '#f3e2ff'); poly(c, [x - 40, -20], [x + 40, -20], [x + 130, y], [x - 130, y]); c.globalAlpha = 1;
  ridge(c, 300, 8, '#2a1740', 30);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) smoke(c, 'dust', x + s * (60 + i * 60) * grow, y - 6 - (110 - i * 13) * out(k * 1.3) * (0.5 + 0.5 * hash(i + s)), 70 + 30 * hash(i), (1.25 - k) * 1.2, i);
  // Bent over, one arm in the ground up to the elbow.
  { const p: Pose = [44, -70, 56, 14, 4, -34, 104, 72, 96], [hx, hy] = joint(me, p, 6, 0, 0, 4.5, -1); actor(c, me, x - hx, y + 14 - hy - 20 * (1 - out(u * 9)), 4.5, p, -1); }
  wave(c, x, y + 8, 640 * grow, 16 * (1 - k) + 1, PALE, 0.13); wave(c, x, y + 8, 430 * grow, 9 * (1 - k) + 1, MID, 0.13);
  for (let i = 0; i < 17; i++) { // the land stands up around it
    const d = (i - 8) * 54, at = clamp((k - Math.abs(d) / 1000) * 5), h = (120 - Math.abs(d) * 0.16) * out(at) * (0.6 + 0.6 * hash(i)); if (h < 3) continue;
    const lean = d * 0.14, w = 26 + 12 * hash(i + 4), b = y + 34; c.fillStyle = '#150a20'; poly(c, [x + d - w, b], [x + d + lean - 8, b - h], [x + d + lean + 12, b - h * 0.9], [x + d + w, b]); c.fillStyle = '#4a3050'; poly(c, [x + d + lean - 8, b - h], [x + d + lean + 12, b - h * 0.9], [x + d + 6, b]); c.fillStyle = 'rgba(180,107,255,0.8)'; poly(c, [x + d + lean - 8, b - h], [x + d + lean - 3, b - h * 0.94], [x + d - w + 5, b], [x + d - w, b]);
  }
  rubble(c, 40, 4, (i) => { const a = -Math.PI * hash(i), d = 560 * grow * (0.3 + hash(i + 8)); return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75 + 260 * k * k, 4 + hash(i + 2) ** 2 * 26, k * 6 + i]; });
  ridge(c, 366, 11, '#0a0414', 12);
  for (let i = 0; i < 7; i++) smoke(c, 'dust', -60 + i * 150, 330 + 20 * hash(i) - 60 * k, 60 + 190 * k, (k - 0.35) * 1.5, i + 3); // and then it reaches you
};
/** Afterwards he is as tall as he ever was. */
const settle: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 2.5, far = Math.min(u, 0.95) * 52, x = 640 - far * s, tick = 1.18;
  moonrise(c, 1.12); ridge(c, 292, 14, '#241338', 20);
  look(c, 400, 200, 1.02 + 0.05 * u); if (u < 0.3) jolt(c, t, 0.5 - u, 7);
  c.fillStyle = ramp(c, 0, 286, 0, H, '#4a2f48', '#0c0514'); c.fillRect(-40, 290, W + 80, 140);
  bowl(c, 250, 322, 190, 1);
  glow(c, VIOLET, 250, 318, 220, 0.7 * (1 - clamp(u / 1.6)));
  actor(c, foe, 250, 312, 2.2, ON_BACK, 1);
  shade(c, x, 60, 306); actor(c, me, x, 304 - 30 * s, s, u < 0.95 ? strolling('brick', far) : idleAt('brick', (u - 0.95) * 60), -1);
  glow(c, VIOLET, x - 26, 304 - 30 * s - 56, 60, 0.9);
  for (const [i, at] of [0.4, 0.98].entries()) { const k = clamp((u - at) / 0.4); if (k > 0 && k < 1) { burst(c, 640 - at * 52 * s - 20, 306, 50, k, i, 6); } }
  rubble(c, 9, 3, (i) => { const f = clamp((u - 0.1 * i) / 0.5); return [x + 30 + 26 * (hash(i) - 0.3) + 10 * i, 304 - 130 * (1 - f * f) * (0.4 + hash(i + 2)), (5 + 9 * hash(i + 5)) * (f < 1 ? 1 : 1), f * 4 + i]; }); // what he does not need any more comes off him
  const f = clamp((u - tick + 0.36) / 0.36), b = clamp((u - tick) / 0.3); boulder(c, 5, 262 + 60 * b, lerp(-60, 292, f * f) - 34 * Math.sin(b * Math.PI) + 20 * b, 11, u * 4); if (b > 0 && b < 0.6) wave(c, 262, 296, 26 * b, 3 * (1 - b), '#ffffff', 0.4); // the last one
  for (let i = 0; i < 8; i++) smoke(c, 'dust', -40 + i * 130 + 30 * u, 330 - 40 * hash(i) - 30 * u, 150, 1.1 - u * 0.9, i);
};

const COLS = 7, ROWS = 4;
/** The picture was only stone: it comes down in slabs, the lowest first. */
function crumble(ctx: Ctx, w: number, h: number, age: number, last: HTMLCanvasElement, k: number) {
  if (age < 0) return;
  const cw = w / COLS, ch = h / ROWS;
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const n = j * COLS + i, f = Math.max(0, age - 3 - (ROWS - 1 - j) * 5 - hash(n) * 7), y = (f * f * 0.55 * h) / 900, jag = (q: number) => (hash(n * 9 + q) - 0.5) * cw * 0.16;
    if (y > h) continue;
    ctx.save();
    ctx.translate((i + 0.5) * cw, (j + 0.5) * ch + y);
    ctx.rotate(f * 0.012 * (hash(n + 4) - 0.5));
    ctx.beginPath();
    for (const [q, [px, py]] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].entries()) ctx.lineTo((px * cw) / 2 + (f ? jag(q) : px), (py * ch) / 2 + (f ? jag(q + 20) : py));
    ctx.closePath();
    ctx.save(); ctx.translate(cw * 0.03, ch * 0.05); ctx.fillStyle = '#1c1026'; if (f) ctx.fill(); ctx.restore(); // how thick it is
    ctx.clip();
    ctx.drawImage(last, i * cw - cw * 0.12, j * ch - ch * 0.12, cw * 1.24, ch * 1.24, -cw * 0.62, -ch * 0.62, cw * 1.24, ch * 1.24);
    ctx.restore();
  }
  ctx.globalAlpha = clamp(1 - k * 2) * 0.6;
  ctx.fillStyle = MID; ctx.fillRect(0, 0, w, h);
}

export const BRICK: Scene = {
  shots: [[1.5, wall], [2.35, palm], [4.0, kneel], [6.0, steps], [6.85, lift], [8.42, barrage], [9.65, cliffs], [10.95, gather], [11.75, wake], [13.2, rise], [14.3, eclipse], [14.72, crush], [16.2, valley], [Infinity, settle]],
  parts: [CANYON, DUST, MOON, STONE, DAY, HUSH, NIGHT, STRATA, FRONT, ...WORD, ...BOULDERS, ...CRUSH, ...PUFFS],
  leave: crumble,
};
