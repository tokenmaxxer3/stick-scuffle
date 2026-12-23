// No More Games: a throw, an elbow, four words, and then nobody gets to hit him any more.
import { ROSTER } from '../../sim/characters';
import { actor, bleed, clamp, claws, closeUp, crescent, cut, dust, ease, fill, H, held, HEEL, jolt, KICK, lerp, LIGHT, LIMP, net, NIGHT_INK, out, PAPER_INK, paintOf, PUNCH, ramp, rays, show, SMASHED, spark, spray, still, streaks, strobe, torn, track, UPPER, W, wave, wire, type Ink, type Scene, type Shot, type Who } from '../cinema';
import { glow } from '../downpour';
import { solvePose } from '../figure';
import { cloud } from '../gore';
import { AMBER, brushed, CREAM, EMBER, eyes, glyph, INK, PUFF, puff, RING, WASH } from '../jun';
import { blob, flare, type Pt } from '../kj';
import { canvas, hash, once, poly, TAU, type Ctx } from '../paint';
import { junPaint, limb, open, type Paint } from '../portrait';
import { RUN } from '../life';
import { lerpPose } from '../motion';
import { FANG, HELD, STANCE, type Pose } from '../poses';
import { silhouette } from '../powers';
import { RUINS } from '../sets';

const GROUND = 322;
/** Where the middle of someone goes who stands on the sand, `s` big. */
const on = (s: number) => GROUND - 30 * s;
const BLOODY = '#8e1020', GOLDS = [BLOODY, AMBER, CREAM], WHITES = ['#ffffff', '#ffffff'], SANDS = ['#7a5038', '#a57650', '#4a2d25'];
const skinOf = (me: Who) => junPaint(paintOf(me).color);
/** White hot. */
const HOTTEST: Paint = { color: '#fff3d0', shade: AMBER, light: '#ffffff', rim: '#ff8a1e' };

// ---------- the place ----------

const DESERT = still((c) => {
  c.drawImage(RUINS(), 0, 170, 1280, 450, 0, 0, W, 282);
  fill(c, 'rgba(6,2,12,0.28)');
  c.fillStyle = ramp(c, 0, 262, 0, H, '#5d3a2a', '#3a2119', '#160a0b'); c.fillRect(0, 264, W, H);
  c.fillStyle = 'rgba(255,196,140,0.5)'; c.fillRect(0, 263, W, 1.6);
  c.lineCap = 'round';
  for (let i = 0; i < 150; i++) { // ripples, closer together the farther they are
    const k = hash(i) ** 1.7, y = 268 + k * 122, x = hash(i + 200) * W, l = 14 + k * 110;
    c.strokeStyle = i % 2 ? `rgba(255,198,140,${0.06 + k * 0.1})` : `rgba(16,5,8,${0.2 + k * 0.22})`; c.lineWidth = 0.8 + k * 3;
    c.beginPath(); c.moveTo(x - l, y); c.quadraticCurveTo(x, y - 3 - 5 * k, x + l, y + 1); c.stroke();
  }
  for (let i = 0; i < 26; i++) { const k = hash(i + 40) ** 1.5, x = hash(i + 60) * W, y = 272 + k * 112, r = 2 + k * 9; c.fillStyle = '#1d0f10'; poly(c, [x - r, y], [x - r * 0.4, y - r * 0.9], [x + r * 0.5, y - r * 0.6], [x + r, y]); c.fillStyle = 'rgba(255,190,130,0.3)'; poly(c, [x - r * 0.4, y - r * 0.9], [x + r * 0.5, y - r * 0.6], [x + r * 0.1, y - r * 0.4]); }
});
/** The camera: looking at (x, y) from `z` times as close. */
const look = (c: Ctx, x: number, y: number, z: number, roll = 0) => { c.translate(W / 2, H / 2); c.rotate(roll); c.scale(z, z); c.translate(-x, -y); };
const wind = (c: Ctx, t: number, n = 26, a = 0.16) => { for (let i = 0; i < n; i++) { const l = 40 + hash(i) * 190, x = W + 100 - ((t * (380 + hash(i + 3) * 900) + hash(i + 5) * 2000) % (W + 400)); c.fillStyle = `rgba(255,214,164,${a * (0.4 + hash(i + 1))})`; c.fillRect(x, 120 + hash(i + 8) * 260 + Math.sin(t * 5 + i) * 5, l, 0.8 + hash(i + 2) ** 3 * 3); } };
/** Where he was, in white. */
const prints = (c: Ctx, who: Who, x: number, y: number, s: number, pose: Pose, way: number, dx: number, dy = 0, n = 3, color = '#ffffff', a = 0.5, rot = 0) => { for (let i = n; i > 0; i--) { c.save(); c.translate(x + dx * i, y + dy * i); c.rotate(rot); c.scale(s, s); silhouette(c, ROSTER[who.char].body, pose, 0, 30, way, color, a * (1 - i / (n + 1))); c.restore(); } };
/** The way he sees it: red, and everyone in it is ink. */
const inkWorld = (c: Ctx, t: number) => { c.save(); c.translate(400, 195); c.rotate(-0.1 + 0.2 * hash(held(t, 7))); c.drawImage(WASH(), -520, -310, 1040, 620); c.restore(); };

// ---------- what they are made of ----------

/** A long bone with its knuckles. */
const bone = (c: Ctx, [ax, ay]: Pt, [bx, by]: Pt, w: number) => {
  const a = Math.atan2(by - ay, bx - ax), l = Math.hypot(bx - ax, by - ay);
  c.save(); c.translate(ax, ay); c.rotate(a);
  c.fill(blob([[0, -w * 0.9], [w, -w * 0.62], [l * 0.5, -w * 0.4], [l - w, -w * 0.62], [l, -w * 0.95], [l + w * 0.5, -w * 0.4], [l + w * 0.2, 0], [l + w * 0.5, w * 0.5], [l, w * 0.95], [l - w, w * 0.6], [l * 0.5, w * 0.42], [w, w * 0.62], [0, w * 0.9], [-w * 0.5, w * 0.45], [-w * 0.2, 0], [-w * 0.5, -w * 0.45]]));
  c.restore();
};
function skullUp(c: Ctx, x: number, y: number, r: number, roll: number, color: string, dark: string, jaw = 0) {
  c.save(); c.translate(x, y); c.rotate(roll); c.scale(r, r);
  c.fillStyle = color;
  c.fill(blob([[-0.96, -0.1], [-0.86, -0.6], [-0.35, -0.98], [0.3, -0.95], [0.78, -0.56], [0.86, -0.1], [0.78, 0.2], [0.64, 0.42], [0.1, 0.48], [-0.3, 0.36], [-0.72, 0.3]]));
  c.save(); c.translate(-0.2, 0.3); c.rotate(jaw); c.translate(0.2, -0.3);
  c.fill(blob([[-0.3, 0.26], [0.02, 0.56], [0.62, 0.52], [0.7, 0.66], [0.6, 0.94], [0.24, 1.02], [-0.14, 0.8]]));
  c.strokeStyle = dark; c.lineWidth = 0.035; c.beginPath(); for (let i = 0; i < 6; i++) { c.moveTo(0.12 + i * 0.1, 0.54); c.lineTo(0.12 + i * 0.1, 0.7); } c.stroke();
  c.restore();
  c.fillStyle = c.strokeStyle = dark;
  c.beginPath(); c.ellipse(0.52, 0.0, 0.19, 0.22, 0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0.0, 0.03, 0.24, 0.24, -0.1, 0, TAU); c.fill();
  poly(c, [0.32, 0.16], [0.22, 0.34], [0.42, 0.34]);
  c.lineWidth = 0.035; c.beginPath(); for (let i = 0; i < 6; i++) { c.moveTo(0.1 + i * 0.1, 0.34); c.lineTo(0.1 + i * 0.1, 0.48); } c.stroke();
  c.lineWidth = 0.022; c.beginPath(); c.moveTo(-0.9, -0.2); c.quadraticCurveTo(-0.5, -0.36, -0.3, 0.1); c.moveTo(-0.45, -0.3); c.quadraticCurveTo(0, -0.62, 0.6, -0.5); c.stroke();
  c.restore();
}
/** A wolf, as a brush would have it, looking along +x. `gape` is how far its mouth is open. */
function wolf(c: Ctx, x: number, y: number, s: number, color: string, gape: number, seed: number, eye = AMBER) {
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

// ---------- the shots ----------

const GRIP: Pose = [14, -36, 90, 92, 2, -52, 16, 44, 50], HAUL: Pose = [-8, 156, 14, 170, 8, -40, 50, 44, 58], OVER: Pose = [58, 84, 12, 96, 4, -58, 40, 60, 84], DROP: Pose = [44, -70, 60, 116, 146, -70, 96, 82, 118];
/** He has them by the arm, and the arm goes over his shoulder. */
const toss: Shot = (c, t, foe, me) => {
  const s = 2.7, fly = clamp((t - 0.26) / 0.36), k = fly * fly * (3 - 2 * fly), hit = t - 0.62, a = k * Math.PI;
  if (hit > 0) jolt(c, t, clamp(1 - hit / 0.4), 22);
  look(c, lerp(430, 370, k), lerp(230, 205, k), lerp(1.34, 1.16, k), lerp(0.05, -0.05, k));
  show(c, DESERT);
  wind(c, t);
  const [fx, fy] = [400 + Math.cos(a) * lerp(98, 168, k), on(s) - Math.sin(a) * 150 + k * 66], rot = -k * 1.62;
  if (fly > 0) crescent(c, 400, on(s) + 8, 186, -0.12, -Math.PI * 1.02, 54, out(fly * 1.2), clamp(hit / 0.3), [paintOf(foe).color, '#ffffff', '#ffffff']);
  if (fly > 0 && fly < 1) prints(c, foe, fx, fy, s, FLYING, -1, 26 * Math.sin(a) + 8, 16 * Math.cos(a), 3, paintOf(foe).color, 0.6, rot + 0.16);
  const leap = clamp((t - 0.82) / 0.26), pose = leap > 0 ? lerpPose(OVER, DROP, out(leap)) : fly <= 0 ? lerpPose([10, -40, 80, 70, 50, -50, 20, 44, 50], GRIP, out(t * 8)) : lerpPose(HAUL, OVER, ease((fly - 0.3) / 0.6));
  if (hit > 0) { dust(c, 236, GROUND + 6, 150, clamp(hit / 0.6), 4, SANDS, 26); wire(c, net(236, GROUND + 6, [24, 70, 130], 9, 3, 0.24), [[INK, 4], ['#c08a5a', 1.2]]); }
  actor(c, me, 400 - 110 * leap, on(s) - 120 * Math.sin(leap * 1.9), s, pose, fly > 0.25 ? -1 : 1);
  actor(c, foe, fx, fy, s, fly > 0 ? FLYING : [-12, -60, 40, 96, -4, 12, 40, 44, 20], -1, fly > 0 ? rot : -0.1 * t);
  if (hit > 0 && hit < 0.14) { spark(c, 236, GROUND - 14, 1 - hit / 0.14, '255,190,110', 26); wave(c, 236, GROUND, 60 + 900 * hit, 9, '#ffffff', 0.26); }
};
const FLYING: Pose = [-20, 130, 10, 150, 10, -30, 50, 20, 60];

/** Up close. `k` 0 before it lands, 1 as deep as it goes. */
function elbowArt(c: Ctx, foe: Who, me: Who, k: number, press: number, flat?: string) {
  const f = paintOf(foe), p: Paint = flat ? { color: flat, shade: INK, light: flat, rim: flat } : skinOf(me), x = lerp(250, 392, k), y = lerp(-70, 122, k) + press * 8, hx = 440, hy = 246 + press * 12;
  const foeK: Paint = flat ? { color: flat, shade: INK, light: flat, rim: flat } : f;
  limb(c, foeK, [900, 330, 150], [700, 318, 140], [548, 296, 70]);
  c.save(); c.translate(hx, hy); c.scale(1 + press * 0.05, 1 - press * 0.09); c.translate(-hx, -hy); closeUp(c, foe, hx, hy, 104, press ? 'hurt' : 'calm', 1.34, false, foeK); c.restore();
  if (!flat) { c.save(); c.globalAlpha = 0.9; closeUp(c, me, x - 128, y - 66, 84, 'angry', 0.26); c.restore(); }
  limb(c, p, [x - 420, y + 96, 130], [x - 190, y + 66, 112], [x, y, 62]); // upper arm
  limb(c, p, [x - 6, y + 4, 60], [x + 70, y - 110, 76], [x + 128, y - 260, 70]);
}
const elbow: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = clamp(u / 0.13) ** 2, hit = u - 0.13, press = hit > 0 ? 1 : 0;
  if (press) jolt(c, t, clamp(1 - hit / 0.5), 18);
  fill(c, ramp(c, 0, 0, 0, H, '#0b0514', '#2b1622', '#6a4230')); glow(c, EMBER, 440, 380, 420, 0.4);
  c.fillStyle = ramp(c, 0, 316, 0, H, '#5a3828', '#1c0e0e'); c.fillRect(-60, 322, W + 120, 120);
  streaks(c, 26, held(t, 7), [0, -40, W, 260], 190, 7, 'rgba(255,226,190,0.4)', 0.95);
  if (press) wire(c, net(440, 344, [40, 120, 230, 360], 11, 8, 0.24), [[INK, 7], ['#d79a64', 1.8]]);
  elbowArt(c, foe, me, k, press);
  if (press) { crescent(c, 420, 150, 130, -2.7, -0.4, 34, 1, clamp(hit / 0.3), WHITES); dust(c, 440, 350, 330, clamp(hit / 0.5), 9, SANDS, 22); spray(c, 420, 150, -1.2, 1.4, 260, 22, 5, clamp(hit / 0.4), '#c3142a', 8); }
};
const pureRed: Shot = (c, _t, foe, me) => { fill(c, '#d4121c'); rays(c, 420, 150, '#7c0610', 1, 760); elbowArt(c, foe, me, 1, 1, INK); };
/** Nothing in between any more. */
const skulls: Shot = (c, t, _f, _m, from) => {
  const u = t - from, ink = u < 0.2, n = held(u, 15), k = clamp((u - 0.2) / 0.4), [bg, fg] = ink ? (n === 1 ? ['#ffffff', INK] : [INK, '#ffffff']) : ['#02140c', '#9dffc4'];
  fill(c, bg);
  if (!ink) { jolt(c, t, 1 - k, 14); for (let y = 0; y < H; y += 4) { c.fillStyle = 'rgba(80,255,160,0.05)'; c.fillRect(-40, y, W + 80, 1.6); } for (const [r, a] of [[210, 0.3], [330, 0.2]]) { c.fillStyle = `rgba(40,190,110,${a})`; c.beginPath(); c.arc(440, 240, r * 0.68, 0, TAU); c.fill(); } } else rays(c, 410, 150, fg, n + 1, 760);
  const x = 402, y = 124 + (ink ? n * 3 : 8);
  c.save();
  if (!ink) { c.shadowColor = '#2dff8c'; c.shadowBlur = 26; }
  c.fillStyle = fg;
  for (let i = 0; i < 6; i++) { c.save(); c.translate(560 + i * 50, 292 + i * 5); c.rotate(0.1); c.beginPath(); c.roundRect(-19, -20, 38, 40, 9); c.fill(); c.restore(); } // the neck
  skullUp(c, 440, 252, 116, 1.3, fg, bg, 0.12 + 0.2 * (ink ? 0.4 : k));
  c.fillStyle = fg;
  bone(c, [x - 330, y - 74], [x - 6, y - 14], 30); bone(c, [x + 14, y - 26], [x + 104, y - 280], 21); bone(c, [x + 44, y - 12], [x + 146, y - 270], 15);
  c.restore();
  wire(c, net(420, 172, [20, 58, 104, 150], 8, 6), [[bg, 5], ...(ink ? [] : [['#e8fff2', 1.4] as [string, number]])]);
  if (ink) spray(c, 420, 150, -0.6, 2.6, 400, 34, 6 + n, 0.2 + n * 0.2, fg, 12);
  else for (let i = 0; i < 4; i++) { const q = clamp(k * 1.5 - i * 0.16); if (q > 0 && q < 1) { c.globalAlpha = 1 - q; wave(c, 418, 150, 30 + 420 * out(q), 11 * (1 - q) + 1, i % 2 ? '#9dffc4' : '#eafff4', 0.92); c.globalAlpha = 1; } }
};
const blown: Shot = (c, t, foe, _m, from) => {
  const u = t - from, x = lerp(60, 760, u / 0.44);
  jolt(c, t, 0.7, 13);
  look(c, 400, 210, 1.3, 0.04); show(c, DESERT); streaks(c, 60, held(t, 7), [0, 150, W, 200], 320, 6, 'rgba(255,226,190,0.55)');
  dust(c, x - 170, GROUND + 4, 200, 0.35, held(t, 7), SANDS, 24);
  prints(c, foe, x, 262, 2.5, LIMP, -1, -34, 1, 7, paintOf(foe).color, 0.6, 1.3); actor(c, foe, x, 262, 2.5, LIMP, -1, 1.3);
  if (u < 0.07) fill(c, '#ffffff');
};
const WORDS = ['NO', 'MORE', 'GAMES.'].map((word) => once(() => {
  const [cv, c] = canvas(1200, 360);
  c.scale(3, 3); c.translate(200, 60);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.font = '900 italic 63px "Arial Black", Impact, "Segoe UI Black", sans-serif';
  c.strokeStyle = INK; c.lineWidth = 15; c.strokeText(word, 0, 0); c.fillStyle = '#5a0710'; c.fillText(word, 5, 6); c.fillStyle = '#e3202a'; c.fillText(word, 0, 0);
  return cv;
}));
/** He says it once. */
const words: Shot = (c, t, _f, me, from) => {
  const u = t - from, p = skinOf(me), wake = track(u, [0, 0.5], [0.25, 1], [0.98, 1], [1.08, 1.5])[0], burn = ease((u - 0.95) / 0.3), n = held(t, 12);
  fill(c, ramp(c, 0, 0, 0, H, '#07030d', '#1a0a16', '#4a2420'));
  if (u > 1) jolt(c, t, 0.45 * clamp(1.5 - u), 10);
  look(c, 400, 195, 1 + u * 0.06);
  c.save(); c.globalAlpha = 0.5; c.drawImage(RUINS(), 0, 60, 1280, 560, -20, -20, 840, 350); c.restore();
  for (let i = 0; i < 12; i++) { const q = (hash(i) + u * (0.1 + 0.2 * hash(i + 4))) % 1; c.globalAlpha = 0.16 * Math.sin(Math.PI * q); const r = 60 + 100 * hash(i + 6); c.drawImage(cloud('ash', i), W * q * 1.3 - 100 - r, 330 - r - 50 * hash(i + 2), r * 2, r * 2); }
  c.globalAlpha = 1;
  c.save(); c.translate(0, 3 * Math.sin(u * 5));
  limb(c, p, [384, 268, 60], [286, 292, 78], [226, 392, 78], [250, 520, 72]);
  limb(c, p, [400, 234, 48], [400, 318, 172], [400, 470, 156]);
  closeUp(c, me, 400, 154, 94, 'angry', 0);
  c.restore();
  c.save(); c.translate(404, 155 + 3 * Math.sin(u * 5)); eyes(c, 94, 1, 'angry', wake); c.restore();
  limb(c, p, [416, 268, 60], [514, 292, 78], [650, 470, 82]);
  // His hand comes up, and gets too bright to look at.
  const up = out((u - 0.62) / 0.36);
  if (up > 0) {
    const y = lerp(520, 268, up);
    limb(c, p, [650, 470, 82], [604, y + 74, 62]);
    open(c, p, 600, y + 22, 50, -1.62, 0.16);
    if (burn > 0) { c.save(); c.globalAlpha = burn; open(c, HOTTEST, 600, y + 22, 50, -1.62, 0.16); c.restore(); for (const [dx, r] of [[-34, 46], [-12, 54], [14, 54], [36, 44]]) { glow(c, EMBER, 600 + dx, y - 66 + Math.abs(dx) * 0.5, r * 1.7 * burn, 1); glow(c, LIGHT, 600 + dx, y - 66 + Math.abs(dx) * 0.5, r * 0.7 * burn, 1); } for (let i = 0; i < 5; i++) puff(c, 580 + i * 14, y - 110 - 60 * ((u * 2 + i / 5) % 1), 26, 0.2 + 0.8 * ((u * 2 + i / 5) % 1), i + n % 2); }
  }
  if (u > 0.98) { const q = clamp(1.6 - (u - 0.98) * 2.2); for (const x of [398, 457]) flare(c, x, 153, 17 * q, 330 * q, '255,170,40'); }
  // NO MORE GAMES.
  for (const [i, [at, x, y]] of [[0.2, 104, 92], [0.38, 136, 158], [0.6, 164, 230]].entries()) {
    const q = clamp((u - at) / 0.1);
    if (!q) continue;
    c.save(); c.translate(x + (hash(n + i) - 0.5) * 3, y + (hash(n + i + 5) - 0.5) * 3); c.rotate(-0.09); c.scale(1.6 - 0.6 * out(q), 1.6 - 0.6 * out(q)); c.globalAlpha = q;
    c.drawImage(WORDS[i](), -200, -60, 400, 120);
    c.restore();
  }
};
/** Somebody running the way they run, `far` world pixels from where they started. */
const sprint = (w: Who, far: number): Pose => { const g = RUN[ROSTER[w.char].id], n = g.steps.length, p = (((far / g.stride) % 1) + 1) % 1 * n, i = Math.floor(p); return lerpPose(g.steps[i], g.steps[(i + 1) % n], p - i); };
const wide: Shot = (c, t, foe, me, from) => {
  const u = t - from, rise = clamp(u / 0.34), go = clamp((u - 0.4) / 0.5) ** 1.6, s = 2.2, x = lerp(668, 372, go), run = sprint(foe, (668 - x) / s), k = 0.5 + 0.5 * Math.sin(t * 20);
  look(c, lerp(408, 350, go), lerp(200, 226, go), lerp(1.04, 1.5, go), -0.03 * go);
  show(c, DESERT); wind(c, t, 40, 0.24);
  for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(255,190,90,${0.045 + 0.02 * k})`; c.beginPath(); c.ellipse(236, GROUND, 150 - i * 26 + k * 4, 140 - i * 26 + k * 4, 0, Math.PI, 0); c.fill(); c.strokeStyle = `rgba(255,226,170,${0.35 - i * 0.08})`; c.lineWidth = 1.6; c.stroke(); } // nothing gets in here
  c.fillStyle = 'rgba(255,214,150,0.28)'; c.beginPath(); c.ellipse(236, GROUND + 2, 150, 15, 0, 0, TAU); c.fill();
  for (let i = 0; i < 14; i++) { const q = (u * 1.4 + hash(i)) % 1; c.globalAlpha = 1 - q; c.fillStyle = i % 3 ? '#b98960' : AMBER; c.fillRect(236 + (hash(i + 3) - 0.5) * 270, GROUND - 120 * q, 3, 3); }
  c.globalAlpha = 1;
  actor(c, me, 236, on(s) + 6, s, STANCE.jun, 1);
  if (go > 0) { dust(c, x + 80, GROUND + 4, 130, 0.4, held(t, 7), SANDS, 16); prints(c, foe, x, on(s), s, run, -1, 20, 0, 3, paintOf(foe).color, 0.5); }
  actor(c, foe, x, on(s) + 34 * (1 - out(rise)), s, go > 0 ? run : lerpPose([70, 70, 10, 90, 10, -30, 110, 70, 130], HELD, ease(rise)), -1, 0.5 * (1 - ease(rise)));
};

/** [what they try, what he does about it, where the two meet, how the camera leans]. */
const TRADES: [Pose, Pose, Pt, number][] = [
  [PUNCH, [-6, -44, 104, 122, 56, -44, 24, 42, 46], [400, 142], 0.05], [KICK, [22, 34, 90, 46, 74, -52, 26, 46, 58], [396, 208], -0.06], [UPPER, [-28, -60, 90, 84, 84, -30, 34, 58, 84], [408, 148], 0.07],
  [PUNCH, [16, 92, 24, 60, 110, -56, 14, 48, 54], [402, 150], -0.04], [HEEL, [60, -40, 90, 34, 96, -66, 116, 74, 132], [420, 118], 0.09], [PUNCH, [-20, 100, 40, 128, 40, -40, 40, 54, 76], [396, 132], -0.08], [SMASHED, UPPER, [440, 118], 0.1],
];
const EACH = 0.2;
const trading: Shot = (c, t, foe, me, from) => {
  const u = t - from, i = Math.min(TRADES.length - 1, Math.floor(u / EACH)), q = (u - i * EACH) / EACH, k = out(q * 2.6), [a0, b0] = TRADES[Math.max(0, i - 1)], [a, b, [hx, hy], roll] = TRADES[i], s = 3.9, last = i === 6;
  jolt(c, t, clamp(1 - q * 1.6) * (last ? 1 : 0.55), last ? 20 : 11);
  look(c, lerp(400, hx, 0.4), lerp(200, hy, 0.4), 1.1 + 0.05 * (i % 3) + 0.05 * q, roll);
  show(c, DESERT); c.fillStyle = 'rgba(8,2,10,0.42)'; c.fillRect(-100, -100, W + 200, H + 200);
  streaks(c, 18, held(t, 7), [0, 40, W, 300], 240, 5, 'rgba(255,226,190,0.32)');
  const fx = 498 - 10 * k + (last ? 34 * k : 0), mx = 314 + (i % 2 ? 12 : 0) * k;
  prints(c, me, mx, 222, s, b0, 1, -7, 0, 2, '#ffffff', 0.7); prints(c, foe, fx, 222, s, a0, -1, 12, 0, 1, paintOf(foe).color, 0.8);
  actor(c, foe, fx, 222 - (last ? 24 * k : 0), s, lerpPose(a0, a, k), -1, last ? 0.2 * k : 0);
  actor(c, me, mx, 222, s, lerpPose(b0, b, k), 1);
  if (i === 3 || i === 5) { glow(c, EMBER, hx, hy, 130, 1); glow(c, LIGHT, hx, hy, 40, 1); } // they put everything into it
  if (q > 0.18 && q < 0.85) { const g = clamp((q - 0.18) / 0.6); wave(c, hx, hy, 16 + 110 * out(g), 9 * (1 - g) + 0.5, '#ffffff', 1.1); claws(c, hx - 34, hy, 76, i % 2 ? 1.5 : -1.5, i % 2 ? -1.4 : 1.4, 17, out(g * 2), clamp(g * 1.4 - 0.4), last ? GOLDS : WHITES); spray(c, hx, hy, i, 3, 150, 14, i * 9, g, i % 2 ? AMBER : '#ffffff', 5); if (g < 0.35) flare(c, hx, hy, 14, 170, '255,220,170'); }
};
const swipe: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = out(u / 0.12), gone = clamp((u - 0.12) / 0.2);
  fill(c, u < 0.067 ? INK : ramp(c, 0, 0, W, H, '#1a0610', '#6b1a1a', '#1a0610'));
  jolt(c, t, 1 - u * 2.4, 18);
  rays(c, 430, 190, u < 0.067 ? '#ffffff' : 'rgba(255,190,120,0.5)', held(t, 7), 760);
  limb(c, paintOf(foe), [470, 300, 60], [520, 390, 150], [600, 520, 170]);
  closeUp(c, foe, 452 + 20 * k, 184, 118, 'hurt', 0.24 * k, true);
  const a = lerp(-0.9, 0.8, k); limb(c, skinOf(me), [40, 420, 100], [170, 330, 88], [lerp(230, 330, k), lerp(60, 330, k), 60]); open(c, skinOf(me), lerp(270, 380, k), lerp(20, 356, k), 58, a + 0.6, 0.6);
  for (let i = 0; i < 3; i++) { c.save(); c.translate(i * 44 - 44, i * 12); crescent(c, 250, 190, 230, -1.25, 1.2, 46, k, gone, ['#ffffff', '#ffffff']); crescent(c, 246, 190, 226, -1.2, 1.15, 20, k, gone, [BLOODY]); c.restore(); }
  bleed(c, 470, 180, 0.1, clamp(u / 0.4), 12, 1);
};

/** Two fingers. That is enough. */
const fingers = (c: Ctx, k: Paint, x: number, y: number, r: number, ang: number) => {
  c.save(); c.translate(x, y); c.rotate(ang); c.translate(-r * 2.3, 0); // the tips are at (x, y)
  limb(c, k, [-r * 7, r * 0.5, r * 1.5], [-r * 3, r * 0.2, r * 1.35], [-r * 0.7, 0, r * 1.1]);
  limb(c, k, [r * 0.1, r * 0.34, r * 0.5], [r * 0.95, r * 0.7, r * 0.5], [r * 0.5, r * 0.9, r * 0.4]);
  limb(c, k, [r * 0.2, r * 0.02, r * 0.52], [r * 1.3, r * 0.1, r * 0.46], [r * 2.12, r * 0.05, r * 0.32]);
  limb(c, k, [-r * 0.9, 0, r * 1.15], [-r * 0.2, -r * 0.05, r * 1.3], [r * 0.3, 0, r * 1.05]);
  limb(c, k, [r * 0.2, -r * 0.4, r * 0.52], [r * 1.25, -r * 0.34, r * 0.46], [r * 2.2, -r * 0.1, r * 0.34]);
  limb(c, k, [-r * 0.5, r * 0.36, r * 0.46], [r * 0.3, r * 0.5, r * 0.44], [r * 0.95, r * 0.3, r * 0.34]);
  c.restore();
};
const SPOTS: [x: number, y: number, ang: number, r: number, sx: number, sy: number][] = [[486, 176, 0.24, 62, 620, 60], [330, 214, Math.PI - 0.3, 58, 160, 80], [420, 236, -1.05, 66, 420, 40]];
const points: Shot = (c, t, foe, me, from) => {
  const u = t - from, i = Math.min(2, Math.floor(u / 0.25)), q = (u - i * 0.25) / 0.25, [x, y, ang, r, sx, sy] = SPOTS[i], p = paintOf(foe), k = out((q - 0.12) / 0.7), deep = lerp(-150, 0, clamp(q / 0.16) ** 2);
  jolt(c, t, q > 0.16 ? 1 - q : 0, 14);
  const g = c.createRadialGradient(sx, sy, 20, 400, 200, 620); // skin, from very close
  for (const [at, col] of [[0, p.light], [0.3, p.color], [0.72, p.shade], [1, INK]] as const) g.addColorStop(at, col);
  fill(c, g);
  c.save(); c.globalAlpha = 0.5; c.strokeStyle = p.shade; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(-40, 330 - i * 90); c.quadraticCurveTo(380, 250 + i * 40, 860, 380 - i * 170); c.stroke(); c.restore();
  if (q > 0.16) for (let n = 0; n < 7; n++) { // it runs through them like water
    const R = (n + 0.3) * 46 * (0.45 + 0.75 * k); c.globalAlpha = (1 - n / 8) * (1 - k * 0.35);
    wave(c, x + 4, y + 5, R, 13 - n, p.shade, 0.86, ang); wave(c, x, y, R, 6 - n * 0.6, p.light, 0.86, ang);
  }
  c.globalAlpha = 1;
  if (q > 0.16) { glow(c, EMBER, x, y, 190 * (1 - k * 0.4), 1); flare(c, x, y, 13 * (1 - k * 0.7), 420, '255,190,70'); }
  fingers(c, skinOf(me), x + Math.cos(ang) * deep, y + Math.sin(ang) * deep, r, ang);
  if (q > 0.16) { glow(c, LIGHT, x, y, 46, 1); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 8 * (1 - k * 0.5), 0, TAU); c.fill(); }
  if (q > 0.16 && q < 0.42) glyph(c, '術体重'[i], i === 1 ? 640 : 170, i === 2 ? 110 : 290, 130, CREAM, 1);
};

const RAKES: Pose[] = [[38, -96, 30, 44, 0, -66, 8, 58, 64], [-10, 172, 24, -60, 60, -50, 22, 46, 50], [30, 60, 4, -80, 50, -62, 14, 54, 62], [44, -120, 10, 96, 4, -74, 6, 64, 62], [-8, -40, 80, 178, 6, -40, 30, 44, 56]];
const REELS: Pose[] = [SMASHED, [-30, -100, 40, 120, 10, -30, 40, 40, 60], LIMP, [28, -90, 20, 70, 60, -40, 60, 30, 70], [-50, 150, 20, -120, 30, 20, 60, 50, 80]];
/** When each blow of it falls: closer and closer together. */
const BLOWS = Array.from({ length: 13 }, (_, i) => 1.6 * (1 - (1 - i / 13) ** 1.45));
const barrage: Shot = (c, t, foe, me, from) => {
  const u = t - from, i = Math.max(0, BLOWS.filter((b) => u >= b).length - 1), len = (BLOWS[i + 1] ?? 1.6) - BLOWS[i], q = clamp((u - BLOWS[i]) / len), k = out(q * 2.4), dark = i % 2 === 1, way = i % 4 < 2 ? 1 : -1, s = 3.7;
  if (dark) inkWorld(c, t); else { look(c, 400, 205, 1.12, way * 0.05); show(c, DESERT); c.fillStyle = 'rgba(8,2,10,0.35)'; c.fillRect(-100, -100, W + 200, H + 200); }
  jolt(c, t, 1 - q, 17);
  rays(c, 430, 180, dark ? INK : 'rgba(255,240,220,0.6)', i, 760);
  const mx = 400 - way * 92, fx = 400 + way * (70 + 26 * k), y = 224, rot = way * (0.1 + 0.16 * hash(i)) * k;
  if (dark) { // the edge of them comes off
    const b = ROSTER[foe.char].body, pts = solvePose(REELS[i % 5], b, true);
    c.fillStyle = INK;
    for (const [j, [px, py]] of pts.entries()) { const [X, Y] = [fx - px * way * s, y + (30 - py) * s]; for (let n = 0; n < 4; n++) { const l = 30 + 100 * hash(i * 7 + j * 5 + n) * (0.4 + k); poly(c, [X, Y - 7], [X + way * l, Y + (hash(j + n * 3 + i) - 0.5) * 60], [X, Y + 7]); } }
  } else { prints(c, me, mx, y, s, RAKES[(i + 4) % 5], way, -way * 16, 0, 3, '#ffffff', 0.7); prints(c, foe, fx, y, s, REELS[(i + 4) % 5], -way, way * 12, 0, 2, paintOf(foe).color, 0.5); }
  actor(c, foe, fx, y, s, REELS[i % 5], -way, rot, dark ? INK : undefined);
  actor(c, me, mx + way * 14 * k, y, s, RAKES[i % 5], way, 0, dark ? INK : undefined);
  const up = i % 3 === 1; c.save(); c.translate(400 + way * 26, 176); c.scale(way, 1); c.rotate(up ? -0.3 : 0.25 * (i % 3));
  claws(c, -60, 0, 148, up ? 1.7 : -1.8, up ? -1.6 : 1.5, 44, k, clamp(q * 1.5 - 0.6), dark ? ['#ff8a1e', AMBER, CREAM] : ['#ffffff', '#ffffff']); c.restore();
  if (!dark) bleed(c, fx, 170, way > 0 ? -0.3 : Math.PI + 0.3, k, i * 5, 0.7);
};
const crosses: Shot = (c, t, foe, _m, from) => {
  const u = t - from, n = held(u, 15), late = u >= 0.2;
  if (!late) { // one X as big as the sky
    const k = 1 - u * 1.6; fill(c, n === 1 ? '#ffffff' : INK); if (n !== 1) glow(c, EMBER, 400, 195, 700, 1);
    actor(c, foe, 400, 222, 3.9, SMASHED, -1, 0.2, n === 1 ? INK : '#5a0710');
    for (const a of [0.62, -0.62]) cut(c, 400, 195, a, 76 * k, 1, n === 1 ? ['#d4121c', INK] : ['#d4121c', AMBER, CREAM], 1000);
    if (n !== 1) flare(c, 400, 195, 40, 900, '255,60,40');
    return;
  }
  inkWorld(c, t); jolt(c, t, 0.7, 12);
  const m = Math.floor((u - 0.2) / 0.03) + 1;
  actor(c, foe, 400, 222, 3.9, HELD, -1, 0.05, INK);
  for (let i = 0; i < Math.min(11, m); i++) cut(c, 400 + (hash(i + 2) - 0.5) * 300, 180 + (hash(i + 5) - 0.5) * 220, (i % 2 ? 0.7 : -0.7) + (hash(i + 8) - 0.5) * 0.5, i === m - 1 ? 9 : 2.6, 1, i === m - 1 ? ['#ffffff'] : [AMBER, CREAM], 1000);
};
/** What is left of them runs like ink. */
const fray: Shot = (c, t, foe, _m, from) => {
  const u = t - from, k = out(u / 0.42), x = lerp(300, 560, k), p = paintOf(foe), b = ROSTER[foe.char].body, s = 3.9, pts = solvePose(LIMP, b, false), [ca, sa] = [Math.cos(0.9), Math.sin(0.9)];
  fill(c, u < 0.067 ? '#ffffff' : ramp(c, 0, 0, W, 0, '#f6ead6', '#ffffff', '#f3dcc0'));
  jolt(c, t, 1 - k, 14);
  rays(c, 250, 200, 'rgba(142,16,32,0.75)', held(t, 7), 800);
  for (const [j, [px, py]] of pts.entries()) {
    const [lx, ly] = [-px * s, (30 - py) * s], [X, Y] = [x + lx * ca - ly * sa, 196 + lx * sa + ly * ca];
    for (let n = 0; n < 12; n++) { const l = (90 + 380 * hash(j * 9 + n)) * k, w = 1.5 + 6 * hash(j + n * 5), d = (hash(j * 3 + n) - 0.5) * 100; c.fillStyle = n % 4 === 3 ? p.color : INK; c.beginPath(); c.moveTo(X, Y - w); c.quadraticCurveTo(X - l * 0.4, Y + d * 0.1, X - l, Y + d); c.quadraticCurveTo(X - l * 0.4, Y + d * 0.1 + w, X, Y + w); c.fill(); }
  }
  actor(c, foe, x, 196, s, LIMP, -1, 0.9, INK);
  for (const [i, m] of [1, 1.7].entries()) wave(c, 250, 200, 70 + 400 * k * m, 15 * (1 - k) + 1, i ? AMBER : BLOODY, 1.2);
};
const PALM_INK: Ink = { bg: '#d4121c', blot: '#ffffff', rays: INK, me: INK, foe: INK }, GOLD_INK: Ink = { bg: AMBER, blot: '#ffffff', rays: '#8e1020', me: INK, foe: INK };
/** Folded around somebody's hands, high off the ground. */
const FOLDED: Pose = [44, 66, 44, 88, 30, 82, 12, 66, 26];
/** Where his palms are, and where someone goes who just took both in the stomach: the air in between is what hits them. */
const palmsOf = (me: Who, x: number, y: number, s: number): Pt => { const [px, py] = solvePose(FANG, ROSTER[me.char].body, true)[6]; return [x + px * s, y + (30 - py) * s]; };
const caught = (foe: Who, [x, y]: Pt, s: number): Pt => { const j = solvePose(FOLDED, ROSTER[foe.char].body, true), [px, py] = [(j[1][0] + j[2][0]) / 2, (j[1][1] + j[2][1]) / 2]; return [x + px * s + 19 * s, y - (30 - py) * s]; };
const belly: Shot = (c, t, foe, me, from) => {
  const u = t - from, drop = clamp(u / 0.14), hit = u - 0.14, k = clamp(hit / 0.36), s = 4, at = palmsOf(me, 306, 226, s), [fx, fy] = caught(foe, at, s);
  const cast = (ink: Ink | null) => { actor(c, me, 306, 226, s, hit < 0 ? [10, 30, 100, 40, 100, -60, 10, 48, 56] : FANG, 1, 0, ink?.me); actor(c, foe, fx + 16 * k, lerp(20, fy, drop ** 2) - 10 * k, s, hit < 0 ? LIMP : FOLDED, -1, hit < 0 ? 0.6 * (1 - drop) : 0.1, ink?.foe); };
  const back = () => { show(c, DESERT); c.fillStyle = 'rgba(8,2,10,0.35)'; c.fillRect(-60, -60, W + 120, H + 120); };
  if (hit < 0) { back(); streaks(c, 30, held(t, 7), [300, -60, 420, 300], 200, 6, 'rgba(255,255,255,0.5)', Math.PI / 2); cast(null); return; }
  strobe(c, hit, at, [PALM_INK, NIGHT_INK], (ink) => {
    if (!ink) for (const [dx, col] of [[-15, 'rgb(255,30,50)'], [15, 'rgb(40,200,255)']] as const) prints(c, foe, fx + 16 * k, fy - 10 * k, s, FOLDED, -1, dx * (1 - k), 0, 1, col, 1.2, 0.1); // the picture comes apart
    cast(ink);
    if (!ink) { glow(c, EMBER, ...at, 330 * (1 - k * 0.4), 1); glow(c, LIGHT, ...at, 90 * (1 - k), 1); spark(c, ...at, 1 - k, '255,70,50', 26); wave(c, ...at, 40 + 330 * out(k), 12 * (1 - k), '#ffffff', 1.3); }
  }, back, 4);
};

/** His arms go round, slowly, and everything he knows comes to stand around him. */
const kata: Shot = (c, t, _f, me, from) => {
  const u = t - from, a = u * 3.4, seen = ease((u - 0.3) / 0.4), s = 3.9, x = 400, y = 218;
  fill(c, '#070308');
  c.save(); c.globalAlpha = 0.55 * seen; c.translate(400, 195); c.rotate(u * 0.05); c.drawImage(WASH(), -480, -300, 960, 600); c.restore();
  fill(c, 'rgba(7,3,8,0.5)');
  look(c, 400, 195, 1.1 - 0.07 * ease(u / 1.8));
  for (let i = 0; i < 16; i++) { const q = (hash(i) + u * 0.22) % 1, r = 70 + 90 * hash(i + 4); c.globalAlpha = (0.3 - 0.2 * seen) * Math.sin(Math.PI * q); c.drawImage(cloud('ash', i), 400 + (hash(i + 7) - 0.5) * 900 + 90 * q - r, 300 - 160 * hash(i + 9) * q - r, r * 2, r * 2); }
  c.globalAlpha = 1;
  glow(c, EMBER, x, y + 40, 260 * seen, 0.55);
  RING.forEach((id, i) => {
    const at = u - 0.36 - i * 0.15; if (at < 0) return;
    const b = ((i + 0.5) / 8) * TAU - Math.PI / 2 + u * 0.05, q = clamp(at / 0.12), X = 400 + Math.cos(b) * 262, Y = 192 + Math.sin(b) * 140;
    if (at < 0.3) { glow(c, EMBER, X, Y, 130 * (1 - at / 0.3), 1); }
    glyph(c, id, X, Y, 78 * (1.7 - 0.7 * out(q)), at < 0.1 ? '#ffffff' : '#ffd98a', clamp(at / 0.16), 12);
  });
  for (const m of [1, 1.06]) { c.save(); c.globalAlpha = 0.55 * seen; wave(c, 400, 192, 196 * m, 1.6, AMBER, 0.56); c.restore(); }
  // Front hand and back hand on opposite sides of one circle; light stays where they have been.
  const swing = (o: number): [number, number] => [92 + 62 * Math.cos(a + o), 34 + 34 * Math.sin(a + o)], [f1, f2] = swing(0), [b1, b2] = swing(Math.PI), pose: Pose = [6 + 5 * Math.sin(a), b1 - 10, b2, f1, f2, -50, 24, 46, 54];
  for (let i = 7; i > 0; i--) { const p = (o: number): [number, number] => [92 + 62 * Math.cos(a - i * 0.16 + o), 34 + 34 * Math.sin(a - i * 0.16 + o)], [g1, g2] = p(0), [h1, h2] = p(Math.PI); prints(c, me, x, y, s, [6, h1 - 10, h2, g1, g2, -50, 24, 46, 54], 1, 0, 0, 1, i % 2 ? AMBER : '#ffffff', seen * 0.5 * (1 - i / 8)); }
  if (seen > 0.05) actor(c, me, x, y, s, pose, 1);
  if (seen < 1) { const g = c.createRadialGradient(x, y - 20, 110, x, y - 20, 240); g.addColorStop(0, `rgba(7,3,8,${1 - seen})`); g.addColorStop(1, 'rgba(7,3,8,0)'); fill(c, g); }
  const j = solvePose(pose, ROSTER[me.char].body, true), at = (n: number): Pt => [x + j[n][0] * s, y + (30 - j[n][1]) * s];
  for (const n of [4, 6]) { glow(c, EMBER, ...at(n), 74 * seen, 1); glow(c, LIGHT, ...at(n), 24 * seen, 1); }
  if (seen < 1) { c.save(); c.translate(...at(0)); eyes(c, 37, 1, 'angry', 1.2); c.restore(); } // at first that is all there is
};
/** Two hands, or a mouth. */
const jaws: Shot = (c, t, _f, me, from) => {
  const u = t - from, k = ease(u / 0.3), n = held(t, 7), gap = lerp(150, 66, k);
  fill(c, '#0a0307'); jolt(c, t, 0.4 + 0.4 * k, 9);
  glow(c, EMBER, 520, 195, 520 * k, 0.9); rays(c, 520, 195, 'rgba(255,181,46,0.5)', n, 700);
  wolf(c, 250 + 40 * k, 200, 2.9, '#8a1220', lerp(0.8, 0.45, k), 5, '#ffd25a');
  for (const side of [-1, 1]) {
    limb(c, skinOf(me), [-80, 195 + side * 260, 130], [180, 195 + side * (gap + 90), 104], [370, 195 + side * (gap + 26), 74]);
    glow(c, EMBER, 470, 195 + side * gap, 190, 1);
    open(c, HOTTEST, 432, 195 + side * gap, 70, side * -0.12, side * 0.55 * k * -side, side);
  }
  glow(c, LIGHT, 540, 195, 150 * k, 1); flare(c, 540, 195, 16 * k, 500, '255,190,70');
  for (let i = 0; i < 16; i++) { const a = hash(n + i) * TAU, d = 90 + 240 * hash(n + i + 5); c.fillStyle = i % 3 ? AMBER : '#ffffff'; poly(c, [540 + Math.cos(a) * d, 195 + Math.sin(a) * d], [540 + Math.cos(a + 0.03) * d * 0.5, 195 + Math.sin(a + 0.03) * d * 0.5], [540 + Math.cos(a - 0.03) * d * 0.5, 195 + Math.sin(a - 0.03) * d * 0.5]); }
};
const land: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = clamp((u - 0.2) / 0.3), s = 4.3, at = palmsOf(me, 302, 226, s), [fx, fy] = caught(foe, at, s);
  strobe(c, u, at, [GOLD_INK, NIGHT_INK, PAPER_INK], (ink) => {
    if (!ink) { c.save(); c.globalAlpha = 1 - k * 0.4; wolf(c, 500 + 60 * k, 190, 2.5 + 0.5 * k, INK, 0.62 - 0.4 * k, 9); c.restore(); }
    actor(c, foe, fx + 10 * k, fy, s, FOLDED, -1, 0.06, ink?.foe);
    if (!ink) prints(c, me, 302, 226, s, FANG, 1, -18, 0, 4, '#ffffff', 0.6);
    actor(c, me, 302, 226, s, FANG, 1, 0, ink?.me);
    if (!ink) { glow(c, EMBER, ...at, 300, 1); glow(c, LIGHT, ...at, 100, 1); spark(c, ...at, 1 - k * 0.6, '255,190,70', 22); for (const m of [1, 1.6, 2.3]) wave(c, at[0] + 60 * k * m, at[1], 180 * k * m, 13 * (1 - k) + 1, m === 1.6 ? AMBER : '#ffffff', 1.4); }
  }, () => { fill(c, ramp(c, 0, 0, W, 0, '#7a0c14', '#e2561a', '#ffc648')); streaks(c, 50, held(t, 7), [0, 0, W, H], 280, 9, 'rgba(110,8,16,0.55)'); streaks(c, 24, held(t, 7) + 9, [0, 0, W, H], 240, 6, 'rgba(255,240,200,0.8)'); }, 6);
};
/** From the front: what is behind the skin, and two hands that do not belong there. */
const cage: Shot = (c, t, _f, _m, from) => {
  const u = t - from, n = held(u, 15), ink = u > 0.34, k = clamp((u - 0.08) / 0.26), [bg, fg, hot] = ink ? (n % 2 ? [INK, '#ffffff', '#ffffff'] : ['#ffffff', INK, INK]) : ['#2a0d02', '#ffc45a', '#fff3d0'];
  fill(c, bg);
  if (u > 0.46) { fill(c, '#ffffff'); return; }
  if (!ink) { glow(c, EMBER, 400, 190, 560, 1); for (const [r, a] of [[300, 0.3], [215, 0.28]]) { c.fillStyle = `rgba(255,120,20,${a})`; c.beginPath(); c.ellipse(400, 220, r, r * 1.25, 0, 0, TAU); c.fill(); } }
  jolt(c, t, u > 0.08 ? 1 - k * 0.5 : 0, 20);
  c.save(); if (!ink) { c.shadowColor = '#ff7a14'; c.shadowBlur = 24; }
  c.fillStyle = c.strokeStyle = fg; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) { c.beginPath(); c.roundRect(379, -14 + i * 50, 42, 35, 10); c.fill(); } // the spine
  for (const side of [-1, 1]) {
    c.lineWidth = 17; c.beginPath(); c.moveTo(400 + side * 22, 24); c.quadraticCurveTo(400 + side * 130, -4, 400 + side * 236, 30); c.stroke();
    for (let i = 0; i < 6; i++) {
      const y = 48 + i * 46, r = 196 - Math.abs(i - 2) * 15, snap = out(k) * (3.4 - Math.abs(i - 2.6)) * 15; c.lineWidth = 19 - i;
      c.beginPath(); c.moveTo(400 + side * 24, y); c.quadraticCurveTo(400 + side * r * 0.9, y - 34, 400 + side * (r + snap), y + 32); c.stroke();
      c.beginPath(); c.moveTo(400 + side * (r + snap * 0.2 - 8), y + 48 + snap * 0.8); c.quadraticCurveTo(400 + side * r * 0.8, y + 80 + snap * 0.4, 400 + side * (62 - snap * 0.3), y + 62 + snap * 0.3); c.stroke();
    }
  }
  c.restore();
  for (const side of [-1, 1]) { // each of his fingers
    c.save(); c.translate(400 + side * 62, 206); c.scale(side, 1); c.fillStyle = hot; if (!ink) { c.shadowColor = '#ffffff'; c.shadowBlur = 20; }
    for (let f = 0; f < 5; f++) { const a = -2.2 + f * 0.42 + (f === 4 ? 0.7 : 0), l = f === 4 ? 24 : 32; let p: Pt = [Math.cos(a) * 34, Math.sin(a) * 34 + 26]; for (let j = 0; j < 3; j++) { const q: Pt = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]; bone(c, p, q, 6.5 - j); p = [q[0] + Math.cos(a) * 7, q[1] + Math.sin(a) * 7]; } }
    c.fill(blob([[-26, 0], [0, -14], [28, 0], [34, 34], [12, 56], [-20, 50]])); bone(c, [2, 70], [14, 330], 13);
    c.restore();
  }
  if (k > 0) { wire(c, net(400, 200, [34, 100, 190, 320], 11, 7), [[bg, 8], [hot, ink ? 0.1 : 2.6]]); if (!ink) { glow(c, LIGHT, 400, 200, 250 * (1 - k * 0.4), 1); wave(c, 400, 200, 460 * out(k), 14 * (1 - k) + 1, '#ffffff'); } }
};
/** Nothing moves. Nobody has understood yet. */
const hush: Shot = (c, t, foe, me, from) => {
  const u = t - from, z = 1.04 + u * 0.06, [hx, hy] = palmsOf(me, 304, 224, 4.1), [fx, fy] = caught(foe, [hx, hy], 4.1);
  look(c, 415, 205, z);
  show(c, DESERT); c.fillStyle = 'rgba(5,1,8,0.66)'; c.fillRect(-60, -60, W + 120, H + 120);
  glow(c, EMBER, hx, hy, 130 + 8 * Math.sin(t * 9), 0.5);
  for (let i = 0; i < 26; i++) { const q = (hash(i) + u * 0.05) % 1; c.fillStyle = `rgba(255,214,164,${0.4 * Math.sin(Math.PI * q)})`; c.fillRect(hash(i + 3) * W + u * 10, 90 + 250 * hash(i + 6) - 20 * q, 1.6 + 2 * hash(i + 9), 1.6); } // the sand still hangs in the air
  c.fillStyle = 'rgba(0,0,0,0.5)'; for (const [x, r] of [[300, 120], [fx, 60]]) { c.beginPath(); c.ellipse(x, GROUND + 24, r, 9, 0, 0, TAU); c.fill(); }
  actor(c, foe, fx, fy, 4.1, FOLDED, -1, 0.06 + u * 0.01); actor(c, me, 304, 224, 4.1, FANG, 1);
  c.fillStyle = `rgba(5,1,8,${0.42 - 0.1 * u})`; c.fillRect(-60, -60, W + 120, H + 120);
  const p = solvePose(FANG, ROSTER[me.char].body, true)[0]; c.save(); c.translate(304 + p[0] * 4.1, 224 + (30 - p[1]) * 4.1); eyes(c, 39, 1, 'angry', 0.8 + 0.1 * Math.sin(t * 7)); c.restore();
  const q = clamp((u - 0.72) / 0.4); if (q > 0) { cut(c, hx, hy, 0, 1.4 + 4 * q ** 6, 1, ['#ffffff'], 500 * q); glow(c, LIGHT, hx, hy, 30 + 200 * q ** 5, 1); }
};
const flashes: Shot = (c, t, foe, me, from) => {
  const n = [1, 2, 0, 3, 4][held(t - from, 15)] ?? 5, [hx, hy] = palmsOf(me, 304, 224, 4.1), // it is dark, and then it is light
    [fx, fy] = caught(foe, [hx, hy], 4.1), cast = (flat: string) => { actor(c, foe, fx, fy, 4.1, FOLDED, -1, 0.06, flat); actor(c, me, 304, 224, 4.1, FANG, 1, 0, flat); };
  if (n === 0) { fill(c, ramp(c, 0, 0, W, 0, '#9fd8ff', '#ffffff', '#c6ecff')); cast('#0a1a3c'); cut(c, hx, hy, -0.06, 5, 1, ['#0a1a3c'], 1000); return; }
  if (n <= 2) { fill(c, n === 1 ? INK : '#5a0710'); glow(c, EMBER, hx, hy, 700, 1); flare(c, hx, hy, n === 1 ? 92 : 140, 1400, '255,181,46'); cast(INK); return; }
  if (n <= 4) { // the light finds every crack in them
    fill(c, '#ffffff'); rays(c, hx, hy, n === 3 ? AMBER : 'rgba(255,181,46,0.6)', n, 820); cast(n === 3 ? INK : '#3a1604');
    wire(c, net(fx - 20, fy, [14, 44, 84, 130], 9, n), [[AMBER, 5], ['#fff3d0', 2]]); wire(c, net(340, 220, [30, 90, 150], 7, n + 4), [[AMBER, 4], ['#fff3d0', 1.6]]);
    return;
  }
  fill(c, '#ffffff'); if (n === 5) wave(c, hx, hy, 300, 3, '#ffe2a6');
};

// ---------- four characters ----------

/** A wash of their own for each: red, green, magenta, orange. */
const FOUR: [string, () => HTMLCanvasElement, number, number][] = [
  ['狼', brushed('#8e0f18', ['#c81c22', '#e03a2c', '#6a0a14', '#a81420'], false, 21), -0.05, 12], ['牙', brushed('#0a5a3c', ['#12875a', '#23b878', '#084430', '#0e6e4a'], false, 34), 0.05, 15],
  ['拳', brushed('#7a0c5c', ['#b3148a', '#dc3aae', '#5a0844', '#961074'], false, 47), -0.04, 10], ['击', brushed('#b34a06', ['#e8720e', '#ffa02a', '#8c3604', '#d05c08'], false, 58), 0.03, 14],
];
const written = (c: Ctx, i: number, u: number, t: number) => {
  const [id, wash, roll, w] = FOUR[i], struck = u < 0.034 && i % 3 === 0, q = out(u / 0.1), n = held(t, 7);
  c.save(); c.translate(400, 195); c.scale(i % 2 ? -1.32 : 1.32, 1.12); c.drawImage(wash(), -400, -250, 800, 500); c.restore();
  jolt(c, t, clamp(1 - u / 0.22), 24);
  if (u < 0.1) rays(c, 400, 195, i % 3 ? INK : 'rgba(255,255,255,0.8)', n, 760);
  c.save(); c.translate(400, 195); c.rotate(roll); c.scale(2.1 - 1.1 * q, 2.1 - 1.1 * q);
  c.save(); c.globalAlpha = 0.35; glyph(c, id, 12, 14, 372, '#000000', 1, w); c.restore();
  glyph(c, id, 0, 0, 372, struck ? '#ffffff' : INK, 1, w);
  c.restore();
  for (let i2 = 0; i2 < 26; i2++) { const a = hash(i * 40 + i2) * TAU, d = (150 + 230 * hash(i * 40 + i2 + 9)) * out(u / 0.16), r = 2 + 9 * hash(i * 40 + i2 + 20) ** 3; c.fillStyle = INK; c.beginPath(); c.ellipse(400 + Math.cos(a) * d * 1.3, 195 + Math.sin(a) * d * 0.7, r * 1.4, r, a, 0, TAU); c.fill(); }
};
const four: Shot = (c, t, _f, _m, from) => {
  const u = t - from, i = Math.min(3, Math.floor(u / 0.27));
  written(c, i, u - i * 0.27, t);
  const q = clamp((u - 1.1) / 0.1); // a last line, right through it
  if (q > 0) cut(c, 400, 195, -0.42, 7, 1, ['#ffffff'], 900 * q);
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
  shots: [
    [1.1, toss], [1.62, elbow], [1.76, pureRed], [2.46, skulls], [2.9, blown], [4.5, words], [5.45, wide], [6.85, trading], [7.15, swipe], [7.9, points], [9.5, barrage], [10, crosses], [10.44, fray], [11, belly],
    [12.8, kata], [13.14, jaws], [13.64, land], [14.14, cage], [15.28, hush], [15.68, flashes], [Infinity, four],
  ],
  parts: [DESERT, WASH, ...WORDS, ...PUFF, ...FOUR.map(([, wash]) => wash)],
  leave: rip,
};
