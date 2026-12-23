// Colossus: he lets go of what holds things down, then he puts all of it back at once. Something under the canyon wakes up.
import { actor, bleed, BENT, BLOOD_INK, blot, clamp, dust, ease, FLOAT, fill, H, held, jolt, lerp, LIMP, net, out, paintOf, RAISED, ramp, rays, sky, SLAM, SMASHED, spark, steady, still, streaks, strobe, wave, wire, W, type Ink, type Scene, type Shot } from '../cinema';
import { canvas, field, glow, texture } from '../downpour';
import { fist, type Pt } from '../kj';
import { darken, hash, once, poly, TAU, type Ctx } from '../paint';
import { hand, limb, open } from '../portrait';
import { GRAVITY } from '../powers';
import { bank, boom, boulder, BOULDERS, CANYON, CRUSH, DUST, MOON, VIOLET, WHITE } from '../sets';

const [DEEP, MID, PALE] = GRAVITY;
const PIT = '#0d0718';
const HEAVY: Ink = { bg: PIT, blot: MID, rays: PALE, me: '#ffffff', foe: '#ffffff' }, CHALK: Ink = { bg: '#f6efff', blot: PIT, rays: PIT, me: DEEP, foe: '#f6efff' }, CLAY: Ink = { bg: '#c98f5c', blot: '#ffffff', rays: PIT, me: PIT, foe: PIT };

/** Rock with light on it from above. */
const STONE = once(() => {
  const w = 512, big = field(w, w, 5, 1), fine = field(w, w, 13, 1, true), at = (x: number, y: number) => { const i = ((y + w) % w) * w + ((x + w) % w); return big[i] * 0.7 + fine[i] * 0.55; };
  return texture(w, w, (x, y) => { const k = clamp(0.42 + (at(x, y) - at(x - 3, y - 5)) * 5 + (big[y * w + x] - 0.5) * 1.1), cr = clamp((0.1 - fine[y * w + x]) * 12); return [lerp(38, 206, k) * (1 - cr * 0.7), lerp(26, 156, k) * (1 - cr * 0.7), lerp(44, 128, k) * (1 - cr * 0.6), 255]; });
});
/** Whatever `shape` draws, hewn out of rock, with something violet burning in the cracks. */
const hewn = (w: number, h: number, shape: (c: Ctx) => void, seed: number, from: Pt, detail?: (c: Ctx) => void) => once(() => {
  const [cv, c] = canvas(w, h);
  c.save(); shape(c); c.restore();
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = 0.82;
  for (let x = 0; x < w; x += 512) for (let y = 0; y < h; y += 512) c.drawImage(STONE(), x, y);
  c.globalAlpha = 1;
  const g = c.createLinearGradient(0, 0, w * 0.3, h);
  g.addColorStop(0, 'rgba(255,226,190,0.35)'); g.addColorStop(0.45, 'rgba(20,8,30,0)'); g.addColorStop(1, 'rgba(12,4,28,0.8)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  detail?.(c);
  c.lineJoin = c.lineCap = 'round';
  const cracks = net(from[0], from[1], [w * 0.09, w * 0.2, w * 0.34, w * 0.52], 7, seed).filter((_, i) => hash(seed + i) > 0.35);
  for (const [col, lw] of [['rgba(106,43,217,0.5)', 0.022], ['#14081f', 0.012], [MID, 0.006], ['#ffffff', 0.0025]] as const) { c.strokeStyle = col; c.lineWidth = w * lw; c.beginPath(); for (const l of cracks) l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
  return cv;
});
/** A fist from the front, as big as a house: four fingers, the thumb across them. */
const PARTS: [number, number, number, number, number][] = [[110, 170, 690, 470, 150], ...[36, 0, 8, 52].map((y, i) => [92 + i * 180, 70 + y, 172, 330, 74] as [number, number, number, number, number]), ...[10, -8, 0, 26].map((y, i) => [100 + i * 178, 340 + y, 164, 150, 62] as [number, number, number, number, number]), [210, 440, 440, 150, 74]];
const KNUCKLES = hewn(900, 700, (c) => {
  c.lineJoin = 'round'; c.strokeStyle = '#0a0412'; c.lineWidth = 26;
  for (const p of PARTS) { c.beginPath(); c.roundRect(...p); c.stroke(); c.fillStyle = '#8a6a5c'; c.fill(); }
}, 5, [440, 300], (c) => {
  for (const [x, y, w, h, r] of PARTS.slice(1)) { // each finger rounded off by its own shadow, over the ones behind it
    c.save();
    c.beginPath(); c.roundRect(x, y, w, h, r); c.clip();
    c.drawImage(STONE(), x % 200, y % 160, w, h, x, y, w, h);
    const g = c.createRadialGradient(x + w * 0.4, y + h * 0.24, 10, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.72);
    g.addColorStop(0, 'rgba(255,232,200,0.45)'); g.addColorStop(0.45, 'rgba(40,16,50,0.05)'); g.addColorStop(1, 'rgba(8,2,18,0.92)');
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.restore();
    c.strokeStyle = '#0a0412'; c.lineWidth = 15; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke();
  }
});
/** The palm that comes in from the left; the other one is its mirror image. */
const PALM = hewn(700, 560, (c) => { c.translate(330, 280); limb(c, { color: '#8a6a5c', shade: '#3a2436', light: '#d8b090', rim: MID }, [-400, 30, 190], [-120, 0, 230]); open(c, { color: '#8a6a5c', shade: '#3a2436', light: '#d8b090', rim: MID }, 0, 0, 128, -0.06, -0.12); }, 11, [320, 280]);
/** The face in the mountain. */
const FACE = hewn(1280, 624, (c) => {
  c.fillStyle = '#4a3444';
  c.beginPath(); c.moveTo(0, 624); c.lineTo(0, 330);
  for (let x = 0; x <= 1280; x += 20) c.lineTo(x, 330 - 300 * Math.sin((x / 1280) * Math.PI) ** 0.8 - hash(x) * 40);
  c.lineTo(1280, 624); c.fill();
  c.fillStyle = '#0a0412';
  for (const s of [-1, 1]) poly(c, [640 + s * 60, 330], [640 + s * 300, 210], [640 + s * 290, 330], [640 + s * 120, 380]);
  poly(c, [420, 500], [520, 450], [760, 450], [860, 500], [780, 580], [500, 580]);
  c.fillStyle = '#6a5060';
  for (let i = 0; i < 6; i++) { poly(c, [500 + i * 48, 450], [540 + i * 48, 450], [522 + i * 48, 500 + hash(i) * 20]); poly(c, [510 + i * 46, 580], [552 + i * 46, 580], [532 + i * 46, 530 - hash(i + 5) * 16]); }
}, 21, [640, 420]);
const STRATA = once(() => {
  const [cv, c] = canvas(800, 1024);
  for (let y = 0; y < 1024; y += 512) for (const x of [0, 512]) c.drawImage(STONE(), x, y);
  for (let i = 0; i < 8; i++) { c.fillStyle = ['rgba(60,20,70,0.55)', 'rgba(190,96,40,0.35)', 'rgba(20,8,40,0.6)', 'rgba(230,170,90,0.28)'][i % 4]; c.beginPath(); c.moveTo(0, i * 128); for (let x = 0; x <= 800; x += 40) c.lineTo(x, i * 128 + (hash(i * 30 + ((x / 40) % 20)) - 0.5) * 26); for (let x = 800; x >= 0; x -= 40) c.lineTo(x, i * 128 + 128 + (hash(((i + 1) % 8) * 30 + ((x / 40) % 20)) - 0.5) * 26); c.fill(); }
  return cv;
});

const rubble = (c: Ctx, n: number, seed: number, at: (i: number) => [number, number, number, number]) => { for (let i = 0; i < n; i++) { const [x, y, r, turn] = at(i); boulder(c, seed + i, x, y, r, turn); } };

const grip: Shot = (c, t, _, me) => {
  const k = ease((t - 0.35) / 0.35), shut = t > 0.68;
  fill(c, ramp(c, 0, 0, 0, H, '#05020c', '#1c0c34', '#3c1a52'));
  const x = 400, y = 200;
  glow(c, VIOLET, x, y, 190 + 260 * k, 0.9);
  for (let i = 0; i < 5; i++) { const q = (t * 1.5 + i / 5) % 1; c.globalAlpha = Math.sin(q * Math.PI) * 0.8; wave(c, x, y, 420 * (1 - q) + 40, 2 + 7 * q, i % 2 ? MID : PALE, 0.62, 0.2); }
  c.globalAlpha = 1;
  jolt(c, t, shut ? 1 - clamp((t - 0.68) / 0.3) * 0.5 : 0.2 * k, 14);
  rubble(c, 22, 0, (i) => { const a = i * 1.9 + t * (1.2 + k * 3), d = (330 - 190 * k) * (0.5 + hash(i)); return [x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 0.7, 8 + hash(i + 4) ** 2 * 34, a * 1.4]; });
  const p = paintOf(me);
  limb(c, p, [x - 30, H + 90, 120], [x - 8, y + 110, 96], [x, y + 44, 90]);
  if (shut) hand(c, p, x, y + 6, 74, -Math.PI / 2); else open(c, p, x, y + 16, 66, -Math.PI / 2, 0.2 + k * 1.1);
  if (shut) { rays(c, x, y, PALE, held(t, 7), 620); spark(c, x, y, 1 - clamp((t - 0.68) / 0.25), '180,110,255', 24); }
};
const weightless: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = u / 0.85;
  sky(c, CANYON, 1.12 - 0.08 * k, 0);
  fill(c, 'rgba(70,24,140,0.34)');
  glow(c, VIOLET, 520, 150, 330, 0.8);
  for (let i = 0; i < 4; i++) { const q = (u * 0.8 + i / 4) % 1; c.globalAlpha = Math.sin(q * Math.PI) * 0.6; wave(c, 520, 300 - q * 280, 150 + 30 * q, 3, PALE, 0.2); }
  c.globalAlpha = 1;
  rubble(c, 26, 3, (i) => { const v = 0.3 + hash(i) * 0.8; return [hash(i + 9) * W, H + 40 - u * v * 420 - hash(i + 5) * 260, 6 + hash(i + 3) ** 2 * 36, u * (hash(i) - 0.5) * 5 + i]; });
  actor(c, foe, 520 + 8 * Math.sin(t * 3), 236 - 80 * ease(k), 2.5, FLOAT, -1, -0.5 - k * 0.7);
  actor(c, me, 190, 246, 4.2, [6, -40, 50, 132 + 12 * k, 6, -26, 26, 34, 34], 1, 0, PIT);
  glow(c, VIOLET, 296, 158, 90, 1);
};
const drop: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = clamp((u - 0.2) / 0.5);
  strobe(c, u, [500, 300], [HEAVY, CHALK, CLAY], (ink) => {
    if (!ink) { boom(c, CRUSH, 500, 300, 330, 0.08 + k * 0.7); wire(c, net(500, 330, [40, 110, 220, 360], 11, 3, 0.26), [[PIT, 8], [MID, 2.4]]); }
    actor(c, foe, 500, 304, 3, SMASHED, -1, -0.5, ink?.foe);
    actor(c, me, 286, 218, 3.9, SLAM, 1, 0.02, ink?.me);
    if (!ink) { rubble(c, 20, 6, (i) => { const a = -Math.PI * hash(i), d = 380 * out(k) * (0.3 + hash(i + 8)); return [500 + Math.cos(a) * d, 310 + Math.sin(a) * d * 0.8 + k * k * 120, 7 + hash(i + 2) ** 2 * 34, k * 5 + i]; }); dust(c, 500, 340, 360, k, 4, ['#8a5a3c', '#5e3c4a', '#c98f5c'], 22); spark(c, 500, 300, 1 - k * 1.6, '180,110,255', 26); }
  }, () => { sky(c, CANYON, 1.2); fill(c, 'rgba(60,20,120,0.35)'); streaks(c, 46, held(t, 7), [0, 0, W, 300], 220, 7, 'rgba(243,226,255,0.5)', Math.PI / 2); }, 4);
};
const LAYER = 0.27;
/** Through one floor of rock after another. */
const layers: Shot = (c, t, foe, _, from) => {
  const u = t - from, n = Math.floor(u / LAYER), v = u - n * LAYER, y = 214 + 14 * Math.sin(t * 30);
  if (v < 0.034 && n) { const ink = [HEAVY, BLOOD_INK][n % 2]; fill(c, ink.bg); blot(c, 400, 250, 190, 90, 240, n * 5, ink.blot); rays(c, 400, 230, ink.rays!, n); actor(c, foe, 400, y, 3.4, BENT, -1, 1.5 + n, ink.foe); return; }
  jolt(c, t, 1 - v / LAYER, 18);
  const s = (u * 2300) % 1024;
  for (const o of [0, 1024]) c.drawImage(STRATA(), -20, o - s, W + 40, 1024);
  fill(c, 'rgba(10,4,20,0.45)'); // light and dark rock rushing by at full contrast would flicker
  c.fillStyle = ramp(c, 230, 0, 570, 0, 'rgba(8,3,16,0)', 'rgba(8,3,16,0.92)', 'rgba(8,3,16,0.92)', 'rgba(8,3,16,0)'); c.fillRect(230, -20, 340, H + 40); // the hole behind them
  glow(c, VIOLET, 400, y, 230, 1);
  c.fillStyle = 'rgba(180,107,255,0.65)'; poly(c, [352, y], [448, y], [420, -30], [380, -30]);
  streaks(c, 44, held(t, 7), [180, 0, 440, H], 240, 7, 'rgba(243,226,255,0.65)', Math.PI / 2);
  actor(c, foe, 400, y, 3.4, BENT, -1, 1.5 + Math.sin(t * 14) * 0.15);
  boom(c, CRUSH, 400, y + 70, 200, v / LAYER, n);
  rubble(c, 24, n * 7, (i) => { const side = hash(i + n) - 0.5, d = out(v / LAYER); return [400 + side * (260 + 620 * d), y + 70 + (hash(i + 3) - 0.7) * 320 * d, 10 + hash(i + 5) ** 2 * 46, d * 6 * side + i]; });
};
/** Two lights in the dark that turn out to be eyes. */
const wake: Shot = (c, t, foe, _, from) => {
  const u = t - from, k = ease((u - 0.3) / 0.35), z = 1.02 + 0.12 * u;
  fill(c, '#05020a');
  c.save();
  if (u > 0.4) jolt(c, t, 0.5, 6);
  c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  glow(c, VIOLET, 400, 170, 420, 0.4 + 0.5 * k);
  c.globalAlpha = 0.28 + 0.72 * k; c.drawImage(FACE(), 0, 0, W, H); c.globalAlpha = 1;
  for (const s of [-1, 1]) {
    const lid = 1 - k;
    c.save();
    c.beginPath(); for (const [px, py] of [[60, 330], [300, 210], [290, 330], [120, 380]]) c.lineTo(400 + (s * px) / 1.6, py / 1.6); c.closePath(); c.clip();
    fill(c, DEEP); glow(c, VIOLET, 400 + s * 112, 190, 120, 1); glow(c, WHITE, 400 + s * (108 - 10 * Math.sin(u * 5)), 192, 40, 1);
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(400 + s * (108 - 10 * Math.sin(u * 5)), 192, 9, 0, TAU); c.fill();
    c.fillStyle = '#0a0412'; c.fillRect(0, 130, W, 110 * lid);
    c.restore();
    if (k > 0.4) glow(c, VIOLET, 400 + s * 112, 190, 170 * k, 0.8);
  }
  c.restore();
  if (k > 0.2) for (const s of [-1, 1]) spark(c, 400 + s * 112 * z, 190, Math.sin(clamp((u - 0.4) / 0.4) * Math.PI), '180,110,255', 12);
  rubble(c, 14, 2, (i) => [hash(i) * W, ((u * (380 + hash(i) * 500) + hash(i + 3) * 400) % 470) - 40, 6 + hash(i + 6) * 16, u * 4 + i]);
  dust(c, 400, H + 20, 420, 0.35 + u * 0.3, 8, ['#2a1836', '#3c2446'], 18);
  actor(c, foe, 400, 336, 0.95, [30, -30, 40, 50, 30, -30, 90, 60, 80], 1, 0, '#f3e2ff');
};
const clap: Shot = (c, t, foe, _, from) => {
  const u = t - from, near = clamp(u / 0.42), gap = 400 * (1 - near ** 3);
  const palms = (flat?: string) => { for (const s of [-1, 1]) { c.save(); c.translate(400, 200); c.scale(-s, 1); c.translate(-gap - 14, 0); if (flat) { c.fillStyle = flat; c.fillRect(-900, -46, 560, 100); c.shadowColor = flat; c.shadowOffsetX = 4000 * c.getTransform().a; c.translate(-4000, 0); } c.drawImage(PALM(), -470, -224, 560, 448); c.restore(); } };
  if (near < 1) {
    fill(c, ramp(c, 0, 0, 0, H, '#0a0416', '#2b1550', '#5a2c5a'));
    bank(c, DUST, -100, 210, 520, 200, 0.8);
    streaks(c, 40, held(t, 7), [0, 40, W, 320], 260, 8, 'rgba(243,226,255,0.4)');
    glow(c, VIOLET, 400, 200, 260, 1);
    actor(c, foe, 400, 200, 2.2, FLOAT, 1, Math.sin(t * 8) * 0.2);
    palms();
    return;
  }
  strobe(c, u - 0.42, [400, 196], [HEAVY, CHALK, BLOOD_INK], (ink) => {
    if (ink) { c.fillStyle = ink === CHALK ? PIT : '#ffffff'; for (const s of [-1, 1]) poly(c, [400 + s * 6, 60], [400 + s * 120, 20], [400 + s * 460, 90], [400 + s * 460, 320], [400 + s * 110, 372], [400 + s * 6, 330]); return; }
    palms();
    const k = clamp((u - 0.62) / 0.4);
    bleed(c, 400, 40, -Math.PI / 2, k, 5, 1.2); boom(c, CRUSH, 400, 196, 300, 0.1 + k * 0.85, 1); spark(c, 400, 196, 1 - k, '180,110,255', 26);
    for (const m of [1, 1.6]) wave(c, 400, 196, 420 * out(k) * m, 12 * (1 - k), PALE, 1.1);
  }, () => { fill(c, ramp(c, 0, 0, 0, H, '#0a0416', '#3a1c6a', '#6a3a6a')); bank(c, DUST, -100, 210, 520, 200, 0.8); }, 7);
};
/** The moon goes out behind it. */
const eclipse: Shot = (c, t, foe, _, from) => {
  const u = t - from, k = clamp(u / 0.95), s = 0.16 + 1.15 * k ** 3.4;
  fill(c, ramp(c, 0, 0, 0, H, '#04020c', '#120a2c', '#2c1746'));
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + hash(i) * 0.6})`; c.fillRect(hash(i + 2) * W, hash(i + 6) * H, 1.4, 1.4); }
  glow(c, WHITE, 400, 150, 260, 0.35); c.drawImage(MOON(), 290, 40, 220, 220);
  if (k > 0.5) rays(c, 400, 170, 'rgba(180,107,255,0.6)', held(t, 7), 640);
  jolt(c, t, k * 0.9, 12);
  actor(c, foe, 400, 312 + k * 10, 1.5 + k * 0.8, LIMP, -1, 1.3, '#07030f');
  c.save(); c.translate(400, 150 + 44 * k); c.rotate((1 - k) * -0.14);
  glow(c, VIOLET, 0, 0, 560 * s, 0.9);
  c.drawImage(KNUCKLES(), -450 * s, -350 * s, 900 * s, 700 * s); c.restore();
  rubble(c, 16, 1, (i) => { const a = i * 2.1, d = (120 + 500 * k * k) * (0.6 + hash(i)); return [400 + Math.cos(a) * d, 180 + Math.sin(a) * d * 0.7, (6 + hash(i + 4) * 20) * (0.5 + k), u * 3 + i]; });
};
const crush: Shot = (c, t, foe, _, from) => {
  const n = held(t - from, 15), ink = steady([HEAVY, EMPTY_FIST, CLAY, BLOOD_INK, CHALK, HEAVY])[Math.min(5, n)];
  fill(c, ink.bg);
  rays(c, 400, 220, ink.rays ?? PIT, n, 720 - n * 20);
  blot(c, 400, 210, 210 + n * 16, 150 + n * 12, 200, n * 11, ink.blot);
  if (n % 2 === 0) { c.save(); c.translate(400, 150 + n * 8); c.rotate(Math.PI / 2); c.scale(150 + n * 10, 150 + n * 10); fist(c, 'plain', ink.bg, ink.bg, ink.blot); c.restore(); }
  actor(c, foe, 400, 270, 3, SMASHED, -1, 0.4, ink.foe);
};
const EMPTY_FIST: Ink = { bg: '#ffffff', blot: PIT, me: '#ffffff', foe: '#ffffff' };
const VALLEY = still((c) => {
  sky(c, CANYON); fill(c, 'rgba(28,10,60,0.45)');
  c.fillStyle = '#160a22'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 14) c.lineTo(x, 300 + hash(x) * 8); c.lineTo(W, H); c.fill();
});
/** He is the small one in front. */
const valley: Shot = (c, t, _foe, me, from) => {
  const u = t - from, k = clamp((u - 0.12) / 1), x = 470, y = 300;
  jolt(c, t, clamp(1 - k * 1.2), 16);
  c.drawImage(VALLEY(), 0, 0, W, H);
  glow(c, VIOLET, x, y, 640 * out(k), 1);
  c.fillStyle = ramp(c, 0, -20, 0, y, 'rgba(180,107,255,0)', '#f3e2ff'); c.globalAlpha = 1 - k; poly(c, [x - 60, -20], [x + 60, -20], [x + 90, y], [x - 90, y]); c.globalAlpha = 1;
  // The arm that came down.
  c.save(); c.translate(x, y - 78 * (1 - clamp(k * 1.4 - 0.4))); c.rotate(Math.PI); c.drawImage(KNUCKLES(), -112, -112, 224, 174); c.restore();
  for (let i = 0; i < 9; i++) boulder(c, i, x + (hash(i) - 0.5) * 70, y - 150 - i * 30 + 60 * k, 62, i);
  wave(c, x, y + 12, 560 * out(k), 14 * (1 - k) + 1, PALE, 0.13); wave(c, x, y + 12, 380 * out(k), 8 * (1 - k) + 1, MID, 0.13);
  for (let i = 0; i < 13; i++) { const d = (i - 6) * 62, at = clamp((k - Math.abs(d) / 900) * 4), h = (170 - Math.abs(d) * 0.28) * out(at); if (h > 3) { c.fillStyle = i % 2 ? '#2a1836' : '#3c2446'; poly(c, [x + d - 34, y + 30], [x + d + d * 0.12 - 6, y + 30 - h], [x + d + d * 0.12 + 10, y + 24 - h * 0.92], [x + d + 34, y + 30]); c.fillStyle = MID; poly(c, [x + d + d * 0.12 - 6, y + 30 - h], [x + d - 10, y + 30], [x + d - 34, y + 30]); } }
  for (const s of [-1, 1]) dust(c, x + s * 170 * out(k), y + 30, 220, k * 0.8, 5 + s, ['#5e3c4a', '#8a5a3c', '#3c2446'], 16);
  rubble(c, 30, 4, (i) => { const a = -Math.PI * hash(i), d = 520 * out(k) * (0.3 + hash(i + 8)); return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 + 240 * k * k, 5 + hash(i + 2) ** 2 * 26, k * 6 + i]; });
  c.fillStyle = '#07030d'; c.beginPath(); c.moveTo(0, H); for (let q = 0; q <= 340; q += 16) c.lineTo(q, 352 + hash(q) * 6 + q * 0.05); c.lineTo(340, H); c.fill();
  actor(c, me, 130, 290, 2.3, [16, -34, 52, 40, 60, -24, 20, 28, 28], 1, 0, '#07030d');
  glow(c, VIOLET, 164, 282, 34, 1);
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
  shots: [[0.95, grip], [1.8, weightless], [2.6, drop], [2.6 + LAYER * 4, layers], [4.7, wake], [5.65, clap], [6.6, eclipse], [7, crush], [Infinity, valley]],
  parts: [CANYON, DUST, MOON, VALLEY, STONE, KNUCKLES, PALM, FACE, STRATA, ...BOULDERS, ...CRUSH],
  leave: crumble,
};
