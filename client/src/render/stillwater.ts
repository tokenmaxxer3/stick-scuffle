// What Sen's moves look like: one line of light where he has cut, and water that wasn't there a moment ago. Where his sword points is
// in iai.ts, the lake it all comes from in lake.ts. Everything is drawn at his feet, +x ahead of him.
import { ST } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import type { Fighter } from '../sim/types';
import { crescent, cut, wave } from './cinema';
import { glow } from './downpour';
import type { Iai } from './iai';
import { bead, ring, splash, WET } from './lake';
import { GUARD } from './life';
import type { Cast, Power } from './moves';
import { hash, once, TAU, type Ctx } from './paint';
import { clamp01, easeOut, silhouette, twinkle } from './powers';
import { EDGE, LIME, MIST } from './sen';

type Draw = (c: Ctx, p: Cast) => void;
export const LINE = ['#141a5c', EDGE[1], '#ffffff'] as const;
const DEEP = '#0b2a3a', BLOODY = ['#5c0713', '#d3121f', '#ff8a8a'] as const;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const all = (...parts: Draw[]): Draw => (c, p) => { for (const d of parts) d(c, p); };
const spot = ({ rack }: Cast, dist: number): [number, number] => rack?.tip(dist) ?? [30, -42];
/** Where the move began, from where he is now. */
const began = ({ f, rack }: Cast): [number, number] => { const o = (rack as Iai | undefined)?.origin; return o ? [(o[0] - f.x) * f.facing, o[1] - f.y] : [0, 0]; };

/** Where he has cut: there at once, stays `stay` frames, and then falls apart into splinters. `n` frames since. */
function gash(c: Ctx, x: number, y: number, ang: number, len: number, w: number, n: number, stay = 6, colors: readonly string[] = LINE) {
  if (n < 0 || n > stay + 10) return;
  const q = clamp01((n - stay) / 10);
  if (!q) { cut(c, x, y, ang, w * (1 - 0.4 * (n / stay)), 1, colors, len * (0.72 + 0.28 * easeOut((n + 1) / 3))); return; }
  for (let i = 0; i < 7; i++) { const d = ((i + 0.5) / 3.5 - 1) * len * (1 + 0.14 * q); cut(c, x + Math.cos(ang) * d, y + Math.sin(ang) * d + 20 * q * q * hash(i + w), ang + (hash(i) - 0.5) * q, w * 0.62 * (1 - Math.abs(i - 3) / 4.4) * (1 - q), 1, colors, (len / 7) * (1 - 0.55 * q)); }
}
/** Water swept along by the blade: a sheet around (x, y) that comes apart into drops. */
function wash(c: Ctx, x: number, y: number, r: number, from: number, to: number, w: number, n: number, seed = 0) {
  if (n < -1 || n > 15) return;
  const k = easeOut((n + 2) / 4), gone = clamp01((n - 2) / 10);
  if (gone < 1) crescent(c, x, y, r, from, to, w, k, gone, WET);
  for (let i = 0; i < 13; i++) {
    const at = (i + hash(seed + i)) / 13; if (at > k) continue;
    const a = lerp(from, to, at), t = clamp01((n - at * 3) / 13), d = r + (2 + 46 * hash(seed + i * 3)) * easeOut(t);
    if (t < 1) bead(c, x + Math.cos(a) * d, y + Math.sin(a) * d + 46 * t * t, (1.4 + 2.6 * hash(seed + i * 5)) * (1 - t), i % 3 ? WET[1] : WET[2]);
  }
}

const scratch = once(() => document.createElement('canvas'));
/**
 * Still water in the ground, and in it, upside down, what stands over it: `half` as wide as that to each side, `deep` down.
 * `k` 0..1 how much of it is there; `stir` 0 for a mirror. Has to be drawn after whoever is to be seen in it.
 */
export function pool(c: Ctx, x: number, y: number, half: number, deep: number, k: number, time: number, stir = 0, rim: string = WET[1], tint: string = DEEP) {
  if (k <= 0.02) return;
  const w = half * easeOut(k), was = c.globalAlpha, a = was * Math.min(1, k * 2.5);
  c.save(); c.globalAlpha = a;
  c.beginPath(); c.ellipse(x, y + 1, w, deep * Math.min(1, k * 1.4), 0, 0, Math.PI); c.closePath();
  c.fillStyle = tint; c.fill(); c.clip();
  const m = c.getTransform(), z = m.d, tall = deep * 1.75, W = Math.ceil(w * 2 * z), H = Math.ceil(tall * z), X = Math.round(m.a * x + m.c * y + m.e - W / 2), Y = Math.round(m.d * (y - 1) + m.f);
  if (W > 4 && H > 4 && Y > H * 0.2) {
    const copy = scratch();
    if (copy.width < W || copy.height < H) { copy.width = Math.max(copy.width, W); copy.height = Math.max(copy.height, H); }
    const q = copy.getContext('2d')!; q.globalCompositeOperation = 'copy'; q.drawImage(c.canvas, X, Y - H, W, H, 0, 0, W, H);
    c.setTransform(1, 0, 0, 1, 0, 0); c.translate(0, Y + (deep + 1) * z); c.scale(1, -1); c.globalAlpha = a * 0.72;
    const N = stir ? 12 : 1, h = H / N, d = (deep * z) / N;
    for (let j = 0; j < N; j++) c.drawImage(copy, 0, h * j, W, h, X + stir * z * Math.sin(j * 1.9 - time * 0.4) * (1 - j / N), d * j, W, d + 0.6);
    c.setTransform(m); c.globalAlpha = a;
    const g = c.createLinearGradient(0, y, 0, y + deep); g.addColorStop(0, 'rgba(8,30,44,0.12)'); g.addColorStop(1, 'rgba(8,24,40,0.86)'); c.fillStyle = g; c.fillRect(x - w, y, w * 2, deep + 2);
  }
  c.fillStyle = WET[2]; // it is flat, but it is water
  for (let i = 0; i < 6; i++) { const d = 0.15 + 0.7 * hash(i + 2), l = w * (0.1 + 0.2 * hash(i + 9)), u = x + (hash(i) * 2 - 1) * w * 0.7 + Math.sin(time * 0.02 + i) * 3; c.globalAlpha = a * (0.2 + 0.35 * hash(i + 5)); c.fillRect(u - l, y + deep * d, l * 2, 0.9); }
  c.restore();
  c.save(); c.globalAlpha = a; c.lineCap = 'round';
  for (const [color, lw] of [['#06202c', 3.6], [rim, 1.8]] as const) { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); c.moveTo(x - w, y + 0.5); c.lineTo(x + w, y + 0.5); c.stroke(); }
  c.restore();
}
/** Rings on the ground, one every few frames, `n` frames since the first. */
const spreading = (c: Ctx, x: number, y: number, n: number, far: number, many = 3, last = 26, light?: string) => {
  for (let i = 0; i < many; i++) { const q = (n - i * 4) / last; if (q > 0 && q < 1) ring(c, x, y, far * easeOut(q) * (1 - i * 0.16), (1 - q) ** 0.8, 1 + 2.6 * (1 - q), light); }
};

// ---------- the moves ----------

/** The end of the grip: only the air in front of it gives way. */
const knock: Draw = (c, { since }) => {
  if (since < -1 || since > 9) return;
  const q = (since + 1) / 10;
  for (let i = 0; i < 2; i++) { const k = clamp01(q * 1.3 - i * 0.16); if (k > 0 && k < 1) { c.save(); c.globalAlpha *= 1 - k; wave(c, 36 + i * 11 + 10 * k, -38, 3 + 6 * k, 3.4 * (1 - k), i ? WET[1] : WET[2], 2.7); c.restore(); } }
};
/** The last finger's width of the sword goes home. What it did has been hanging there all the time. */
const click: Draw = (c, { on, since, wind, time }) => {
  if (on < 0) { c.save(); c.globalAlpha *= 0.35 + 0.65 * wind; cut(c, 50, -42, -0.16, 1.5 + 0.9 * wind, 1, LINE, 46 + 10 * wind); c.restore(); return; }
  gash(c, 50, -42, -0.16, 74, 12, since, 5);
  splash(c, 50, 3, 74, (since + 1) / 20, 7, 0.1, WET, 1.15);
  if (since < 9) { const [k, x, y] = [1 - since / 9, 11, -31]; glow(c, LIME, x, y, 34 * k, 0.9); twinkle(c, x, y, 26 * k, time * 0.03, '#ffffff'); }
};
const upstream: Draw = (c, { on }) => { wash(c, 4, -46, 70, 1.62, -1.95, 27, on, 3); splash(c, 34, 2, 46, (on + 1) / 18, 4, 0.5); };
/** The nearest splash first, the farthest last: that is how far it goes. */
const ankle: Draw = (c, { on, wind }) => {
  if (on < 0) { ring(c, 20, 1, 36 * wind, 0.8 * wind, 1.6); return; }
  for (let i = 3; i >= 0; i--) splash(c, 24 + i * 21, 2, 40 - i * 4, (on - i + 1) / 17, 11 + i, 1.05, WET, 0.72);
  gash(c, 52, -10, -0.02, 48, 5, on, 4);
};
/** He walks on it, and each step leaves a ring. */
const steps: Draw = (c, { on, fr }) => { for (let i = 0; i < 5; i++) { const n = fr - 7 - i * 2; if (n < 0) continue; const x = -(on + 1 - i * 2) * 17; if (n < 22 && on >= 0) { ring(c, x, 1, 8 + 22 * easeOut(n / 22), 1 - n / 22, 2.2); splash(c, x, 2, 26, (n + 1) / 14, i * 5, -0.7, WET, 0.8); } } };
const passed: Draw = (c, { since }) => { gash(c, -44, -40, -0.1, 74, 9, since - 3, 7); };
/** The water goes around with the blade, half of it in front of him and half behind. */
const eddy = (front: boolean): Draw => (c, p) => {
  const { on, fade, wind } = p, k = on < 0 ? clamp01(wind * 2 - 1) : fade;
  if (k <= 0.03) return;
  const TILT = 0.3, [x, y] = [2, -36], [u, v] = spot(p, 71), a = Math.atan2((v - y) / TILT, u - x);
  for (const [i, color] of WET.entries()) { // thick right behind the blade, nothing at the end
    const r = 62 - i * 3; let open = false;
    c.fillStyle = color; c.beginPath();
    const pts: [number, number][] = [], back: [number, number][] = [];
    const flush = () => { if (pts.length > 1) { for (const q of pts) c.lineTo(...q); for (const q of back.reverse()) c.lineTo(...q); c.closePath(); } pts.length = back.length = 0; open = false; };
    for (let j = 0; j <= 30; j++) {
      const b = a - (j / 30) * 3.5, s = Math.sin(b), h = (13 - i * 4) * (1 - j / 30) ** 0.8 * k;
      if (s > -0.06 === front) { if (!open) { open = true; c.moveTo(x + Math.cos(b) * r, y + s * r * TILT - h); } pts.push([x + Math.cos(b) * r, y + s * r * TILT - h]); back.push([x + Math.cos(b) * r, y + s * r * TILT + h * 0.7]); } else flush();
    }
    flush(); c.fill();
  }
  for (let i = 0; i < 7; i++) { const b = a - 0.3 - i * 0.34, s = Math.sin(b), d = 66 + 13 * hash(i) + 5 * i; if (s > 0 === front) bead(c, x + Math.cos(b) * d, y + s * d * TILT + 1.4 * i, (3 - 0.3 * i) * k); }
};
/** Not a sound on the way down. A thread of water above him, and drops that haven't noticed yet. */
const drop: Draw = (c, { on, f, rack, fade }) => {
  const n = f.grounded ? rack?.landed ?? 0 : -1;
  if (n < 0) {
    if (on < 0) return;
    cut(c, 6, -150, Math.PI / 2, 5 * fade, 1, WET, 96);
    for (let i = 0; i < 6; i++) bead(c, 6 + (hash(i) - 0.5) * 34, -92 - i * 26, 1.6 + 1.8 * hash(i + 4));
    return;
  }
  splash(c, 6, 3, 96, (n + 1) / 24, 21, 0, WET, 1.05);
  spreading(c, 6, 2, n, 130, 4, 30);
};
/** What he opened: it comes out of the ground where he stood, and ends under his feet. */
const well = (front: boolean): Draw => (c, p) => {
  const { on, time, fade } = p, [x0, y0] = began(p);
  if (on < 0) { if (front) pool(c, x0 + 6, y0, 34, 16, p.wind, time, 2); return; }
  const gone = 1 - fade, y1 = -4, tall = y0 - y1;
  if (!front) {
    if (gone < 1) for (const [i, color] of WET.entries()) { // twisted like a rope, wider where it starts and where it ends
      const m = [1, 0.72, 0.3][i] * (1 - gone) ** 0.6; c.fillStyle = color; c.beginPath();
      const side = (s: number, j: number): [number, number] => { const q = j / 14, w = (15 + 10 * (2 * q - 1) ** 2 + 4 * Math.sin(q * 9 - time * 0.9 + s)) * m; return [lerp(x0 + 5, 0, q) + (i === 2 ? 5 * Math.sin(q * 7 - time * 0.7) : 0) + s * w, lerp(y0 + 2, y1, q)]; };
      for (let j = 0; j <= 14; j++) c.lineTo(...side(-1, j)); for (let j = 14; j >= 0; j--) c.lineTo(...side(1, j)); c.fill();
    }
    for (let i = 0; i < 12; i++) { const q = (hash(i) + on * 0.05) % 1, s = i % 2 ? 1 : -1, out = 18 + 26 * hash(i + 3) * (0.5 + gone); bead(c, lerp(x0, 0, q) + s * out, y0 - tall * q + 90 * gone * gone * hash(i + 7), (2.2 + 2 * hash(i + 5)) * (1 - gone * 0.7), i % 3 ? WET[1] : WET[2]); }
    spreading(c, x0 + 5, y0 + 2, on, 86, 3);
    return;
  }
  splash(c, x0 + 8, y0 + 3, 84, (on + 1) / 20, 31, 0.1, WET, 0.8);
  if (fade > 0.05) for (const [i, color] of WET.entries()) { // what carries him
    const m = 1 - i * 0.3; c.fillStyle = color; c.beginPath(); c.moveTo(-25 * m * fade, y1 + 9);
    for (let j = 0; j < 7; j++) { const u = (j / 3 - 1) * 23 * m * fade, h = (9 + 11 * hash(j + (time >> 2) * 7) * (0.5 + Math.abs(j - 3) / 3)) * m * fade; c.lineTo(u + (j - 3) * 1.6, y1 + 4 - h); c.lineTo(u + 3.6 * m, y1 + 5); }
    c.quadraticCurveTo(24 * m * fade, y1 + 12, 0, y1 + 13); c.fill();
  }
};
/** Whoever stood there was only water. It keeps standing until he is past it. */
const nobody: Draw = (c, p) => {
  const { fr, f } = p, [x, y] = began(p), q = clamp01((fr - 13) / 8), b = ROSTER[f.char].body;
  if (fr < 2 || q >= 1) { splash(c, x, y + 2, 66, (fr - 14) / 20, 41, 0.35); return; }
  c.save(); c.translate(x, y); c.scale(1 + 0.7 * q, 1 - q * q);
  for (const [dx, dy] of [[-2.2, 0], [2.2, 0], [0, -2.2], [1.6, -1.6], [-1.6, -1.6]]) silhouette(c, b, GUARD.sen, dx, dy, 1, WET[2], 1);
  silhouette(c, b, GUARD.sen, 0, 0, 1, WET[0], 1); silhouette(c, b, GUARD.sen, -1.2, -1.6, 1, WET[1], 0.55); silhouette(c, b, GUARD.sen, 1.3, 0.8, 1, WET[0], 0.8);
  for (const u of [3.4, 8.6]) { c.fillStyle = WET[2]; c.beginPath(); c.ellipse(u, -56.5, 1.5, 2.1, 0, 0, TAU); c.fill(); } // even that one looks at you
  c.save(); c.globalAlpha *= 0.8; for (let i = 0; i < 3; i++) { const v = ((fr * 0.05 + i / 3) % 1) * 62; c.fillStyle = WET[2]; c.fillRect(-7 + 4 * hash(i), -v, 13 * Math.sin((v / 62) * Math.PI), 1.3); } c.restore();
  c.restore();
  spreading(c, x, y + 1, fr - 1, 48, 3, 22); splash(c, x, y + 2, 66, (fr - 14) / 20, 41, 0.35);
};
const there: Draw = (c, { since, on }) => { gash(c, 78, -42, 0.3, 74, 11, since, 6); splash(c, 64, 2, 52, (on + 1) / 18, 44, 0.8); };
/** He hooks them, and where their feet were is water. */
const hook: Draw = (c, { on }) => { if (on >= -1) spreading(c, 40, 1, on + 2, 44, 2, 18); };
/** Both of them stand on it, upside down in it. He looks at that one, not at them. */
const reflection: Draw = (c, p) => {
  const { fr, mv, on, since, time, fade } = p, k = on < mv.active ? clamp01((fr - 3) / 13) : fade, x = 30, hit = on >= 0;
  pool(c, x, 1, 112, 62, k, time, hit ? 5 * (1 - clamp01(since / 18)) : 0, hit && since < 14 ? EDGE[1] : WET[1], hit && since < 20 ? '#2a0812' : DEEP);
  if (fr > 14 && !hit) for (let i = 0; i < 2; i++) { const q = ((fr - 14) * 0.045 + i / 2) % 1; ring(c, 52, 3, 10 + 70 * q, 0.6 * (1 - q), 1.3); }
  if (!hit) return;
  gash(c, 54, 26, 1.1, 40, 9, since, 9); gash(c, 56, -38, -1.1, 56, 9, since - 4, 6, BLOODY); // first below, and then above
  splash(c, 34, 3, 78, (since + 1) / 22, 51, 0.25);
};
/** The water runs out ahead of him, as far as he is going to cut. Then nothing moves, and then there is a line. */
const horizonBelow: Draw = (c, { on, since, wind, time, fade, mv }) => pool(c, 84, 1, 104, 34, on < 0 ? clamp01(wind * 1.5 - 0.12) : on < mv.active ? 1 : fade, time, on < 0 ? 0 : 6 * clamp01(1 - since / 24), WET[1]);
const horizon: Draw = (c, { on, since, wind, time }) => {
  if (on < 0) { const k = clamp01(wind * 2 - 1); if (k > 0) { c.save(); c.globalAlpha *= 0.5 * k; cut(c, 14 + 82 * k, -42, 0, 0.9, 1, [WET[2]], 82 * k); c.restore(); glow(c, LIME, 8, -31, 30 * k, 0.8 * k); } return; }
  if (since < 5) { c.save(); c.globalAlpha *= 1 - since / 5; cut(c, 60, -42, 0, 2.6, 1, LINE, 900); c.restore(); }
  gash(c, 112, -42, 0, 92, 8.5, since, 5);
  if (since < 7) twinkle(c, 176, -42, 44 * (1 - since / 7), 0.2, '#ffffff');
  for (let i = 0; i < 16; i++) { const t = clamp01((on - hash(i) * 3) / 20), x = 10 + (i / 15) * 172; if (on > 1 && t < 1) bead(c, x, -42 + (i % 2 ? 96 : 60) * t * t - 14 * t, (1.6 + 2.4 * hash(i + 3)) * (1 - 0.6 * t), i % 3 ? WET[1] : WET[2]); }
};

export const STILLWATER: Record<string, Power> = {
  a1: { front: knock }, a2: { front: (c, { on }) => wash(c, 8, -34, 46, 0.95, -1.3, 12, on, 1) }, a3: { front: (c, { since }) => gash(c, 66, -43, -0.04, 54, 7, since, 4) }, a4: { back: (c, p) => { if (p.on >= 0) click(c, p); }, front: (c, p) => { if (p.on < 0) click(c, p); } },
  up: { back: upstream }, low: { front: ankle }, rush: { back: steps, front: passed }, air: { back: eddy(false), front: eddy(true) }, dive: { back: drop },
  m1: { back: well(false), front: well(true) }, m2: { back: nobody, front: there }, m3: { back: hook }, m3t: { front: reflection }, m4: { front: all(horizonBelow, horizon) },
};

// ---------- what they leave behind, and what he keeps ----------

/** The marks: rings under them that don't run out. They follow, even through the air. */
export function ripples(c: Ctx, f: Fighter, time: number) {
  for (let i = 0; i < f.marks; i++) {
    const r = 17 + i * 11 + 2.4 * Math.sin(time * 0.09 - i * 1.5);
    ring(c, f.x, f.y + 3, r, 1, 2.8 - i * 0.4, i === f.marks - 1 && f.marks === 3 ? EDGE[1] : undefined, 'rgba(8,30,44,0.9)', 0.26);
  }
  if (f.marks) { const q = (time * 0.03) % 1; bead(c, f.x + f.facing * 13, f.y - 20 + 22 * q * q, 2.4 * (1 - q * 0.3)); } // still dripping
}
/** How much of his breath he holds: the water around his feet grows with it. Full, it is a mirror. */
export function held(c: Ctx, f: Fighter, time: number) {
  const full = ROSTER[f.char].breath!, k = f.breath / full;
  if (k < 0.12) return;
  if (k < 1) { ring(c, f.x, f.y + 1, 8 + 24 * k, 0.4 + 0.5 * k, 1.8, undefined, 'rgba(8,30,44,0.9)', 0.2); return; }
  const h = ROSTER[f.char].stats.height, q = (time * 0.018) % 1;
  if (f.grounded && f.state !== ST.ATTACK) {
    pool(c, f.x, f.y + 1, 34, 24, 1, time, 0, EDGE[1]);
    ring(c, f.x, f.y + 1, 34 - 22 * q, q * (1 - q) * 3, 1.6, EDGE[2], 'rgba(8,30,44,0.7)', 0.2); // inward: he is the one it runs to
  }
  glow(c, LIME, f.x + f.facing * 6, f.y - h * 0.47, 21, 0.75); glow(c, MIST, f.x + f.facing * 7, f.y - h * 0.86, 13, 0.3);
}
