// Midnight: nobody sees him do it. They only see that it is done.
import { strolling } from '../life';
import { lerpPose } from '../motion';
import { facePunch, melee } from './melee';
import { actor, bleed, blot, clamp, closeUp, cut, ease, fill, H, held, jolt, KICK, lerp, LIMP, out, PUNCH, ramp, rays, show, sky, spark, spray, steady, still, streaks, strobe, W, type Ink, type Scene, type Shot } from '../cinema';
import { glow } from '../downpour';
import { type Pt } from '../kj';
import { hash, poly, TAU, type Ctx } from '../paint';
import { CROUCH, DIVE, FLINCH, HELD, KNEEL, STANCE, type Pose } from '../poses';
import { DASH, ELEMENT } from '../powers';
import { bank, CYAN, MIDNIGHT, MOON, NIGHT } from '../sets';

const [DUSK, TEAL, MINT] = ELEMENT.zip;
const INKY = '#03040c';
const SHADE: Ink = { bg: INKY, blot: TEAL, rays: MINT, me: '#ffffff', foe: '#ffffff' }, MIST: Ink = { bg: MINT, blot: INKY, rays: INKY, me: TEAL, foe: '#ffffff' }, WOUND: Ink = { bg: '#a30d22', blot: '#ffffff', rays: INKY, me: INKY, foe: INKY };
const LIGHT = [DUSK, TEAL, '#ffffff'], WHITES = ['#ffffff'];

const moon = (c: Ctx, x: number, y: number, r: number) => { glow(c, CYAN, x, y, r * 2.4, 0.5); c.drawImage(MOON(), x - r, y - r, r * 2, r * 2); };
/** His scarf on the wind. */
function scarf(c: Ctx, x: number, y: number, s: number, t: number, way: number, color: string, len = 130) {
  c.fillStyle = color;
  for (const k of [0, 1]) {
    c.beginPath(); c.moveTo(x, y - 5 * s);
    const at = (q: number, w: number): Pt => [x + way * q * len * s * (1 - k * 0.24), y + Math.sin(q * 5 - t * 9 + k) * 13 * s * q - q * 16 * s + k * 10 * s + w * s * (0.4 + Math.sin(q * 3))];
    for (let i = 0; i <= 14; i++) c.lineTo(...at(i / 14, -5)); for (let i = 14; i >= 0; i--) c.lineTo(...at(i / 14, 5));
    c.fill();
  }
}
function leaves(c: Ctx, t: number, n: number, speed = 1) {
  for (let i = 0; i < n; i++) {
    const x = W + 30 - ((t * (190 + hash(i) * 260) * speed + hash(i + 5) * 1000) % (W + 60)), y = (hash(i + 9) * H + t * 60 * hash(i + 2) + Math.sin(t * 3 + i) * 16) % H, r = 2 + hash(i + 3) * 6, f = Math.cos(t * 7 * speed + i);
    c.save(); c.translate(x, y); c.rotate(t * 3 * speed + i); c.fillStyle = i % 4 ? '#0b1130' : TEAL; poly(c, [-r * 2, 0], [0, -r * f], [r * 2, 0], [0, r * f]); c.restore();
  }
}
const ROOF = still((c) => { // where he waits: a gate on a hill, and grass
  c.fillStyle = '#04060f';
  poly(c, [430, 218], [820, 200], [820, 222], [440, 234]); poly(c, [470, 246], [820, 238], [820, 250], [470, 256]);
  for (const x of [520, 730]) poly(c, [x, 226], [x + 22, 226], [x + 28, H], [x - 6, H]);
  c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 6) c.lineTo(x, 366 - hash(x) * 22 - 14 * Math.sin(x * 0.01)); c.lineTo(W, H); c.fill();
});
const waiting: Shot = (c, t, _, me) => {
  const k = ease(t / 0.9), z = 1.02 + 0.1 * k;
  c.save(); c.translate(560, 170); c.scale(z, z); c.translate(-560, -170);
  sky(c, MIDNIGHT);
  moon(c, 610, 128, 128);
  for (let i = 0; i < 2; i++) bank(c, NIGHT, -400 + t * (30 + i * 26), 30 + i * 90, 520, 140, 0.6);
  show(c, ROOF);
  scarf(c, 604, 158, 1.1, t, -1, TEAL, 150);
  actor(c, me, 612, 184, 1.55, CROUCH, -1, 0, INKY);
  c.restore();
  leaves(c, t, 26);
  if (t > 0.62) spark(c, 594, 142, Math.sin(clamp((t - 0.62) / 0.28) * Math.PI), '53,214,180', 9);
};
/** Only the eyes, and the light they leave behind. */
const glint: Shot = (c, t, _, me, from) => {
  const u = t - from, k = out(u / 0.3), go = clamp((u - 0.38) / 0.2), slit = 86 * k * (1 - go * 0.75);
  fill(c, '#000000');
  c.save();
  c.beginPath(); c.rect(0, 195 - slit, W, slit * 2); c.clip();
  fill(c, ramp(c, 0, 0, W, 0, '#050716', '#1a1f52', '#050716'));
  streaks(c, 40, held(t, 7), [0, 90, W, 210], 240, 4, 'rgba(53,214,180,0.35)');
  closeUp(c, me, 430 - 30 * u + go * 260, 206, 236, 'angry', 0.03);
  c.restore();
  for (const [x, y] of [[524, 196], [404, 198]]) if (u > 0.3) { const px = x + go * 330, w = 8 + 10 * go; for (const [col, m] of [[DUSK, 2.2], [TEAL, 1.3], ['#ffffff', 0.6]] as const) { c.fillStyle = col; poly(c, [px + 20, y], [px, y - w * m], [px - 90 - 900 * go, y - 1], [px, y + w * m]); } spark(c, px, y, 0.9, '53,214,180', 8); }
};
const line: Shot = (c, t, _f, _m, from) => {
  const k = clamp((t - from) / 0.2);
  fill(c, '#000000');
  c.fillStyle = '#ffffff'; poly(c, [-10, 190], [lerp(0, W + 400, k), 194], [-10, 197]);
  if (k > 0.75) fill(c, '#ffffff');
};
/** The hill under the gate. By day it is only grass. */
const MEADOW = still((c) => {
  c.fillStyle = ramp(c, 0, 250, 0, H, '#123a44', '#0a1f30', '#040a16'); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, 268 - 12 * Math.sin(x * 0.006 + 0.6)); c.lineTo(W, H); c.fill();
  c.lineCap = 'round';
  for (let i = 0; i < 900; i++) { const k = hash(i) ** 1.4, x = hash(i + 1000) * W, y = 266 + k * 122, l = 7 + k * 26, b = (hash(i + 2000) - 0.7) * l * 0.9; c.strokeStyle = ['#0b2a34', '#164a50', '#2a7a70', '#6fd8bd'][Math.min(3, Math.floor(hash(i + 3000) ** 2 * 4))]; c.lineWidth = 0.8 + k * 1.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + b * 0.2, y - l * 0.6, x + b, y - l); c.stroke(); }
});
const meadow = (c: Ctx, t: number) => { sky(c, MIDNIGHT, 1.2); moon(c, 566, 96, 128); for (let i = 0; i < 2; i++) bank(c, NIGHT, -400 + t * (40 + i * 30), 60 + i * 80, 560, 130, 0.5); c.drawImage(MEADOW(), -W * 0.1, -H * 0.1 + 14, W * 1.2, H * 1.2); };
/** Wherever they turn, he has just been there. */
const hunt = melee([
  { at: 0.24, move: 'rush', x: 306, way: 1, foe: 396, react: FLINCH.head },
  { at: 0.44, move: 'a2', x: 492, way: -1, foe: 400, react: FLINCH.belly, blink: true },
  { at: 0.62, move: 'low', x: 306, way: 1, foe: 392, react: FLINCH.down, blink: true, rot: 0.2 },
  { at: 0.84, move: 'up', x: 480, way: -1, foe: 398, lift: 62, react: FLINCH.lift, blink: true, heavy: true },
  { at: 1.08, move: 'air', x: 318, y: 124, way: 1, foe: 402, lift: 132, react: LIMP, rot: -0.5, blink: true },
  { at: 1.24, move: 'a3', x: 492, y: 140, way: -1, foe: 400, lift: 146, react: LIMP, rot: 0.7, blink: true },
  { at: 1.4, move: 'air', x: 318, y: 156, way: 1, foe: 404, lift: 160, react: FLINCH.head, rot: -0.9, blink: true },
  { at: 1.68, move: 'dive', x: 468, y: 176, way: -1, foe: 396, lift: 70, react: FLINCH.down, rot: 0.8, blink: true, heavy: true },
], { back: meadow, front: (c, t) => leaves(c, t, 34, 1.7), end: [350, -6, 1.5], echo: TEAL, dust: '#2a7a70' });
const elbow = facePunch({ up: true, back: (c, t) => { fill(c, ramp(c, 0, 0, W, H, '#03040c', '#14205c', '#0c4a4c')); moon(c, 640, 90, 150); streaks(c, 46, held(t, 7), [0, 0, W, H], 240, 6, 'rgba(120,250,220,0.45)', -1.1); leaves(c, t, 20, 2); }, drawings: [SHADE, MIST], color: MINT });
/** A black room with nothing in it but the lines of its floor. */
function empty(c: Ctx, t: number, color = 'rgba(53,214,180,0.4)') {
  fill(c, INKY);
  c.strokeStyle = color; c.lineWidth = 1.2;
  c.beginPath();
  for (let i = -14; i <= 14; i++) { c.moveTo(400 + i * 22, 236); c.lineTo(400 + i * 150, H); c.moveTo(400 + i * 22, 116); c.lineTo(400 + i * 150, -10); }
  for (let i = 0; i < 8; i++) { const q = ((i + (t * 1.6) % 1) / 8) ** 2.2; c.moveTo(0, 236 + q * 170); c.lineTo(W, 236 + q * 170); c.moveTo(0, 116 - q * 140); c.lineTo(W, 116 - q * 140); }
  c.stroke();
  c.fillStyle = ramp(c, 0, 90, 0, 262, 'rgba(3,4,12,0)', INKY, INKY, 'rgba(3,4,12,0)'); c.fillRect(0, 90, W, 172);
}
/** When each cut falls, faster and faster. */
const CUTS = Array.from({ length: 19 }, (_, i) => 0.18 + 1.5 * (1 - (1 - i / 19) ** 2.1));
const POSES: Pose[] = [HELD, [-24, -80, 40, 60, 60, -30, 40, 40, 30], [30, 60, 40, 110, 20, -40, 30, 20, 50], [-40, -120, 20, 130, 30, -50, 40, 30, 20], [14, -50, 80, 30, 110, 10, 60, 60, 80]];
const theVoid: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = CUTS.filter((q) => q <= u).length, v = n ? u - CUTS[n - 1] : 1, a = hash(n * 7) * Math.PI, x = 400 + (hash(n + 3) - 0.5) * 60, y = 190 + (hash(n + 5) - 0.5) * 70, flash = n > 0 && v < 0.034;
  // Two white pictures, the rest stays dark: this many in a row would only blind.
  if (flash && (n === 3 || n === 17)) { fill(c, '#ffffff'); actor(c, foe, 400, 206, 3.1, POSES[n % 5], n % 2 ? 1 : -1, (hash(n) - 0.5) * 0.7, INKY); cut(c, x, y, a, 9, 1, [INKY]); return; }
  empty(c, t);
  jolt(c, t, clamp(1 - v / 0.12), 9);
  if (flash) rays(c, x, y, TEAL, n, 640);
  glow(c, CYAN, 400, 200, 210, 0.35);
  actor(c, foe, 400, 206, 3.1, POSES[n % 5], n % 2 ? 1 : -1, (hash(n) - 0.5) * 0.7);
  for (let i = Math.max(0, n - 7); i < n; i++) { const g = u - CUTS[i], k = clamp(1 - g / 0.34); if (k > 0) cut(c, 400 + (hash(i + 4) - 0.5) * 60, 190 + (hash(i + 6) - 0.5) * 70, hash((i + 1) * 7) * Math.PI, 15, k, LIGHT); }
  if (n && v < 0.1) { // there he was
    const q = v / 0.1, [ca, sa] = [Math.cos(a), Math.sin(a)], d = lerp(-120, 330, q);
    c.globalAlpha = 1 - q; actor(c, me, x + ca * d, y + sa * d, 1.9, DASH, ca > 0 ? 1 : -1, ca > 0 ? a : a + Math.PI, q < 0.4 ? undefined : TEAL); c.globalAlpha = 1;
    bleed(c, x, y, a, q, n, 0.5);
    spray(c, x, y, a, 0.7, 260, 14, n * 5, q, '#ffffff', 5);
  }
};
const RINGED: Pose[] = [KICK, PUNCH, DASH, DIVE, CROUCH, STANCE.zip];
const place = (i: number): [number, number, number] => { const a = (i / 12) * TAU + 0.26; return [400 + Math.cos(a) * 300, 190 + Math.sin(a) * 112, 1.35 + 0.55 * Math.sin(a)]; };
const circle: Shot = (c, t, foe, me, from) => {
  const u = t - from, z = 1.12 - 0.1 * ease(u / 1), shown = 1 + Math.floor(u / 0.05);
  c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.rotate(-0.04 + 0.05 * u); c.translate(-W / 2, -H / 2);
  sky(c, MIDNIGHT, 1.2);
  moon(c, 400, 132, 176);
  c.fillStyle = 'rgba(3,4,14,0.55)'; c.beginPath(); c.ellipse(400, 336, 460, 70, 0, 0, TAU); c.fill();
  leaves(c, 1.3, 30, 1); // nothing moves
  const them = Array.from({ length: Math.min(12, shown) }, (_, i) => i).sort((a, b) => place(a)[1] - place(b)[1]);
  const draw = (i: number) => { const [x, y, s] = place(i), way = x < 400 ? 1 : -1; glow(c, CYAN, x, y - 10, 66 * s, 0.35); scarf(c, x - way * 6 * s, y - 24 * s, s * 0.62, i, -way, TEAL, 90); actor(c, me, x, y, s, RINGED[i % 6], way, 0, i % 2 ? '#0a1030' : INKY); };
  for (const i of them) if (place(i)[1] <= 200) draw(i);
  actor(c, foe, 400, 218, 1.9, [-6, -40, 60, 50, 70, -20, 26, 24, 40], 1, 0);
  for (const i of them) if (place(i)[1] > 200) draw(i);
  c.restore();
};
const closing: Shot = (c, t, foe, me, from) => {
  const n = held(t - from, 15), ink = steady([SHADE, MIST, SHADE, WOUND, { ...MIST, bg: '#ffffff' }, SHADE])[Math.min(5, n)];
  fill(c, ink.bg);
  if (n !== 4) blot(c, 400, 196, 150 + n * 14, 104 + n * 8, 230, n * 9, ink.blot);
  rays(c, 400, 196, ink.rays!, n, 700);
  if (n < 5) for (let i = 0; i < 12; i++) { const [px, py] = place(i), k = clamp((n + 1) / 5), x = lerp(px, 400 - (px - 400) * 0.6, k), y = lerp(py, 190 - (py - 190) * 0.6, k); cut(c, (x + px) / 2, (y + py) / 2, Math.atan2(py - 190, px - 400), 7, 1, [ink.me], 420); actor(c, me, x, y, 1.5, i % 2 ? DASH : KICK, px < 400 ? 1 : -1, 0, ink.me); }
  actor(c, foe, 400, 206, 2.7, POSES[n % 5], 1, (n - 2) * 0.16, ink.foe);
};
/** He is already walking away. Nothing has happened yet. */
const silence: Shot = (c, t, foe, me, from) => {
  const u = t - from, z = 1 + 0.045 * u, up = ease((u - 0.3) / 0.45), far = Math.max(0, u - 0.62) * 40, done = clamp((u - 1.95) / 0.08);
  c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  fill(c, ramp(c, 0, 0, 0, H, '#9fb2d6', '#d8e4f2', '#ffffff'));
  c.globalAlpha = 0.5; c.drawImage(MOON(), 250, -6, 290, 290); c.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { c.fillStyle = ['rgba(120,144,190,0.5)', 'rgba(74,94,146,0.6)', 'rgba(30,40,78,0.8)'][i]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, 262 + i * 24 - 22 * Math.sin(x * 0.009 * (1 + i * 0.4) + i * 2)); c.lineTo(W, H); c.fill(); }
  c.fillStyle = '#0a0d18'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 4) c.lineTo(x, 340 - hash(x) * 22 - (x % 3 ? 0 : 8)); c.lineTo(W, H); c.fill();
  actor(c, foe, 612, 250, 2.7, [6, -14, 14, 20, 16, -10, 8, 12, 10], -1, 0, '#1b2136');
  const x = 372 - far * 3.3, walk = strolling('zip', far), pose = lerpPose(KNEEL, walk, up);
  scarf(c, x + 2, 170 - 10 * up, 1.5, 2 + u * 0.5, 1, TEAL, 130);
  actor(c, me, x, 232, 3.3, pose, -1, 0, '#05070f');
  for (let i = 0; i < 14; i++) { const lx = 800 - ((t * (46 + 60 * hash(i)) + hash(i + 5) * 900) % 860), ly = hash(i + 9) * 300 + 14 * Math.sin(t * 2 + i); c.save(); c.translate(lx, ly); c.rotate(t + i); c.fillStyle = i % 3 ? '#1b2136' : TEAL; poly(c, [-7, 0], [0, -4 * Math.cos(t * 3 + i)], [7, 0], [0, 4 * Math.cos(t * 3 + i)]); c.restore(); }
  c.restore();
  if (done > 0) { cut(c, 616, 224, -0.5, 2.4, done, ['#ffffff']); cut(c, 616, 224, -0.5, 1.2, done, [INKY]); }
};
/** And now it has. */
const OPEN_AT: [number, number, number][] = Array.from({ length: 13 }, (_, i) => [430 + (hash(i) - 0.5) * 70, 190 + (hash(i + 20) - 0.5) * 150, i * 0.86 + hash(i + 40) * 0.5]);
const opened: Shot = (c, t, foe, _, from) => {
  const u = t - from, k = clamp((u - 0.2) / 0.75);
  const wounds = (cols: readonly string[], w: number, q: number) => { for (const [x, y, a] of OPEN_AT) cut(c, x, y, a, w, q, cols, 560); };
  strobe(c, u, [430, 196], [WOUND, SHADE, WOUND], (ink) => {
    if (ink) { actor(c, foe, 430, 214, 3.8, POSES[3], -1, -0.1, ink === SHADE ? '#ffffff' : '#ffffff'); wounds([ink === SHADE ? TEAL : INKY], 7, 1); return; }
    actor(c, foe, 430, 214 - 20 * k, 3.8, POSES[3], -1, -0.1 - 0.2 * k);
    wounds(LIGHT, 13, clamp(1 - k * 1.5));
    for (const [i, [x, y, a]] of OPEN_AT.entries()) if (i % 2 === 0) bleed(c, x, y, a - (Math.sin(a) > 0 ? Math.PI : 0), clamp(k * 1.05 - i * 0.012), i * 7, 0.95);
  }, () => { fill(c, ramp(c, 0, 0, 0, H, '#5c0514', '#c3142a', '#ef4a4a')); rays(c, 430, 196, '#2a0209', held(t, 12), 760); }, 9);
};
const halves: Shot = (c, t, _f, me, from) => {
  const u = t - from, k = out((u - 0.12) / 0.55), n = 0.5;
  sky(c, MIDNIGHT);
  glow(c, CYAN, 400, 150, 420, 0.6);
  for (const side of [-1, 1]) { c.save(); c.translate(400 + side * 26 * k, 150 + side * 22 * k); c.rotate(-n); c.beginPath(); c.rect(-400, side < 0 ? -400 : 0, 800, 400); c.clip(); c.rotate(n); c.drawImage(MOON(), -150, -150, 300, 300); c.restore(); }
  cut(c, 400, 150, -n, 13, clamp(1 - (u - 0.1) / 0.7), LIGHT);
  if (u < 0.1) rays(c, 400, 150, '#ffffff', 1, 700);
  bank(c, NIGHT, -300, 250, 560, 160, 0.9);
  c.fillStyle = '#03050d'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 5) c.lineTo(x, 352 - hash(x) * 18 + 24 * ((x - 400) / 400) ** 2); c.lineTo(W, H); c.fill();
  scarf(c, 396, 250, 1.4, t, -1, TEAL, 150);
  actor(c, me, 400, 288, 2.1, STANCE.zip, 1, 0, INKY);
  leaves(c, t, 30, 1.4);
  const f = clamp((u - 0.62) / 0.12); if (f > 0) for (let i = 0; i < 5; i++) cut(c, 400, 40 + i * 82, -0.42, 3.4 * f, 1, WHITES);
};

/** In strips along his cuts, each sliding its own way. */
function sliced(ctx: Ctx, w: number, h: number, age: number, last: HTMLCanvasElement, k: number) {
  if (age < 0) return;
  const n = 6, a = -0.42, step = (h * 82) / 390, slide = (k ** 1.7) * w * 1.15, [ca, sa] = [Math.cos(a), Math.sin(a)], far = w * 1.2;
  ctx.globalAlpha = clamp((1 - k) * 5);
  for (let i = 0; i < n + 1; i++) {
    const y0 = (h * 40) / 390 + (i - 1) * step - (i === 0 ? h * 2 : 0), y1 = (h * 40) / 390 + i * step + (i === n ? h * 2 : 0), way = i % 2 ? 1 : -1, d = slide * (0.7 + 0.5 * hash(i)) * way;
    ctx.save();
    ctx.translate(d * ca, d * sa);
    const line = (y: number, s: number): Pt => [w / 2 + s * far * ca, y + s * far * sa];
    ctx.beginPath(); for (const p of [line(y0, -1), line(y0, 1), line(y1, 1), line(y1, -1)]) ctx.lineTo(...p); ctx.closePath();
    ctx.save(); ctx.clip(); ctx.drawImage(last, 0, 0); ctx.restore();
    ctx.strokeStyle = i % 2 ? TEAL : '#ffffff'; ctx.lineWidth = (w / 330) * (1 - k);
    ctx.beginPath(); ctx.moveTo(...line(y0, -1)); ctx.lineTo(...line(y0, 1)); ctx.stroke();
    ctx.restore();
  }
}

export const ZIP: Scene = {
  shots: [[0.95, waiting], [1.55, glint], [1.78, line], [3.88, hunt], [4.63, elbow], [6.47, theVoid], [7.47, circle], [7.87, closing], [10.01, silence], [10.97, opened], [Infinity, halves]],
  parts: [MEADOW, MIDNIGHT, MOON, NIGHT, ROOF],
  leave: sliced,
};
