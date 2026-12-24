// Too Late: he has had enough. Drawn shot by shot after "Combat Gods REMAKE", 5:04 to 5:22, on that clip's own clock: second 0 here is 304.54 there.
// From LAST on it is ours: everything he threw arrives once more, when he has long turned around.
import { ROSTER } from '../../sim/characters';
import { bleed, blot, clamp, crescent, cut, ease, fill, H, held, jolt, lerp, LIGHT, mix, out, ramp, rays, spark, spray, still, streaks, track, W, wave, type Scene, type Shot, type Who } from '../cinema';
import { glow, halo } from '../downpour';
import { BLOOD, GUSH, POOL } from '../gore';
import { glyph } from '../jun';
import { blob, flare, ink, tube, type Pt } from '../kj';
import { torso } from '../looks';
import { calm, canvas, hash, once, poly, TAU, type Ctx } from '../paint';
import { CYAN, FIRE, HEAT, ICE, NIGHT, PALE, SPARK, surge } from '../shinji';
import { paintOf } from '../cinema';
import { between, body, D, DREAD, dread, DUSK, golden, MARK, mimic, mug, MUG, play, shadow, smear, spot, SUN, victim, type Draw, type Dread, type Joints, type Mug, type Skin } from './drawn';
import { ARM, ARM_K, ARM_W, cracked, FILM, GREEN, place, SKULL, SKULL_C, SKULL_K, SKULL_R, SKULL_W } from './film';
import { FIST, fist, GHOST, ghost, GHOST_C, pummel } from './fist';
import { ME, YOU } from './keys';
import { knuckles } from '../bust';
import { burst, look, smoke } from './stage';

const INKY = '#150d22', EMBER = halo('255,140,40');
/** Where the clip ends and ours begins. */
const LAST = 17;

// ---------- the place ----------

const WIDE = 1600;
/** A plain that goes on forever, 1600 wide, with the horizon at y = `edge`. */
const land = (edge: number, sky: string[], ruins: string, ground: string[], light: number, seed: number) => once(() => {
  const [cv, c] = canvas(WIDE * 1.25, H * 1.25), h = (n: number) => hash(seed + n);
  c.scale(1.25, 1.25);
  c.fillStyle = ramp(c, 0, 0, 0, edge, ...sky); c.fillRect(0, 0, WIDE, H);
  // Everything here is laid down with a wide dry brush, from one side to the other.
  const brush = (n: number, y0: number, y1: number, color: string, a: number, thick: number, s: number) => { for (let i = 0; i < n; i++) { const y = lerp(y0, y1, h(i + s)), x = h(i + s + 99) * WIDE, l = 120 + 460 * h(i + s + 199), w = thick * (0.3 + h(i + s + 299) ** 2); c.globalAlpha = a * (0.4 + 0.6 * h(i + s + 399)); c.fillStyle = color; for (const dx of [-WIDE, 0, WIDE]) if (x + dx + l > 0 && x + dx - l < WIDE) ink(c, [[x + dx - l, y], [x + dx - l * 0.2, y + (h(i + s + 5) - 0.5) * 7], [x + dx + l * 0.4, y + (h(i + s + 7) - 0.5) * 7], [x + dx + l, y]], w, 0.4); } c.globalAlpha = 1; };
  brush(70, 0, edge - 20, '#000000', 0.2, 16, 0); brush(50, 10, edge, '#b9a9a6', 0.05 + 0.05 * light, 12, 1000);
  // Whatever stood here before: teeth on the horizon, three rows of them, each paler and further away.
  for (const [row, tall, a] of [[0, 34, 0.4], [1, 24, 0.7], [2, 13, 1]]) {
    c.globalAlpha = a; c.fillStyle = ruins; c.beginPath(); c.moveTo(0, edge + 2);
    for (let i = 0; i <= 200; i++) { const x = (i / 200) * WIDE, j = i % 200, big = h(Math.floor(j / 9) + row * 50) ** 1.4, up = tall * (0.16 + 0.55 * big + 0.42 * h(j + row * 300) ** 2) + (h(j + row * 90) > 0.93 ? tall * 0.7 : 0); c.lineTo(x, edge - up); c.lineTo(x + 3 + 4 * h(j + 700), edge - up * (0.7 + 0.3 * h(j + 40))); }
    c.lineTo(WIDE, edge + 2); c.fill();
  }
  c.globalAlpha = 1;
  c.fillStyle = ramp(c, 0, edge, 0, H, ...ground); c.fillRect(0, edge, WIDE, H - edge);
  brush(90, edge + 2, H, '#1a0d08', 0.22, 9, 2000); brush(80, edge + 2, H, '#e6b78e', 0.12 + 0.06 * light, 6, 3000);
  c.fillStyle = 'rgba(255,220,190,0.22)'; c.fillRect(0, edge, WIDE, 1.3);
  for (let i = 0; i < 90; i++) { const k = h(i + 4000) ** 1.5, x = h(i + 4100) * WIDE, y = edge + 6 + k * (H - edge - 6), r = 0.8 + 4.5 * k * h(i + 4200); c.fillStyle = '#24140d'; poly(c, [x - r, y], [x - r * 0.4, y - r * 0.9], [x + r * 0.6, y - r * 0.5], [x + r, y]); }
  for (let i = 0; i < 7; i++) { const k = 0.2 + 0.8 * h(i + 5000), y = edge + 14 + k * (H - edge - 30), w = 60 + 150 * k; c.globalAlpha = 0.75; c.drawImage(POOL[i % 5](), 0, 0, 160, 34, h(i + 5100) * (WIDE - w), y, w, w * 0.12); c.globalAlpha = 1; } // this has been going on for a while
  return cv;
});
const DAY = land(196, ['#262126', '#4a4144', '#75686a'], '#3a3135', ['#78594a', '#5b4335', '#3c2b22'], 1, 3), DARK = land(196, ['#131118', '#1f1c24', '#332d34'], '#7b7473', ['#5d4538', '#44322a', '#2a1e19'], 0, 9);
const LOW = land(316, ['#121017', '#1d1a22', '#3a3339'], '#80797a', ['#5a4236', '#33251e'], 0, 17); // from the ground
/** The plain sliding by: `x` how far, seen `z` times as big around (cx, cy). */
const plain = (c: Ctx, img: () => HTMLCanvasElement, x = 0) => { const at = ((x % WIDE) + WIDE) % WIDE; for (const dx of [-WIDE, 0, WIDE]) if (dx - at < W + 260 && dx - at + WIDE > -260) c.drawImage(img(), 0, 0, WIDE * 1.25, H * 1.25, dx - at, 0, WIDE + 1, H); c.fillStyle = '#18100c'; c.fillRect(-300, H - 1, W + 600, 200); c.fillStyle = img === DAY ? '#262126' : '#131118'; c.fillRect(-300, -200, W + 600, 201); };
const GROUND = 306;
/** The shadow under somebody, `up` pixels below them. */
const under = (c: Ctx, x: number, w: number, y = GROUND + 2, a = 0.36) => { c.fillStyle = `rgba(20,8,4,${a})`; c.beginPath(); c.ellipse(x, y, w, w * 0.13, 0, 0, TAU); c.fill(); };

// ---------- light ----------

/** Him, too fast to be anybody: a bar of light with torn edges, 1024x200. */
const RAY = [0, 1].map((n) => once(() => {
  const [cv, c] = canvas(1024, 200), h = (i: number) => hash(n * 500 + i);
  const g = c.createLinearGradient(0, 0, 0, 200); for (const [k, a] of [[0, 0], [0.28, 0.22], [0.42, 0.7], [0.5, 0.9], [0.58, 0.7], [0.72, 0.22], [1, 0]]) g.addColorStop(k, `rgba(48,214,255,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, 1024, 200);
  for (const [color, w, m] of [[CYAN, 40, 26], ['#b8f6ff', 24, 60], ['#ffffff', 15, 90]] as const) { c.fillStyle = color; c.beginPath(); for (const s of [-1, 1]) for (let i = 0; i <= 60; i++) { const q = s < 0 ? i : 60 - i; c.lineTo((q / 60) * 1024, 100 + s * w * (0.6 + 0.5 * h(q + m + s * 7) * (q % 2 ? 1 : 0.4))); } c.fill(); }
  for (let i = 0; i < 40; i++) { const y = 100 + (h(i + 200) - 0.5) * 130, x = h(i + 260) * 1024, l = 60 + 300 * h(i + 320); c.fillStyle = i % 3 ? 'rgba(180,246,255,0.7)' : '#ffffff'; ink(c, [[x - l, y], [x, y], [x + l, y]], 1.5 + 5 * h(i + 380) ** 2, 0.7); }
  return cv;
}));
/** He crosses the picture at height `y`. The whole place turns cold for as long as it takes. */
function dash(c: Ctx, y: number, w: number, tilt = 0, n = 0, tint = 0.3) {
  c.fillStyle = `rgba(28,120,150,${tint})`; c.fillRect(-300, -200, W + 600, H + 400);
  c.save(); c.translate(400, y); c.rotate(tilt); c.scale(n % 2 ? -1 : 1, 1); c.drawImage(RAY[n % 2](), -620, -w * 2.5, 1240, w * 5); c.restore();
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(60,200,240,0.22)'; c.beginPath(); c.ellipse(400, Math.max(y + 40, GROUND + 6), 640, 17, 0, 0, TAU); c.fill(); c.restore(); // and the ground has seen it too
}
/** Where a blow lands at full speed: a line across everything and a ring standing in the air. `k` 0..1. */
function shock(c: Ctx, x: number, y: number, k: number, r: number, line = 1, warm = true) {
  if (k <= 0 || k >= 1) return;
  c.save(); c.globalAlpha *= 1 - k * k;
  if (line) { glow(c, warm ? EMBER : SPARK, x, y, r * 1.5, 0.8 * (1 - k)); cut(c, x, y, 0, 15 * line * (1 - k), 1, warm ? ['#ff8a24', '#ffd9a0', '#ffffff'] : ['#1d9bd0', CYAN, '#ffffff'], 1100); }
  for (const [m, w, color] of [[1, 7, warm ? '#ffdca8' : '#c9f7ff'], [0.74, 15, warm ? 'rgba(255,160,70,0.42)' : 'rgba(79,227,255,0.4)'], [1.35, 2, '#ffffff']] as const) wave(c, x + 10 * k, y, r * m * out(k) * 0.3, w * (1 - k) + 0.6, color, 3.3);
  c.restore();
}
/** A spark where skin meets skin. */
const sting = (c: Ctx, x: number, y: number, k: number, r = 30) => { if (k <= 0) return; glow(c, HEAT, x, y, r * 3 * k, 0.8); c.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { const a = i * 0.7 + hash(i) * 0.5, l = r * k * (0.6 + 1.5 * hash(i + 3)); poly(c, [x + Math.cos(a) * l, y + Math.sin(a) * l], [x + Math.cos(a + 0.5) * r * 0.2, y + Math.sin(a + 0.5) * r * 0.2], [x + Math.cos(a - 0.5) * r * 0.2, y + Math.sin(a - 0.5) * r * 0.2]); } };
/** The drawing right before a blow: almost black, two shapes, and where it is going to hurt. */
function blackout(c: Ctx, at: Pt, seed: number, cast: (me: string, foe: string) => void, hue = '#5a0710', bg = '#12040a') {
  fill(c, bg); rays(c, at[0], at[1], hue, seed, 760);
  blot(c, at[0], at[1], 84, 66, 90, seed, hue); cast('#ffd36b', '#f4ecec');
  c.fillStyle = '#ffffff'; ink(c, [[at[0] - 210, at[1] + 30], [at[0], at[1]], [at[0] + 210, at[1] - 40]], 9, 0.5);
}
/** A whole picture that is nothing but a word and what it means. */
function word(c: Ctx, t: number, ids: string, seed: number, color: string, cast: (color: string) => void, at: Pt, slash: number) {
  fill(c, '#050307'); c.save(); look(c, 400, 195, 1.05 + 0.012 * (held(t, 30) % 2), (hash(seed) - 0.5) * 0.12);
  const n = ids.length, size = n > 1 ? 330 : 350;
  [...ids].forEach((id, i) => { const x = 400 + (i - (n - 1) / 2) * size * 0.98 + (n > 1 ? 0 : (hash(seed + 2) - 0.5) * 160); glyph(c, id, x, 195, size, color, 1, 13); });
  c.fillStyle = '#050307'; for (let i = 0; i < 34; i++) { const x = hash(seed + i) * W, y = hash(seed + i + 40) * H, l = 30 + 90 * hash(seed + i + 80); ink(c, [[x - l, y + l * 0.2], [x, y], [x + l, y - l * 0.2]], 1 + 3 * hash(seed + i + 120), 0.5); } // the brush was dry
  for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) { c.save(); c.translate(dx, dy); cast('#050307'); c.restore(); }
  cast('#ffffff');
  const [ca, sa] = [Math.cos(slash) * 330, Math.sin(slash) * 330];
  for (const [w, s] of [[24, '#050307'], [13, '#ffffff']] as const) { c.fillStyle = s; ink(c, [[at[0] - ca, at[1] - sa], [at[0], at[1] + 5], [at[0] + ca, at[1] + sa]], w, 0.42); }
  c.fillStyle = '#ffffff'; for (let i = 0; i < 16; i++) { const a = slash + (hash(seed + i * 3) - 0.5) * 1.2, d = 60 + 230 * hash(seed + i * 5); c.beginPath(); c.ellipse(at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d, 2 + 9 * hash(seed + i * 7) ** 2, 1.6 + 3 * hash(seed + i * 9), a, 0, TAU); c.fill(); }
  c.restore();
}
/** What he looks like while he is on his way: a line of cold light through these points, `k` of it there. */
function comet(c: Ctx, pts: Pt[], w: number, k: number, gone = 0) {
  const n = 26, at = (q: number): Pt => { const i = Math.min(pts.length - 2, Math.floor(q * (pts.length - 1))), u = q * (pts.length - 1) - i, [a, b, d, e] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]; return [0, 1].map((j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u ** 3)) as Pt; };
  const p = Array.from({ length: n + 1 }, (_, i) => { const q = lerp(gone, k, i / n), [x, y] = at(clamp(q)); return [x, y, w * Math.sin(Math.PI * (0.08 + 0.92 * (i / n)) ** 1.7) ** 0.8]; });
  for (const [color, m] of [['rgba(30,150,205,0.4)', 2.3], [CYAN, 1], ['#ffffff', 0.44]] as const) { c.fillStyle = color; c.fill(tube(p.map(([x, y, q]) => [x, y, q * m]), 2)); }
  const [hx, hy] = at(clamp(k)); glow(c, SPARK, hx, hy, w * 4, 0.9); glow(c, LIGHT, hx, hy, w * 1.4, 0.9);
}

// ---------- where they stand ----------

/** Where somebody has to stand for their joint `j` to be at `at`. */
const onto = (d: Draw, j: keyof Omit<Joints, 'ang'>, at: Pt, s: number, way: number, rot = 0): Pt => { const [x, y] = spot(d, j, 0, 0, s, way, rot); return [at[0] - x, at[1] - y]; };
/** What he leaves behind when he is that fast. */
const trail = (c: Ctx, me: Who, d: Draw, x: number, y: number, s: number, way: number, dx: number, dy = 0, n = 5, a = 0.55) => { const k = [shadow(me, CYAN), shadow(me, ICE)]; smear(c, n, dx, dy, a, (i) => body(c, d, x, y, s, way, k[i % 2])); };
const ache = (foe: Who): Skin => victim(foe, 'hurt'), done = (foe: Who): Skin => victim(foe, 'dizzy');

// ---------- he gets up ----------

/** Him in the middle distance: still a whole man, but close enough to see what it cost him. */
const worn = (M: Partial<Mug>, boil: number, o: Partial<Skin> = {}): Skin => golden(0, { round: 'rgba(122,68,8,0.85)', head: (c) => mug(c, 0, 0, 1, { ...MUG, ...M }, boil), ...o });
const rise: Shot = (c, t) => {
  const n = held(t, 10), s = 3.3, x = 392, y = 356, at = (q: number) => play(q, [0, ME.knee], [0.12, ME.heave], [0.2, ME.heave], [0.36, ME.push], [0.5, ME.rise], [0.62, ME.wipe], [0.7, between(ME.wipe, ME.wiped, 0.16)], [0.82, ME.wiped], [0.92, ME.stand]), d = at(t);
  // The camera has his face the whole way up, a moment behind it.
  const heads = [0, 0.04, 0.08, 0.12].map((q) => spot(at(Math.max(0, t - q)), 'head', x, y, s, 1)), [z, low, side] = track(t, [0, 1.42, 76, 0.2], [0.3, 1.4, 74, 0.3], [0.5, 1.42, 66, 0.4], [0.7, 1.7, 62, 0.6], [0.92, 1.95, 56, 0.8]);
  const cx = lerp(x + 20, heads.reduce((q, [v]) => q + v / 4, 0), side), cy = heads.reduce((q, [, v]) => q + v / 4, 0) + low;
  look(c, cx, cy, z, lerp(-0.035, 0.01, ease(t / 0.9))); plain(c, LOW, 200 + t * 26);
  c.drawImage(POOL[2](), 0, 0, 160, 34, x + 24, y - 6, 130, 18); under(c, x + 6, 96, y + 1, 0.5);
  const M = mimic(MUG, t, [0, { lit: 0, yaw: 20, pitch: 24, roll: 0, mouth: [0.02, 0.5, 0.4, 0.2, -0.02], teeth: 0.5, brow: 1 }], [0.12, { lit: 0, yaw: 20, pitch: 16, mouth: [0.02, 0.5, 0.34, 0.07, -0.02], teeth: 1, brow: 1 }], [0.24, { lit: 0, yaw: 24, pitch: 22, mouth: [0.02, 0.5, 0.42, 0.24, -0.02], teeth: 0.4, brow: 1 }], [0.5, { lit: 0, yaw: 34, pitch: 18, mouth: [0.02, 0.5, 0.36, 0.1, 0.02], teeth: 1, brow: 1 }], [0.74, { lit: 0, yaw: 26, pitch: 14, mouth: [0, 0.52, 0.34, 0, 0.02], brow: 0.8 }], [0.92, { lit: 0, yaw: 6, pitch: 2, mouth: [0, 0.52, 0.42, 0, 0.03], brow: 1 }]);
  body(c, d, x, y, s, 1, worn(M, n));
  const [hx, hy] = spot(d, 'head', x, y, s, 1);
  c.fillStyle = BLOOD[0]; for (let i = 0; i < 5; i++) { const q = (t * 1.6 + hash(i)) % 1; if (t < 0.62) { c.beginPath(); c.ellipse(hx + 12 + 9 * i - 16, hy + 26 + 170 * q * q, 1.6, 2.4 + 4 * q, 0, 0, TAU); c.fill(); } }
  if (t > 0.7 && t < 0.86) { const [wx, wy] = spot(d, 'h2', x, y, s, 1); spray(c, wx, wy, 0.1, 0.5, 90, 12, 4, clamp((t - 0.7) / 0.18), BLOOD[1], 3.4); } // and that was the last of it
  for (let i = 0; i < 26; i++) { const q = (hash(i) + t * (0.12 + 0.2 * hash(i + 3))) % 1; c.fillStyle = 'rgba(236,206,180,0.4)'; c.fillRect(170 + hash(i + 8) * 480 + 20 * q, 360 - q * 330, 1.4, 1.4); }
  if (t < 0.06) fill(c, `rgba(6,4,10,${1 - t / 0.06})`);
};

/** Neck, shoulders, chest and both arms, for a head of radius `r` at (x, y). `up` lifts the shoulders, `wide` spreads the arms, `hot` how much light is on him. */
function chest(c: Ctx, x: number, y: number, r: number, up: number, wide: number, hot: number, boil: number, arms = true) {
  const P = (...p: Pt[]) => p.map(([u, v]) => [x + u * r, y + v * r] as Pt), near = mix(SUN, '#fff6c8', hot * 0.7), far = mix(DUSK, '#ffc53a', hot * 0.7), mark = mix(MARK, '#c07a10', hot * 0.6), pen = (w: number, ...p: Pt[]) => { c.fillStyle = mark; ink(c, P(...p), r * w); };
  const edge = (p: Path2D, w = 0.055) => { if (hot > 0.05) for (const [m, a] of [[0.34, 0.1], [0.22, 0.2], [0.12, 0.85]]) { c.strokeStyle = `rgba(79,227,255,${a * hot})`; c.lineWidth = r * m; c.lineJoin = 'round'; c.stroke(p); } c.strokeStyle = INKY; c.lineWidth = r * w; c.lineJoin = 'round'; c.stroke(p); };
  if (arms) for (const s of [-1, 1]) {
    const e: Pt = [x + s * r * (1.62 + 0.42 * wide), y + r * (2.62 - up)], h: Pt = [x + s * r * (1.5 + 1.0 * wide), y + r * (3.55 - up)], a = tube([[x + s * r * 1.2, y + r * (1.72 - up), r * 0.8], [...e, r * 0.72], [...h, r * 0.56]], 8);
    edge(a); c.fillStyle = s < 0 ? far : near; c.fill(a);
    c.save(); c.clip(a); c.fillStyle = far; c.fill(tube([[x + s * r * 0.9, y + r * (1.9 - up), r * 0.5], [e[0] - r * 0.3, e[1] + r * 0.1, r * 0.5], [h[0] - r * 0.26, h[1], r * 0.4]], 6)); c.restore();
    pen(0.05, [s * (1.62 + 0.3 * wide), 1.95 - up], [s * (1.8 + 0.4 * wide), 2.3 - up], [s * (1.72 + 0.44 * wide), 2.6 - up]);
    c.save(); knuckles(c, { color: near, shade: far, light: mix(near, '#ffffff', 0.4), rim: near }, h[0] + s * r * 0.05, h[1] + r * 0.3, r * 0.4, Math.PI / 2, s); c.restore();
  }
  const t = blob(P([-0.33, 0.6], [-0.36, 1.02], [-0.78, 1.3 - up], [-1.34, 1.44 - up], [-1.62, 1.86 - up], [-1.2, 2.5], [-0.98, 3.4], [-0.98, 5], [0.98, 5], [0.98, 3.4], [1.2, 2.5], [1.62, 1.86 - up], [1.34, 1.44 - up], [0.78, 1.3 - up], [0.36, 1.02], [0.33, 0.6]), 6);
  edge(t); c.fillStyle = near; c.fill(t);
  c.save(); c.clip(t); c.fillStyle = far;
  c.beginPath(); c.moveTo(x - r * 2, y); for (let i = 0; i <= 22; i++) { const v = 0.6 + i * 0.2, deep = i % 2 ? 0.1 + 0.34 * hash(boil % 3 * 40 + i) : 0; c.lineTo(x + r * (-0.5 - 0.12 * Math.sin(v * 1.6) + deep), y + v * r); } c.lineTo(x - r * 2, y + r * 6); c.fill();
  c.fill(blob(P([-0.5, 0.5], [0, 1.3], [0.5, 0.5], [0.4, 1.1], [0, 1.5], [-0.4, 1.1]), 5)); c.restore(); // under the chin
  pen(0.055, [-0.12, 1.42 - up * 0.6], [-0.5, 1.5 - up * 0.8], [-1.0, 1.56 - up]); pen(0.055, [0.12, 1.42 - up * 0.6], [0.5, 1.5 - up * 0.8], [1.0, 1.56 - up]);
  pen(0.04, [-0.2, 0.96], [-0.12, 1.2], [-0.06, 1.42]); pen(0.04, [0.2, 0.96], [0.12, 1.2], [0.06, 1.42]);
  pen(0.06, [-1.12, 2.0 - up * 0.6], [-0.7, 2.36], [-0.14, 2.24]); pen(0.06, [1.12, 2.0 - up * 0.6], [0.7, 2.36], [0.14, 2.24]); pen(0.045, [0, 1.62], [0.01, 2.3], [0, 3.6]);
  for (const v of [2.75, 3.15]) { pen(0.035, [-0.5, v], [-0.26, v + 0.06], [-0.06, v]); pen(0.035, [0.5, v], [0.26, v + 0.06], [0.06, v]); }
  c.fillStyle = BLOOD[0]; for (const [u, v, l] of [[-0.7, 1.7, 0.5], [0.5, 2.5, 0.4]]) c.fill(tube([[x + u * r, y + v * r, r * 0.06], [x + u * r + 2, y + (v + l * 0.5) * r, r * 0.035], [x + u * r, y + (v + l) * r, r * 0.07]], 4));
}

/** "I've had enough!" It has been in there the whole time. */
const enough: Shot = (c, t, _f, _m, from) => {
  const u = t - from, n = held(t, 12), hot = clamp(1 - (u - 0.06) / 0.34), k = ease(u / 0.58), r = lerp(58, 104, k), x = 400 + 5 * Math.sin(t * 70) * hot, y = lerp(128, 172, k);
  if (u < 0.034) { // the light gets out
    fill(c, '#d9fbff'); rays(c, 400, 120, CYAN, 1, 800); body(c, ME.stand, 400, 356, 3.4, 1, shadow({ char: _m.char, color: 0 }, '#f6b92a')); flare(c, 404, 74, 60, 1200, '70,225,255'); return;
  }
  fill(c, ramp(c, 0, 0, 0, H, mix('#17141c', '#bff4ff', hot * 0.75), mix('#1f2a33', '#fff0b0', hot * 0.8), mix('#33251e', '#ffd05a', hot * 0.8)));
  c.save(); c.globalAlpha = 1 - hot * 0.8; look(c, 400, 230, 1.1 + 0.2 * k); plain(c, LOW, 220); c.restore();
  jolt(c, t, 0.4 + 0.6 * hot, 13);
  glow(c, SPARK, x, y, 420, 0.5 + 0.4 * hot); c.save(); c.globalAlpha = 0.35 + 0.5 * hot; rays(c, x, y, hot > 0.4 ? '#ffffff' : CYAN, n, 780); c.restore();
  flare(c, x, y - 4, 44 * hot + 5, 1100, '70,225,255');
  for (let i = 0; i < 34; i++) { const q = (hash(i) + t * (0.7 + hash(i + 3))) % 1, px = hash(i + 8) * W; c.fillStyle = i % 3 ? '#2a1a12' : ICE; const e = 1.5 + 5 * hash(i + 11) ** 2; poly(c, [px - e, H - q * 430], [px, H - q * 430 - e * 1.4], [px + e, H - q * 430 + e]); } // what lay around him no longer does
  chest(c, x, y, r, 0.1 + 0.12 * Math.sin(Math.min(1, u * 4) * 3), 0.6, 0.25 + 0.75 * hot, n);
  const M = mimic(MUG, u, [0.03, { open: 1, mean: 0.7, fire: 0.6, pitch: -12, mouth: [0, 0.5, 0.6, 0.1, 0], teeth: 1 }], [0.08, { open: 1.1, mean: 0.8, fire: 1.4, pitch: -14, mouth: [0, 0.5, 0.86, 0.36, 0.05], teeth: 0.4, brow: 1 }], [0.15, { open: 1, fire: 1.3, pitch: -8, mouth: [0, 0.54, 0.6, 0.12, 0], teeth: 1, brow: 1 }], [0.22, { open: 1.1, fire: 1.5, pitch: -12, mouth: [0, 0.5, 0.62, 0.52, 0.03], teeth: 0.25, brow: 1 }], [0.3, { open: 0.9, fire: 1.2, pitch: -6, mouth: [0, 0.52, 0.8, 0.18, 0.04], teeth: 1, brow: 1 }], [0.4, { open: 1.1, fire: 1.6, pitch: -10, mouth: [0, 0.52, 0.52, 0.56, 0], teeth: 0.15, brow: 1 }], [0.5, { open: 0.9, fire: 1.3, pitch: 0, mouth: [0, 0.54, 0.72, 0.16, 0.05], teeth: 1, brow: 1 }], [0.58, { open: 0.8, fire: 1.1, pitch: 4, mouth: [0, 0.54, 0.66, 0.12, 0.03], teeth: 1, brow: 1 }]);
  mug(c, x, y, r, M, n, 0, 0.3 + 0.7 * hot);
  for (let i = 0; i < 5; i++) { const a = hash(n + i) * TAU, d = r * (1.3 + hash(n + i * 3)); surge(c, x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05, x + Math.cos(a + 0.3) * d, y + Math.sin(a + 0.3) * d, n + i, r * 0.07); }
};
/** Closer. The fire goes out, and what is left of it is worse. */
const cold: Shot = (c, t, _f, _m, from) => {
  const u = t - from, k = ease(u / 0.32), n = held(t, 12), r = lerp(150, 268, k), x = lerp(400, 356, k), y = lerp(196, 214, k), low = clamp((u - 0.12) / 0.16);
  fill(c, ramp(c, 0, 0, 0, H, '#0f0d14', mix('#1f3a46', '#12161f', k), '#0b0a10')); glow(c, SPARK, x + r * 0.3, y, 560, 0.5 * (1 - low) + 0.15); streaks(c, 30, 5, [0, 0, W, H], 300, 4, 'rgba(160,190,205,0.10)');
  chest(c, x - r * 0.12, y + r * 0.05, r, 0, 0, 0.12 * (1 - low), n, false);
  mug(c, x, y, r, mimic(MUG, u, [0, { yaw: 0, pitch: 0, open: 0.9, fire: 1.2, mouth: [0, 0.54, 0.6, 0.1, 0.03], teeth: 1, brow: 1 }], [0.1, { yaw: 4, pitch: 4, open: 0.8, fire: 0.9, mouth: [0, 0.54, 0.5, 0.05, 0.02], teeth: 1, brow: 1 }], [0.26, { yaw: 27, pitch: 15, open: 0.13, mean: 1, fire: 0, mouth: [0.02, 0.54, 0.42, 0, 0.05], brow: 1 }], [0.34, { yaw: 28, pitch: 16, open: 0.1, mean: 1, fire: 0, mouth: [0.02, 0.54, 0.42, 0, 0.05], brow: 1 }]), n, 0.34 * low, 0);
  if (u > 0.24) { const q = clamp((u - 0.24) / 0.06); glow(c, SPARK, x + r * 0.62, y + r * 0.12, 200, 0.7 * q); cut(c, x + r * 0.6, y + r * 0.12, 0.02, 5 * q, 1, [CYAN, '#ffffff'], 420 * q); }
};

// ---------- they never see it ----------

/** Arms crossed. Something goes by. */
const waiting: Shot = (c, t, foe, _m, from) => {
  const u = t - from, n = held(u, 15), at = [1, 3].indexOf(n);
  look(c, 410, 215, 1.24 + 0.1 * u); plain(c, DAY, 60); under(c, 470, 46);
  body(c, play(u, [0, YOU.folded1], [0.07, YOU.folded1], [0.13, YOU.uneasy]), 470, GROUND, 1.85, -1, victim(foe, 'calm'));
  if (at >= 0) dash(c, 236 + at * 12, 26 + at * 12, at ? 0.02 : -0.012, at);
};
/** A blow that is already in: `u` seconds since it landed. He comes from the left if `way` is 1. */
function landed(c: Ctx, u: number, foe: Who, me: Who, o: { his: Draw; by: keyof Omit<Joints, 'ang'>; theirs: [Draw, Draw]; on: keyof Omit<Joints, 'ang'>; at: Pt; way: number; s: number; rot?: number; deep?: number; img?: () => HTMLCanvasElement; pan?: number; flat?: [string, string]; seed?: number; feel?: Skin; blood?: [angle: number, k: number, seed: number, size: number, dx?: number, dy?: number] }) {
  const { his, by, theirs, on, at, way, s } = o, k = out(u / 0.12), d = between(theirs[0], theirs[1], k), deep = (o.deep ?? 8) * way, [mx, my] = onto(his, by, at, s, way), [fx, fy] = onto(d, on, [at[0] + deep + 5 * k * way, at[1]], s, -way, (o.rot ?? 0) * k * way);
  if (!o.flat) { if (o.img) plain(c, o.img, o.pan ?? 0); under(c, fx, 40 * (s / 2)); under(c, mx, 46 * (s / 2)); if (u < 0.14) trail(c, me, his, mx, my, s, way, -way * 170 * (1 - u / 0.2), 0, 6, 0.6 * (1 - u / 0.16)); }
  if (o.blood && !o.flat) { const [a, q, seed, size, dx = 0, dy = 0] = o.blood; bleed(c, at[0] + dx, at[1] + dy, a, clamp(q), seed, size); } // behind them: how they take it has to be plain to see
  body(c, d, fx, fy, s, -way, o.flat ? shadow(foe, o.flat[1]) : o.feel ?? ache(foe), (o.rot ?? 0) * k * way);
  body(c, his, mx, my, s, way, o.flat ? shadow(me, o.flat[0]) : golden(1));
}
const gutPunch: Shot = (c, t, foe, me, from) => {
  const u = t - from, at: Pt = [430, 208], o = { his: ME.lunge, by: 'h1', theirs: [YOU.gut, YOU.gutted], on: 'mid', at, way: 1, s: 2.15, deep: 4 } as const;
  look(c, 418, 208, 1.12 + 0.16 * u, -0.02);
  if (u < 0.034 && !calm) { blackout(c, at, 1, (a, b) => landed(c, 0, foe, me, { ...o, theirs: [...o.theirs], flat: [a, b] })); return; }
  jolt(c, t, clamp(1 - u / 0.22), 15);
  const v = u - 0.034; landed(c, v, foe, me, { ...o, theirs: [...o.theirs], img: DAY, pan: 60 + 190 * out(v / 0.5) });
  const [hx, hy] = [at[0] + 48, at[1] + 34]; bleed(c, hx, hy, 0.6, clamp(0.08 + v * 1.4), 3, 0.42); // it comes out of the only way it can
  sting(c, at[0] + 2, at[1], clamp(1 - v / 0.13), 26); shock(c, at[0], at[1], clamp(v / 0.2), 150, 0, false);
  for (let i = 0; i < 12; i++) smoke(c, 'dust', 150 + 330 * hash(i) - 260 * v, GROUND - 2 - 16 * hash(i + 3), 18 + 40 * v + 16 * hash(i + 6), 0.7 - v, i);
};
/** Through, and past. */
const tumble: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 2.0, k = clamp(u / 0.42), x = 420 + 150 * out(k), n = held(u, 15), d = play(u, [0, YOU.gutted], [0.1, YOU.tuck], [0.2, YOU.heels], [0.32, YOU.sprawl], [0.43, YOU.getup1]);
  look(c, 440, 210, 1.2, 0.015); jolt(c, t, clamp(1 - u / 0.15), 12); plain(c, DAY, 250 + 60 * k);
  under(c, x, 50); body(c, d, x, GROUND - 26 * Math.sin(Math.min(1, u / 0.2) * Math.PI), s, -1, ache(foe), 0.2 + 5.2 * out(k) * (u < 0.32 ? 1 : 0) * (1 - clamp((u - 0.2) / 0.12)));
  if (u < 0.12) { const p = 470 + 3600 * u; trail(c, me, ME.pass, p, GROUND, 2.1, 1, -330, 0, 7, 0.85); body(c, ME.pass, p, GROUND, 2.1, 1, golden(1, { aura: CYAN })); }
  for (let i = 0; i < 10; i++) smoke(c, 'dust', x - 90 * hash(i) - 30, GROUND - 14 * hash(i + 4), 14 + 60 * u * hash(i + 7), 0.8 - u, i);
  if (n === 3) dash(c, 262, 32, 0.01, 0); if (n === 5) dash(c, 240, 24, -0.02, 1);
};
/** One from the right, before they are up. */
const kickRight: Shot = (c, t, foe, me, from) => {
  const u = t - from, at: Pt = [404, 196], s = 2.15, n = held(u, 15); look(c, 400, 206, 1.16, 0.025);
  const o = { his: ME.kick, by: 'f1', theirs: [YOU.arched, YOU.back] as [Draw, Draw], on: 'neck', at, way: -1, s, deep: -2 } as const;
  if (u < 0.034 && !calm) { blackout(c, at, 2, (a, b) => landed(c, 0, foe, me, { ...o, flat: [a, b] })); return; }
  const v = u - 0.034;
  if (v < 0.14) { jolt(c, t, clamp(1 - v / 0.14), 15); landed(c, v, foe, me, { ...o, img: DAY, pan: 310, blood: [2.7, 0.06 + v * 2, 6, 0.6, -20, -16] }); sting(c, at[0], at[1], clamp(1 - v / 0.1), 28); return; }
  const q = v - 0.14, x = 360 - 330 * q; plain(c, DAY, 310 - 200 * q); under(c, x, 44);
  if (q < 0.08) trail(c, me, ME.kick, 250 - 5200 * q, GROUND + 16, s, -1, 420, 0, 7, 0.9);
  shock(c, 330, at[1], clamp(q / 0.17), 190, 1); bleed(c, x + 50, at[1], 2.9, clamp(0.25 + q * 1.8), 7, 0.6); body(c, between(YOU.back, YOU.crumple, out(q / 0.12)), x, GROUND - 24 + 30 * q, s, 1, ache(foe), -0.3 - 2.2 * q);
  if (n === 4 || n === 6) dash(c, 236 + 8 * (n - 4), 28, n > 4 ? 0.025 : -0.02, n >> 1);
};
/** And one from the left. */
const kickLeft: Shot = (c, t, foe, me, from) => {
  const u = t - from, at: Pt = [420, 190], s = 2.15, n = held(u, 15); look(c, 410, 206, 1.16, -0.025);
  const o = { his: ME.kick, by: 'f1', theirs: [YOU.snap, YOU.arched] as [Draw, Draw], on: 'neck', at, way: 1, s, deep: -2 } as const;
  if (u < 0.034 && !calm) { blackout(c, at, 3, (a, b) => landed(c, 0, foe, me, { ...o, flat: [a, b] })); return; }
  const v = u - 0.034;
  if (v < 0.16) { jolt(c, t, clamp(1 - v / 0.14), 15); landed(c, v, foe, me, { ...o, img: DAY, pan: 220, blood: [-0.5, 0.06 + v * 2, 9, 0.6, 20, -14] }); sting(c, at[0], at[1], clamp(1 - v / 0.1), 28); return; }
  const q = v - 0.16, x = 440 + 60 * out(q / 0.3); plain(c, DAY, 220 + 60 * q); under(c, x, 44);
  if (q < 0.08) trail(c, me, ME.kick, 560 + 5200 * q, GROUND + 14, s, 1, -420, 0, 7, 0.9);
  shock(c, 480, at[1], clamp(q / 0.17), 190, 1);
  body(c, play(q, [0, YOU.arched], [0.1, YOU.snapDown], [0.22, YOU.stagger2], [0.34, YOU.stagger1], [0.43, YOU.guard]), x, GROUND, s, -1, ache(foe));
  if (n === 5 || n === 7) dash(c, n > 5 ? 214 : 250, 30, n > 5 ? -0.03 : 0.02, n >> 1);
};
/** They swing at the light. The light swings back. */
const clash: Shot = (c, t, foe, me, from) => {
  const u = t - from, at: Pt = [404, 204], s = 2.3;
  if (u < 0.034) { fill(c, '#050308'); glow(c, SPARK, at[0], at[1], 330, 0.8); flare(c, at[0], at[1], 54, 760, '120,230,255'); c.fillStyle = '#ffffff'; for (let i = 0; i < 24; i++) { const a = i * 0.262 + hash(i) * 0.12, l = 60 + 210 * hash(i + 4); poly(c, [at[0] + Math.cos(a) * l, at[1] + Math.sin(a) * l], [at[0] + Math.cos(a + 0.12) * 16, at[1] + Math.sin(a + 0.12) * 16], [at[0] + Math.cos(a - 0.12) * 16, at[1] + Math.sin(a - 0.12) * 16]); } return; }
  const v = u - 0.034, o = { his: ME.sink, by: 'h1', theirs: [YOU.gut, YOU.gutted] as [Draw, Draw], on: 'mid', at, way: 1, s, deep: 5 } as const;
  if (v < 0.2) {
    const white = clamp(1 - v / 0.09); look(c, 410, 206, 1.22 + 0.2 * v); jolt(c, t, clamp(1 - v / 0.16), 18);
    landed(c, v, foe, me, { ...o, img: DAY, pan: 330, blood: [0.4, 0.06 + v * 1.8, 12, 0.6, 52, 20] }); for (let i = 0; i < 6; i++) surge(c, at[0], at[1], at[0] + (hash(held(t, 15) + i) - 0.5) * 260, at[1] + (hash(held(t, 15) + i * 3) - 0.5) * 200, held(t, 15) + i, 8);
    sting(c, at[0], at[1], 1 - v * 3, 40);
    if (white) { c.fillStyle = `rgba(255,232,226,${0.85 * white})`; c.fillRect(-60, -60, W + 120, H + 120); } return;
  }
  // Head over heels, all the way out of the picture and nearly all the way back up.
  const q = v - 0.2, k = clamp(q / 0.38), x = 440 + 210 * out(k * 0.9), up = 74 * Math.abs(Math.sin(Math.min(1, k * 1.05) * Math.PI)), rot = 6.8 * k;
  look(c, 440 + 60 * k, 206, 1.16); jolt(c, t, clamp(1 - q / 0.2), 18); plain(c, DAY, 330 + 200 * k);
  under(c, x, 40 - up * 0.2); if (q < 0.16) body(c, ME.sink, onto(ME.sink, 'h1', at, s, 1)[0], GROUND, s, 1, golden(1, { aura: CYAN }));
  shock(c, 460, at[1], clamp(q / 0.24), 250, 2.2); bleed(c, 470, at[1], -0.2, clamp(0.12 + q * 1.8), 13, 0.9); if (k < 0.8) smear(c, 4, -70, 6, 0.4 * (1 - k), (i) => body(c, YOU.tossed, x, GROUND - up, s, 1, shadow(foe, '#3a0a10'), rot - i * 0.3));
  body(c, k < 0.9 ? between(YOU.tossed, YOU.tuck, ease(k)) : YOU.tuck, x, GROUND - up, s, 1, ache(foe), rot);
  if (k > 0.75) burst(c, x, GROUND, 60, clamp((k - 0.75) * 3), 6, 10);
};
/** Up. No. */
const downed: Shot = (c, t, foe, _m, from) => {
  const u = t - from, n = held(u, 15), s = 2.1; look(c, 470, 226, 1.3 + 0.2 * u, 0.02); plain(c, DAY, 530); under(c, 480, 50);
  body(c, play(u, [0, YOU.sprawl], [0.05, YOU.sprawl], [0.15, YOU.getup1], [0.29, YOU.getup2]), 480, GROUND, s, -1, ache(foe));
  if (n === 1) dash(c, 236, 30, 0.02, 0); if (n === 3) dash(c, 262, 24, -0.02, 1);
};

/** Everything they have, at somebody who is not there. [they strike with, and turn; he stands on this side, leaning like this] */
const MISSES: [Draw, Draw, Draw, number][] = [[YOU.guard, YOU.jab, ME.lean, 1], [YOU.lost, YOU.cross, ME.sway, -1], [YOU.guard, YOU.kickUp, ME.lean, 1], [YOU.lost, YOU.kickLow, ME.calm, -1], [YOU.guard, YOU.wild, ME.sway, 1], [YOU.lost, YOU.cross, ME.lean, -1]];
const nobody: Shot = (c, t, foe, me, from) => {
  const u = t - from, each = 0.208, i = Math.min(5, Math.floor(u / each)), q = u - i * each, [rest, hit, his, side] = MISSES[i], s = 2.15, x = 400 + 12 * Math.sin(i * 2.1), last = i === 5, gone = last ? 0 : clamp((q - 0.1) / 0.09), before = MISSES[i - 1];
  look(c, 400, 212, 1.2 + 0.03 * Math.sin(u * 3), side * 0.012); plain(c, DAY, 600 + 14 * u);
  if (before && q < 0.1) { const ox = 400 + 12 * Math.sin((i - 1) * 2.1) + before[3] * 92; c.save(); c.globalAlpha = 1 - q / 0.1; c.fillStyle = CYAN; c.beginPath(); c.ellipse(ox, GROUND + 3, 40 + 200 * q, 5, 0, 0, TAU); c.fill(); c.globalAlpha = 0.35 * (1 - q / 0.1); body(c, before[2], ox, GROUND, s, -before[3], shadow(me, CYAN)); c.restore(); } // where he was
  under(c, x, 46);
  const d = play(q, [0, before ? before[1] : YOU.getup2], [0.05, rest], [0.075, rest], [0.115, hit], [0.2, hit]), hx = x + side * 92, foot = hit === YOU.kickUp || hit === YOU.kickLow;
  const draw = () => {
    if (gone < 1) { under(c, hx, 30 * (1 - gone)); if (gone > 0) { c.save(); glow(c, SPARK, hx, GROUND, 70, 0.8); c.fillStyle = ICE; c.beginPath(); c.ellipse(hx, GROUND + 3, 34 + 30 * gone, 6, 0, 0, TAU); c.fill(); c.globalAlpha = 1 - gone; body(c, his, hx, GROUND, s, -side, { ...shadow(me, gone < 0.4 ? ICE : CYAN), aura: CYAN }); c.restore(); } else { const a = clamp(q / 0.05); if (a < 1) { c.save(); c.globalAlpha = 1 - a; body(c, ME.calm, hx, GROUND, s, -side, shadow(me, CYAN)); c.restore(); c.globalAlpha = a; } body(c, last && q > 0.17 ? ME.calm : between(ME.calm, his, out((q - 0.05) / 0.06)), hx, GROUND, s, -side, golden(1)); c.globalAlpha = 1; } }
  };
  if (foot) draw();
  body(c, d, x, GROUND, s, side, victim(foe, 'angry'));
  if (q > 0.075 && q < 0.17) { const e = (q - 0.075) / 0.095, [ex, ey] = spot(hit, foot ? 'f1' : hit === YOU.cross ? 'h2' : 'h1', x, GROUND, s, side); c.save(); c.globalAlpha = 0.6 * (1 - e); const to = Math.atan2(ey - GROUND + 100, ex - x), end = foot && side < 0 && to < 0 ? to + TAU : to; crescent(c, x, GROUND - 100, Math.hypot(ex - x, ey - GROUND + 100), foot ? (side > 0 ? 1.1 : Math.PI - 1.1) : side > 0 ? -2.5 : -0.64, end, 22, clamp(0.3 + e * 2), e, ['#d8ccc8', '#ffffff']); c.restore(); } // so close
  if (!foot) draw();
  if (i > 1) for (let j = 0; j < 4; j++) { const e = (u * 3 + j / 4) % 1, [sx, sy] = spot(d, 'head', x, GROUND, s, side); c.globalAlpha = 1 - e; c.fillStyle = '#d8f2ff'; c.beginPath(); c.ellipse(sx - side * (14 + 34 * e), sy - 16 - 20 * e + 60 * e * e + j * 4, 2, 3.4, side * 0.6, 0, TAU); c.fill(); c.globalAlpha = 1; } // hard work
};
/** Finally: one of them connects. He does not mind. */
const counter: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = held(t, 12), s = 2.4, y = GROUND, x = 330, way = -1, [mx] = onto(ME.struck, 'head', spot(YOU.cross, 'h2', x + 130, y, s, way), s, 1), at = spot(YOU.cross, 'h2', x + 130, y, s, way);
  if (u < 0.13) { // white for as long as it takes him to decide
    const k = u / 0.13; look(c, at[0], 210, 1.3); jolt(c, t, 1 - k, 14); plain(c, DAY, 620); body(c, YOU.cross, x + 130, y, s, way, victim(foe, 'angry'));
    if (k > 0.5) { c.save(); c.globalAlpha = 0.7; body(c, ME.struck, mx - 18, y, s, 1, shadow(me, CYAN)); c.restore(); }
    body(c, ME.struck, mx, y, s, 1, k < 0.5 ? { ...shadow(me, '#ffffff'), aura: '#ffffff' } : golden(1.2, { aura: CYAN })); shock(c, at[0], at[1], clamp(0.1 + k * 0.7), 170, 0.6, false); flare(c, at[0] - 10, at[1], 16 * (1 - k), 560, '150,235,255'); return;
  }
  if (u < 0.32) { const inv = u > 0.265 && !calm; word(c, t, '反撃', 5, inv ? '#0d5f86' : '#b30f1c', (color) => { body(c, YOU.cross, x + 130, y, s, way, shadow(foe, color)); body(c, ME.struck, mx, y, s, 1, shadow(me, color)); }, at, -0.3); return; }
  // Down, wound up like a spring, and hardly able to hold it.
  const v = u - 0.32, k = clamp(v / 0.28), sh = Math.sin(t * 90) * (2 + 4 * k), px = 372, d = between(ME.coil, ME.coiled, k);
  look(c, 392, 238, 1.62 + 0.25 * k, -0.03); plain(c, DARK, 620); fill(c, `rgba(6,10,22,${0.45})`); glow(c, SPARK, px + 10, 260, 260, 0.35 + 0.4 * k);
  if (v < 0.3) {
    if (v < 0.07) { glow(c, LIGHT, px, 250, 300 * (1 - v / 0.07), 1); wave(c, px, 252, 60 + 2200 * v, 8, PALE, 0.8); }
    for (const [dx, dy, a] of [[-7, -2, 0.5], [7, 1, 0.5], [-12, 2, 0.25], [12, -2, 0.25]]) { c.save(); c.globalAlpha = a; body(c, d, px + dx * (0.6 + k) + sh, y + dy, s, 1, shadow(me, CYAN)); c.restore(); }
    under(c, px, 80, y + 2, 0.5); body(c, d, px + sh * 0.4, y, s, 1, golden(1.4, { aura: CYAN }));
    const [ex, ey] = spot(d, 'head', px, y, s, 1); cut(c, ex + 12, ey, 0, 3 + 3 * k, 1, [CYAN, '#ffffff'], 60 + 90 * k); const [fx, fy] = spot(d, 'h1', px, y, s, 1); glow(c, HEAT, fx, fy, 60 + 60 * k, 1); glow(c, LIGHT, fx, fy, 22, 1);
    for (let i = 0; i < 5; i++) { const a = hash(n + i) * TAU; surge(c, px + Math.cos(a) * 40, 262 + Math.sin(a) * 24, px + Math.cos(a + 0.4) * 110, 262 + Math.sin(a + 0.4) * 70, n + i, 6); }
    for (let i = 0; i < 16; i++) { const q = (hash(i) + t * 1.7) % 1; c.fillStyle = '#4a3326'; const px2 = px - 130 + 260 * hash(i + 5); poly(c, [px2 - 3, y - 90 * q], [px2, y - 90 * q - 4], [px2 + 3, y - 90 * q + 2]); }
    return;
  }
  c.fillStyle = 'rgba(16,80,104,0.35)'; c.fillRect(-300, -200, 1400, 900); comet(c, [[px, 262], [430, 300], [560, 250], [600, 120], [520, 10]], 30, out((v - 0.3) / 0.13), clamp((v - 0.36) / 0.12) * 0.7);
};

// ---------- too many to count ----------

/** [what he throws, with what, at what of theirs, how they take it, from which side, how far that turns them, how the camera falls over, the word for it] */
type Blow = [his: Draw, by: keyof Omit<Joints, 'ang'>, on: keyof Omit<Joints, 'ang'>, theirs: Draw, way: number, rot: number, tilt: number, id: string, color: string];
const RED_INK = '#b30f1c', BLUE_INK = '#0b6f96', GOLD_INK = '#c98a12';
const BEATS = [0, 0.29, 0.5, 0.75, 1.0, 1.25, 1.46, 2.0, 2.25, 2.59], BLOWS: Blow[] = [
  [ME.hook, 'h1', 'head', YOU.snap, 1, -0.15, 0.09, '打', RED_INK], [ME.kneeUp, 'k1', 'mid', YOU.gutted, -1, 0.1, -0.12, '力', BLUE_INK], [ME.high, 'f1', 'head', YOU.snapDown, 1, 0.3, 0.13, '斬', RED_INK],
  [ME.elbow, 'e1', 'head', YOU.arched, -1, -0.2, -0.1, '砕', GOLD_INK], [ME.upper, 'h1', 'head', YOU.lifted, 1, -0.3, 0.14, '破', RED_INK], [ME.spin, 'f1', 'mid', YOU.gut, -1, 0.2, -0.14, '斬', BLUE_INK],
  [ME.gut, 'h1', 'mid', YOU.gutted, 1, 0, 0.05, '殴', RED_INK], [ME.hammer, 'h1', 'head', YOU.buckle, -1, 0.4, -0.12, '重', GOLD_INK], [ME.kick, 'f1', 'neck', YOU.back, 1, -0.2, 0.1, '牙', RED_INK],
];
const flurry: Shot = (c, t, foe, me, from) => {
  const u = t - from, i = Math.min(8, BEATS.filter((b) => u >= b - 1e-6).length - 1), q = u - BEATS[i], len = BEATS[i + 1] - BEATS[i], inkAt = len - 0.075, go = inkAt - 0.075, [his, by, on, theirs, way, rot, tilt, id, color] = BLOWS[i], s = 2.5, at: Pt = [400 + 24 * Math.sin(i * 2.4), i === 1 || i === 5 || i === 6 ? 212 : i === 4 ? 128 : 168];
  const k = out(q / 0.07), d = between(YOU.lost, theirs, 0.55 + 0.45 * k), [mx, my] = onto(his, by, at, s, way), [fx, fy] = onto(d, on, [at[0] + way * (on === 'mid' ? 9 : 17), at[1] + 1], s, -way, rot * way);
  const both = (tone: string) => { body(c, theirs, fx, fy, s, -way, shadow(foe, tone), rot * way); body(c, his, mx, my, s, way, shadow(me, tone)); };
  if (q >= inkAt - 1e-6 && !calm) { word(c, t, id, i * 7 + 3, color, both, at, way > 0 ? -0.35 : 0.35 + (i % 3) * 0.2); return; }
  look(c, 402, 200, 1.32 + 0.05 * (i % 3) + 0.25 * q, tilt); jolt(c, t, clamp(1 - q / 0.1), 13); plain(c, DARK, 640 + i * 90 + 100 * q);
  under(c, 400, 60);
  if (q < go) {
    c.save(); c.globalAlpha = 0.5 * clamp(1 - q / 0.1); rays(c, at[0], at[1], '#bfeeff', i, 720); c.restore();
    if (q < 0.1) trail(c, me, his, mx, my, s, way, -way * 110 * (1 - q / 0.1), i % 2 ? 26 : -12, 5, 0.65);
    const nudge = Math.sin(q * 140) * 3 * clamp(1 - q / 0.12); bleed(c, at[0] + way * 14, at[1], on === 'mid' ? (way > 0 ? 0.5 : 2.6) : (way > 0 ? -0.35 : Math.PI + 0.35) + (i === 4 ? way * -0.9 : 0), clamp(0.06 + q * 1.7), 20 + i, on === 'mid' ? 0.55 : 0.8); body(c, d, fx + way * 26 * q + nudge, fy, s, -way, ache(foe), rot * way * (1 + q)); body(c, his, mx + way * 12 * q, my, s, way, golden(1.2, { aura: CYAN }));
    shock(c, at[0], at[1], clamp(0.05 + q / 0.2), 150, 0, i % 2 > 0); sting(c, at[0], at[1], clamp(1 - q / 0.1), 34);
    return;
  }
  // He is a line of light again, and it already knows where it is going.
  const e = clamp((q - go) / 0.075), nx = BLOWS[Math.min(8, i + 1)][4]; c.fillStyle = 'rgba(12,64,86,0.4)'; c.fillRect(-300, -200, 1400, 900);
  bleed(c, at[0] + way * 14, at[1], way > 0 ? -0.2 : Math.PI + 0.2, clamp(0.35 + e * 0.3), 20 + i, 0.7);
  body(c, between(theirs, YOU.stagger1, 0.35 * e), fx + way * 22, fy, s, -way, ache(foe), rot * way * 1.3);
  const over = i % 2 ? -1 : 1; comet(c, [[mx, my - 100], [400 - way * 210, 200 - over * 120], [400 + nx * -20, 200 - over * 176], [400 - nx * 230, 210 - over * 30], [400 - nx * 130, 190]], 26, out(e * 1.2), 0.45 * e);
};
/** Under them, and then there is no more ground under them either. */
const launch: Shot = (c, t, foe, me, from) => {
  const u = t - from, s = 2.35, n = held(u, 15), at: Pt = [420, 176];
  const [mx, my] = onto(ME.rising, 'h1', at, s, 1), [fx, fy] = onto(YOU.lifted, 'head', [at[0] + 14, at[1] + 2], s, -1, -0.3);
  if (u < 0.067) { look(c, 410, 210, 1.24, 0.03); plain(c, DAY, 1300); under(c, 420, 60); body(c, YOU.buckle, 452, GROUND, s, -1, ache(foe)); trail(c, me, ME.duck, 350, GROUND, s, 1, -120, 0, 4, 0.6); body(c, between(ME.duck, ME.rising, clamp((u - 0.034) / 0.034) * 0.4), 352, GROUND, s, 1, golden(1.2, { aura: CYAN })); return; }
  if (u < 0.15 && !calm) { // the word for it is in gold. Two gradients behind it: a single one with five colors costs the first picture 140 ms
    fill(c, '#2c0206'); for (const [y0, y1] of [[90, 176], [262, 176]]) { c.fillStyle = ramp(c, 0, y0, 0, y1, 'rgba(255,30,20,0)', 'rgba(255,46,24,0.75)', '#ffb09a'); c.fillRect(0, Math.min(y0, y1), W, 86.4); } streaks(c, 26, 7, [0, 60, W, 260], 300, 6, '#ff5a3c');
    glyph(c, '爆', 410, 190, 360, '#ffc21c', 1, 10); for (const [dx, dy] of [[-4, 0], [4, 0], [0, 4], [0, -4]]) { c.save(); c.translate(dx, dy); body(c, YOU.lifted, fx, fy, s, -1, shadow(foe, '#2c0206'), -0.3); body(c, ME.rising, mx, my, s, 1, shadow(me, '#2c0206')); c.restore(); }
    body(c, YOU.lifted, fx, fy, s, -1, shadow(foe, '#ffffff'), -0.3); body(c, ME.rising, mx, my, s, 1, shadow(me, '#ffffff')); return;
  }
  const v = u - 0.15, k = out(v / 0.24), x = 440 + 26 * v * 3, up = 74 * k + 20 * v, fast = 1 - k;
  look(c, 424, 186, 1.1 + 0.08 * v, -0.02); jolt(c, t, clamp(1 - v / 0.14), 16); plain(c, DAY, 1300 + 20 * v); under(c, x, 34, GROUND + 2, 0.26);
  if (v < 0.13) { body(c, between(ME.rising, ME.upper, out(v / 0.08)), mx + 6, my, s, 1, golden(1)); shock(c, at[0], at[1] - 10, clamp(v / 0.18), 200, 0.8); }
  bleed(c, at[0] + 20, at[1], -1.4, clamp(0.08 + v * 1.8), 31, 0.95); smear(c, 4, -6, 90 * fast + 8, 0.35 * (1 - k), () => body(c, YOU.tossed, x, GROUND - up + 14, s, -1, shadow(foe, '#3a0a10'), 0.4 - 2.4 * v)); body(c, between(YOU.tossed, YOU.falling, ease((v - 0.14) / 0.2)), x, GROUND - up + 14, s, -1, ache(foe), 0.4 - 2.4 * v);
  if (n === 5 || n === 7) dash(c, n > 5 ? 196 : 262, 26, n > 5 ? 0.03 : -0.02, n >> 1);
};

// ---------- one fist ----------

/** The scream before it. The far shoulder leads, and the arm that counts is still behind him. */
const scream: Shot = (c, t, _f, _m, from) => {
  const u = t - from, n = held(t, 15), k = ease(u / 0.17), go = clamp((u - 0.17) / 0.045), s = lerp(0.86, 1.12, k), x = lerp(480, 455, k), y = 150, r = 104 * s, shake = Math.sin(t * 110) * 3.4, P = (a: number, b: number): Pt => [x + a * r + shake * 0.4, y + b * r];
  fill(c, ramp(c, 0, 0, W, H, '#191620', '#2b2530', '#120f16')); rays(c, x + 20, y + 30, 'rgba(232,226,240,0.5)', n, 860); rays(c, x + 20, y + 30, 'rgba(79,227,255,0.35)', n + 1, 760); jolt(c, t, 0.55, 12);
  const skin = (p: Path2D, tone = SUN) => { c.strokeStyle = INKY; c.lineJoin = 'round'; c.lineWidth = r * 0.075; c.stroke(p); c.fillStyle = tone; c.fill(p); }, dark = (p: Path2D, by: Path2D) => { c.save(); c.clip(p); c.fillStyle = DUSK; c.fill(by); c.restore(); }, pen = (w: number, ...p: Pt[]) => { c.fillStyle = MARK; ink(c, p.map(([a, b]) => P(a, b)), r * w, 0.45); };
  // The arm behind: shoulder, elbow far back, and the fist up by his ear, burning.
  const e = P(lerp(-2.15, -1.2, go), lerp(1.7, 0.7, go)), f = P(lerp(-2.4, 0.5, go), lerp(0.42, 0.9, go)), upper = tube([[...P(-0.9, 1.5), r * 0.98], [...P(-1.6, 1.72 - 0.4 * go), r * 1.0], [...e, r * 0.72]], 8), fore = tube([[...e, r * 0.74], [(e[0] + f[0]) / 2 - r * 0.1, (e[1] + f[1]) / 2, r * 0.8], [...f, r * 0.5]], 8);
  if (go < 0.5) { skin(fore, DUSK); skin(upper); dark(upper, tube([[...P(-0.9, 1.95), r * 0.6], [...P(-1.6, 2.1), r * 0.6], [e[0], e[1] + r * 0.3, r * 0.5]], 6)); glow(c, HEAT, f[0], f[1], r * 1.9, 0.9); fist(c, f[0] - r * 0.06, f[1] - r * 0.2, r * 0.5, -1.9 + 0.1 * Math.sin(t * 90), 1); glow(c, LIGHT, f[0], f[1] - r * 0.2, r * 0.5, 0.7); for (let i = 0; i < 6; i++) { const a = hash(n + i) * TAU; surge(c, f[0], f[1] - r * 0.2, f[0] + Math.cos(a) * r * (0.7 + 0.8 * hash(n + i * 3)), f[1] - r * 0.2 + Math.sin(a) * r * (0.7 + 0.8 * hash(n + i * 5)), n + i, 9); } pen(0.06, [-1.36, 1.36], [-1.62, 1.44], [-1.86, 1.62]); }
  // Chest and neck, everything pulled tight.
  const trunk = blob([P(-0.36, 0.5), P(-0.5, 0.92), P(-1.1, 1.06), P(-1.46, 1.5), P(-1.2, 2.2), P(-0.7, 2.7), P(-0.5, 4), P(1.6, 4), P(1.5, 2.6), P(1.9, 2.0), P(1.86, 1.4), P(1.3, 1.14), P(0.7, 1.0), P(0.52, 0.6)], 6);
  skin(trunk); dark(trunk, blob([P(-1.7, 1), P(-0.7, 1.3), P(-0.42, 2), P(-0.2, 2.9), P(0, 4.2), P(-2, 4.2)], 5)); dark(trunk, blob([P(-0.5, 0.4), P(-0.1, 1.06), P(0.5, 1.12), P(0.8, 0.5), P(0.5, 1.4), P(0, 1.5), P(-0.4, 1.1)], 5));
  pen(0.055, [-0.3, 0.78], [-0.06, 1.12], [0.12, 1.4]); pen(0.055, [0.44, 0.8], [0.34, 1.12], [0.22, 1.4]); pen(0.05, [0.02, 0.9], [0.1, 1.14], [0.16, 1.36]); pen(0.06, [0.22, 1.44], [0.8, 1.32], [1.4, 1.36]); pen(0.06, [0.08, 1.44], [-0.4, 1.38], [-0.9, 1.4]);
  pen(0.07, [0.1, 2.16], [-0.44, 2.34], [-0.94, 2.0]); pen(0.07, [0.34, 2.16], [0.96, 2.36], [1.52, 1.98]); pen(0.055, [0.22, 1.6], [0.2, 2.3], [0.32, 3.2]); for (const v of [2.62, 3.0]) { pen(0.045, [0.04, v], [-0.2, v + 0.06], [-0.4, v - 0.04]); pen(0.045, [0.42, v], [0.72, v + 0.06], [0.98, v - 0.04]); } for (const v of [0, 1, 2]) pen(0.035, [-0.56 - v * 0.1, 2.0 + v * 0.2], [-0.72 - v * 0.08, 2.1 + v * 0.2], [-0.8, 2.26 + v * 0.18]);
  // The arm in front, already out of the way.
  const near = tube([[...P(1.52, 1.6), r * 0.9], [...P(2.2, 2.1), r * 0.8], [...P(2.0, 3.1), r * 0.7]], 8); skin(near); dark(near, tube([[...P(1.3, 1.95), r * 0.5], [...P(1.95, 2.35), r * 0.5], [...P(1.7, 3.2), r * 0.5]], 6)); pen(0.06, [1.3, 1.5], [1.24, 1.8], [1.36, 2.12]);
  const M: Mug = { ...MUG, yaw: 22 - 8 * go, pitch: -14 + 10 * k, roll: -7, lit: 1.3, open: 1.05, mean: 1, fire: 0.5 + 0.7 * k, hole: 1.15, mouth: [0.03, 0.44 + 0.02 * Math.sin(t * 120), 0.92, 0.74 + 0.05 * Math.sin(t * 100), 0.06], teeth: 0.24, brow: 1 };
  mug(c, x + shake, y, r, M, n);
  spray(c, x + r * 0.7, y + r * 0.6, 0.35, 0.7, 260, 18, 4, clamp(u / 0.3), 'rgba(225,238,245,0.85)', 4);
  if (go > 0) { const q = go, bx = lerp(-60, 520, q); glow(c, HEAT, bx, 220, 560, 1); limbTo(c, [-120, 420], [bx, 226], 300 * (0.6 + 0.5 * q)); fist(c, bx, 212, lerp(120, 215, q), 0.05); glow(c, LIGHT, bx + 90, 196, 230, 0.6); streaks(c, 20, n, [0, 20, W, 340], 320, 10, 'rgba(255,248,214,0.75)'); }
};
/** A forearm of his from off the picture to the fist at `b`. */
function limbTo(c: Ctx, a: Pt, b: Pt, w: number, tone = SUN, shade = DUSK) {
  const p = tube([[...a, w * 1.05], [lerp(a[0], b[0], 0.45), lerp(a[1], b[1], 0.4), w], [...b, w * 0.56]], 8);
  c.strokeStyle = INKY; c.lineJoin = 'round'; c.lineWidth = Math.max(3, w * 0.05); c.stroke(p); c.fillStyle = tone; c.fill(p);
  c.save(); c.clip(p); c.fillStyle = shade; c.fill(tube([[a[0], a[1] + w * 0.46, w * 0.7], [lerp(a[0], b[0], 0.45), lerp(a[1], b[1], 0.4) + w * 0.44, w * 0.6], [b[0], b[1] + w * 0.28, w * 0.3]], 6));
  c.fillStyle = MARK; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let i = 0; i < 4; i++) { const v = (i - 1.6) * w * 0.17, q0 = 0.3 + 0.1 * hash(i); ink(c, [[a[0] + ux * l * q0 - uy * v * 1.3, a[1] + uy * l * q0 + ux * v * 1.3], [a[0] + ux * l * 0.65 - uy * v, a[1] + uy * l * 0.65 + ux * v], [b[0] - uy * v * 0.7, b[1] + ux * v * 0.7]], w * 0.03, 0.6); } c.restore(); // sinews
}
/** Nothing but the fist, and the air that cannot get out of its way. */
const flies: Shot = (c, t, _f, _m, from) => {
  const u = t - from, k = u / 0.17, n = held(t, 15), x = lerp(330, 500, k), y = 196, smearing = u < 0.034;
  fill(c, ramp(c, 0, 0, 0, H, '#0b0a12', '#241f2c', '#0b0a12')); jolt(c, t, 0.7, 11);
  if (smearing) { fill(c, '#2b1a0a'); c.fillStyle = SUN; for (let i = 0; i < 16; i++) ink(c, [[-60, 40 + i * 20], [300, 30 + i * 21 + 14 * hash(i)], [880, 34 + i * 20]], 40, 0.5); c.fillStyle = PALE; for (let i = 0; i < 14; i++) ink(c, [[100 * hash(i), 60 + i * 20], [440, 66 + i * 19], [860, 50 + i * 21]], 5 + 8 * hash(i), 0.6); streaks(c, 30, 3, [0, 0, W, H], 300, 7, DUSK); return; }
  streaks(c, 70, n, [-100, 0, W + 200, H], 380, 6, 'rgba(205,214,236,0.35)'); streaks(c, 24, n + 7, [-100, 40, W, 300], 300, 9, 'rgba(255,220,130,0.6)');
  glow(c, HEAT, x, y, 330, 1); limbTo(c, [-260, y + 60], [x - 40, y + 8], 150); fist(c, x, y, 118, 0.01);
  c.save(); c.globalCompositeOperation = 'lighter'; // it pushes a wall in front of it
  for (const [m, w, a] of [[1, 12, 0.75], [1.28, 6, 0.45], [1.6, 3, 0.3]]) { c.strokeStyle = `rgba(255,236,190,${a})`; c.lineWidth = w; c.beginPath(); c.moveTo(x - 150 * m, y - 190 * m); c.quadraticCurveTo(x + 210 * m, y - 100 * m, x + 172 + 30 * m, y); c.quadraticCurveTo(x + 210 * m, y + 100 * m, x - 150 * m, y + 190 * m); c.stroke(); } c.restore();
  glow(c, LIGHT, x + 110, y - 8, 130, 0.8);
};
/** Their head with his fist in it, looking left. `deep` 0..1. */
function buried(c: Ctx, foe: Who, hx: number, hy: number, r: number, deep: number, roll: number, boil: number, shade = 0, wounds = 1, from: Pt = [-140, 470], big = 0.9) {
  const M: Dread = { ...DREAD, yaw: -34, pitch: -6, roll: roll * 57, eye: [0.16, 0.9], mouth: [0.04, 0.52, 0.56, 0.4, 0.1], teeth: 0.7, squash: [1 - 0.1 * deep, 1 + 0.07 * deep] };
  dread(c, foe, hx, hy, r, M, boil, shade, wounds);
  const at: Pt = [hx - r * lerp(1.7, 0.66, deep), hy + r * 0.12]; glow(c, HEAT, at[0], at[1], r * 2, 0.85);
  if (deep > 0.5) { c.save(); c.fillStyle = 'rgba(40,6,10,0.6)'; c.beginPath(); c.ellipse(at[0] + r * 0.36, at[1] + r * 0.03, r * 0.56, r * 0.64, 0, 0, TAU); c.fill(); c.restore(); }
  limbTo(c, from, [at[0] - r * 0.44, at[1] + r * 0.22], r * 1.02 * big); fist(c, at[0], at[1], r * 0.62 * big, Math.atan2(at[1] - from[1], at[0] - from[0]) * 0.7);
  return at;
}
/** One moment they can see it. */
const buriedShot: Shot = (c, t, foe, _m, from) => {
  const u = t - from, n = held(t, 12), hx = 560, hy = 178, r = 142;
  if (u < 0.05) {
    fill(c, ramp(c, 0, 0, W, 0, '#ffcf4a', '#6b3a0c', '#0c0a12')); glow(c, HEAT, 60, 200, 520, 1);
    dread(c, foe, 650, 190, 190, { ...DREAD, yaw: -46, eye: [1.15, -0.6], mouth: [0.02, 0.54, 0.26, 0.14, 0], look: [-0.05, 0] }, n, 0.42); streaks(c, 26, n, [-80, 0, 700, H], 300, 8, 'rgba(255,240,200,0.7)'); return;
  }
  if (u < 0.115 && !calm) { fill(c, '#161b00'); rays(c, 470, 196, '#dbe5a3', 1, 800); blot(c, 480, 196, 130, 110, 120, 4, '#dbcf47'); buried(c, foe, hx, hy, r, 0.8, 0.08, n, 0, 0); c.globalCompositeOperation = 'difference'; fill(c, '#ffffff'); c.globalCompositeOperation = 'source-over'; cut(c, 440, 196, 0.02, 14, 1, ['#0b1ad8', '#ffffff'], 900); return; }
  const v = u - 0.115, k = out(v / 0.2);
  fill(c, ramp(c, 0, 0, W, H, '#120509', '#3a130b', '#0d0507')); look(c, 470, 195, 1 + 0.07 * k, -0.02); jolt(c, t, clamp(1 - v / 0.16), 22); rays(c, 480, 190, 'rgba(255,176,64,0.42)', n, 800);
  for (const [i, a] of [-0.75, 0.05, 0.8].entries()) bleed(c, hx + r * (0.5 - 0.2 * Math.abs(a)), hy + r * 0.5 * a, a, clamp(0.06 + v * 1.7), 51 + i, 0.95); // out of the back
  const at = buried(c, foe, hx + 12 * k, hy, r, 0.86 + 0.14 * k, 0.1 + 0.12 * k, n);
  for (let i = 0; i < 6; i++) { const a = -1 + i * 0.36, d = 50 + 460 * v * (0.6 + hash(i)); c.save(); c.translate(at[0] + 40 + Math.cos(a) * d, at[1] + 20 + Math.sin(a) * d + 220 * v * v); c.rotate(i + u * 20); c.fillStyle = INKY; c.fillRect(-7, -9, 14, 18); c.fillStyle = '#f2e8d2'; c.fillRect(-5, -7, 10, 14); c.restore(); } // teeth
  for (const m of [1, 1.7]) wave(c, at[0], at[1], 40 + 420 * v * m, 9 * (1 - k) + 1, m > 1 ? '#ffffff' : '#ffd98a', 1.1);
};
/** It takes him with it. He turns once around himself before the ground has him back. */
const follow: Shot = (c, t, foe, _m, from) => {
  const u = t - from, s = 2.4, at: Pt = [452, 176];
  if (u < 0.075) { look(c, 430, 208, 1.3); plain(c, DARK, 200); under(c, 380, 70); const d = between(YOU.arched, YOU.back, 0.6), [fx, fy] = onto(d, 'head', [at[0] + 20, at[1]], s, -1, 0.2); body(c, d, fx, fy, s, -1, done(foe), 0.2); body(c, ME.drive, onto(ME.drive, 'h1', at, s, 1)[0], GROUND, s, 1, golden(1.2)); glow(c, HEAT, at[0], at[1], 120, 1); glow(c, LIGHT, at[0], at[1], 40, 1); return; }
  if (u < 0.12) { fill(c, '#140508'); rays(c, at[0], at[1], '#7a2408', 2, 820); cut(c, 400, at[1], 0, 30, 1, ['#ff7a1e', '#ffd9a0', '#ffffff'], 1000); wave(c, at[0], at[1], 46, 9, '#ffdca8', 3); body(c, ME.drive, onto(ME.drive, 'h1', at, s, 1)[0], GROUND, s, 1, shadow({ char: 8, color: 0 }, '#ffd36b')); return; }
  const v = u - 0.12, k = clamp(v / 0.26), d = play(v, [0, ME.drive], [0.07, ME.through], [0.15, ME.turned], [0.26, ME.slack]), x = 400 + 70 * out(k), way = v > 0.07 && v < 0.17 ? -1 : 1;
  look(c, 420, 210, 1.22 - 0.05 * k); jolt(c, t, 1 - k, 14); plain(c, DARK, 200 + 60 * k); under(c, x, 60);
  for (let i = 0; i < 14; i++) smoke(c, 'dust', x - 170 + 330 * hash(i) - 60 * k, GROUND - 6 - 70 * hash(i + 3) * k, 28 + 46 * hash(i + 6) * (0.5 + k), 0.95 - 0.5 * k, i);
  body(c, d, x, GROUND, s, way, golden(1)); const [hx, hy] = spot(d, 'h1', x, GROUND, s, way); if (v < 0.07) crescent(c, x, GROUND - 110, 96, -0.9, Math.atan2(hy - GROUND + 110, hx - x), 30, 1, v / 0.07, ['rgba(255,200,80,0.7)', '#ffffff']); glow(c, HEAT, hx, hy, 70 * (1.4 - k), 1); streaks(c, 16, held(t, 15), [420, 130, 400, 150], 260, 6, 'rgba(255,214,170,0.45)'); shock(c, 520, at[1], clamp(0.2 + k * 0.8), 260, 1.6);
};

// ---------- from above ----------

const SAND = still((c) => { fill(c, '#5f4637'); for (let i = 0; i < 130; i++) { const x = hash(i) * W, y = hash(i + 200) * H, l = 60 + 200 * hash(i + 400); c.globalAlpha = 0.2; c.fillStyle = i % 2 ? '#2e1d14' : '#a88468'; ink(c, [[x - l, y], [x, y + 6 * (hash(i + 9) - 0.5)], [x + l, y]], 3 + 13 * hash(i + 600), 0.5); } c.globalAlpha = 1; for (let i = 0; i < 80; i++) { const x = hash(i + 7) * W, y = hash(i + 107) * H, r = 1 + 7 * hash(i + 207) ** 4; c.fillStyle = 'rgba(16,6,2,0.55)'; c.beginPath(); c.ellipse(x + r * 0.7, y + r * 0.8, r * 1.2, r, 0.4, 0, TAU); c.fill(); c.fillStyle = '#8a6a54'; poly(c, [x - r, y], [x - r * 0.3, y - r], [x + r * 0.8, y - r * 0.5], [x + r * 0.7, y + r * 0.7]); } });
const above: Shot = (c, t, foe, me, from) => {
  const u = t - from, n = held(t, 15), s = 2.7, x = 440, y = 190, run = (v: number) => { const at = (v * 2600) % W; c.drawImage(SAND(), -at, 0, W + 1, H); c.drawImage(SAND(), W - at, 0, W, H); };
  /** Somebody flat on the air, seen from right over them: (px, py) is their middle. */
  const lie = (d: Draw, px: number, py: number, k: Skin, way: number, rot = 0) => body(c, d, px, py + 45 * s, s, way, k, rot);
  if (u < 0.2) {
    run(t); streaks(c, 40, n, [0, 0, W, H], 320, 5, 'rgba(255,224,190,0.3)'); jolt(c, t, 0.3, 9);
    c.save(); c.globalAlpha = 0.42; lie(YOU.spread, x + 60, y + 84, shadow(foe, '#1a0a05'), 1, 0.06); c.restore(); // how high they are
    bleed(c, x - 100, y, Math.PI, 0.3, n >> 1, 0.6); smear(c, 3, -150, 0, 0.35, () => lie(YOU.spread, x, y, shadow(foe, '#4a0d14'), 1, 0.06)); lie(between(YOU.spread, YOU.stiff, 0.3 + 0.2 * Math.sin(u * 30)), x, y, done(foe), 1, 0.06 + 0.1 * u);
    if (u > 0.09) { const k = clamp((u - 0.09) / 0.1); c.fillStyle = `rgba(28,120,150,${0.3 * k})`; c.fillRect(-60, -60, W + 120, H + 120); c.save(); c.beginPath(); c.rect(-60, 0, 60 + 560 * k, H); c.clip(); c.drawImage(RAY[n % 2](), -200, y - 100, 1100, 190); c.restore(); }
    return;
  }
  const at: Pt = [x - 74, y - 2], hit = (tone?: [string, string]) => { const d = YOU.crumple, [fx, fy] = onto(d, 'head', [at[0] + 18, at[1]], s, 1, 0.1), o = ME.drive, [mx, my] = onto(o, 'h1', at, s, 1, 0.22); body(c, d, fx, fy, s, 1, tone ? shadow(foe, tone[1]) : done(foe), 0.1); body(c, o, mx, my, s, 1, tone ? shadow(me, tone[0]) : golden(1.2, { aura: CYAN }), 0.22); };
  if (u < 0.275 && !calm) { const pale = u > 0.235; fill(c, pale ? '#dfe8ff' : '#0c0410'); rays(c, at[0], at[1], pale ? '#3c4bd0' : '#8c1420', n, 800); hit(pale ? ['#1426c8', '#3a2f9a'] : ['#ffd36b', '#ffffff']); cut(c, at[0], at[1], 0.05, 16, 1, pale ? ['#0a25d8', '#ffffff'] : ['#ff5a2a', '#ffffff'], 500); return; }
  const v = u - 0.275;
  if (v < 0.2) { const k = out(v / 0.2); look(c, 410, 195, 1.14 + 0.05 * k); jolt(c, t, clamp(1 - v / 0.14), 20); run(0.3); fill(c, 'rgba(30,10,4,0.32)'); rays(c, at[0], at[1], 'rgba(255,214,140,0.4)', n, 760); c.save(); c.globalAlpha = 0.4; c.translate(26, 34); hit(['#1a0a05', '#1a0a05']); c.restore(); bleed(c, at[0] + 24, at[1], -0.5, clamp(0.06 + v * 1.7), 71, 1); bleed(c, at[0] + 24, at[1], 0.6, clamp(0.06 + v * 1.7), 74, 0.9); hit(); glow(c, HEAT, at[0], at[1], 150, 1); glow(c, LIGHT, at[0], at[1], 44, 1); return; }
  if (v < 0.27 && !calm) { fill(c, '#f2eee8'); for (const [m, w] of [[110, 60], [210, 22], [320, 10]]) wave(c, at[0] + 20, at[1], m, w, '#0c0810'); cut(c, at[0], at[1], 0.03, 12, 1, ['#0c0810', '#0c0810'], 900); return; }
  const q = clamp((v - 0.27) / 0.24); look(c, 410, 195, 1.1); jolt(c, t, 1 - q, 16); run(0.3); // a ring, dust, and him
  c.save(); c.globalAlpha = 0.4; lie(ME.through, 366, 224, shadow(me, '#1a0a05'), 1, 0.4); c.restore(); lie(between(ME.drive, ME.through, q), 342, 192, golden(1), 1, 0.3 + 0.3 * q);
  for (const m of [1, 1.5, 2.1]) { c.globalAlpha = 1 - q; wave(c, 430, 195, 30 + 360 * out(q) * m, 12 * (1 - q) + 1, m === 1.5 ? '#ffffff' : '#ffc88a'); c.globalAlpha = 1; }
  for (let i = 0; i < 16; i++) { const a = hash(i) * TAU, d = 60 + 260 * out(q) * hash(i + 3); smoke(c, 'dust', 430 + Math.cos(a) * d, 195 + Math.sin(a) * d, 40 + 70 * hash(i + 6) * (0.5 + q), 1 - q * 0.6, i); } c.drawImage(POOL[3](), 0, 0, 160, 34, 470, 176, 220, 60);
};

// ---------- through ----------

/** Their neck and shoulders, whatever they wear on them. The head is yours to draw at (x, y), `r` big. */
function shoulders(c: Ctx, w: Who, x: number, y: number, r: number, way = 1, dark = 0) {
  c.save(); c.translate(x, y); c.scale((r / 101) * way, r / 101); c.translate(-334, -236); torso(c, ROSTER[w.char].id, paintOf(w), 1); if (dark) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(8,5,16,${dark})`; c.fillRect(-300, 200, 1300, 800); c.globalCompositeOperation = 'source-over'; } c.restore();
}
/** A sprite of a bust would be the same every time; this one has a layer of its own, so only it gets dark. */
const LAYER = once(() => canvas(W * 1.25, H * 1.25));
const apart = (c: Ctx, draw: (c: Ctx) => void) => { const [cv, l] = LAYER(); l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, cv.width, cv.height); l.scale(1.25, 1.25); draw(l); c.drawImage(cv, 0, 0, W, H); };
/** They have understood it now. There is a light coming up on their left. */
const know: Shot = (c, t, foe, _m, from) => {
  const u = t - from, n = held(t, 12), k = clamp((u - 0.12) / 0.2), x = 500 + 3 * Math.sin(t * 90) * k, y = 176;
  fill(c, ramp(c, 0, 0, 0, H, '#100e15', '#1c1822', '#2a2026')); c.save(); c.globalAlpha = 0.8; look(c, 400, 200, 1.35); plain(c, LOW, 900); c.restore(); fill(c, 'rgba(6,4,12,0.4)');
  const M = mimic(DREAD, u, [0, { eye: [0.3, 0.3], yaw: 12, mouth: [0, 0.54, 0.26, 0.07, 0] }], [0.1, { eye: [0.34, 0.1], yaw: 6, look: [-0.04, 0], mouth: [0, 0.54, 0.24, 0.08, 0] }], [0.17, { eye: [0.8, -0.4], yaw: -14, look: [-0.08, 0], mouth: [0, 0.54, 0.26, 0.12, 0] }], [0.26, { eye: [1.2, -0.8], yaw: -26, roll: -4, look: [-0.08, 0], mouth: [0.02, 0.54, 0.4, 0.34, 0.03], teeth: 0.2 }], [0.33, { eye: [1.3, -0.9], yaw: -28, roll: -7, look: [-0.08, 0], mouth: [0.02, 0.54, 0.46, 0.44, 0.04], teeth: 0.2 }]);
  apart(c, (l) => { for (const side of [-1, 1]) { l.save(); l.beginPath(); l.rect(side < 0 ? -100 : x, -100, side < 0 ? x + 104 : 900, 700); l.clip(); shoulders(l, foe, x, y, 98, side, 0.45 * (1 - k * 0.6)); l.restore(); } dread(l, foe, x, y, 98, M, n, 0, 0.8); });
  c.fillStyle = '#d8f2ff'; for (let i = 0; i < 4; i++) { const q = (u * 1.3 + i * 0.27) % 1; c.beginPath(); c.ellipse(x - 64 + 38 * i, y - 40 + 130 * q * q, 3, 5 + 4 * q, 0, 0, TAU); c.fill(); }
  if (k > 0) { for (const y1 of [40, 190, 340]) glow(c, SPARK, -30, y1, 340 + 420 * k, 0.75 * k); glow(c, LIGHT, -60, 190, 260 + 240 * k, 0.8 * k); cut(c, 60 * k, 186, 0, 26 * k * k, 1, ['#ffffff', '#ffffff'], 600 * k); for (let i = 0; i < 5; i++) surge(c, -20, 60 + 270 * hash(n + i), 120 + 330 * k * hash(n + i * 3), 60 + 270 * hash(n + i * 5), n + i, 13 * k); }
};
/** Over his shoulder: the longest arm there is. */
const face: Shot = (c, t, foe, _m, from) => {
  const u = t - from, n = held(t, 12), hx = 566, hy = 158, r = 124;
  if (u < 0.05 && !calm) { fill(c, '#e8e6f2'); rays(c, 450, 170, '#ffffff', 1, 800); place(c, ARM_K, false, 0.9); place(c, SKULL_K, true, 0.9); cut(c, 420, 170, 0.01, 10, 1, ['#0d0914', '#0d0914'], 900); return; }
  const v = u - 0.05, k = out(v / 0.4), first = clamp(1 - v / 0.12);
  fill(c, ramp(c, 0, 0, W, H, mix('#5a0d0a', '#070308', k), mix('#7a1a0c', '#1a0508', k), '#050204')); look(c, 440, 195, 1.02 + 0.07 * k, -0.025); jolt(c, t, first, 24);
  if (first > 0) { c.save(); c.globalAlpha = first; rays(c, hx - 60, hy, '#ffe9b0', n, 780); c.restore(); }
  blot(c, hx + 34, hy, r * (1.1 + 0.34 * k), r * (1.05 + 0.3 * k), 130 * (1 - k * 0.5), 5 + (n >> 1), '#4a0410'); blot(c, hx + 40, hy, r * (0.9 + 0.3 * k), r * (0.9 + 0.3 * k), 70, 15 + (n >> 1), '#25020a');
  shoulders(c, foe, hx + 14 * k, hy + 6, r * 0.98, -1);
  for (let i = 0; i < 26; i++) { const a = -0.95 + 1.9 * hash(i), d = 70 + 520 * v * (0.4 + hash(i + 5)); c.save(); c.translate(hx + r * 0.6 + Math.cos(a) * d, hy + Math.sin(a) * d); c.rotate(i + v * 9 * (hash(i) - 0.5)); c.globalAlpha = clamp(1.6 - v * 3); const q = 4 + 13 * hash(i + 8); c.fillStyle = i % 3 ? '#e4d8bd' : BLOOD[1]; poly(c, [-q, 0], [-q * 0.2, -q * 0.6], [q * 1.5, -q * 0.1], [q * 0.3, q * 0.5]); c.restore(); } // out of the other side
  const at = buried(c, foe, hx + 14 * k, hy, r, 1, 0.2 + 0.1 * k, n, 0.2 * k, 1, [-150, 440], 1.05);
  for (const [i, a] of [-0.4, 0.1, 0.55].entries()) bleed(c, hx + r * 0.7, hy - 10, a, clamp(0.05 + v * 1.1), 80 + i, 1.1);
  // His shoulder and the back of his head, close to us and out of the light.
  c.fillStyle = INKY; c.beginPath(); c.arc(96, 372, 92, 0, TAU); c.fill(); c.fillStyle = '#7b4807'; c.beginPath(); c.arc(96, 372, 87, 0, TAU); c.fill(); c.fillStyle = '#c4830f'; c.beginPath(); c.arc(118, 356, 66, 0, TAU); c.fill();
  glow(c, HEAT, at[0], at[1], 150, 0.7);
};

// ---------- what is under it ----------

/** The same thing five times, and never the same colors. */
const negatives: Shot = (c, t, _f, _m, from) => {
  const n = calm ? 3 : [0, 3, 1, 3, 4][held(t - from, 18)] ?? 4; jolt(c, t, 1, 14);
  if (n < 2) { const [bg, fg] = n ? ['#ffffff', '#050308'] : [NIGHT, '#ffffff']; fill(c, bg); rays(c, 450, 170, fg, n, 800); blot(c, 590, 160, 190, 170, 90, 3 + n, fg); place(c, n ? ARM_K : ARM_W, false, 0.8); place(c, n ? SKULL_W : SKULL_K, true, 0.4); cracked(c, 0.7, 4, fg, 0.4); for (const [dx, tone] of [[-5, 'rgba(255,40,60,0.5)'], [5, 'rgba(40,220,255,0.5)']] as const) { c.save(); c.globalCompositeOperation = n ? 'multiply' : 'lighter'; c.translate(dx, 0); streaks(c, 16, 3, [360, 20, 400, 330], 90, 5, tone); c.restore(); } return; }
  if (n === 4) { fill(c, '#d6ffe0'); rays(c, 450, 170, '#1f9a58', 1, 800); place(c, ARM_K, false, 0.9); place(c, SKULL_K, true, 0.6); return; }
  fill(c, ramp(c, 0, 0, W, 0, '#ff2a1a', '#b00812', '#2a0004')); rays(c, 450, 170, 'rgba(40,0,4,0.8)', n, 800); cut(c, 200, 166, 0.01, 50, 1, ['#ff5a2a', '#ffd0a0', '#ffffff'], 420); place(c, SKULL, true, 0.5); c.save(); c.globalCompositeOperation = 'multiply'; fill(c, '#ff5a48'); c.restore(); cracked(c, 0.8, 4, '#2a0004', 0.5); glow(c, LIGHT, 444, 166, 130, 1);
};
/** Skin is a rumor. The bones of his hand, the bones of their face, and a long time to look at both. */
const xray: Shot = (c, t, _f, _m, from) => {
  const u = t - from, k = clamp(u / 1.32), n = held(t, 12), hits = [0, 1.04, 1.16, 1.29], since = u - Math.max(...hits.filter((h) => u >= h)), hit = clamp(1 - since / 0.09), over = clamp((u - 1.37) / 0.09), push = 1.6 + 1.6 * ease(k) + 0.5 * hit;
  jolt(c, t, hit * 0.9, 18); look(c, 448, 186, 1.05 + 0.13 * k, -0.02); c.drawImage(FILM(), -30, -20, W + 60, H + 40); glow(c, GREEN, 560, 170, 300 + 20 * Math.sin(t * 40), 0.5);
  c.fillStyle = 'rgba(90,220,140,0.18)'; c.strokeStyle = 'rgba(190,255,210,0.5)'; c.lineWidth = 2; const skin = blob([[470, 30], [560, -18], [680, -2], [764, 70], [780, 170], [742, 250], [770, 300], [900, 350], [900, 460], [420, 460], [440, 380], [560, 320], [520, 300], [470, 290], [446, 230], [440, 150], [446, 80]], 5); c.fill(skin); c.stroke(skin);
  for (const [i, a] of [-0.5, 0.05, 0.6].entries()) { c.save(); c.globalAlpha = 0.85; c.translate(560, 150 + i * 20); c.rotate(a); c.scale(1.05, 0.9 + 0.2 * i); c.drawImage(GUSH[(i % 4) * 8 + 1 + Math.min(2, Math.floor(k * 3))](), -40, -180, 480, 360); c.restore(); } // behind it, everything that used to be in it
  const off = 2 + 13 * hit + 14 * over; c.save(); c.globalAlpha = 0.55; place(c, SKULL_R, true, push, off); place(c, SKULL_C, true, push, -off); c.restore(); place(c, SKULL, true, push);
  const crack = clamp(0.3 + 0.35 * k + 0.16 * hits.slice(1).filter((h) => u >= h).length); cracked(c, crack, 5.4, '#160504', push); cracked(c, crack, 1.4 + 2.4 * hit, hit > 0 ? '#ffffff' : '#c9ffd8', push);
  c.save(); c.translate(26 + 26 * ease(k) + 9 * hit, 0); place(c, ARM, false, 1); c.restore();
  for (let i = 0; i < 34; i++) { const a = -1.3 + 2.6 * hash(i), d = 24 + (40 + 210 * hash(i + 3)) * (0.3 + 0.7 * out(k)), x = 476 + Math.cos(a) * d, y = 164 + Math.sin(a) * d, r = 2 + 9 * hash(i + 6) ** 2; c.save(); c.translate(x, y); c.rotate(i * 2 + u * (hash(i) - 0.5) * 3); c.fillStyle = INKY; poly(c, [-r - 1.6, 0], [-r * 0.2, -r * 0.8 - 1.6], [r + 1.6, -r * 0.3], [r * 0.4, r * 0.7 + 1.6]); c.fillStyle = i % 4 ? '#e9f5d6' : BLOOD[1]; poly(c, [-r, 0], [-r * 0.2, -r * 0.8], [r, -r * 0.3], [r * 0.4, r * 0.7]); c.restore(); }
  for (let i = 0; i < 3; i++) { const q = (k * 1.4 + i / 3) % 1; c.globalAlpha = (1 - q) * 0.4; wave(c, 474, 166, 30 + 420 * q, 5 * (1 - q) + 0.5, '#d6ffe0', 0.9); c.globalAlpha = 1; }
  glow(c, LIGHT, 478, 166, 34 + 18 * Math.sin(t * 50) ** 2 + 120 * hit + 900 * over ** 2, 0.85);
  for (let y = n % 4; y < H; y += 4) { c.fillStyle = 'rgba(0,14,6,0.16)'; c.fillRect(-40, y, W + 80, 1.6); } if (hash(n) > 0.8) { c.fillStyle = 'rgba(200,255,215,0.14)'; c.fillRect(-40, hash(n + 3) * H, W + 80, 26); }
};
const whiteout: Shot = (c, t, _f, _m, from) => {
  const u = t - from; if (u >= 0.05) { fill(c, '#fff4f0'); wave(c, 460, 170, 90 + 1700 * (u - 0.05), 20, '#ffd2b8'); return; }
  fill(c, '#d81408'); rays(c, 460, 170, '#5a0208', 1, 820); c.save(); c.translate(40, 0); place(c, ARM_W, false, 1); c.globalCompositeOperation = 'multiply'; fill(c, '#ff9a3c'); c.restore(); place(c, SKULL_K, true, 2); blot(c, 620, 170, 60, 50, 170, 9, '#5a0208');
};

// ---------- after it ----------

/** On one leg, arm still out. Then the dust comes down, and so does he. */
const after: Shot = (c, t, _f, _m, from) => {
  const u = t - from, n = held(t, 10), s = 2.75, x = 380, y = 330, d = play(u, [0, ME.onOne], [0.12, ME.onOne], [0.34, ME.down], [0.5, between(ME.down, ME.slack, 0.25)], [0.94, ME.slack]), white = clamp(1 - u / 0.2), hot = clamp(1 - u / 0.8) * (0.7 + 0.3 * Math.sin(t * 17));
  const [fx, fy] = spot(play(u - 0.05, [0, ME.onOne], [0.34, ME.down], [0.94, ME.slack]), 'head', x, y, s, 1), near = ease((u - 0.36) / 0.55); look(c, lerp(408, fx + 6, near), lerp(226, fy + 44, near), lerp(1.24, 2.15, near), -0.015); jolt(c, t, clamp(0.5 - u), 12); c.save(); c.translate(0, 24); plain(c, DARK, 1000); c.restore();
  for (let i = 0; i < 16; i++) smoke(c, i % 3 ? 'dust' : 'ash', 180 + 560 * hash(i) + 60 * u, 316 - 170 * hash(i + 6) * (0.4 + 0.5 * u), 60 + 90 * hash(i + 9), 0.95 * (1 - u * 0.75), i);
  under(c, x, 74, y + 2, 0.5); const [hx, hy] = spot(d, 'h1', x, y, s, 1); glow(c, HEAT, hx, hy, 170 * hot + 30, 0.9);
  const breath = Math.sin(u * 13) * 0.05, M: Partial<Mug> = mimic(MUG, u, [0, { yaw: 30, pitch: 14, lit: 0.9, open: 0.2, mouth: [0, 0.5, 0.5, 0.2, 0.03], teeth: 1, brow: 1 }], [0.3, { yaw: 28, pitch: 20, lit: 0.35, open: 0.12, mouth: [0, 0.5, 0.42, 0.16, 0], teeth: 0.5, brow: 0.8 }], [0.6, { yaw: 26, pitch: 18, lit: 0.2, open: 0.1, mouth: [0, 0.5, 0.36, 0.05, 0], teeth: 0.8, brow: 0.5 }], [0.8, { yaw: 22, pitch: 8, lit: 0.6, open: 0.18, mouth: [0, 0.52, 0.34, 0, 0.02], brow: 0.7 }], [0.95, { yaw: 18, pitch: 4, lit: 0.9, open: 0.24, mean: 1, mouth: [0, 0.52, 0.36, 0, 0.05], brow: 1 }]);
  body(c, between(d, D([d[0], d[1] + 3], [d[2], d[3] + 1], d[4], d[5], [d[6], d[7] + 2, d[8]], [d[9], d[10] + 2, d[11]], [d[12], d[13], d[14]], [d[15], d[16], d[17]]), breath * 6), x, y, s, 1, worn(M, n));
  glow(c, HEAT, hx, hy, 60 * hot, 1); glow(c, LIGHT, hx, hy, 24 * hot, 1); for (let i = 0; i < 6; i++) { const q = (u * 1.3 + i / 6) % 1; smoke(c, 'ash', hx + Math.sin(q * 5 + i) * 9, hy - 80 * q, 8 + 20 * q, (1 - q) * 0.45, i); }
  c.fillStyle = BLOOD[0]; const q = (u * 1.5) % 1; c.beginPath(); c.ellipse(hx + 4, hy + 14 + 90 * q * q, 2, 3.5, 0, 0, TAU); c.fill(); // theirs
  for (let i = 0; i < 7; i++) smoke(c, 'dust', 40 + 780 * hash(i + 40) + 90 * u, 378 - 40 * hash(i + 46), 60 + 70 * hash(i + 49), 0.9 - 0.4 * u, i);
  if (white > 0) fill(c, `rgba(255,240,236,${white})`);
};
/** They have not landed yet. When they do, it only makes it worse. */
const TOUCH = 0.52;
const flying: Shot = (c, t, foe, _m, from) => {
  const u = t - from, v = u - TOUCH, down = clamp(1 - Math.abs(v) / 0.05), after = clamp(v / 0.62), x = lerp(-150, 330, out(u / 0.45)) + 90 * clamp(u / 1.14), low = v < 0 ? 262 + 62 * ease((u - 0.2) / (TOUCH - 0.2)) : 324 - 104 * Math.sin(Math.min(1, after) * 1.9) ** 0.8, s = 2.25, n = held(t, 15);
  const d = v < -0.05 ? between(YOU.stiff, YOU.spread, 0.1 + 0.06 * Math.sin(u * 9)) : play(v, [-0.05, YOU.stiff], [0, YOU.crumple], [0.05, YOU.crumple], [0.16, YOU.tossed], [0.34, YOU.lost], [0.62, YOU.spread]), rot = v < 0 ? 0.05 + 0.03 * Math.sin(u * 5) : 0.05 + 6.3 * ease(after);
  look(c, 400, 212, 1.12 + 0.05 * u, -0.01); jolt(c, t, v > 0 ? clamp(1 - v / 0.2) : 0, 16); plain(c, DARK, 300 + 2300 * u - 500 * Math.max(0, v)); fill(c, 'rgba(10,8,22,0.25)');
  streaks(c, 26, n, [-60, 200, W + 120, 190], 300, 3, 'rgba(255,226,196,0.2)'); under(c, x + 14, 66, 322, 0.42);
  if (v > 0) { const e = clamp(v / 0.3), bx = x - 1500 * v; for (let i = 0; i < 16; i++) smoke(c, 'dust', bx + 40 - 260 * hash(i) * e, 318 - 110 * hash(i + 3) * out(e), 26 + 60 * hash(i + 6) * (0.4 + e), 1.1 - 0.4 * e, i); if (e < 1) { c.globalAlpha = 1 - e; wave(c, bx + 80, 322, 30 + 330 * out(e), 9 * (1 - e) + 1, '#ffdca8', 0.16); c.globalAlpha = 1; } for (let i = 0; i < 14; i++) { const q = clamp(v / 0.5), a = -0.5 - 2.2 * hash(i), l = 300 * q * (0.5 + hash(i + 2)), px = x + 40 + Math.cos(a) * l - 700 * v, py = 316 + Math.sin(a) * l + 420 * q * q, r1 = 2 + 6 * hash(i + 5); c.fillStyle = '#3a271b'; if (py < 330) poly(c, [px - r1, py], [px, py - r1], [px + r1, py + r1 * 0.4]); } } // the ground they took with them
  bleed(c, x + 30, low - 60, Math.PI, 0.45, 2, 0.5);
  smear(c, 4, -90, v > 0 ? 24 * (1 - after) : -3, 0.24, () => body(c, d, x, low + 30, s, -1, shadow(foe, '#2c0c14'), rot)); body(c, d, x, low + 30 - 26 * down, s, -1, done(foe), rot);
  for (let i = 0; i < 9; i++) { const q = (u * 1.6 + i / 9) % 1; c.fillStyle = BLOOD[i % 2]; c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(x + 60 - 420 * q, low - 74 + 14 * Math.sin(i * 2.4) + 50 * q * q, 6 * (1 - q) + 1.6, 2.4, 0.1, 0, TAU); c.fill(); c.globalAlpha = 1; } // a line of it, all the way back to him
  for (let i = 0; i < 8; i++) { const q = (u * 2.2 + hash(i)) % 1; smoke(c, 'dust', x - 60 - 360 * q, 318 - 12 * q, 12 + 34 * q, 0.4 * (1 - q), i); } // the wind they make
};

// ---------- too late ----------

/** He is already standing where they are going. He does not look. */
const tooLate: Shot = (c, t, foe, _m, from) => {
  const u = t - from, n = held(t, 12), k = ease(u / 0.95), x = 268 + 10 * k, y = 184 + 2 * Math.sin(u * 5), r = 108 + 8 * k, arrive = clamp(1 - u / 0.12), lit = clamp((u - 0.62) / 0.1);
  look(c, 400, 195, 1.02 + 0.04 * k); plain(c, LOW, 700 + 120 * u);
  // Behind him, and in no hurry at all: that is how fast he is.
  const bx = lerp(560, 640, k), by = 150 + 34 * k; c.save(); c.globalAlpha = 0.95; body(c, between(YOU.stiff, YOU.spread, 0.3), bx, by + 50, 1.15, -1, done(foe), 0.1 + 0.16 * k); c.restore(); under(c, bx, 40, 330, 0.4); for (let i = 0; i < 7; i++) { c.fillStyle = BLOOD[i % 2]; c.beginPath(); c.ellipse(bx - 60 - 26 * i, by - 4 + 6 * Math.sin(i * 2), 3.4 - 0.3 * i, 2, 0, 0, TAU); c.fill(); }
  fill(c, `rgba(6,8,20,${0.18 + 0.2 * k})`); for (let i = 0; i < 30; i++) { const q = (hash(i) + u * (0.1 + 0.12 * hash(i + 3))) % 1; c.fillStyle = 'rgba(232,214,200,0.5)'; c.fillRect(hash(i + 7) * W + 24 * q, H - H * q, 1.8, 1.8); }
  if (arrive > 0) { c.save(); c.globalAlpha = arrive; rays(c, x, y, ICE, n, 760); c.restore(); }
  chest(c, x - 6, y, r, 0, 0.1, 0.2 * arrive + 0.35 * lit, n, false);
  const M = mimic(MUG, u, [0, { yaw: -24, pitch: 10, lit: 0.8, open: 0.14, mouth: [0, 0.54, 0.4, 0, 0.02], brow: 0.5 }], [0.14, { yaw: -22, pitch: 8, lit: 0.8, open: 0.16, mouth: [0, 0.54, 0.4, 0, 0.02], brow: 0.5 }], [0.2, { yaw: -16, pitch: 6, lit: 0.9, open: 0.2, mouth: [0, 0.54, 0.3, 0.12, 0], teeth: 1, brow: 0.6 }], [0.28, { yaw: -10, pitch: 4, lit: 1, open: 0.24, mouth: [0, 0.54, 0.26, 0.24, 0], teeth: 0.2, brow: 0.7 }], [0.38, { yaw: -2, pitch: 2, lit: 1, open: 0.26, mouth: [0, 0.54, 0.24, 0.1, 0], teeth: 0.4, brow: 0.8 }], [0.46, { yaw: 6, pitch: 0, lit: 1, open: 0.28, mouth: [0, 0.54, 0.5, 0.3, 0.05], teeth: 0.4, brow: 0.9 }], [0.55, { yaw: 10, pitch: -1, lit: 1, open: 0.3, mouth: [0, 0.54, 0.5, 0.12, 0.05], teeth: 1, brow: 1 }], [0.64, { yaw: 12, pitch: -2, lit: 1.2, open: 0.36, mouth: [0, 0.54, 0.44, 0, 0.05], brow: 1 }], [0.95, { yaw: 14, pitch: -3, lit: 1.4, open: 0.5, fire: 0.5, mouth: [0, 0.54, 0.46, 0, 0.07], brow: 1 }]);
  mug(c, x, y, r, M, n, 0.22 * (1 - lit), 0.5 * lit);
  if (lit) { cut(c, x + r * 0.5, y + r * 0.02, -0.02, 6 * lit * (1.3 - 0.6 * k), 1, [CYAN, '#ffffff'], 520); glow(c, SPARK, x + r * 0.5, y, 150 * lit, 0.7); for (let i = 0; i < 4; i++) surge(c, x + (hash(n + i) - 0.5) * r * 2, y + (hash(n + i * 3) - 0.5) * r * 2, x + (hash(n + i * 5) - 0.5) * r * 4, y + (hash(n + i * 7) - 0.5) * r * 3, n + i, 7); }
};
/** Everything he threw, all this time. It gets here in one go, and nobody is attached to it. */
const ARRIVALS = Array.from({ length: 11 }, (_, i) => 0.72 * (1 - (1 - i / 11) ** 1.35)), TAKEN = [YOU.gutted, YOU.arched, YOU.snapDown, YOU.back, YOU.lifted, YOU.crumple];
const late: Shot = (c, t, foe, _m, from) => {
  const u = t - from, i = Math.max(0, ARRIVALS.filter((b) => u >= b - 1e-6).length - 1), since = u - ARRIVALS[i], n = held(t, 15), x = 410, y = 190, s = 2.7, from1 = (j: number) => j * 2.4 + 0.7, a = from1(i), z = 1.08 + 0.03 * i, tilt = (hash(i + 3) - 0.5) * 0.16, end = clamp((u - 0.7) / 0.1), pose = TAKEN[i % 6], rot = (hash(i + 9) - 0.5) * 1.6;
  const them = (k: Skin) => body(c, pose, x + Math.cos(a) * 14 * clamp(1 - since / 0.1), y + 45 * s - 20 + Math.sin(a) * 10, s, i % 2 ? 1 : -1, k, rot);
  if (since < 0.034 && (i === 0 || i === 4 || i === 8) && !calm) { fill(c, NIGHT); look(c, x, y, z * 1.1, tilt); rays(c, x, y, i === 4 ? CYAN : '#ffffff', i, 900); blot(c, x, y, 130, 112, 80, i, i === 4 ? '#0b6f96' : FIRE); them(shadow(foe, '#ffffff')); return; }
  look(c, x, y, z, tilt); jolt(c, t, clamp(1 - since / 0.1), 20); plain(c, DARK, 1100 + 30 * u); fill(c, 'rgba(3,20,34,0.45)'); glow(c, HEAT, x, y, 190 + 16 * i, 0.9); glow(c, SPARK, x, y, 260 + 20 * i, 0.6);
  bleed(c, x, y, a, clamp(0.1 + since * 3), 30 + i, 0.8); if (i) bleed(c, x, y, from1(i - 1), clamp(0.35 + since * 3), 29 + i, 0.8); them(ache(foe));
  for (let j = Math.max(0, i - 3); j < Math.min(11, i + 3); j++) {
    const q = u - ARRIVALS[j], b = from1(j), hx = x + Math.cos(b) * 20 * hash(j), hy = y - 8 + Math.sin(b) * 34, far = q < 0 ? -q * 3400 : Math.min(q, 0.05) * -240; if (q < -0.09 || q > 0.2) continue;
    if (q < 0) cut(c, hx - Math.cos(b) * (far + 130), hy - Math.sin(b) * (far + 130), b, 12, 1, [CYAN, '#ffffff'], 190);
    ghost(c, hx - Math.cos(b) * (52 + far), hy - Math.sin(b) * (52 + far), 60, b, q < 0 ? 0.9 : 1 - q / 0.2);
    if (q >= 0) { c.globalAlpha = 1 - q / 0.2; wave(c, hx, hy, 30 + 200 * out(q / 0.2), 10 * (1 - q / 0.2) + 1, j % 2 ? '#ffffff' : FIRE); surge(c, hx, hy, hx + Math.cos(b) * 260, hy + Math.sin(b) * 220, n + j, 14); c.globalAlpha = 1; }
  }
  spark(c, x, y, clamp(1 - since / 0.08) * 0.6, '255,200,90', 20); if (end > 0) { glow(c, HEAT, x, y, 900 * end, end); glow(c, LIGHT, x, y, 760 * end ** 2, end); }
};
/** He has somewhere to be. */
const leaving: Shot = (c, t, foe, _m, from) => {
  const u = t - from, k = clamp(u / 0.65), n = held(t, 12), fx = 560, fy = 190, step = u * 2.3 + 0.2, q = step % 1, WALK = [ME.walk1, ME.walk2, ME.walk3, ME.walk2], i = Math.floor(step) % 4, d = between(WALK[i], WALK[(i + 1) % 4], q), x = 268 - 60 * u, s = 2.8, y = 366, up = out(k * 1.5);
  look(c, 400, 200, 1.1 - 0.05 * k); jolt(c, t, 0.9 - k * 0.7, 13); plain(c, LOW, 1500); fill(c, `rgba(2,10,20,${0.5 - 0.2 * up})`);
  glow(c, SPARK, fx, fy, 640 * up, 1); glow(c, LIGHT, fx, fy, 300 * up * (1.2 - 0.8 * k), 1 - k * 0.5); if (u < 0.2) { c.save(); c.globalAlpha = 1 - u / 0.2; rays(c, fx, fy, ICE, n, 900); c.restore(); }
  for (const m of [1, 1.6]) { const e = clamp(k * 1.2 * m); if (e < 1) { c.globalAlpha = 1 - e; wave(c, fx, fy, 520 * out(e), 13 * (1 - e) + 1, m > 1 ? CYAN : '#ffffff', 0.9); c.globalAlpha = 1; } }
  for (let j = 0; j < 12; j++) { const a = -Math.PI * hash(j), e = 170 * up * (0.4 + 0.7 * hash(j + 3)); smoke(c, j % 3 ? 'dust' : 'soot', fx + Math.cos(a) * e, 300 + Math.sin(a) * e * 0.8, 46 + 70 * up * hash(j + 6), 0.95, j); }
  for (let j = 0; j < 6; j++) if (hash(n + j) > 0.35) { const a = hash(n * 3 + j) * TAU, e = 130 + 260 * hash(n + j + 5); surge(c, fx, fy, fx + Math.cos(a) * e, fy + Math.sin(a) * e, n * 5 + j, 15 * (1.1 - k * 0.6)); }
  body(c, YOU.spread, fx + 40 * k, fy + 30 - 60 * up, 1.1, -1, shadow(foe, NIGHT), 0.5 + 5 * u); bleed(c, fx, fy, -0.8, clamp(0.15 + u), 41, 0.8);
  c.save(); c.globalCompositeOperation = 'lighter'; glow(c, SPARK, x, 330, 200, 0.3); c.restore(); c.fillStyle = 'rgba(4,2,6,0.7)'; poly(c, [x - 30, y], [x + 30, y], [x - 60, 470], [x - 190, 470]); // his shadow gets there first
  for (const [dx, dy, color] of [[3.4, -1.2, ICE], [-2, 0, 'rgba(255,191,31,0.85)'], [0, 0, '#0a0608']] as const) body(c, d, x + dx, y + dy, s, -1, { ...shadow({ char: 8, color: 0 }, color) });
  const [ex, ey] = spot(d, 'head', x, y, s, -1); glow(c, SPARK, ex - 16, ey, 60, 1); cut(c, ex - 16, ey - 2, 0, 4, 1, [CYAN, '#ffffff'], 90 + 30 * k);
};

export const SHINJI: Scene = {
  shots: [
    [0.92, rise], [1.5, enough], [1.83, cold], [2.08, waiting], [2.58, gutPunch], [3.01, tumble], [3.47, kickRight], [4.09, kickLeft], [4.8, clash], [5.09, downed], [6.34, nobody], [7.14, counter], [9.73, flurry], [10.26, launch],
    [10.5, scream], [10.72, flies], [11.05, buriedShot], [11.43, follow], [12.22, above], [12.55, know], [13.08, face], [13.33, negatives], [14.78, xray], [14.87, whiteout], [15.86, after], [LAST, flying], [17.95, tooLate], [18.75, late], [Infinity, leaving],
  ],
  lines: [[0.94, 1.8, 'I’VE HAD ENOUGH!'], [17.17, 17.95, 'TOO LATE.']],
  parts: [LOW, DAY, DARK, SAND, ...RAY, FIST, FILM, SKULL, ARM, SKULL_K, SKULL_W, SKULL_R, SKULL_C, ARM_K, ARM_W, GHOST, GHOST_C, ...POOL, ...GUSH, () => LAYER()[0]],
  leave: pummel,
};
