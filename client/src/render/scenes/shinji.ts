// Too Late: he has had enough. A line of light, a fist, a skull with a hole in it. Then he turns around, and everything he threw lands once more.
import { ROSTER } from '../../sim/characters';
import { arm, knuckles, mass, trunk, type Face } from '../bust';
import { actor, BENT, bleed, blot, clamp, crescent, cut, ease, fill, H, held, jolt, KICK, K, lerp, LIGHT, LIMP, mix, net, NIGHT_INK, out, paintOf, PUNCH, ramp, rays, RED, SMASHED, spark, spray, still, streaks, strobe, UPPER, W, wave, wire, type Ink, type Scene, type Shot, type Who } from '../cinema';
import { field, glow, halo, texture } from '../downpour';
import { solvePose } from '../figure';
import { cloud, gush } from '../gore';
import { glyph } from '../jun';
import { blob, flare, ink, type Pt } from '../kj';
import { lerpPose } from '../motion';
import { calm, canvas, hash, once, poly, TAU, type Ctx } from '../paint';
import { colorsOf, head, shadowOf, type Paint } from '../portrait';
import { ANIMS, STANCE, type Pose } from '../poses';
import { silhouette } from '../powers';
import { boulder, WASTES } from '../sets';
import { CYAN, FIRE, HEAT, ICE, NIGHT, PALE, SPARK, stare as gaze, surge } from '../shinji';

const G = 292; // where feet are, in the wide shots
const on = (s: number) => G - 30 * s;
const WHITES = ['#ffffff', '#ffffff'], COLDS = ['#0d6c98', CYAN, '#ffffff'], ORANGE = '255,150,40', EMBERS = halo('255,120,30');
/** His fist once it is lit, and the arm it lights. */
const LIT: Paint = { color: '#ffc21c', shade: '#c46a04', light: '#fffbe0', rim: '#ffffff' };
type Tone = 'day' | 'cold' | 'dark' | 'night';

/** That fist: scarred, split over the knuckles, and in one piece with the arm behind it. 100 pixels to a unit, its middle at (210, 125). */
const FIST = once(() => {
  const [cv, c] = canvas(884, 650), r = 100;
  c.scale(2.6, 2.6); c.translate(210, 125); knuckles(c, LIT, 0, 0, r, 0);
  const S = (...pts: Pt[]) => pts.map(([a, b]) => [a * r, b * r] as Pt), wrist = blob(S([-1.9, -0.28], [-1.2, -0.37], [-0.7, -0.62], [-0.42, -0.5], [-0.4, 0.4], [-0.7, 0.5], [-1.2, 0.36], [-1.9, 0.3]), 5);
  const g = c.createLinearGradient(-1.7 * r, 0, -0.4 * r, 0); g.addColorStop(0, 'rgba(238,160,28,0)'); g.addColorStop(0.45, '#eda01c'); g.addColorStop(0.8, 'rgba(250,184,32,0.8)'); g.addColorStop(1, 'rgba(255,194,40,0)');
  c.fillStyle = g; c.fill(wrist);
  c.save(); c.clip(wrist); const v = c.createLinearGradient(0, -0.4 * r, 0, 0.5 * r); v.addColorStop(0, 'rgba(255,246,200,0.5)'); v.addColorStop(0.4, 'rgba(255,246,200,0)'); v.addColorStop(0.6, 'rgba(110,44,0,0)'); v.addColorStop(1, 'rgba(110,44,0,0.75)'); c.fillStyle = v; for (let i = 0; i < 40; i++) { c.globalAlpha = Math.sin((Math.PI * (i + 0.5)) / 40); c.fillRect((-1.75 + i * 0.035) * r, -r, r * 0.036, 2 * r); } c.restore();
  for (const [i, k] of [-0.72, -0.27, 0.17, 0.58].entries()) { // sinews, standing out
    c.fillStyle = 'rgba(92,34,0,0.85)'; ink(c, S([-1.75, k * 0.3], [-1, k * 0.42 + 0.03], [-0.3, k * 0.86], [0.12, k + 0.06]), r * 0.052, 0.6);
    c.fillStyle = 'rgba(255,248,214,0.75)'; ink(c, S([-1.3, k * 0.32 - 0.05], [-0.8, k * 0.5 - 0.05], [-0.2, k * 0.88 - 0.05]), r * 0.03, 0.6);
    c.fillStyle = '#7a0a10'; ink(c, S([0.4 + 0.1 * hash(i), k - 0.16], [0.52, k - 0.04], [0.46, k + 0.12]), r * 0.08, 0.5); c.fillStyle = '#d8303a'; ink(c, S([0.43 + 0.1 * hash(i), k - 0.1], [0.52, k - 0.02], [0.48, k + 0.06]), r * 0.03, 0.5); // split skin
  }
  c.fillStyle = 'rgba(92,34,0,0.8)'; for (const [a, b] of [[[-0.5, -0.34], [-0.16, -0.62]], [[-0.62, 0.12], [-0.34, -0.12]], [[-0.2, 0.18], [0.02, 0.34]], [[0.3, 0.5], [0.5, 0.66]]] as [Pt, Pt][]) ink(c, S(a, [(a[0] + b[0]) / 2 + 0.03, (a[1] + b[1]) / 2], b), r * 0.03); // old ones
  c.fillStyle = '#8e0b19'; for (let i = 0; i < 26; i++) { const px = 0.95 - 1.5 * hash(i + 2) ** 2, py = -0.75 + 1.5 * hash(i + 30), q = r * (0.012 + 0.05 * hash(i + 60) ** 3); c.beginPath(); c.ellipse(px * r, py * r, q * (1 + 2.5 * hash(i)), q, Math.PI + (hash(i + 4) - 0.5), 0, TAU); c.fill(); }
  return cv;
});
const fist = (c: Ctx, x: number, y: number, r: number, ang: number, flip = 1) => { c.save(); c.translate(x, y); c.rotate(ang); c.scale(r / 100, (r / 100) * flip); c.drawImage(FIST(), -210, -125, 340, 250); c.restore(); };

const made = new Map<string, HTMLCanvasElement>();
/** Skin and muscle take a while to paint, so each piece of somebody is painted once, `res` times as fine, and kept while there is room. */
function stamp(key: string, w: number, h: number, res: number, paint: (c: Ctx) => void): HTMLCanvasElement {
  let cv = made.get(key);
  if (!cv) {
    if (made.size >= 8) made.delete(made.keys().next().value!);
    const [was, c] = canvas(w * res, h * res);
    c.scale(res, res); paint(c); made.set(key, (cv = was));
  }
  return cv;
}

// ---------- the place ----------

const DUNES = once(() => { const f = field(320, 160, 9, 1.3), g = field(320, 160, 40, 1); return texture(320, 160, (x, y) => { const v = f[y * 320 + x] * 0.75 + g[y * 320 + x] * 0.35 - 0.52; return v > 0 ? [255, 206, 146, v * 260] : [20, 8, 2, -v * 460]; }); });
/** The wasteland they have been fighting over. */
const plain = (tint?: [string, GlobalCompositeOperation][]) => still((c) => {
  c.drawImage(WASTES(), 0, 180, 1280, 462, 0, -130, W, 290);
  c.fillStyle = ramp(c, 0, 150, 0, H, '#8d6744', '#76512f', '#51351e', '#28180e'); c.fillRect(0, 157, W, H);
  c.fillStyle = 'rgba(255,214,160,0.5)'; c.fillRect(0, 156.4, W, 1.2);
  // Sand: soft light and dark, flatter and finer toward the horizon, and the ridges the wind leaves.
  const d = DUNES(); c.save(); c.beginPath(); c.rect(0, 158, W, H); c.clip();
  for (let i = 0; i < 7; i++) { const y = 158 + 232 * (i / 7) ** 1.7, h = 232 * (((i + 1) / 7) ** 1.7 - (i / 7) ** 1.7) + 1; c.globalAlpha = 0.45 + 0.08 * i; c.drawImage(d, 0, (i * 37) % 80, 320, 80, 0, y, W, h); }
  c.globalAlpha = 1;
  for (let i = 0; i < 150; i++) { const k = hash(i) ** 1.6, y = 162 + k * 226, x = hash(i + 200) * W, l = 6 + k * 46, r = 0.5 + k * 1.6; for (const [dy, color] of [[r, `rgba(24,10,4,${0.12 + k * 0.2})`], [0, `rgba(255,216,164,${0.1 + k * 0.14})`]] as const) { c.strokeStyle = color; c.lineWidth = r; c.beginPath(); c.moveTo(x - l, y + dy + 2 * k); c.quadraticCurveTo(x - l * 0.3, y + dy - 3 * k, x, y + dy); c.quadraticCurveTo(x + l * 0.4, y + dy + 3 * k, x + l, y + dy - k); c.stroke(); } }
  c.restore();
  for (let i = 0; i < 54; i++) { const k = hash(i + 40) ** 1.3, x = hash(i + 60) * W, y = 164 + k * 220, r = 1 + k * 8; c.fillStyle = '#23130a'; poly(c, [x - r, y], [x - r * 0.4, y - r * 0.9], [x + r * 0.5, y - r * 0.6], [x + r, y]); c.fillStyle = 'rgba(255,206,150,0.35)'; poly(c, [x - r * 0.4, y - r * 0.9], [x + r * 0.5, y - r * 0.6], [x + r * 0.1, y - r * 0.4]); }
  for (let i = 0; i < 9; i++) { // this fight has been going for a while
    const k = 0.15 + 0.85 * hash(i + 90), x = hash(i + 71) * W, y = 168 + k * 200, w = 22 + 74 * k * (0.6 + 0.6 * hash(i + 33));
    for (const [m, color] of [[1, 'rgba(52,4,8,0.85)'], [0.8, 'rgba(112,10,20,0.9)']] as const) { c.fillStyle = color; c.beginPath(); for (let j = 0; j < 30; j++) { const a = (j / 30) * TAU, q = w * m * (0.68 + 0.4 * hash(i * 30 + (j >> 1))); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.16); } c.fill(); }
    c.fillStyle = 'rgba(255,170,160,0.3)'; c.beginPath(); c.ellipse(x - w * 0.2, y - w * 0.04, w * 0.3, w * 0.018, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(92,8,16,0.85)'; for (let j = 0; j < 9; j++) { const a = hash(i * 9 + j) * TAU, q = w * (1.1 + 0.7 * hash(j + i)); c.beginPath(); c.ellipse(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.2, 1 + 4 * k * hash(i + j * 3), 0.5 + 1.2 * k * hash(i + j * 3), 0, 0, TAU); c.fill(); }
  }
  const g = c.createRadialGradient(400, 220, 160, 400, 210, 520); g.addColorStop(0, 'rgba(10,4,2,0)'); g.addColorStop(1, 'rgba(10,4,2,0.75)'); fill(c, g);
  for (const [color, how] of tint ?? []) { c.globalCompositeOperation = how; fill(c, color); }
  c.globalCompositeOperation = 'source-over';
});
const PLAIN: Record<Tone, () => HTMLCanvasElement> = {
  day: plain(),
  cold: plain([['#7d8c92', 'saturation'], ['#4f8494', 'multiply'], ['#0f3442', 'screen']]),
  dark: plain([['#5a1408', 'multiply'], ['rgba(20,0,0,0.35)', 'source-over']]),
  night: plain([['#6b6a86', 'multiply'], ['rgba(6,6,18,0.4)', 'source-over']]),
};
/** From the ground: mostly sky. */
const LOW = still((c) => { c.drawImage(WASTES(), 0, 60, 1280, 600, 0, -8, W, 375); c.fillStyle = ramp(c, 0, 336, 0, H, '#5b3f27', '#1c110a'); c.fillRect(0, 344, W, 50); fill(c, 'rgba(8,6,14,0.35)'); });
/** The camera: looking at (x, y) from `z` times as close. */
const look = (c: Ctx, x: number, y: number, z: number, roll = 0) => { c.translate(W / 2, H / 2); c.rotate(roll); c.scale(z, z); c.translate(-x, -y); };
const back = (c: Ctx, tone: Tone) => c.drawImage(PLAIN[tone](), -W * 0.12, -H * 0.12, W * 1.24, H * 1.24);
const shade = (c: Ctx, x: number, w: number, y = G + 3, a = 0.42) => { c.fillStyle = `rgba(10,3,0,${a})`; c.beginPath(); c.ellipse(x, y, w, w * 0.15, 0, 0, TAU); c.fill(); };
const smoke = (c: Ctx, kind: 'dust' | 'soot' | 'ash', x: number, y: number, r: number, a: number, n: number) => { const was = c.globalAlpha; c.globalAlpha = was * clamp(a); c.drawImage(cloud(kind, n), x - r, y - r, r * 2, r * 2); c.globalAlpha = was; };
/** Sand thrown up around (x, y): `k` 0..1. */
const burst = (c: Ctx, x: number, y: number, wide: number, k: number, seed: number, n = 16) => { for (let i = 0; i < n; i++) { const s = hash(seed + i) * 2 - 1; smoke(c, 'dust', x + s * wide * (0.25 + out(k)), y - 16 - hash(seed + i + 9) * wide * 0.5 * out(k), wide * (0.16 + 0.24 * hash(seed + i + 5)) * (0.5 + k), (1 - k) * 1.5, i); } spray(c, x, y, -Math.PI / 2, 1.5, wide * 1.3, 18, seed, k, '#3a2414', 7); };

// ---------- the two of them ----------

/** Where joint `j` of somebody is. */
const joint = (w: Who, pose: Pose, j: number, x: number, y: number, s: number, way: number, rot = 0): Pt => { const [px, py] = solvePose(pose, ROSTER[w.char].body, true)[j], [a, b] = [px * way * s, (30 - py) * s]; return [x + a * Math.cos(rot) - b * Math.sin(rot), y + a * Math.sin(rot) + b * Math.cos(rot)]; };
/** Where somebody's middle has to be for the place between joints `i` and `j` to be at `p`. */
const onto = (w: Who, pose: Pose, i: number, j: number, p: Pt, s: number, way: number, rot = 0): Pt => { const [a, b] = [joint(w, pose, i, 0, 0, s, way, rot), joint(w, pose, j, 0, 0, s, way, rot)]; return [p[0] - (a[0] + b[0]) / 2, p[1] - (a[1] + b[1]) / 2]; };
/** Where he was a moment ago, in lightning. */
const wake = (c: Ctx, me: Who, x: number, y: number, s: number, pose: Pose, way: number, dx: number, dy = 0, n = 5, rot = 0) => {
  for (let i = n; i > 0; i--) { c.save(); c.translate(x + dx * i, y + dy * i); c.rotate(rot); c.scale(s, s); silhouette(c, ROSTER[me.char].body, pose, 0, 30, way, i % 2 ? CYAN : ICE, 0.75 * (1 - i / (n + 1))); c.restore(); }
};
/** All of him as one bar of light, right across the picture. */
function beam(c: Ctx, t: number, y: number, w: number, tilt = 0, cold = true) {
  const n = held(t, 7), [deep, mid] = cold ? ['rgba(16,120,165,0.6)', CYAN] : ['rgba(190,70,0,0.6)', '#ffb347'];
  c.save(); c.translate(400, y); c.rotate(tilt);
  glow(c, cold ? SPARK : EMBERS, 0, 0, 640, 0.8);
  for (const [color, k] of [[deep, 2.1], [mid, 1], ['#ffffff', 0.42]] as const) {
    c.fillStyle = color; c.beginPath();
    for (const side of [-1, 1]) for (let i = 0; i <= 12; i++) { const q = side < 0 ? i / 12 : 1 - i / 12, x = lerp(-560, 560, q); c.lineTo(x, side * w * k * (0.55 + 0.45 * hash(n + Math.floor(q * 12) * 3 + (side > 0 ? 40 : 0))) * (0.5 + 0.5 * Math.sin(q * 3 + n)) - side * -1.5 + Math.sin(q * 5 + n) * 3); }
    c.fill();
  }
  for (let i = 0; i < 3; i++) { const x = -520 + hash(n + i) * 700; surge(c, x, (hash(n + i * 3) - 0.5) * w * 3, x + 260, (hash(n + i * 5) - 0.5) * w * 5, n + i, 8, cold ? undefined : ['rgba(190,70,0,0.6)', '#ffb347', '#ffffff']); }
  c.restore();
  if (cold) { c.fillStyle = 'rgba(80,220,255,0.28)'; c.beginPath(); c.ellipse(400, y + 62, 620, 15, tilt, 0, TAU); c.fill(); } // the ground sees it too
}
/** A ring in the air, seen from the side, with the line it came along. */
const burstRing = (c: Ctx, x: number, y: number, k: number, r: number, line = true) => {
  if (k <= 0 || k >= 1) return;
  c.save(); c.globalAlpha = 1 - k;
  if (line) { glow(c, EMBERS, x, y, r * 1.6, 0.8); cut(c, x, y, 0, 12 * (1 - k), 1, ['#ff9a2e', '#ffffff'], 900); }
  for (const [m, w, color] of [[1, 8, '#ffd9a0'], [0.8, 14, 'rgba(255,170,80,0.5)'], [1.3, 2.5, '#ffffff']] as const) wave(c, x + 14 * k, y, r * m * out(k) * 0.32, w * (1 - k) + 0.5, color, 3.1);
  c.restore();
};

const DRIVE = ANIMS.shinji.a2.keys[1][1], THROWN = ANIMS.shinji.m4.keys[3][1], DASH = ANIMS.shinji.ult.keys[8][1];
/** Folded over a fist, high off the ground; and doubled up with the breath gone. */
const FOLDED: Pose = [44, 66, 44, 88, 30, 82, 12, 66, 26], CHOKE: Pose = [52, 40, 70, 58, 90, 10, 30, 40, 60], CRAWL: Pose = [84, 70, 10, 96, 20, 20, 110, 70, 140];
const FLYKICK: Pose = [-64, -70, 40, 20, 60, 86, 4, 40, 118], REEL: Pose = [-30, -100, 40, 120, 10, -30, 40, 40, 60];

// ---------- it begins ----------

/** Neck, shoulders and head of somebody, the head around (x, y), `s` 1 for a radius of 100. */
function bust(c: Ctx, w: Who, x: number, y: number, s: number, mood: Face, roll = 0, k = paintOf(w), eyes = 1, wide = 1.06) {
  c.save(); c.translate(x, y); c.scale(s, s); c.translate(-334, -236);
  trunk(c, k, wide);
  head(c, w.char, 334, 236, 101, k, colorsOf(w.char)[1], mood, roll, false, eyes);
  c.restore();
}
/** Him, screaming: the head around (334, 236) in a 640x640 picture. */
const scream = (me: Who) => stamp(`scream ${me.char} ${me.color}`, 660, 660, 2.4, (c) => { c.translate(0, 20); trunk(c, paintOf(me), 1.16); head(c, me.char, 334, 236, 101, paintOf(me), '', 'roar', -0.13, false, 1.2); });
const screaming = (c: Ctx, me: Who, x: number, y: number, s: number, roll: number) => { c.save(); c.translate(x, y); c.rotate(roll); c.scale(s, s); c.drawImage(scream(me), -334, -256, 660, 660); c.restore(); };
/** What is left of theirs: neck and shoulders, and the head. */
const wreck = (w: Who) => stamp(`wreck ${w.char} ${w.color}`, 640, 640, 2.2, (c) => trunk(c, paintOf(w), 1.16)), wreckHead = (w: Who) => stamp(`head ${w.char} ${w.color}`, 460, 460, 2.6, (c) => head(c, w.char, 230, 240, 101, paintOf(w), colorsOf(w.char)[1], 'out', 0, false, 0));
/** The arm behind the fist. The fist is at (580, 80), 100 pixels to a unit. */
const swung = (me: Who) => stamp(`arm ${me.char} ${me.color}`, 620, 420, 2.4, (c) => arm(c, { ...paintOf(me), light: '#ffe27a' }, [80, 310], [320, 166], [518, 90], 150, 1));
const WARM: ((foe: Who, me: Who) => unknown)[] = [(_f, m) => scream(m), (f) => wreck(f), (f) => wreckHead(f), (_f, m) => swung(m)];
const enough: Shot = (c, t, foe, me) => {
  WARM[held(t, 10) - 5]?.(foe, me);
  const k = ease(t / 0.6), s = lerp(0.95, 1.75, k), x = lerp(372, 410, k), y = lerp(196, 186, k), lit = clamp((t - 0.1) / 0.1), flash = clamp(1 - (t - 0.1) / 0.16), n = held(t, 7);
  c.save(); look(c, 400, 195, 1.1 + 0.16 * k); c.drawImage(LOW(), 0, 0, W, H); c.restore();
  if (lit > 0) { glow(c, SPARK, x + 40 * s, y, 330 * lit, 0.55); jolt(c, t, 0.35 + flash, 10); }
  if (flash > 0 && lit > 0) { fill(c, `rgba(255,246,210,${0.3 * flash})`); rays(c, x, y, FIRE, n, 700); }
  for (let i = 0; i < 24; i++) { const q = (hash(i) + t * (0.5 + hash(i + 3))) % 1; c.fillStyle = i % 3 ? 'rgba(255,214,150,0.5)' : 'rgba(120,230,255,0.8)'; c.fillRect(hash(i + 8) * W, H - q * 420, 2, 5 + 10 * hash(i + 4)); } // the dust goes up
  const heat: Paint = { ...paintOf(me), rim: mix('#ffffff', CYAN, k) };
  bust(c, me, x, y, s, lit ? 'angry' : 'calm', lerp(-0.08, 0.26, k), heat, lit ? lit * lerp(1.35, 0.95, k) : 0.42);
  if (!lit) return;
  // What burns in them does not stay inside.
  const [ex, ey] = [x + 34 * s, y + 8 * s];
  for (let i = 0; i < 6; i++) { const a = -2.6 + hash(n + i) * 1, d = (50 + 120 * hash(n + i * 3)) * s; surge(c, ex - (i % 2) * 34 * s, ey, ex + Math.cos(a) * d, ey + Math.sin(a) * d * 0.6, n + i, 8 * s); }
  cut(c, ex, ey, 0.08, 3.4 + 26 * clamp((t - 0.5) / 0.12) ** 3, 1, [CYAN, '#ffffff'], 300 + 700 * k); glow(c, LIGHT, ex + 6, ey, 40 + 380 * clamp((t - 0.52) / 0.1) ** 3, 1);
};
/** They are still wondering where he went. Then everything is the color of him. */
const gone: Shot = (c, t, foe, _m, from) => {
  const u = t - from, passed = u > 0.1;
  look(c, 400, 210, 1.06); back(c, passed ? 'cold' : 'day'); shade(c, 430, 40);
  actor(c, foe, 430, on(2.3), 2.3, passed ? lerpPose(STANCE.ace, REEL, 0.35) : STANCE.ace, -1);
  if (passed) beam(c, t, 214, 17, -0.015);
};
const RED_INK: Ink = { bg: '#2a0305', blot: '#d4121c', rays: '#ffffff', me: '#ffffff', foe: '#050308' }, COLD_INK: Ink = { bg: '#03202c', blot: CYAN, rays: '#ffffff', me: '#ffffff', foe: '#050308' }, SUN_INK: Ink = { bg: '#ffffff', blot: FIRE, rays: '#7a1400', me: '#050308', foe: '#050308' };
const gut: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 3.1, k = out(u / 0.4), at = joint(me, DRIVE, 6, 330, 226, s, 1), [fx, fy] = onto(foe, FOLDED, 1, 2, [at[0] + 10, at[1] + 4], s, -1, 0.16);
  look(c, lerp(430, 412, k), 212, lerp(1.32, 1.2, k), -0.05);
  strobe(c, u, at, [RED_INK, COLD_INK], (flat) => {
    if (!flat) { shade(c, 380, 130); wake(c, me, 330, 226, s, DRIVE, 1, -34 * (1 - k * 0.6), 3, 7); }
    actor(c, foe, fx + 4 * k, fy - 6, s, FOLDED, -1, 0.16, flat?.foe); actor(c, me, 330, 226, s, DRIVE, 1, 0, flat?.me);
    if (!flat) { bleed(c, at[0] + 58, at[1] - 10, -0.12, clamp((u - 0.1) / 0.5), 3, 0.9); spray(c, at[0] - 6, at[1] - 86, -2.5, 0.7, 120, 16, 8, clamp((u - 0.1) / 0.4), RED, 7); burstRing(c, at[0] + 40, at[1], clamp((u - 0.12) / 0.3), 220, false); }
  }, () => { back(c, u < 0.24 ? 'dark' : 'day'); streaks(c, 20, held(t, 7), [0, 60, W, 260], 220, 5, 'rgba(90,220,255,0.3)', -0.03); }, 3, 1 / 30);
};
const past: Shot = (c, t, foe, me, from) => { // he does not stop for them
  const u = t - from, k = out(u / 0.14), s = 2.6;
  jolt(c, t, 0.6, 12); look(c, 420, 215, 1.14, 0.03); back(c, 'dark'); shade(c, 420, 90);
  actor(c, foe, 372 - 40 * k, on(s) - 46 * k, s, LIMP, -1, -0.9 * k);
  beam(c, t, 220, 9, 0, true);
  wake(c, me, 460 + 200 * k, on(s) + 4, s, DASH, 1, -46, 0, 6); actor(c, me, 460 + 200 * k, on(s) + 4, s, DASH, 1);
  bleed(c, 380, 205, 0.05, k * 0.6, 14, 1);
};
/** He goes by again, over somebody `pose`d at (x, y). */
const again = (x: number, y: number, s: number, pose: Pose, rot: number, line: number, tilt: number, way = -1): Shot => (c, t, foe, _m, from) => {
  const u = t - from;
  jolt(c, t, 0.5, 9); look(c, 400, 210, 1.08, tilt * 0.5); back(c, 'cold'); shade(c, x, 58);
  actor(c, foe, x + u * 60 * way, y, s, pose, way, rot + u * 3 * way);
  beam(c, t, line, 18, tilt); bleed(c, x, y - 10, tilt + Math.PI * (way > 0 ? 1 : 0), clamp(0.15 + u * 3), held(t, 7), 0.7);
};
const kickBack: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 2.8, hit = u - 0.067, k = out(hit / 0.2), y = on(s) - 26, at = joint(me, FLYKICK, 8, 560, y, s, -1), [fx, fy] = onto(foe, BENT, 1, 2, [at[0] - 6, at[1] - 4], s, 1, -0.1);
  look(c, 400, 212, 1.16, 0.05);
  strobe(c, Math.max(0, hit), at, [COLD_INK], (flat) => {
    if (!flat) { shade(c, 420, 100); wake(c, me, 560, y, s, FLYKICK, -1, 40, -4, 6); }
    actor(c, foe, fx - 30 * k, fy, s, hit < 0 ? CHOKE : BENT, 1, -0.1 - 0.5 * k, flat?.foe); actor(c, me, 560 - 24 * k, y, s, FLYKICK, -1, 0, flat?.me);
    if (!flat && hit > 0) { burstRing(c, at[0], at[1], clamp(hit / 0.24), 330); bleed(c, at[0] - 30, at[1] - 20, Math.PI + 0.2, clamp(hit / 0.3), 6, 0.9); }
  }, () => back(c, 'day'), 5, 1 / 30);
};
const divekick: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 3, k = out(u / 0.3), x = 300, y = 196, at = joint(me, FLYKICK, 8, x, y, s, 1), [fx, fy] = onto(foe, SMASHED, 0, 1, [at[0] + 14, at[1] + 6], s, -1, 0.2);
  look(c, 410, 205, lerp(1.34, 1.18, k), -0.06);
  strobe(c, u, at, [RED_INK, NIGHT_INK], (flat) => {
    if (!flat) { shade(c, 400, 90, G + 10); wake(c, me, x, y, s, FLYKICK, 1, -44 * (1.2 - k), 2, 7); }
    actor(c, foe, fx + 6 * k, fy, s, SMASHED, -1, 0.2 + 0.05 * k, flat?.foe); actor(c, me, x, y, s, FLYKICK, 1, 0, flat?.me);
    if (!flat) { bleed(c, at[0] + 22, at[1], -0.4, clamp((u - 0.06) / 0.5), 21, 1); burstRing(c, at[0] + 20, at[1], clamp((u - 0.2) / 0.22), 300); }
  }, () => back(c, 'day'), 11, 1 / 30);
};
const cross: Shot = (c, t, _f, me, from) => {
  const u = t - from; fill(c, '#020104'); jolt(c, t, 0.6, 14);
  for (let i = 0; i < 6; i++) crescent(c, 330 + i * 16, 470 + i * 8, 330 + i * 26, -1.5, -0.5, 26 - i * 3, 1, 0, [i % 2 ? '#0d6c98' : CYAN, '#ffffff']);
  c.save(); c.globalAlpha = 0.7; wake(c, me, 520, 300, 3.4, DASH, 1, 60, 20, 5, 0.3); c.restore();
  glow(c, LIGHT, 372, 176, 260, 1); flare(c, 372, 176, 64 - u * 120, 1200, '160,235,255');
};
const clash: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 3.2, y = 222, at = joint(me, DRIVE, 6, 540, y, s, -1), [fx, fy] = [onto(foe, UPPER, 0, 0, [at[0] - 22, at[1] + 6], s, 1, -0.2)[0], y + 2], hurt: Pose = [-26, -60, 40, 98, 4, -52, 22, 44, 40];
  look(c, 414, 206, 1.22 + 0.1 * u, 0.04);
  strobe(c, u, at, [NIGHT_INK, RED_INK, SUN_INK], (flat) => {
    if (!flat) { shade(c, 410, 170); wake(c, me, 540, y, s, DRIVE, -1, 30, 0, 4); }
    actor(c, foe, fx - 6, fy, s, hurt, 1, -0.12, flat?.foe); actor(c, me, 540, y, s, DRIVE, -1, 0, flat?.me);
    if (!flat) { bleed(c, at[0] - 30, at[1], Math.PI + 0.35, clamp((u - 0.1) / 0.5), 33, 1.1); spark(c, at[0], at[1], clamp(1 - (u - 0.1) / 0.16), ORANGE, 30); }
  }, () => back(c, 'day'), 17, 1 / 30);
};
const cartwheel: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = clamp(u / 0.46), s = 2.5, x = lerp(330, 190, out(k)), y = lerp(200, on(s) + 34, k * k) - 90 * Math.sin(Math.PI * k) * (1 - k * 0.4);
  jolt(c, t, 1 - u * 3, 16); look(c, lerp(420, 330, out(k)), 212, 1.1); back(c, u < 0.1 ? 'dark' : 'day');
  shade(c, x, 26 + 40 * k);
  if (u < 0.3) { wake(c, me, 560, on(s), s, DRIVE, -1, 34, 0, 4); actor(c, me, 560, on(s), s, DRIVE, -1); }
  c.save(); c.globalAlpha = clamp(1 - u * 2.6); glow(c, EMBERS, 500, 190, 200, 1); for (const m of [0.7, 1, 1.35]) wave(c, 500 - 30 * m, 195, 30 + 420 * u * m, 9 / m, m === 1 ? '#ffd9a0' : 'rgba(255,190,120,0.7)', 1.05); cut(c, 400, 195, 0, 13 * (1 - u * 2), 1, ['#ff9a2e', '#ffffff']); c.restore();
  for (let i = 2; i > 0; i--) { const q = clamp(k - i * 0.075); if (q === k) continue; c.save(); c.globalAlpha = 0.34 - 0.12 * i; actor(c, foe, lerp(330, 190, out(q)), lerp(200, on(s) + 34, q * q) - 90 * Math.sin(Math.PI * q) * (1 - q * 0.4), s, LIMP, 1, -9 * q, '#4e050d'); c.restore(); }
  for (let i = 0; i < 9; i++) { const a = -9 * k + i * 0.7; spray(c, x, y, a, 0.12, 170, 3, i * 5, 0.25 + 0.07 * i, i % 2 ? RED : '#7d0a1c', 6); } // it flies off them like water off a dog
  actor(c, foe, x, y, s, k < 1 ? LIMP : CRAWL, 1, k < 1 ? -9 * k : 0);
  if (k === 1) burst(c, x, G, 90, clamp((u - 0.46) / 0.3), 5, 10);
};

// ---------- nobody is ever there ----------

/** [what they try, which way; where he is, which way he looks, how much of him there is (0 solid, 1 light, 2 nearly nothing)]. */
const MISSES: [Pose, number, number, Pose, number, number][] = [
  [PUNCH, -1, 296, ANIMS.shinji.m3.keys[6][1], 1, 0], [KICK, -1, 548, STANCE.shinji, -1, 1], [UPPER, 1, 318, STANCE.shinji, 1, 2], [PUNCH, 1, 556, [10, -30, 20, 14, 30, -24, 18, 26, 26], -1, 0],
  [CHOKE, -1, 292, STANCE.shinji, 1, 1], [[-20, 170, 30, 150, 30, -40, 40, 60, 60], -1, 540, STANCE.shinji, -1, 2], [KICK, 1, 304, [0, -16, 14, 10, 22, -12, 8, 14, 12], -1, 0], [REEL, -1, 556, STANCE.shinji, -1, 1],
];
const EACH = 0.1675;
const nobody: Shot = (c, t, foe, me, from) => {
  const u = t - from, i = Math.min(7, Math.floor(u / EACH)), q = (u - i * EACH) / EACH, s = 2.7, y = on(s), [pose, way, x, stand, his, less] = MISSES[i], was = MISSES[Math.max(0, i - 1)], k = out(q * 2.4), fx = 424 + (hash(i) - 0.5) * 30;
  look(c, 418, 208, 1.14 + 0.012 * i, (hash(i + 3) - 0.5) * 0.06); back(c, 'day'); shade(c, fx, 52);
  // Where he stands the ground lights up; where he stood it is still going out.
  for (const [px, a] of [[x, 1], [was[2], (1 - q) * 0.6]]) { c.globalAlpha = a; c.fillStyle = 'rgba(79,227,255,0.4)'; c.beginPath(); c.ellipse(px, G + 3, 58, 9, 0, 0, TAU); c.fill(); glow(c, SPARK, px, G, 80, 0.55); }
  c.globalAlpha = 1;
  if (i && q < 0.45) surge(c, was[2], y, x, y + (hash(i) - 0.5) * 60, i * 7 + held(t, 7), 14 * (1 - q * 2));
  const him = (flat?: string) => actor(c, me, x, y, s, stand, his, 0, flat);
  if (less === 0) { wake(c, me, x, y, s, stand, his, -his * 9, 0, 2); him(); } else { c.save(); c.globalAlpha = less === 1 ? 0.85 : 0.4; him(less === 1 ? CYAN : ICE); c.restore(); if (less === 1) { c.save(); c.globalAlpha = 0.5; actor(c, me, x + his * 5, y, s, stand, his, 0, '#ffffff'); c.restore(); } }
  c.save(); c.globalAlpha = 0.28; actor(c, foe, fx - way * 14, y, s, was[0], way, 0, '#4e050d'); c.restore(); // they swing so hard it smears
  actor(c, foe, fx, y, s, lerpPose(was[0], pose, k), way, way * 0.06 * k);
  if (i % 2 === 0) crescent(c, fx + way * 20, y - 16, 86, way > 0 ? -1.9 : -1.2, way > 0 ? 0.5 : -3.6, 15, k, clamp(q * 1.4 - 0.4), ['rgba(255,226,200,0.6)']);
  // And every time, a blow nobody saw arrives.
  if (i) { const [bx, by] = joint(foe, pose, [0, 2, 5, 1, 0, 9, 3, 1][i], fx, y, s, way); if (q < 0.4) cut(c, bx, by, i * 1.1, 9 * (1 - q * 2.4), 1, [CYAN, '#ffffff'], 74); bleed(c, bx, by, [0.3, -0.4, 2.6, -1.2, 0.1, 2.9, -0.7, -2.2][i], clamp(0.1 + q * 0.7), i * 3, 0.44); }
};
/** One of them does land. It is the last one. */
const landed: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 2.9, y = on(s), x = 510, white = u < 0.12, stand = STANCE.shinji, [hx, hy] = joint(me, stand, 1, x, y, s, -1), reach: Pose = [30, -70, 60, 92, 0, -62, 6, 56, 60];
  look(c, 450, 200, 1.3, 0.02); back(c, white ? 'day' : 'dark'); shade(c, 440, 140);
  const [px] = joint(foe, reach, 6, 0, 0, s, 1);
  if (!white) { c.save(); c.globalAlpha = 0.8; actor(c, me, x + 16, y, s, stand, -1, 0, CYAN); c.restore(); }
  actor(c, foe, hx - px - 4, y, s, reach, 1); actor(c, me, x, y, s, stand, -1, 0, white ? '#ffffff' : undefined);
  if (white) { const k = u / 0.12; glow(c, LIGHT, hx, hy, 190, 0.9); wave(c, hx, hy, 62 + 30 * k, 6 * (1 - k) + 2, '#ffe9c8'); wave(c, hx, hy, 40 + 70 * k, 2, '#ffffff'); cut(c, hx, hy, 0, 4, 1, ['#ffd9a0', '#ffffff'], 300); }
};
const negative: Shot = (c, t, foe, me, from) => {
  const s = 2.9, y = on(s), x = 510, reach: Pose = [30, -70, 60, 92, 0, -62, 6, 56, 60], [hx, hy] = joint(me, STANCE.shinji, 1, x, y, s, -1), [px] = joint(foe, reach, 6, 0, 0, s, 1), k = (t - from) / 0.1;
  look(c, 450, 200, 1.3, 0.02); c.drawImage(PLAIN.cold(), -90, -50, W * 1.24, H * 1.24); c.globalCompositeOperation = 'difference'; c.fillStyle = '#ffffff'; c.fillRect(-200, -200, 1300, 900); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(240,238,250,0.5)'; c.fillRect(-200, -200, 1300, 900);
  actor(c, foe, hx - px - 4, y, s, reach, 1, 0, '#b9ddd8'); actor(c, me, x, y, s, STANCE.shinji, -1, 0, '#1220a8');
  c.fillStyle = '#050308'; blot(c, hx, hy, 58 + 20 * k, 54 + 20 * k, 40, 4, '#050308');
  for (const [d, w] of [[0, 7], [10, 2.5], [-9, 2]]) cut(c, hx, hy + d, 0, w, 1, ['#6b0410', '#1a0206'], 560);
  blot(c, hx, hy, 40, 38, 20, 9, '#050308');
};
const charged: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 2.9, y = on(s), k = ease((u - 0.08) / 0.16), n = held(t, 7), ready: Pose = [44, -120, 30, 60, 90, -66, 30, 74, 88], pose = lerpPose(STANCE.shinji, ready, k), x = lerp(510, 540, k), low = u < 0.3 ? 0 : 1;
  look(c, 450, 205, 1.3 + 0.1 * u, 0.02 + 0.03 * k); back(c, 'night'); c.fillStyle = `rgba(4,2,8,${0.25 + 0.3 * k})`; c.fillRect(-200, -200, 1300, 900);
  shade(c, 400, 50); actor(c, foe, 392 - 10 * k, y, s, [6, 40, 70, 60, 70, -34, 16, 38, 40], 1);
  glow(c, HEAT, x, y - 10, 170 * clamp(1.4 - u * 2.4), 1); if (u < 0.3) for (const m of [1, 1.6]) wave(c, x, y - 10, 40 + 300 * u * m, 7 * (1 - u / 0.3) + 0.5, '#ffd98a');
  for (const [dx, a] of [[-16, 0.8], [18, 0.5], [30, 0.3]]) { c.save(); c.globalAlpha = a; actor(c, me, x + dx, y + 2, s, pose, -1, 0, CYAN); c.restore(); } // more than one of him already
  actor(c, me, x, y, s, pose, -1, 0, u < 0.07 ? PALE : undefined);
  for (let i = 0; i < 5 + 5 * low; i++) { const a = hash(n + i) * TAU; surge(c, x + Math.cos(a) * 26, y + Math.sin(a) * 50, x + Math.cos(a + 0.5) * 84, y + Math.sin(a + 0.5) * 96, n + i * 3, 8); }
  const [ex, ey] = joint(me, pose, 0, x, y, s, -1); cut(c, ex - 12, ey + 3, 0, 1.6 + 3 * k, 1, [CYAN, '#ffffff'], 60 + 60 * k);
};
/** Lightning that has already been: a tapering curve through three points with the crack at its end. */
function trail(c: Ctx, a: Pt, b: Pt, d: Pt, w: number, k = 1) {
  const at = (q: number): Pt => [(1 - q) ** 2 * a[0] + 2 * q * (1 - q) * b[0] + q * q * d[0], (1 - q) ** 2 * a[1] + 2 * q * (1 - q) * b[1] + q * q * d[1]], pts = Array.from({ length: 19 }, (_, i) => at((i / 18) * k));
  glow(c, SPARK, ...at(k), 170, 0.9);
  for (const [color, m] of [['rgba(13,108,152,0.75)', 2], [CYAN, 1], ['#ffffff', 0.4]] as const) {
    c.fillStyle = color; c.beginPath();
    for (const side of [1, -1]) for (let i = 0; i < 19; i++) { const j = side > 0 ? i : 18 - i, [p, q] = [pts[Math.max(0, j - 1)], pts[Math.min(18, j + 1)]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, h = w * m * 0.5 * Math.sin(Math.PI * (0.04 + 0.92 * (j / 18))) ** 0.7; c.lineTo(pts[j][0] - ((q[1] - p[1]) / l) * h * side, pts[j][1] + ((q[0] - p[0]) / l) * h * side); }
    c.fill();
  }
  const [x, y] = at(k), [px, py] = at(k * 0.95); cut(c, x, y, Math.atan2(y - py, x - px) + Math.PI / 2 - 1.2, 7, 1, [CYAN, '#ffffff'], 120); flare(c, x, y, 16, 260, '120,230,255');
}
const pierce: Shot = (c, t, foe, _m, from) => {
  const u = t - from, s = 2.9, k = out(u / 0.07);
  jolt(c, t, 1 - u * 4, 14); look(c, 450, 205, 1.34, 0.05); back(c, 'cold'); shade(c, 392, 60); c.fillStyle = 'rgba(79,227,255,0.3)'; c.beginPath(); c.ellipse(450, G + 4, 260, 20, 0, 0, TAU); c.fill();
  bleed(c, 380, 196, -2.9, clamp(0.1 + u * 3), 8, 0.7); actor(c, foe, 392, on(s) - 4, s, REEL, 1, -0.16); trail(c, [690, 300], [400, 236], [262, 66], 42, k); cut(c, 392, 204, 0.02, 5, 1, COLDS, 360);
};

// ---------- too fast to count ----------

const TURNS: [Pose, Pose, number, Pt, number][] = [ // what he does, what it does to them, from which side, where it lands, how it leaves
  [FLYKICK, SMASHED, 1, [404, 168], -0.5], [DRIVE, FOLDED, -1, [396, 206], 2.8], [ANIMS.shinji.a4.keys[2][1], REEL, 1, [408, 150], -1.1], [ANIMS.shinji.up.keys[1][1], SMASHED, 1, [402, 170], -1.4], [THROWN, FOLDED, 1, [400, 204], 0.1],
  [FLYKICK, REEL, -1, [398, 160], 3.5], [ANIMS.shinji.a1.keys[1][1], SMASHED, -1, [398, 160], 2.7], [KICK, LIMP, 1, [404, 176], -0.4], [DRIVE, SMASHED, 1, [402, 158], 0.2],
];
const WRITES = ['斬', '打', '殴', '破', '砕', '斬', '打', '破', '光'];
/** Every cycle of blow, light and ink is a little shorter than the one before. */
const CYCLES = Array.from({ length: 10 }, (_, i) => 2.44 * (1 - (1 - i / 9) ** 1.35));
const flurry: Shot = (c, t, foe, me, from) => {
  const u = t - from, i = Math.min(8, Math.max(0, CYCLES.filter((b) => u >= b - 1e-6).length - 1)), len = CYCLES[i + 1] - CYCLES[i], q = clamp((u - CYCLES[i]) / len), beat = Math.min(2, Math.floor(q * 3)), part = calm ? 0 : beat, p = q * 3 - beat, [his, theirs, way, at, leave] = TURNS[i], s = 3.1, foot = his === FLYKICK || his === KICK || his === ANIMS.shinji.a4.keys[2][1] ? 8 : his === ANIMS.shinji.up.keys[1][1] ? 9 : his === ANIMS.shinji.a1.keys[1][1] ? 4 : 6;
  const head = theirs === SMASHED || theirs === REEL, tilt = way * 0.13 * (i % 2 ? -1 : 1);
  const [mx, my] = onto(me, his, foot, foot, at, s, way), rot = way * 0.18, [fx, fy] = onto(foe, theirs, head ? 0 : 1, head ? 1 : 2, [at[0] + way * 16, at[1]], s, -way, rot);
  if (part === 2) { // nothing but the word for it
    fill(c, '#000000'); jolt(c, t, 0.5, 8);
    c.save(); look(c, 400, 195, 1.16, tilt * 1.4);
    glyph(c, WRITES[i], 400 + (hash(i) - 0.5) * 90, 182 + 26 * hash(i + 4), 330, i % 3 === 2 ? '#0b6f96' : '#a30d1b', 1, 12.5);
    for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) { c.save(); c.translate(dx, dy); actor(c, foe, fx, fy, s, theirs, -way, rot, '#000000'); actor(c, me, mx, my, s, his, way, 0, '#000000'); c.restore(); }
    actor(c, foe, fx, fy, s, theirs, -way, rot, '#ffffff'); actor(c, me, mx, my, s, his, way, 0, '#ffffff');
    for (const [w, color] of [[25, '#000000'], [15, '#ffffff']] as const) { c.fillStyle = color; ink(c, [[at[0] - way * 250, at[1] + 60 * way], [at[0], at[1] + 6], [at[0] + way * 270, at[1] - 86]], w, 0.4); }
    for (let j = 0; j < 14; j++) { const a = leave + (hash(i * 9 + j) - 0.5) * 1.4, d = 60 + 210 * hash(i * 7 + j); c.beginPath(); c.ellipse(at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d, 2 + 9 * hash(j + i) ** 2, 2 + 3 * hash(j), a, 0, TAU); c.fill(); }
    c.restore(); return;
  }
  jolt(c, t, 1 - p * 0.6, 13);
  look(c, 400, 205, 1.3 + 0.03 * (i % 3), tilt); c.drawImage(PLAIN.night(), -190, -110, W * 1.5, H * 1.5);
  if (part === 0) {
    rays(c, at[0], at[1], 'rgba(160,225,255,0.4)', i, 760);
    wake(c, me, mx, my, s, his, way, -way * 20, 2, 4); actor(c, foe, fx, fy, s, theirs, -way, rot); actor(c, me, mx, my, s, his, way);
    burstRing(c, at[0], at[1], 0.15 + 0.5 * p, 210, false); if (p < 0.6) spark(c, at[0], at[1], 0.6 - p * 0.7, '255,200,110', 22);
    bleed(c, at[0] + way * 16, at[1], leave, 0.12 + 0.3 * p, i * 5, 0.95);
  } else { // and he is somewhere else
    c.fillStyle = 'rgba(12,70,92,0.42)'; c.fillRect(-300, -200, 1400, 900);
    actor(c, foe, fx + way * 14 * p, fy, s, lerpPose(theirs, REEL, 0.4), -way, rot * 1.6);
    const e = i * 1.9 + 0.6, r = 300; trail(c, [at[0], at[1]], [at[0] + Math.cos(e) * r * 0.9, at[1] - 190 * hash(i + 2) - 20], [at[0] + Math.cos(e + 0.9) * r, at[1] + Math.sin(e + 0.9) * 130], 27, 0.45 + 0.55 * out(p * 2));
    bleed(c, at[0] + way * 16, at[1], leave, 0.42 + 0.3 * p, i * 5, 0.95);
  }
};
const lift: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 3, second = u >= 0.16, v = second ? u - 0.16 : u, y = on(s), his = second ? ANIMS.shinji.a4.keys[2][1] : DRIVE, x = second ? 470 : 330, way = second ? -1 : 1;
  const at = joint(me, his, second ? 8 : 6, x, y, s, way), theirs = second ? LIMP : FOLDED, [fx, fy] = onto(foe, theirs, 1, 2, [at[0] + way * 8, at[1]], s, second ? 1 : -1, second ? 2.7 : 0.1), k = out(v / 0.14);
  look(c, 404, 205, 1.22, second ? -0.05 : 0.04);
  strobe(c, v, at, [second ? NIGHT_INK : RED_INK], (flat) => {
    if (!flat) { shade(c, 400, 110); wake(c, me, x, y, s, his, way, -way * 26, 0, 5); }
    actor(c, foe, fx, fy - (second ? 60 * k : 0), s, theirs, second ? 1 : -1, second ? 2.7 - 0.5 * k : 0.1, flat?.foe); actor(c, me, x, y, s, his, way, 0, flat?.me);
    if (!flat) { bleed(c, ...at, second ? -1.7 : 0, clamp(0.1 + v * 3), second ? 41 : 40, 1); burstRing(c, at[0], at[1], clamp(v / 0.16), 260, !second); }
  }, () => back(c, 'day'), 23, 1 / 30);
};
/** They hang there. There is time for exactly one more look at the ground. */
const hang: Shot = (c, t, foe, _m, from) => {
  const u = t - from; look(c, 420, 190, 1.2 + 0.12 * u, -0.02); back(c, 'day'); shade(c, 430, 44, G + 6, 0.3);
  spray(c, 430, 190, Math.PI / 2, 0.6, 120, 14, 3, clamp(0.2 + u * 1.6), RED, 5); actor(c, foe, 430, 176 + 10 * u, 2.9, [30, 110, 30, 60, 60, 20, 40, 46, 30], -1, 0.5 + u * 0.4);
};

// ---------- one fist ----------

const roar: Shot = (c, t, _f, me, from) => {
  const u = t - from, k = ease(u / 0.45), n = held(t, 7), s = lerp(1.18, 1.62, k), x = lerp(470, 520, k), y = lerp(150, 158, k), [fx, fy] = [lerp(96, 60, k), lerp(214, 176, k)], p = paintOf(me);
  fill(c, ramp(c, 0, 0, W, H, '#0a0d16', '#1c2130', '#0a0d16')); jolt(c, t, 0.75, 13);
  streaks(c, 26, n, [0, 0, W, H], 260, 6, 'rgba(170,200,230,0.28)', -0.12); rays(c, x, y, 'rgba(210,230,255,0.75)', n, 830);
  glow(c, HEAT, fx, fy, 250 + 90 * k, 1);
  // The arm behind him first: that is the one.
  arm(c, p, [x - 92 * s, y + 168 * s], [lerp(270, 250, k), lerp(300, 292, k)], [fx + 44, fy + 14], 122 * s * 0.92, -1);
  glow(c, HEAT, fx + 60, fy + 20, 170, 0.9);
  fist(c, fx, fy, 62 + 14 * k, Math.PI + 0.16, -1);
  for (let i = 0; i < 9; i++) { const a = hash(n + i) * TAU, d = 80 + 100 * hash(n + i * 3); surge(c, fx + Math.cos(a) * 30, fy + Math.sin(a) * 30, fx + Math.cos(a + 0.4) * d, fy + Math.sin(a + 0.4) * d, n + i, 9); }
  glow(c, LIGHT, fx, fy, 70, 0.9);
  screaming(c, me, x, y, s, -0.03 + 0.04 * Math.sin(t * 60));
  const [ex, ey] = [x + 44 * s, y - 14 * s]; glow(c, SPARK, ex, ey, 150 * s * k, 0.8); flare(c, ex + 4, ey, 12 * k, 380 * k, '120,230,255');
  spray(c, x + 60 * s, y + 80 * s, 0.1, 0.8, 260, 18, 4, clamp(u / 0.5), 'rgba(220,235,245,0.8)', 5);
  arm(c, p, [x + 120 * s, y + 176 * s], [x + 210 * s, y + 260 * s], [x + 150 * s, y + 330 * s], 118 * s, 1);
};
const passes: Shot = (c, t, _f, me, from) => {
  const u = t - from, k = u / 0.12, n = held(t, 7);
  fill(c, ramp(c, 0, 0, W, 0, '#ffde59', '#5a3b10', '#141826')); streaks(c, 40, n, [0, 0, W, H], 300, 9, 'rgba(255,240,190,0.55)');
  screaming(c, me, 650, 150, 1.2, 0.03);
  glow(c, HEAT, lerp(120, 430, k), 200, 640, 1); fist(c, lerp(60, 380, k), 200, lerp(170, 270, k), 0.02); glow(c, LIGHT, lerp(60, 400, k), 180, 300, 0.7);
  streaks(c, 18, n + 5, [0, 40, W, 310], 320, 10, 'rgba(255,255,255,0.75)');
};
const flies: Shot = (c, t, _f, me, from) => {
  const u = t - from, k = u / 0.2, n = held(t, 7), x = lerp(300, 470, k), y = 196;
  fill(c, ramp(c, 0, 0, 0, H, '#0b0d14', '#1d2230', '#0b0d14')); jolt(c, t, 0.6, 10); streaks(c, 60, n, [-100, 0, W + 200, H], 340, 7, 'rgba(190,210,235,0.3)');
  for (const [a, w] of [[0.5, 0.16], [-0.5, 0.16], [0.16, 0.1], [-0.2, 0.12]]) { c.fillStyle = 'rgba(255,214,110,0.16)'; poly(c, [x + 70, y], [x - 900, y + Math.sin(a - w) * 900], [x - 900, y + Math.sin(a + w) * 900]); } // the light cannot keep up
  glow(c, HEAT, x + 20, y, 420, 1);
  arm(c, { ...paintOf(me), light: '#ffe27a' }, [x - 640, y + 90], [x - 380, y + 40], [x - 78, y + 4], 230, 1); glow(c, HEAT, x - 60, y, 210, 1);
  fist(c, x, y, 116, 0.02); glow(c, LIGHT, x + 60, y - 20, 150, 0.8);
  for (let i = 0; i < 4; i++) wave(c, x + 130 - i * 60, y, 60 + i * 34, 7 - i * 1.3, i % 2 ? 'rgba(255,214,120,0.8)' : '#ffffff', 1.5); // the air in front of it
  for (let i = 0; i < 5; i++) surge(c, x - 80 - 200 * hash(n + i), y + (hash(n + i * 3) - 0.5) * 170, x - 420 - 200 * hash(n + i), y + (hash(n + i * 5) - 0.5) * 260, n + i, 13);
};
/** Their head from the side, looking left, with his fist in it. `deep` 0..1. */
function buried(c: Ctx, foe: Who, me: Who, deep: number, hx: number, hy: number, r: number, roll: number) {
  const fx = hx - r * lerp(1.36, 0.98, deep), fy = hy + r * 0.16;
  c.save(); c.translate(hx, hy); c.scale(-r / 100, r / 100);
  c.drawImage(wreck(foe), -334, -236, 640, 640);
  c.scale(1 - 0.13 * deep, 1 + 0.07 * deep); c.rotate(roll); c.drawImage(wreckHead(foe), -230, -240, 460, 460);
  c.restore();
  c.save(); c.translate(fx, fy); c.scale(r / 100, r / 100); c.drawImage(swung(me), -580, -80, 620, 420); c.restore();
  glow(c, HEAT, fx - r * 0.3, fy, r * 1.7, 0.85); fist(c, fx, fy, r * 0.74, -0.08); glow(c, LIGHT, fx + r * 0.4, fy - r * 0.2, r * 0.9, 0.7);
  return [fx + r * 0.6, fy] as Pt;
}
const smear: Shot = (c, t, foe, me, from) => {
  const n = held(t - from, 30); fill(c, n ? '#ffffff' : '#7a0a06'); jolt(c, t, 1, 26); rays(c, 430, 190, n ? '#8e0b19' : '#ff8a1e', n, 820);
  for (let i = 3; i >= 0; i--) { c.save(); c.globalAlpha = i ? 0.3 : 1; c.translate(-i * 34, i * 3); buried(c, foe, me, 0.4, 500, 190, 150, 0.1); c.restore(); }
  streaks(c, 30, n, [0, 0, W, H], 330, 12, n ? 'rgba(142,11,25,0.8)' : 'rgba(255,196,60,0.8)');
};
const bury: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = out(u / 0.3), n = held(t, 7);
  fill(c, ramp(c, 0, 0, W, H, '#1b0a08', '#4a1a0c', '#160606')); jolt(c, t, 1 - u * 2.4, 20); look(c, 420, 195, 1 + 0.05 * k, -0.04); rays(c, 420, 200, 'rgba(255,180,70,0.4)', n, 800);
  const at = buried(c, foe, me, 0.75 + 0.25 * k, 510, 178, 138, -0.22 - 0.06 * k);
  bleed(c, at[0] + 20, at[1] - 30, -0.7, clamp(0.08 + u * 1.5), 51, 1.3); bleed(c, at[0] + 10, at[1] + 40, 0.5, clamp(0.08 + u * 1.5), 52, 1.1);
  for (let i = 0; i < 7; i++) { const a = -1.1 + i * 0.33, d = 60 + 420 * u * (0.6 + hash(i)); c.save(); c.translate(at[0] + 40 + Math.cos(a) * d, at[1] + Math.sin(a) * d + 160 * u * u); c.rotate(i + u * 20); c.fillStyle = '#e9dcc0'; c.beginPath(); c.roundRect(-6, -8, 12, 16, 4); c.fill(); c.restore(); } // teeth
  for (const m of [1, 1.7]) wave(c, at[0], at[1], 40 + 420 * u * m, 9 * (1 - k) + 1, m > 1 ? '#ffffff' : '#ffd98a', 1.1);
};
const fold: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 2.7, y = on(s), at = joint(me, THROWN, 6, 350, y, s, 1), [fx, fy] = onto(foe, SMASHED, 0, 1, [at[0] + 10, at[1] + 6], s, -1, 0.5);
  look(c, 420, 210, 1.2 - u, 0.02); back(c, 'dark'); shade(c, 400, 110); jolt(c, t, 0.4, 8);
  actor(c, foe, fx, fy, s, SMASHED, -1, 0.5); actor(c, me, 350, y, s, THROWN, 1); glow(c, HEAT, ...at, 130, 1); glow(c, LIGHT, ...at, 44, 1); bleed(c, at[0] + 20, at[1], -0.3, 0.1 + u * 2, 61, 1);
};
const boom: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = u / 0.28, s = 2.7, y = on(s), n = held(t, 7), at = joint(me, THROWN, 6, 350, y, s, 1);
  if (u < 0.034) { fill(c, NIGHT); rays(c, ...at, FIRE, 1, 820); actor(c, me, 350, y, s, THROWN, 1, 0, '#ffffff'); return; }
  jolt(c, t, 1 - k * 0.6, 26); look(c, 440, 205, 1.1 - 0.06 * k, -0.02); back(c, 'dark'); shade(c, 350, 70);
  cut(c, at[0], at[1], 0, 60 * (1 - k), 1, ['#ff8a1e', PALE, '#ffffff'], 1100);
  for (let i = 0; i < 3; i++) wave(c, at[0] + 150 * k * (i + 1) * 0.7, at[1], (40 + 190 * out(k)) * (0.6 + i * 0.3), 12 * (1 - k) + 1, i === 1 ? '#ffd9a0' : '#ffffff', 1.5);
  actor(c, foe, 520 + 900 * u, at[1] - 10, s, LIMP, -1, 1.4); streaks(c, 26, n, [360, 120, 500, 180], 300, 8, 'rgba(255,214,170,0.6)');
  actor(c, me, 350, y, s, THROWN, 1); glow(c, HEAT, ...at, 150, 1);
  for (let i = 0; i < 18; i++) smoke(c, 'dust', 320 + 620 * hash(i) * out(k) + 60 * hash(i + 3), G - 10 - 190 * hash(i + 6) * k, 50 + 90 * hash(i + 9) * (0.6 + k), 1.1 - k * 0.5, i);
};

// ---------- from above ----------

const SANDS = still((c) => { fill(c, '#6d4a2c'); c.drawImage(DUNES(), 0, 0, W, H); for (let i = 0; i < 70; i++) { const x = hash(i) * W, y = hash(i + 100) * H, r = 1.5 + 8 * hash(i + 200) ** 3; c.fillStyle = 'rgba(12,4,0,0.5)'; c.beginPath(); c.ellipse(x + r * 0.7, y + r * 0.8, r * 1.2, r, 0.4, 0, TAU); c.fill(); c.fillStyle = '#8a6846'; poly(c, [x - r, y], [x - r * 0.3, y - r], [x + r * 0.8, y - r * 0.5], [x + r * 0.7, y + r * 0.7], [x - r * 0.4, y + r * 0.8]); } });
const above: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = held(t, 7), s = 3.1, scroll = (k: number, img: () => HTMLCanvasElement) => { const x = (t * k) % W; c.drawImage(img(), -x, 0, W + 1, H); c.drawImage(img(), W - x, 0, W, H); };
  const x = 430, y = 190, lying: Pose = [-14, -100, 40, 130, 20, -16, 30, 20, 26], over: Pose = [30, -96, 60, 96, 0, -40, 30, 30, 60];
  if (u >= 0.22 && u < 0.3) { // the light arrives before he does
    fill(c, '#cfe2f2'); rays(c, x + 60, y, '#8fb8ea', n, 800); actor(c, foe, x, y, s, lying, -1, 1.5, '#5d8cf0'); actor(c, me, x - 60, y - 20, s, over, 1, 0.4, '#9fd8ff'); cut(c, x + 40, y + 4, 0.02, 26, 1, ['#0a25d8', '#1238ff'], 380); glow(c, SPARK, x + 100, y, 130, 1); return;
  }
  scroll(2600, SANDS); streaks(c, 40, n, [0, 0, W, H], 300, 5, 'rgba(255,220,170,0.35)');
  const hit = u >= 0.3, k = clamp((u - 0.3) / 0.2);
  if (!hit) {
    c.save(); c.globalAlpha = 0.4; actor(c, foe, x + 66, y + 74, s, lying, -1, 1.5, '#000000'); c.restore(); // how high they are
    for (let i = 2; i > 0; i--) { c.save(); c.globalAlpha = 0.36 - 0.12 * i; actor(c, foe, x - i * 66, y, s, lying, -1, 1.5, '#7d0a1c'); c.restore(); }
    actor(c, foe, x, y, s, lying, -1, 1.5); bleed(c, x - 60, y, Math.PI, 0.3, n >> 1, 0.8);
    if (u > 0.12) { c.save(); c.globalCompositeOperation = 'screen'; fill(c, 'rgba(20,90,120,0.6)'); c.restore(); beam(c, t, y - 8, 30, 0); }
    return;
  }
  jolt(c, t, 1 - k * 0.5, 18); c.fillStyle = `rgba(30,8,2,${0.5 * k + 0.2})`; c.fillRect(-60, -60, W + 120, H + 120);
  if (k === 1) { const q = (u - 0.5) / 0.14; for (const m of [1, 1.5, 2.1]) wave(c, x + 70, y, 30 + 330 * out(q) * m, 11 * (1 - q) + 1, m === 1.5 ? '#ffffff' : '#ffc88a', 1); cut(c, x + 70, y + 20, 0, 22 * (1 - q), 1, ['#ff8a1e', '#ffffff']); }
  const fist = joint(me, over, 6, 0, 0, s, 1, 0.3), [hx, hy] = joint(foe, lying, 0, x, y, s, -1, 1.5);
  actor(c, foe, x, y, s, lying, -1, 1.5); wake(c, me, hx - fist[0] - 6, hy - fist[1], s, over, 1, -26, -8, 4, 0.3); actor(c, me, hx - fist[0] - 6, hy - fist[1], s, over, 1, 0.3);
  glow(c, HEAT, hx, hy, 150, 1); glow(c, LIGHT, hx, hy, 50, 1); bleed(c, hx, hy, 0.4, 0.1 + 0.5 * k, 71, 1.1); bleed(c, hx, hy, -0.7, 0.1 + 0.5 * k, 72, 0.9);
};

// ---------- through ----------

/** Still upright, and only just beginning to understand. */
const dread: Shot = (c, t, foe, _m, from) => {
  const u = t - from, k = clamp((u - 0.12) / 0.24), n = held(t, 7), p = paintOf(foe);
  c.save(); look(c, 400, 210, 1.25); c.drawImage(LOW(), 0, 0, W, H); c.restore(); fill(c, 'rgba(4,2,8,0.62)');
  c.save(); c.translate(480, 176); c.scale(-1.35, 1.35); c.translate(-334, -236);
  const dim: Paint = { color: mix(p.shade, '#0a0408', 0.2), shade: '#070206', light: mix(p.color, '#120608', 0.35), rim: mix(p.rim, CYAN, k) };
  trunk(c, dim, 1.1); head(c, foe.char, 334, 236, 101, dim, colorsOf(foe.char)[1], 'hurt', 0.02 - 0.05 * k, false, 0);
  c.fillStyle = '#ffffff'; for (const [x0, x1] of [[348, 414], [304, 330]]) poly(c, [x0, 234], [(x0 + x1) / 2, 231], [x1, 235], [(x0 + x1) / 2, 238]); // eyes screwed shut
  c.restore();
  if (k > 0) { c.save(); c.globalAlpha = k; const g = c.createLinearGradient(0, 0, 200 + 460 * k, 0); g.addColorStop(0, '#eaffff'); g.addColorStop(0.45, CYAN); g.addColorStop(1, 'rgba(79,227,255,0)'); fill(c, g); c.restore(); cut(c, 200 * k, 190, 0, 30 * k * k, 1, WHITES, 640); for (let i = 0; i < 6; i++) surge(c, -20, 60 + 270 * hash(n + i), 180 + 420 * k * hash(n + i * 3), 60 + 270 * hash(n + i * 5), n + i, 14 * k); }
};
const face: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = out(u / 0.5), n = held(t, 7), first = u < 0.1, hx = 520, hy = 168, r = 128;
  fill(c, ramp(c, 0, 0, W, H, mix('#4a0b08', '#040205', k), mix('#7a1a0c', '#0a0406', k), '#050204')); jolt(c, t, 1 - u * 2, 24); look(c, 420, 195, 1.04 + 0.04 * k, -0.03);
  const [sx, sy] = [hx - r * 0.3, hy + r * 0.16];
  if (first) { rays(c, sx, sy, '#ffffff', n, 760); }
  blot(c, hx + 24, hy, r * (1.15 + 0.3 * k), r * (1.1 + 0.3 * k), 120 * (1 - k * 0.5), 5 + n, first ? '#ffffff' : '#c3142a'); blot(c, hx + 24, hy, r * (1.05 + 0.2 * k), r * (1 + 0.2 * k), 80, 15 + n, '#2a0206');
  const at = buried(c, foe, me, 1, hx, hy, r, -0.16 - 0.05 * k);
  for (const [i, a] of [-0.35, 0.05, 0.45].entries()) bleed(c, at[0] + r * 0.9, at[1] - r * 0.2, a, clamp(0.06 + u * 1.2), 80 + i, 1.25); // out of the other side
  for (let i = 0; i < 16; i++) { const a = -0.8 + 1.6 * hash(i), d = 80 + 560 * u * (0.4 + hash(i + 5)); c.save(); c.translate(at[0] + r * 0.8 + Math.cos(a) * d, at[1] + Math.sin(a) * d); c.rotate(i + u * 14 * (hash(i) - 0.5)); c.fillStyle = i % 3 ? '#d8cbb0' : '#8e0b19'; const q = 4 + 11 * hash(i + 8); poly(c, [-q, 0], [-q * 0.2, -q * 0.7], [q, -q * 0.2], [q * 0.3, q * 0.6]); c.restore(); } // pieces
  fill(c, `rgba(2,0,4,${0.35 * k})`); glow(c, HEAT, at[0] - 60, at[1], 170, 0.6);
};

// ---------- what is under it ----------

const BONE: Paint = { color: '#d9d2ae', shade: '#4d4128', light: '#fffef0', rim: '#a8ffc0' }, TOOTH: Paint = { color: '#efe8cc', shade: '#8a7a52', light: '#ffffff', rim: '#ffffff' };
/** A layer of the x-ray, twice as fine as it is shown. */
const layer = (paint: (c: Ctx) => void) => once(() => { const [cv, c] = canvas(1000, 780); c.scale(2, 2); paint(c); return cv; });
/** A skull and what holds it up, looking left. Its face is at (110, 176) in a 500x390 picture. */
const SKULL = layer((c) => {
  c.translate(286, 170); c.scale(-146, 146); c.rotate(-0.1);
  const S = (...pts: Pt[]) => blob(pts, 6), hard = (p: Path2D, k: Paint, box: number[], line = 0.014) => mass(c, p, k, box, line, 0.02), dark = 'rgba(28,10,6,0.94)', seam = (w: number, ...pts: Pt[]) => { c.fillStyle = dark; ink(c, pts, w, 0.4); };
  for (let i = 0; i < 5; i++) { // the neck, bent back
    c.save(); c.translate(-0.42 - i * 0.045 + i * i * 0.012, 0.58 + i * 0.235); c.rotate(0.2 - i * 0.07);
    hard(S([-0.22, -0.09], [0.16, -0.1], [0.2, 0], [0.16, 0.1], [-0.2, 0.1], [-0.24, 0]), BONE, [-0.2, 0.1, 0.16, -0.1]); hard(S([-0.2, -0.05], [-0.48, 0.02], [-0.52, 0.1], [-0.2, 0.07]), BONE, [-0.4, 0.1, -0.2, -0.05]); c.restore();
  }
  hard(S([-0.95, 1.5], [-0.4, 1.36], [0.1, 1.5], [0.75, 1.42], [1.1, 1.52], [0.8, 1.6], [0.1, 1.64], [-0.4, 1.52], [-0.9, 1.64]), BONE, [0, 1.7, 0.1, 1.36]); // collar bone
  for (let i = 0; i < 3; i++) hard(S([-0.6 - i * 0.1, 1.74 + i * 0.2], [0.1, 1.68 + i * 0.2], [0.8 + i * 0.05, 1.8 + i * 0.2], [0.78, 1.88 + i * 0.2], [0.1, 1.78 + i * 0.2], [-0.6, 1.84 + i * 0.2]), BONE, [0, 1.95, 0, 1.6]);
  hard(S([0.62, -0.26], [0.7, -0.5], [0.54, -0.86], [0.12, -1.07], [-0.42, -1.02], [-0.86, -0.68], [-1.02, -0.2], [-0.9, 0.18], [-0.56, 0.38], [-0.14, 0.32], [0.2, 0.22], [0.64, 0.12], [0.76, -0.06]), BONE, [-0.7, 0.4, 0.3, -0.95]);
  // The jaw has come loose.
  c.save(); c.translate(-0.24, 0.3); c.rotate(0.2); c.translate(0.24 - 0.08, -0.3 + 0.1);
  hard(S([-0.36, 0.22], [-0.24, 0.3], [-0.14, 0.2], [-0.04, 0.42], [0.06, 0.68], [0.3, 0.78], [0.62, 0.78], [0.88, 0.72], [0.95, 0.92], [0.84, 1.12], [0.46, 1.16], [0.04, 1.04], [-0.22, 0.72]), BONE, [0, 1.2, 0.3, 0.5]);
  for (let i = 0; i < 7; i++) { if (i === 5) continue; const x = 0.24 + i * 0.093; hard(S([x, 0.8], [x + 0.005, 0.66 - (i === 4 ? 0.05 : 0)], [x + 0.075, 0.66], [x + 0.08, 0.8]), TOOTH, [x, 0.8, x + 0.05, 0.64], 0.01); }
  seam(0.03, [0.4, 0.82], [0.46, 0.94], [0.4, 1.02], [0.48, 1.16]); c.restore();
  hard(S([0.26, -0.12], [0.66, -0.18], [0.8, -0.02], [0.82, 0.12], [0.93, 0.36], [0.94, 0.52], [0.6, 0.6], [0.26, 0.52], [0.08, 0.34], [0.1, 0.06]), BONE, [0.1, 0.6, 0.7, -0.1]);
  hard(S([0.44, 0.18], [0.24, 0.16], [-0.12, 0.13], [-0.36, 0.16], [-0.34, 0.24], [-0.1, 0.24], [0.2, 0.32], [0.42, 0.34]), BONE, [0, 0.34, 0.1, 0.12]); // cheek
  c.fillStyle = dark; c.fill(S([0.34, 0.0], [0.42, -0.14], [0.62, -0.15], [0.72, 0], [0.66, 0.15], [0.46, 0.18])); c.fill(S([0.84, 0.1], [0.74, 0.32], [0.82, 0.37], [0.93, 0.34])); c.fill(S([-0.52, 0.22], [-0.44, 0.16], [-0.38, 0.24], [-0.46, 0.3]));
  for (let i = 0; i < 7; i++) { if (i === 6) continue; const x = 0.3 + i * 0.09; hard(S([x, 0.5], [x + 0.003, 0.68 + (i === 5 ? 0.05 : 0)], [x + 0.072, 0.68], [x + 0.078, 0.5]), TOOTH, [x, 0.7, x + 0.05, 0.5], 0.01); }
  hard(S([0.3, -0.18], [0.5, -0.27], [0.74, -0.24], [0.8, -0.14], [0.62, -0.13], [0.4, -0.12]), BONE, [0.4, -0.1, 0.5, -0.28]); // brow
  c.strokeStyle = 'rgba(70,48,24,0.75)'; c.lineWidth = 0.012; c.lineJoin = 'round'; // where it grew together
  for (const line of [[[-0.1, -1.05], [-0.16, -0.7], [-0.08, -0.4], [-0.2, -0.1], [-0.12, 0.2]], [[-0.95, -0.4], [-0.72, -0.3], [-0.6, 0], [-0.62, 0.3]]] as Pt[][]) { c.beginPath(); for (let i = 0; i < line.length - 1; i++) for (let j = 0; j < 9; j++) { const q = j / 9; c.lineTo(lerp(line[i][0], line[i + 1][0], q) + (hash(i * 9 + j) - 0.5) * 0.045, lerp(line[i][1], line[i + 1][1], q)); } c.stroke(); }
  c.fillStyle = 'rgba(110,12,14,0.5)'; for (let i = 0; i < 26; i++) { const x = 0.05 + 0.8 * hash(i), y = 0.2 + 0.5 * hash(i + 30), q = 0.02 + 0.06 * hash(i + 60) ** 2; c.beginPath(); c.ellipse(x, y, q, q * 1.8, 0.2, 0, TAU); c.fill(); }
});
/** Where the bone gives: from the face backward. */
const CRACKS: Pt[][] = Array.from({ length: 11 }, (_, i) => { const a = -0.95 + i * 0.2, pts: Pt[] = [[128, 168]]; let d = 0; for (let j = 0; j < 7; j++) { d += 14 + 24 * hash(i * 7 + j); const b = a + (hash(i * 11 + j) - 0.5) * 0.5; pts.push([128 + Math.cos(b) * d, 168 + Math.sin(b) * d]); } return pts; });
/** His arm, and everything in it. The knuckles are at (470, 160) in a 500x390 picture. */
const ARM = layer((c) => {
  const flesh = blob([[-20, 96], [90, 92], [210, 112], [318, 120], [350, 104], [420, 96], [468, 112], [484, 150], [476, 204], [430, 226], [352, 216], [310, 206], [200, 236], [90, 262], [-20, 274]], 5);
  c.save(); c.shadowColor = '#5dff9a'; c.shadowBlur = 26; c.fillStyle = 'rgba(96,230,140,0.34)'; c.fill(flesh); c.restore();
  c.save(); c.clip(flesh); const g = c.createLinearGradient(0, 90, 0, 270); g.addColorStop(0, 'rgba(190,255,205,0.6)'); g.addColorStop(0.3, 'rgba(110,235,150,0.18)'); g.addColorStop(0.8, 'rgba(40,150,90,0.25)'); g.addColorStop(1, 'rgba(180,255,200,0.5)'); c.fillStyle = g; c.fillRect(-20, 60, 540, 240);
  c.strokeStyle = 'rgba(200,255,215,0.35)'; c.lineWidth = 1.6; for (let i = 0; i < 16; i++) { const y = 104 + i * 10; c.beginPath(); c.moveTo(-10, y + 6); c.bezierCurveTo(100, y - 14 + hash(i) * 26, 210, y + 10 * hash(i + 4), 320, 130 + i * 4.6); c.stroke(); } c.restore();
  c.strokeStyle = '#c9ffd8'; c.lineWidth = 2.4; c.stroke(flesh);
  const pale: Paint = { color: '#c8f5cf', shade: '#3f8f5c', light: '#ffffff', rim: '#ffffff' }, bone = (a: Pt, b: Pt, w: number) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); c.save(); c.translate(...a); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); mass(c, blob([[0, -w], [w, -w * 0.7], [l * 0.5, -w * 0.42], [l - w, -w * 0.72], [l, -w * 1.02], [l + w * 0.45, -w * 0.3], [l + w * 0.3, w * 0.4], [l, w], [l - w, w * 0.7], [l * 0.5, w * 0.44], [w, w * 0.7], [0, w], [-w * 0.4, 0]], 5), pale, [l * 0.4, w, l * 0.5, -w], 1.4, 1.5); c.restore(); };
  bone([-60, 150], [306, 140], 15); bone([-60, 214], [304, 184], 12);
  for (const [i, [x, y, r]] of [[326, 134, 11], [330, 156, 12], [326, 178, 11], [344, 188, 9], [350, 142, 11], [352, 164, 11]].entries()) mass(c, blob(Array.from({ length: 9 }, (_, j) => { const a = (j / 9) * TAU, d = r * (0.85 + 0.35 * hash(i * 9 + j)); return [x + Math.cos(a) * d, y + Math.sin(a) * d] as Pt; }), 5), pale, [x, y + r, x, y - r], 1.4, 1.5);
  for (const [i, y] of [120, 142, 164, 186].entries()) { const k = [466, 474, 470, 456][i]; bone([366, 138 + i * 15], [k - 26, y], 7); bone([k - 14, y + 2], [k - 6, y + 22], 6.5); bone([k - 14, y + 27], [k - 44, y + 24], 5); }
  bone([352, 192], [396, 208], 7); bone([404, 208], [440, 200], 6);
});
const inkOfLayer = (img: () => HTMLCanvasElement, color: string) => once(() => shadowOf(img(), color));
const SKULL_K = inkOfLayer(SKULL, '#050308'), SKULL_W = inkOfLayer(SKULL, '#ffffff'), SKULL_R = inkOfLayer(SKULL, '#ff2430'), SKULL_C = inkOfLayer(SKULL, '#2affd0'), ARM_K = inkOfLayer(ARM, '#050308'), ARM_W = inkOfLayer(ARM, '#ffffff');
const FILM = still((c) => { fill(c, '#020a06'); const g = c.createRadialGradient(430, 190, 40, 420, 200, 520); g.addColorStop(0, '#1f6a3e'); g.addColorStop(0.5, '#0d3420'); g.addColorStop(1, '#020805'); fill(c, g); for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(160,255,190,0.09)' : 'rgba(0,0,0,0.28)'; const r = 0.6 + 3 * hash(i + 5) ** 5; c.fillRect(hash(i) * W, hash(i + 1000) * H, r, r * (1 + 6 * hash(i + 9) ** 6)); } streaks(c, 40, 4, [0, 0, W, H], 260, 3, 'rgba(0,0,0,0.35)'); streaks(c, 26, 60, [0, 0, W, H], 300, 1.4, 'rgba(150,255,190,0.12)'); });
/** Everything in its place: `push` is how far the arm is in, 0..1. */
const place = (c: Ctx, img: () => HTMLCanvasElement, skull: boolean, push: number, dx = 0) => (skull ? c.drawImage(img(), 330 + push * 6 + dx, -8, 500, 390) : c.drawImage(img(), -36 + push * 20 + dx, 12, 500, 390));
const cracked = (c: Ctx, k: number, w: number, color: string, push: number) => { c.save(); c.translate(330 + push * 6, -8); c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; for (const [i, line] of CRACKS.entries()) { const n = Math.floor(clamp(k * 1.3 - i * 0.03) * line.length); if (n < 2) continue; c.lineWidth = w * (1 - (i % 3) * 0.24); c.beginPath(); line.slice(0, n).forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); } c.restore(); };
/** Four pictures of the same thing, none of them for long. */
const negatives: Shot = (c, t, _f, _m, from) => {
  const n = calm ? 3 : [2, 1, 3, 0, 4][held(t - from, 15)] ?? 5; jolt(c, t, 1, 14); // night, blood, and then the light
  if (n === 0 || n === 2) { // paper, or night
    const [bg, fg] = n ? [NIGHT, '#ffffff'] : ['#ffffff', '#050308'];
    fill(c, bg); rays(c, 450, 170, fg, n, 800); blot(c, 590, 160, 190, 170, 90, 3 + n, fg); place(c, n ? ARM_W : ARM_K, false, 0.4); place(c, n ? SKULL_K : SKULL_W, true, 0.4); cracked(c, 0.7, 4, fg, 0.4); streaks(c, 26, n, [0, 0, 400, H], 160, 8, fg); return;
  }
  if (n === 4) { fill(c, '#d6ffe0'); rays(c, 450, 170, '#1f9a58', 1, 800); place(c, ARM_K, false, 0.6); place(c, SKULL_K, true, 0.6); return; }
  fill(c, ramp(c, 0, 0, W, 0, '#ff2a1a', '#b00812', '#2a0004')); rays(c, 450, 170, 'rgba(40,0,4,0.8)', n, 800); cut(c, 200, 166, 0.01, n === 3 ? 66 : 44, 1, ['#ff5a2a', '#ffd0a0', '#ffffff'], 420); place(c, SKULL, true, 0.5); c.save(); c.globalCompositeOperation = 'multiply'; fill(c, '#ff5a48'); c.restore(); cracked(c, 0.8, 4, '#2a0004', 0.5); glow(c, LIGHT, 444, 166, 130, 1);
};
const xray: Shot = (c, t, _f, _m, from) => {
  const u = t - from, k = u / 1.25, push = 0.5 + 0.5 * ease(k), first = clamp(1 - u / 0.25), last = clamp((u - 0.95) / 0.3), n = held(t, 7);
  jolt(c, t, first * 0.8 + last * 0.5, 16); look(c, 430, 192, 1.02 + 0.08 * k, -0.02); c.drawImage(FILM(), -20, -10, W + 40, H + 20);
  glow(c, GREEN, 560, 170, 300 + 20 * Math.sin(t * 40), 0.55);
  // Skin is a rumor.
  c.fillStyle = 'rgba(90,220,140,0.2)'; c.strokeStyle = 'rgba(190,255,210,0.55)'; c.lineWidth = 2; const skin = blob([[470, 30], [560, -18], [680, -2], [764, 70], [780, 170], [742, 250], [770, 300], [900, 350], [900, 460], [420, 460], [440, 380], [560, 320], [520, 300], [470, 290], [446, 230], [440, 150], [446, 80]], 5); c.fill(skin); c.stroke(skin);
  const off = 3 + 9 * first + 10 * last;
  c.save(); c.globalAlpha = 0.5; place(c, SKULL_R, true, push, off); place(c, SKULL_C, true, push, -off); c.restore(); place(c, SKULL, true, push);
  cracked(c, 0.35 + 0.65 * ease(k * 1.2), 5, '#1a0806', push); cracked(c, 0.35 + 0.65 * ease(k * 1.2), 1.6 + 3 * last, last > 0 ? '#ffffff' : '#c9ffd8', push);
  place(c, ARM, false, push);
  for (let i = 0; i < 24; i++) { const a = -1.2 + 2.4 * hash(i), d = 26 + (50 + 170 * hash(i + 3)) * (0.35 + 0.65 * out(k)), x = 452 + Math.cos(a) * d, y = 164 + Math.sin(a) * d, r = 2 + 8 * hash(i + 6) ** 2; c.save(); c.translate(x, y); c.rotate(i * 2 + u * (hash(i) - 0.5) * 3); c.fillStyle = i % 4 ? '#e9f5d6' : '#7a1210'; poly(c, [-r, 0], [-r * 0.2, -r * 0.8], [r, -r * 0.3], [r * 0.4, r * 0.7]); c.restore(); } // slowly, all of it
  for (let i = 0; i < 3; i++) { const q = (k * 1.4 + i / 3) % 1; c.globalAlpha = (1 - q) * 0.5; wave(c, 452, 166, 30 + 420 * q, 5 * (1 - q) + 0.5, '#d6ffe0', 0.9); c.globalAlpha = 1; }
  glow(c, LIGHT, 450, 166, 46 + 26 * Math.sin(t * 50) ** 2 + 900 * last ** 3, 0.9);
  for (let y = held(t, 7) % 4; y < H; y += 4) { c.fillStyle = 'rgba(0,14,6,0.16)'; c.fillRect(-40, y, W + 80, 1.6); }
  if (hash(n) > 0.8) { c.fillStyle = 'rgba(200,255,215,0.14)'; c.fillRect(-40, hash(n + 3) * H, W + 80, 26); } // a bad film
};
const GREEN = halo('80,255,150');
const whiteout: Shot = (c, t, _f, _m, from) => { const u = t - from; fill(c, u < 0.067 ? '#ff7a2a' : '#ffffff'); if (u < 0.067) { rays(c, 440, 170, '#fff3bf', 1, 820); place(c, SKULL_W, true, 1); } };

// ---------- the last of it ----------

/** The dust comes down. His hand is still warm. */
const cooling: Shot = (c, t, _f, me, from) => {
  const u = t - from, k = u / 0.55, s = 3.4, x = 350, y = 226, pose = lerpPose(THROWN, [40, -60, 60, 60, 30, -56, 20, 50, 58], ease(k * 1.1)), at = joint(me, pose, 6, x, y, s, 1), n = held(t, 7);
  jolt(c, t, 0.7 - k * 0.6, 12); look(c, 410, 205, 1.12 - 0.04 * k); c.drawImage(LOW(), -40, -20, W + 80, H + 40);
  for (let i = 0; i < 12; i++) smoke(c, i % 3 ? 'dust' : 'ash', 200 + 640 * hash(i) + 60 * k, 300 - 190 * hash(i + 6) * (0.4 + k * 0.6), 80 + 110 * hash(i + 9), 0.95 - k * 0.2, i);
  shade(c, x, 90, 322, 0.5); glow(c, HEAT, ...at, 260 * (1 - k * 0.6), 1);
  actor(c, me, x, y, s, pose, 1); actorLit(c, me, x, y, s, pose, 1 - k);
  glow(c, HEAT, ...at, 90 * (1.2 - k), 1); glow(c, LIGHT, ...at, 34 * (1 - k), 1);
  for (let i = 0; i < 7; i++) { const q = (u * 1.6 + i / 7) % 1; smoke(c, 'ash', at[0] + Math.sin(q * 5 + i) * 10, at[1] - 90 * q, 10 + 26 * q, (1 - q) * 0.5, i); } // it steams
  for (let i = 0; i < 9; i++) smoke(c, 'dust', 60 + 760 * hash(i + 40) + 90 * k, 352 - 60 * hash(i + 46), 70 + 90 * hash(i + 49), 1, i);
  if (u < 0.3) for (let i = 0; i < 4; i++) surge(c, ...at, at[0] + (hash(n + i) - 0.5) * 160, at[1] + (hash(n + i * 3) - 0.5) * 130, n + i, 8 * (1 - u / 0.3));
  if (u < 0.12) fill(c, `rgba(255,255,255,${1 - u / 0.12})`);
};
const actorLit = (c: Ctx, me: Who, x: number, y: number, s: number, pose: Pose, a: number) => { if (a <= 0) return; c.save(); c.globalAlpha = a * 0.7; actor(c, me, x, y, s, pose, 1, 0, PALE); c.restore(); };
/** They do not touch the ground for a long time. When they do it costs them. */
const skim: Shot = (c, t, foe, _m, from) => {
  const u = t - from, n = held(t, 7), speed = 3400, hits = [0.26, 0.56], last = hits.filter((h) => u >= h).pop(), since = last === undefined ? 1 : u - last, s = 2.7, up = Math.abs(Math.sin(clamp(u < 0.26 ? 0.5 + u / 0.52 : u < 0.56 ? (u - 0.26) / 0.3 : (u - 0.56) / 0.5) * Math.PI)), x = 380 + 60 * u, y = 276 - 60 * up;
  jolt(c, t, clamp(1 - since / 0.2), 16);
  c.save(); c.translate(-((t * 260) % 300), 0); c.drawImage(LOW(), 0, 0, W * 1.4, H); c.restore();
  c.fillStyle = ramp(c, 0, 300, 0, H, '#7d5836', '#2b1a10'); c.fillRect(-60, 300, W + 120, 120);
  streaks(c, 46, n, [-100, 300, W + 200, 100], 300, 5, 'rgba(255,214,160,0.35)'); streaks(c, 30, n + 9, [-100, 298, W + 200, 100], 260, 6, 'rgba(24,10,4,0.5)'); streaks(c, 18, n + 4, [0, 20, W, 270], 320, 3, 'rgba(255,230,200,0.22)');
  for (const h of hits) if (u >= h) { const q = (u - h) / 0.5, bx = 430 - (u - h) * speed * 0.55; if (q < 1 && bx > -500) { burst(c, bx, 330, 170, clamp(q), h * 100, 14); bleed(c, bx, 316, -2.2, clamp(q), 9, 1); } }
  shade(c, x, 70, 330, 0.25 + 0.25 * (1 - up));
  for (let i = 0; i < 7; i++) { const q = hash(n + i), l = 260 + 420 * hash(n + i * 3); c.fillStyle = i % 2 ? 'rgba(142,11,25,0.75)' : 'rgba(84,5,14,0.8)'; const yy = 318 + 22 * q; poly(c, [x + 40, yy], [x - 60, yy - 2 - 4 * q], [x - l, yy + 3], [x - 80, yy + 3 + 4 * q]); } // what they leave on the sand
  for (let i = 3; i > 0; i--) { c.save(); c.globalAlpha = 0.3 - 0.07 * i; actor(c, foe, x - i * 52, y - 3 * i, s, LIMP, -1, 1.5, '#7d0a1c'); c.restore(); }
  for (let i = 0; i < 4; i++) { const q = hash((n >> 1) + i * 5); gush(c, x - 30, y - 10 + 14 * i, Math.PI + 0.16 * (q - 0.3), 190 + 150 * q, 0.2 + 0.3 * q, i + (n >> 1)); }
  spray(c, x - 40, y, Math.PI - 0.12, 0.3, 480, 22, n >> 1, 0.5, RED, 8); actor(c, foe, x, y, s, LIMP, -1, 1.5 + 0.35 * clamp(1 - since / 0.2));
  if (since < 0.1) { cut(c, x, 326, 0, 14 * (1 - since * 9), 1, WHITES, 500); }
};
// ---------- too late ----------

/** What finally stops them: a tower that had been standing all this time. */
const WALL = still((c) => {
  c.drawImage(LOW(), 0, 0, W, H);
  c.save(); c.beginPath(); for (const p of [[66, 400], [58, -10], [748, -10], [756, 62], [732, 98], [750, 150], [742, 400]] as Pt[]) c.lineTo(...p); c.clip();
  fill(c, ramp(c, 58, 0, 756, 0, '#19161a', '#37302d', '#4f443a', '#2f2826', '#151214'));
  c.globalAlpha = 0.5; c.drawImage(DUNES(), 0, 0, W, H); c.globalAlpha = 1;
  for (let i = -1; i < 6; i++) {
    const y = 20 + i * 72;
    c.fillStyle = 'rgba(6,4,8,0.7)'; c.fillRect(0, y + 58, W, 5); c.fillStyle = 'rgba(255,222,180,0.16)'; c.fillRect(0, y + 63, W, 1.4);
    for (let j = 0; j < 9; j++) {
      const x = 80 + j * 76, n = i * 9 + j + 20, w = 40, h = 40 - 14 * +(hash(n) > 0.8);
      c.fillStyle = '#060509'; poly(c, [x, y], [x + w, y + 3 * hash(n + 3)], [x + w, y + h], [x, y + h]);
      c.fillStyle = 'rgba(255,214,164,0.22)'; c.fillRect(x - 3, y + h, w + 6, 2.2); c.fillRect(x + w, y, 1.4, h);
      if (hash(n + 5) > 0.5) { c.fillStyle = 'rgba(120,170,190,0.28)'; poly(c, [x, y + h], [x + w * hash(n + 6), y + h], [x, y + h * hash(n + 7)]); } // what is left of the glass
      c.fillStyle = `rgba(6,4,8,${0.1 + 0.2 * hash(n + 8)})`; c.fillRect(x + w * hash(n + 9), y + h, 5 + 9 * hash(n + 2), 30 + 90 * hash(n + 4)); // rain has run down it for years
    }
  }
  c.fillStyle = 'rgba(255,190,110,0.5)'; for (let y = -10; y < 400; y += 9) c.fillRect(740 + 6 * hash(y + 11), y, 2, 6 * hash(y + 12));
  c.restore();
  const g = c.createRadialGradient(430, 190, 120, 430, 190, 480); g.addColorStop(0, 'rgba(6,4,8,0)'); g.addColorStop(1, 'rgba(6,4,8,0.72)'); fill(c, g);
});
const STRUCK: Pt = [430, 188], EMBED: Pose = [-6, -106, -10, 110, -12, -30, 28, 34, 34];
/** Where they went in: `k` how far it has broken, `r` how wide. */
function crater(c: Ctx, k: number, r: number) {
  const [x, y] = STRUCK;
  wire(c, net(x, y, [0.34, 0.62, 1, 1.5].map((q) => q * r * k), 15, 4, 0.82), [['rgba(5,3,7,0.95)', 7], ['rgba(255,226,186,0.4)', 1.6]]);
  blot(c, x, y, r * 0.5 * k, r * 0.46 * k, r * 0.24, 6, '#070509');
  for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + 0.2 * hash(i), d = r * k * (0.46 + 0.2 * hash(i + 3)); boulder(c, i, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.86, r * (0.05 + 0.08 * hash(i + 6)), a); }
}
const rubble = (c: Ctx, k: number, seed: number, far = 420) => { const [x, y] = STRUCK; for (let i = 0; i < 20; i++) { const a = hash(seed + i) * TAU, d = far * out(k) * (0.35 + hash(seed + i + 4)), r = (4 + 17 * hash(seed + i + 8) ** 2) * (1 + k); if (k < 1) boulder(c, i, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 + 200 * k * k, r, i + k * 6); } };
const HOLE_INKS: Ink[] = [{ bg: NIGHT, blot: '#ffffff', rays: '#ffffff', me: NIGHT, foe: NIGHT }, { bg: '#ffffff', blot: FIRE, rays: NIGHT, me: NIGHT, foe: NIGHT }, { bg: NIGHT, blot: CYAN, rays: ICE, me: NIGHT, foe: NIGHT }];
const crash: Shot = (c, t, foe, _m, from) => {
  const u = t - from, v = u - 0.067, n = held(t, 7), [x, y] = STRUCK, s = 2.9, k = clamp(v / 0.4);
  if (v < -1e-6) {
    c.drawImage(WALL(), 0, 0, W, H); streaks(c, 60, n, [-100, 0, W + 200, H], 420, 5, 'rgba(255,226,186,0.4)');
    for (let i = 4; i >= 0; i--) actor(c, foe, 250 - i * 70, y + i * 5, s, LIMP, -1, 1.5, i ? `rgba(125,10,28,${0.5 - i * 0.1})` : undefined);
    return;
  }
  strobe(c, v, STRUCK, HOLE_INKS, (ink) => {
    actor(c, foe, x, y, s, EMBED, -1, -0.05, ink?.foe);
    if (ink) return;
    rubble(c, k, 3);
    for (const m of [1, 1.7]) if (k * m < 1) { c.globalAlpha = 1 - k * m; wave(c, x, y, 420 * out(k * m), 14 * (1 - k * m) + 1, '#ffe9c8', 0.9); c.globalAlpha = 1; }
    for (let i = 0; i < 12; i++) { const a = hash(i) * TAU, d = 90 + 330 * out(k) * hash(i + 3); smoke(c, 'dust', x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 60 + 120 * k * hash(i + 6), 1.1 - k, i); }
  }, () => { look(c, x, y, 1.16 - 0.05 * k); c.drawImage(WALL(), 0, 0, W, H); crater(c, 0.8 + 0.2 * out(k), 190); bleed(c, x, y, 0.4, 0.3 + 0.3 * k, 21, 0.8); }, 5);
};
/** The tower from far away: `lean` it, or take it apart, piece by piece, by `gone`. */
function tower(c: Ctx, x: number, y: number, h: number, gone = 0) {
  const w = h * 0.56, [cols, rows] = [6, 8];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const n = i * rows + j, k = clamp(gone * 1.5 - 0.12 * hash(n) - 0.1 * (rows - 1 - j) / rows), dx = (i - (cols - 1) / 2) / cols, q = out(k);
    c.save();
    c.translate(x + (dx + dx * 2.6 * q + (hash(n + 5) - 0.5) * 0.7 * q) * w, y - h * (1 - (j + 0.5) / rows) - h * 0.5 * q * hash(n + 9) + h * 0.9 * k * k);
    c.rotate((hash(n + 2) - 0.5) * 5 * k);
    c.drawImage(WALL(), (66 + i * 112) * K, j * 48 * K, 112 * K, 48 * K, -w / cols / 2 - 0.4, -h / rows / 2 - 0.4, w / cols + 0.8, h / rows + 0.8);
    c.restore();
  }
}
const MIST = halo('150,186,200');
const FOOT = 322, FAR_OFF = [572, 332, 318] as const; // where he stands, and where it does
const STILL: Pose = [3, -12, 14, 10, 22, -10, 8, 12, 12];
/** He has already turned around. */
const turned: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = u / 0.45, [x, y, h] = FAR_OFF, s = 3.2, pose = lerpPose(THROWN, STILL, ease(k * 1.4)), n = held(t, 7), mx = 232, my = FOOT - 30 * s;
  look(c, 400, 196, 1.02 + 0.05 * k); c.drawImage(LOW(), -40, -20, W + 80, H + 40);
  fill(c, 'rgba(3,22,32,0.5)'); glow(c, MIST, x, y - h * 0.5, 330, 0.85); // the dust it is still settling in
  tower(c, x, y, h); c.fillStyle = 'rgba(255,206,140,0.6)'; c.fillRect(x + h * 0.275, y - h * 0.98, 1.6, h);
  blot(c, x + 4, y - h * 0.52, 17, 15, 12, 6, '#060409'); wire(c, net(x + 4, y - h * 0.52, [12, 24, 40], 11, 4), [['rgba(5,3,7,0.9)', 2]]); actor(c, foe, x + 4, y - h * 0.52, 0.42, EMBED, -1, -0.05);
  for (let i = 0; i < 12; i++) smoke(c, 'dust', x - 120 + 240 * hash(i) + 20 * k, y - 60 * hash(i + 4), 40 + 60 * hash(i + 8), 0.85, i);
  fill(c, 'rgba(3,22,32,0.16)');
  shade(c, mx, 84, FOOT + 3, 0.6); glow(c, SPARK, mx, my, 190, 0.45);
  actor(c, me, mx, my, s, pose, -1); const at = joint(me, pose, 6, mx, my, s, -1);
  glow(c, HEAT, ...at, 74 * (1.1 - 0.5 * k), 0.9);
  for (let i = 0; i < 6; i++) { const q = (u * 1.5 + i / 6) % 1; smoke(c, 'ash', at[0] + Math.sin(q * 5 + i) * 8, at[1] - 80 * q, 8 + 20 * q, (1 - q) * 0.5, i); } // it steams
  for (let i = 0; i < 4; i++) { const a = hash(n * 3 + i) * TAU; surge(c, mx + Math.cos(a) * 24, my + Math.sin(a) * 60, mx + Math.cos(a + 0.5) * 74, my + Math.sin(a + 0.5) * 100, n + i, 6); }
  for (let i = 0; i < 40; i++) { const q = (hash(i) + t * (0.3 + 0.5 * hash(i + 3))) % 1; c.fillStyle = 'rgba(214,200,184,0.5)'; c.fillRect(hash(i + 7) * W + 30 * Math.sin(q * 6 + i), H * q, 2, 2); } // ash, in no hurry
};
/** Only his eyes. */
const glance: Shot = (c, t, _f, me, from) => {
  const u = t - from, k = u / 0.35, p = paintOf(me), n = held(t, 7), lit = clamp((u - 0.17) / 0.05), s = lerp(2.5, 2.75, ease(k));
  fill(c, ramp(c, 0, 0, W, H, '#020509', '#06212c', '#020509')); jolt(c, t, lit * 0.5, 8);
  if (lit) rays(c, 430, 196, 'rgba(79,227,255,0.35)', n, 800);
  bust(c, me, 372, 214, s, 'calm', -0.03, { color: mix(p.shade, '#040308', 0.35), shade: '#030206', light: mix(p.color, '#040308', 0.35), rim: mix(p.color, CYAN, lit) }, 0.9 + 0.3 * lit);
  glow(c, SPARK, 420, 200, 420 * lit, 0.5);
  if (lit) { cut(c, 430, 192, -0.02, 22 * (1.25 - k), 1, [CYAN, '#ffffff'], 900); for (let i = 0; i < 6; i++) surge(c, 400 + (hash(n + i) - 0.5) * 300, 192, 400 + (hash(n + i + 5) - 0.5) * 760, 192 + (hash(n + i * 3) - 0.5) * 300, n + i, 10); }
  c.fillStyle = '#000000'; c.fillRect(-60, -60, W + 120, 120 + 14 * (1 - k)); c.fillRect(-60, H - 60 - 14 * (1 - k), W + 120, 200);
};
/** Everything he threw, all this time, arrives: twelve of them, faster and faster, and nobody is there. */
const BLOWS = Array.from({ length: 12 }, (_, i) => 0.84 * (1 - (1 - i / 12) ** 1.3)), blowOf = (i: number) => { const a = i * 2.4 + 0.7; return [STRUCK[0] + Math.cos(a) * (14 + 26 * hash(i)), STRUCK[1] - 10 + Math.sin(a) * 48, a] as const; };
const HURTS: Pose[] = [[-44, -130, 30, 70, 70, -20, 50, 60, 20], [36, -70, 60, 100, 40, 30, 20, 64, 30], [-20, -150, 10, 140, -20, -50, 20, 20, 60], [14, -110, -30, 60, 96, -36, 40, 50, 8]];
const LATE_INKS = [[NIGHT, '#ffffff', FIRE], [NIGHT, FIRE, '#ffffff'], [NIGHT, '#ffffff', '#d4121c'], [NIGHT, CYAN, '#ffffff']]; // always on night: there are twelve of them in less than a second
/** His fist again, made of nothing but light. */
const GHOST = once(() => {
  const img = FIST(), [cv, c] = canvas(img.width, img.height);
  c.drawImage(img, 0, 0);
  for (const [how, color] of [['color', '#25c4ff'], ['multiply', '#d9f6ff'], ['screen', '#0c5f8c']] as [GlobalCompositeOperation, string][]) { c.globalCompositeOperation = how; c.fillStyle = color; c.fillRect(0, 0, cv.width, cv.height); }
  c.globalCompositeOperation = 'destination-in'; c.drawImage(img, 0, 0);
  return cv;
}), GHOST_C = once(() => shadowOf(FIST(), ICE));
const ghost = (c: Ctx, x: number, y: number, r: number, ang: number, a: number) => { c.save(); c.globalAlpha = clamp(a); c.translate(x, y); c.rotate(ang); c.scale(r / 100, (r / 100) * (Math.cos(ang) < 0 ? -1 : 1)); c.drawImage(GHOST_C(), -219, -131, 354, 262); c.drawImage(GHOST(), -210, -125, 340, 250); c.restore(); };
const late: Shot = (c, t, foe, _m, from) => {
  const u = t - from, i = Math.max(0, BLOWS.filter((b) => u >= b - 1e-6).length - 1), since = u - BLOWS[i], n = held(t, 7), [x, y] = STRUCK, s = 2.9, [px, py, a] = blowOf(i), pose = HURTS[i % 4], tilt = (hash(i + 3) - 0.5) * 0.06, z = 1.14 + 0.024 * i, end = clamp((u - 0.82) / 0.1);
  if (since < 0.034 && i % 4 === 0 && !calm) {
    const [bg, mark, man] = LATE_INKS[i % 4];
    fill(c, bg); c.save(); look(c, x, y, z * 1.1, tilt); rays(c, px, py, mark, i, 900); blot(c, px, py, 130, 112, 70, i, mark); actor(c, foe, x + Math.cos(a) * 12, y + Math.sin(a) * 9, s, pose, -1, tilt * 2, man); c.restore(); return;
  }
  jolt(c, t, 1 - since / 0.14, 20); look(c, x, y, z, tilt); c.drawImage(WALL(), 0, 0, W, H); crater(c, 1, 190 + 17 * i);
  fill(c, 'rgba(3,24,36,0.42)'); glow(c, HEAT, px, py, 200 + 14 * i, 1);
  bleed(c, x, y, a, clamp(0.15 + since * 3), 30 + i, 0.8);
  actor(c, foe, x + Math.cos(a) * 12, y + Math.sin(a) * 9, s, pose, -1, tilt * 2);
  for (let j = Math.max(0, i - 3); j < Math.min(12, i + 3); j++) { // hands, and no one they belong to
    const q = u - BLOWS[j], [hx, hy, b] = blowOf(j), far = q < 0 ? -q * 3400 : Math.min(q, 0.05) * -240; if (q < -0.09 || q > 0.2) continue;
    if (q < 0) cut(c, hx - Math.cos(b) * (far + 130), hy - Math.sin(b) * (far + 130), b, 12, 1, [CYAN, '#ffffff'], 190);
    ghost(c, hx - Math.cos(b) * (46 + far), hy - Math.sin(b) * (46 + far), 58, b, q < 0 ? 0.9 : 1 - q / 0.2);
    if (q >= 0) { c.globalAlpha = 1 - q / 0.2; wave(c, hx, hy, 30 + 200 * out(q / 0.2), 10 * (1 - q / 0.2) + 1, j % 2 ? '#ffffff' : FIRE); surge(c, hx, hy, hx + Math.cos(b) * 260, hy + Math.sin(b) * 220, n + j, 14); c.globalAlpha = 1; }
  }
  spark(c, px, py, clamp(1 - since / 0.08) * 0.7, '255,200,90', 20); rubble(c, clamp(since / 0.16), i * 9, 340);
  if (end > 0) { glow(c, HEAT, x, y, 900 * end, end); glow(c, LIGHT, x, y, 760 * end ** 2, end); }
};
/** It comes down behind him. He has somewhere to be. */
const WALKS: Pose[] = [[8, 22, 22, -26, 20, 26, 8, -24, 14], [6, -26, 20, 22, 22, -24, 14, 26, 8]];
const leaving: Shot = (c, t, foe, me, from) => {
  const u = t - from, k = clamp(u / 0.77), n = held(t, 7), [x, y, h] = FAR_OFF, up = out(k * 1.8), cy = y - h * 0.45, s = 3.2, mx = 262 - 46 * k, my = FOOT - 30 * s, pose = lerpPose(WALKS[0], WALKS[1], ease(0.5 - 0.5 * Math.cos(u * 8.2)));
  jolt(c, t, 0.9 - k * 0.7, 12); look(c, 400, 196, 1.12 - 0.07 * k); c.drawImage(LOW(), -40, -20, W + 80, H + 40);
  fill(c, `rgba(2,10,18,${0.62 - 0.2 * up})`);
  glow(c, SPARK, x, cy, 700 * up, 1); glow(c, LIGHT, x, cy, 260 * up * (1.2 - 0.9 * k), 1 - k * 0.7);
  if (u < 0.3) { c.save(); c.globalAlpha = 1 - u / 0.3; rays(c, x, cy, ICE, n, 900); c.restore(); }
  for (let i = 0; i < 12; i++) { const a = -Math.PI * hash(i), d = 200 * up * (0.4 + 0.7 * hash(i + 3)); smoke(c, i % 3 ? 'dust' : 'soot', x + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9, 60 + 90 * up * hash(i + 6), 1, i); }
  glow(c, SPARK, x, cy, 260 * (1.1 - 0.4 * k), 1 - 0.5 * k); glow(c, HEAT, x, cy, 200 * (1 - k), 1 - k);
  tower(c, x, y, h, 0.08 + 0.92 * k);
  for (let i = 0; i < 6; i++) if (hash(n + i) > 0.35) { const a = -Math.PI * (0.08 + 0.84 * hash(n * 3 + i)), d = 190 + 260 * hash(n + i + 5); surge(c, x + (hash(i) - 0.5) * 60, cy, x + Math.cos(a) * d, cy + Math.sin(a) * d, n * 5 + i, 16 * (1.1 - k * 0.6)); }
  for (let i = 0; i < 18; i++) { const side = i % 2 ? 1 : -1; smoke(c, 'dust', x + side * (30 + 430 * up * hash(i + 2)), y - 12 - 46 * hash(i + 5) * up, 50 + 80 * hash(i + 8) * up, 1, i); }
  c.save(); c.globalCompositeOperation = 'screen'; glow(c, SPARK, x, cy + 20, 620 * up, 0.75 - 0.35 * k); glow(c, LIGHT, x, cy + 20, 200 * up, 0.8 * (1 - k)); c.restore();
  for (const m of [1, 1.6]) { const q = clamp(k * 1.5 * m); if (q < 1) { c.globalAlpha = 1 - q; wave(c, x, y, 640 * out(q), 14 * (1 - q) + 1, m > 1 ? CYAN : '#ffffff', 0.16); c.globalAlpha = 1; } }
  if (k < 0.9) actor(c, foe, x + 30 + 230 * out(k), cy - 40 - 130 * Math.sin(k * 2.2), 0.62, LIMP, 1, t * 11, NIGHT); // there they go
  c.fillStyle = 'rgba(4,2,6,0.7)'; poly(c, [mx - 24, FOOT], [mx + 30, FOOT], [mx - 60, 470], [mx - 190, 470]); // his shadow gets here first
  for (const [dx, dy, color] of [[3.2, -1.4, ICE], [-2.2, 0, 'rgba(255,191,31,0.8)'], [0, 0, '#0a0608']] as const) actor(c, me, mx + dx, my + dy, s, pose, -1, 0, color);
  const eye = joint(me, pose, 0, mx, my, s, -1), r = ROSTER[me.char].body.headR * s; c.save(); c.translate(...eye); gaze(c, r, -1, 'angry'); c.restore();
  cut(c, eye[0] - r * 0.5, eye[1] - r * 0.05, 0, 3.4, 1, [CYAN, '#ffffff'], 70 + 30 * k); // the last you see of him
  for (let i = 0; i < 30; i++) { const e = (hash(i) + t * (0.5 + 0.8 * hash(i + 2))) % 1, q = 1 + 5 * hash(i + 8) ** 3; c.fillStyle = i % 4 ? `rgba(200,244,255,${Math.sin(Math.PI * e)})` : '#1a1210'; c.fillRect(x + (hash(i + 5) - 0.6) * 1000 * e, cy + (hash(i + 6) - 0.4) * 560 * e, q, q); }
};

/** The picture gets what they got: hit after hit from nobody, straight through it, until there is none left. */
const DENTS: [at: number, x: number, y: number, r: number][] = [[0, 0.64, 0.38, 0.17], [5, 0.27, 0.6, 0.16], [9, 0.8, 0.72, 0.19], [12, 0.44, 0.2, 0.18], [14, 0.12, 0.24, 0.17], [16, 0.52, 0.56, 2.2]];
const paper = once(() => canvas(1, 1));
function pummel(ctx: Ctx, w: number, h: number, age: number, last: HTMLCanvasElement) {
  if (age < 0 || age > 34) return;
  const [cv, c] = paper(), hits = DENTS.filter(([at]) => at <= age);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const star = (i: number, m: number, d = 0) => { const [at, x, y, size] = DENTS[i], r = h * size * out((age - at + 1) / (size > 1 ? 17 : 6)) * m + d; c.beginPath(); for (let j = 0; j < 30; j++) { const a = (j / 30) * TAU + i, q = r * (j % 2 ? 0.66 : 0.92 + 0.34 * hash(i * 30 + j)); c.lineTo(x * w + Math.cos(a) * q, y * h + Math.sin(a) * q); } c.fill(); };
  c.globalCompositeOperation = 'copy'; c.drawImage(last, 0, 0); c.globalCompositeOperation = 'source-over';
  const since = age - hits[hits.length - 1][0], u = h / 390;
  for (const [m, d, color] of [[1.28, 9 * u, 'rgba(4,7,13,0.85)'], [1.12, 5 * u, CYAN], [1.05, 2 * u, '#ffffff']] as const) { c.fillStyle = color; hits.forEach((_, i) => star(i, m, d)); }
  hits.forEach(([at, x, y], i) => { for (let j = 0; j < 5; j++) { const a = j * 1.26 + i, l = h * (0.2 + 0.24 * hash(i * 5 + j)); surge(c, x * w, y * h, x * w + Math.cos(a) * l, y * h + Math.sin(a) * l, i * 9 + j + ((age - at) >> 2), 9 * u); } });
  c.globalCompositeOperation = 'destination-out'; hits.forEach((_, i) => star(i, 1)); c.globalCompositeOperation = 'source-over';
  const push = Math.max(0, 1 - since / 4) * h * 0.022;
  ctx.drawImage(cv, Math.cos(age * 2.4) * push, Math.sin(age * 2.4) * push);
  DENTS.forEach(([at, x, y, size], i) => { // and the hand that made it, for as long as you can see one
    const q = age - at, a = i * 2.4 + 0.7; if (q < -2 || q > 5) return;
    const d = q < 0 ? h * 0.3 : 0; ghost(ctx, x * w - Math.cos(a) * d, y * h - Math.sin(a) * d, h * (size > 1 ? 0.3 : 0.12), a, q < 0 ? 0.6 : 1 - q / 6);
    for (let j = 0; q >= 0 && j < 9; j++) { const b = hash(i * 9 + j) * TAU, e = h * (0.08 + 0.09 * q) * (0.6 + hash(j + 4)), r = h * 0.018 * (1 + hash(i + j)); ctx.fillStyle = j % 3 ? '#ffffff' : NIGHT; ctx.globalAlpha = 1 - q / 6; poly(ctx, [x * w + Math.cos(b) * e - r, y * h + Math.sin(b) * e], [x * w + Math.cos(b) * e + r * 0.4, y * h + Math.sin(b) * e - r], [x * w + Math.cos(b) * e + r, y * h + Math.sin(b) * e + r * 0.7]); }
    ctx.globalAlpha = 1;
  });
}

export const SHINJI: Scene = {
  shots: [
    [0.62, enough], [0.8, gone], [1.3, gut], [1.44, past], [1.6, again(410, on(2.4) + 34, 2.4, CRAWL, 0, 206, 0.01)], [1.88, kickBack], [2.0, again(390, 190, 2.6, REEL, 0.5, 212, -0.02)], [2.42, divekick], [2.55, again(440, on(2.5), 2.5, CHOKE, 0, 208, 0.015, 1)], [2.66, cross], [2.98, clash], [3.52, cartwheel],
    [3.67, again(260, on(2.4) + 34, 2.4, CRAWL, 0, 216, -0.01, 1)], [5.01, nobody], [5.23, landed], [5.33, negative], [5.74, charged], [5.88, pierce], [8.32, flurry], [8.62, lift], [8.74, again(420, 170, 2.8, LIMP, 1.4, 236, 0.02)], [8.95, hang],
    [9.4, roar], [9.52, passes], [9.72, flies], [9.8, smear], [10.1, bury], [10.22, fold], [10.5, boom], [11.14, above], [11.5, dread], [12.05, face], [12.4, negatives], [13.65, xray], [13.8, whiteout], [14.35, cooling], [15.15, skim], [15.65, crash], [16.1, turned], [16.4, glance], [17.32, late], [Infinity, leaving],
  ],
  lines: [[0.1, 0.95, 'MY TURN.'], [15.72, 16.36, 'TOO LATE.']],
  parts: [...Object.values(PLAIN), FIST, LOW, SANDS, FILM, SKULL, ARM, SKULL_K, SKULL_W, SKULL_R, SKULL_C, ARM_K, ARM_W, WALL, GHOST, GHOST_C],
  leave: pummel,
};
