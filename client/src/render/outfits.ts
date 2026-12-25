// What tells the stickmen apart: one color of their own, one thing they wear, and a face in a few strokes, like KJ's.
// The bodies come from flesh.ts; this goes over and behind them. A silhouette only gets what changes its outline.
import type { Body } from '../sim/types';
import { HUE, type Arm } from './armory';
import { glow, halo } from './downpour';
import { burn } from './fire';
import { eyes, SHADE as JUN_SHADE, SKIN as JUN_SKIN } from './jun';
import { LINE, RED, SHADE as KJ_SHADE } from './kj';
import type { Mood } from './motion';
import { DEEP as NIGHTFALL, dusk, EDGE, GAZE, NIGHT, scabbard, stare as gleam, sword } from './sen';
import { darken, hash, rgbOf, TAU, type Ctx } from './paint';
import { GOLD_SHADE, GOLD_SKIN, stare } from './shinji';
import { blackfire, BONE, GREEN, hood, LINEN, MOSS, sheath } from './vesper';

type P2 = [number, number];
type Item = Body['accessory'];
/** A place on a bone: how far along it, how far toward the front (in line widths). */
export type Space = (along: number, front: number) => P2;
export interface Rig { trunk: Space; bones: Space[]; hands: Space[] }
/** Which part of the body has just been painted. */
export type Stage = 'behind' | 'backArm' | 'backLeg' | 'trunk' | 'frontLeg' | 'frontArm';
interface Kit extends Rig { c: Ctx; joints: { x: number; y: number }[]; way: number; m: number; tint: string; ink: string; flat: boolean; tail: { x: number; y: number }[]; anchor: { x: number; y: number }; /** Sen's sword is in his hand, or the sheath too; the same for Vesper's and its case. */ drawn: boolean; gone: boolean }

/** The clock of everything that glows, waves or burns on somebody, in frames. Whoever draws them sets it. */
export const clock = { t: 0, /** Off while only somebody's outline is wanted: what shines has none. */ lit: true };

const INK = '#120a1c';
/** The one color each of them is, and the same in the shade. Their player's color is in what they wear, and in the line around them. */
export const HIDE: Record<Item, { color: string; dark: string; eyes: string }> = {
  headband: { color: '#ff7d1f', dark: '#b83c0c', eyes: '#ffffff' }, // fire
  helmet: { color: '#a39cbd', dark: '#5d5580', eyes: '#f0dcff' }, // stone
  scarf: { color: '#31426f', dark: '#141c36', eyes: '#63ffdc' }, // the night he runs through
  antenna: { color: '#24b4ff', dark: '#1160b8', eyes: '#ffffff' }, // electric
  spikes: { color: '#a154ff', dark: '#5a1fb4', eyes: '#fff6c8' }, // space
  tophat: { color: '#f6e7c8', dark: '#b8935f', eyes: '#2fe083' }, // a doll
  kj: { color: RED, dark: KJ_SHADE, eyes: LINE },
  jun: { color: JUN_SKIN, dark: JUN_SHADE, eyes: '#ffb52e' },
  shinji: { color: GOLD_SKIN, dark: GOLD_SHADE, eyes: '#4fe3ff' },
  arsen: { color: '#f6f6fc', dark: '#a9aec9', eyes: INK }, // paper
  sen: { color: NIGHT, dark: NIGHTFALL, eyes: EDGE[1] }, // the hour before the sun is up
  vesper: { color: GREEN, dark: MOSS, eyes: '#ffc65a' }, // the last color the sea has before it is black
};
const EMBERS = halo('255,120,30'), VIOLET = halo('176,107,255'), ELECTRIC = halo('90,200,255'), ROSE = halo('255,120,190');

// ---------- tools ----------

const path = (c: Ctx, pts: P2[], soft: boolean) => {
  const n = pts.length;
  c.beginPath();
  if (!soft) { for (const p of pts) c.lineTo(p[0], p[1]); c.closePath(); return; }
  c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  c.closePath();
};
/** Something they wear: one flat color with ink around it. */
function piece(k: Pick<Kit, 'c' | 'flat' | 'tint'>, pts: P2[], color: string, line: number, soft = false) {
  const { c } = k;
  path(c, pts, soft);
  if (!k.flat && line) { c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = line * 2; c.stroke(); }
  c.fillStyle = k.flat ? k.tint : color;
  c.fill();
}
/** The same without a line, for light and shade on it. */
const patch = (k: Pick<Kit, 'c' | 'flat'>, pts: P2[], color: string, soft = false) => { if (k.flat) return; path(k.c, pts, soft); k.c.fillStyle = color; k.c.fill(); };
const line = (k: Pick<Kit, 'c' | 'flat'>, w: number, color: string, ...pts: P2[]) => { if (k.flat) return; const { c } = k; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke(); };
/** Something wound around a limb, from `a` to `b` along it. */
const cuff = (k: Kit, s: Space, a: number, b: number, wide: number, color: string) => piece(k, [s(a, wide), s(b, wide), s(b, -wide), s(a, -wide)], color, 1.1);
/** A strip of cloth through some points: `w0` wide where it is tied, `w1` at its end. */
export function ribbon(c: Ctx, pts: { x: number; y: number }[], w0: number, w1: number, color: string, edge?: string, wave = 0, shade?: string) {
  if (pts.length < 2) return;
  const n = pts.length - 1, L: P2[] = [], R: P2[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, w = (w0 + (w1 - w0) * (i / n)) / 2, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, off = wave ? Math.sin(clock.t * 0.22 - i * 1.1 + wave) * wave * (i / n) : 0;
    L.push([p.x + nx * (w + off), p.y + ny * (w + off)]); R.push([p.x - nx * (w - off), p.y - ny * (w - off)]);
  });
  const run = (s: P2[]) => { for (let i = 0; i < s.length; i++) { const q = s[Math.min(s.length - 1, i + 1)]; c.quadraticCurveTo(s[i][0], s[i][1], (s[i][0] + q[0]) / 2, (s[i][1] + q[1]) / 2); } };
  const form = (A: P2[], B: P2[]) => { c.beginPath(); c.moveTo(...A[0]); run(A); c.lineTo(...B[n]); run([...B].reverse()); c.closePath(); };
  form(L, R);
  if (edge) { c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = 3; c.stroke(); }
  c.fillStyle = color; c.fill();
  if (shade) { form(L.map((p, i): P2 => [p[0] * 0.4 + R[i][0] * 0.6, p[1] * 0.4 + R[i][1] * 0.6]), R); c.fillStyle = shade; c.fill(); }
}
/** A tone of the player's color. */
const tones = new Map<string, string>();
const tone = (hex: string, k: number): string => {
  if (hex[0] !== '#') return hex;
  const key = hex + k;
  let v = tones.get(key);
  if (!v) tones.set(key, (v = k <= 1 ? darken(hex, k) : `rgb(${rgbOf(hex).map((n) => Math.round(n + (255 - n) * (k - 1))).join(',')})`));
  return v;
};
/** Lightning as a child draws it, from the middle of its flat end to the tip. */
const BOLT: P2[] = [[-0.34, 0], [0.34, 0], [0.2, 0.42], [0.62, 0.42], [-0.3, 1], [0.02, 0.6], [-0.42, 0.6]];

// ---------- on the body ----------

/** The one thing about Arsen that never changes: [shade, cloth, light]. */
export const SCARF = ['#8d0a1e', '#e5142e', '#ff6a6e'] as const;

const DRESS: Partial<Record<Item, (k: Kit, stage: Stage) => void>> = {
  // Ace: a headband whose ends never go out, and tape around his wrists.
  headband: (k, stage) => {
    const { c, bones, tint } = k;
    if (stage === 'behind' && k.tail.length) {
      const pts = [k.anchor, ...k.tail], up = pts.map((p, i) => ({ x: p.x + (i / pts.length) * 1.5, y: p.y - i * 1.8 - (i / pts.length) * 5 }));
      for (const [p, r] of [[up[up.length - 1], 3], [pts[pts.length - 1], 3.8]] as const) if (!k.flat) { glow(c, EMBERS, p.x, p.y, 10, 0.6); burn(c, p.x, p.y + 1, r, -Math.PI / 2 - k.way * 0.6, clock.t, 4.6); }
      ribbon(c, up, 4.4, 3.4, k.flat ? tint : tone(tint, 0.6), k.flat ? undefined : INK, 1.6);
      ribbon(c, pts, 5, 4, tint, k.flat ? undefined : INK, 1.8, k.flat ? undefined : tone(tint, 0.66));
    }
    if (stage === 'backArm') cuff(k, bones[1], 0.54, 0.84, 0.76, '#b9b0c4');
    if (stage === 'frontArm') { cuff(k, bones[7], 0.52, 0.84, 0.8, '#ffffff'); line(k, 0.8, '#a59db4', bones[7](0.7, 0.7), bones[7](0.66, -0.7)); }
  },
  // Brick: the stones come along.
  helmet: (k, stage) => {
    const { c, trunk } = k;
    if (stage === 'behind' && !k.flat) for (let i = 0; i < 3; i++) {
      const a = clock.t * 0.022 + i * 2.1, [x, y] = trunk(0.1 + 0.35 * i, 0), px = x + Math.cos(a) * (25 + 4 * i), py = y + Math.sin(a) * 9 - 5 + i * 3, r = 3.6 + (i % 2) * 1.5;
      glow(c, VIOLET, px, py, r * 3, 0.55);
      const rock = Array.from({ length: 6 }, (_, j): P2 => { const q = (j / 6) * TAU + a * 0.7 + i, d = r * (0.82 + 0.3 * hash(i * 7 + j)); return [px + Math.cos(q) * d, py + Math.sin(q) * d]; });
      piece(k, rock, '#5d5580', 1.4); patch(k, rock.map(([u, v]): P2 => [px + (u - px) * 0.7 + 0.5 * k.way, py + (v - py) * 0.7 - 0.8]), '#a39cbd');
    }
  },
  // Zip: a scarf that gets there after him.
  scarf: (k, stage) => {
    const { c, trunk, tint } = k;
    if (stage === 'behind' && k.tail.length) {
      const pts = [k.anchor, ...k.tail], two = pts.map((p, i) => ({ x: p.x, y: p.y + i * 1.5 * Math.sin(clock.t * 0.11 + 1) + i * 2.1 }));
      ribbon(c, two.slice(0, -1), 5, 6, k.flat ? tint : tone(tint, 0.58), k.flat ? undefined : INK, 2.4);
      ribbon(c, pts, 6.4, 7.6, tint, k.flat ? undefined : INK, 2.8, k.flat ? undefined : tone(tint, 0.66));
    }
    if (stage === 'frontArm') { piece(k, [trunk(-0.3, 1.5), trunk(-0.04, 2.1), trunk(0.16, 1.2), trunk(0.16, -1.2), trunk(-0.06, -2), trunk(-0.32, -1.3)], tint, 1.3, true); line(k, 1, tone(tint, 0.6), trunk(0, 1.4), trunk(0.04, 0), trunk(-0.04, -1.3)); }
  },
  // Arsen: a scarf, always red, and longer than he is.
  arsen: (k, stage) => {
    const { c, trunk } = k, red = k.flat ? k.tint : SCARF[1], deep = k.flat ? undefined : SCARF[0];
    if (stage === 'behind' && k.tail.length) {
      const pts = [k.anchor, ...k.tail], n = pts.length - 1, short = pts.slice(0, 6).map((p, i) => ({ x: p.x + i * 0.6 * k.way, y: p.y + i * (3.4 + Math.sin(clock.t * 0.13) * 0.8) }));
      ribbon(c, short, 5, 6.4, deep ?? red, k.flat ? undefined : INK, 1.8);
      ribbon(c, pts, 6, 9.6, red, k.flat ? undefined : INK, 3.2, deep);
      if (!k.flat) { // the end is torn
        const [a, b] = [pts[n - 1], pts[n]], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, u: P2 = [(b.x - a.x) / l, (b.y - a.y) / l], at = (f: number, s: number): P2 => [b.x + u[0] * f - u[1] * s, b.y + u[1] * f + u[0] * s];
        patch(k, [at(-2, 4.6), at(7, 4), at(2, 1.8), at(8, 0), at(2, -1.6), at(5, -4), at(-2, -4.6)], SCARF[1]);
      }
    }
    if (stage === 'frontArm') { piece(k, [trunk(-0.26, 1.5), trunk(-0.02, 2.2), trunk(0.2, 1.4), trunk(0.22, -1), trunk(0.02, -2.1), trunk(-0.28, -1.5)], red, 1.3, true); if (deep) { line(k, 1.1, deep, trunk(0.04, 1.5), trunk(0.08, 0), trunk(-0.02, -1.5)); line(k, 0.8, SCARF[2], trunk(-0.12, 1.2), trunk(-0.06, 0.1), trunk(-0.14, -1)); } }
  },
  // Sen: the sword at his hip, longer than his legs, and the ribbon on it. It hangs, because he isn't moving.
  sen: (k, stage) => {
    if (stage !== 'frontLeg') return;
    const { c, joints: J, way } = k, hip = J[2], lean = Math.atan2((J[1].x - hip.x) * way, hip.y - J[1].y), flat = k.flat ? k.tint : undefined;
    if (!k.gone) {
      c.save(); c.translate(hip.x + way * 6, hip.y - 3); c.scale(way * 0.74, 0.74); c.rotate(-0.25 + lean * 0.7);
      if (!k.drawn) { c.save(); c.rotate(Math.PI); sword(c, 0, { flat }); c.restore(); }
      scabbard(c, flat); c.restore();
    }
    if (k.tail.length) ribbon(c, [k.anchor, ...k.tail], 2.6, 3.4, k.flat ? k.tint : '#fbfff6', k.flat ? undefined : INK, 0, k.flat ? undefined : '#a9cfc6');
  },
  // Vesper: the sheath at his hip, a torn cape over one shoulder, a sash with a loose end, and a hood whose tail is on fire. Black fire.
  vesper: (k, stage) => {
    const { c, trunk, joints: J, way, tint } = k, flat = k.flat ? tint : undefined, hip = J[2], lean = Math.atan2((J[1].x - hip.x) * way, hip.y - J[1].y);
    if (stage === 'behind') {
      if (!k.gone) { c.save(); c.translate(hip.x + way * 5, hip.y - 3); c.scale(way * 0.66, 0.66); c.rotate(-0.34 + lean * 0.6); sheath(c, flat, !k.drawn); c.restore(); }
      const T = k.tail; if (!T.length) return;
      const end = T[T.length - 1], [dx, dy] = [end.x - T[T.length - 3].x, end.y - T[T.length - 3].y];
      if (!k.flat) for (const [i, w, h] of [[T.length - 1, 11, 22], [T.length - 2, 9, 15]] as const) blackfire(c, T[i].x, T[i].y + 4, w, h, clock.t, i, dx * 0.7);
      ribbon(c, [k.anchor, ...T], 6, 1.6, flat ?? BONE, k.flat ? undefined : INK, 1, k.flat ? undefined : LINEN); void dy;
      const s = Math.sin(clock.t * 0.11) * 2 - (T[2].x - k.anchor.x) * way * 0.12, [ax, ay] = trunk(0.02, 1.25), [bx, by] = trunk(0.1, -1.3), at = (x: number, y: number): P2 => [ax + way * (x - s), ay + y]; // the cape goes with the tail
      piece(k, [[bx, by], [ax, ay], at(-9, 9), at(-15, 24), at(-8, 21), at(-9, 31), at(-2, 23), at(1, 27), at(3, 14)], BONE, 1.2); patch(k, [at(-9, 9), at(-15, 24), at(-8, 21), at(-9, 31), at(-4, 22), at(-3, 10)], LINEN);
    }
    if (stage === 'frontArm') { const [x, y] = trunk(0.06, 0.2); piece(k, [trunk(-0.08, -1.5), trunk(-0.06, 1.5), [x + way * 6, y + 5], [x - way * 2, y + 8], [x - way * 7, y + 5]], BONE, 1.1); patch(k, [trunk(0.02, -1.3), [x + way * 1, y + 6.4], [x - way * 2, y + 7.4], [x - way * 6, y + 5]], LINEN); }
    if (stage === 'frontLeg') {
      const [x, y] = trunk(1.04, -0.5), s = Math.sin(clock.t * 0.13) * 1.6;
      piece(k, [[x, y], [x - way * 6, y + 9 + s], [x - way * 13, y + 13 + s], [x - way * 10, y + 16 + s], [x - way * 3, y + 13]], tint, 1);
      piece(k, [trunk(0.82, 1.35), trunk(1.06, 1.35), trunk(1.06, -1.35), trunk(0.82, -1.35)], tint, 1.1); line(k, 0.9, tone(tint, 0.62), trunk(0.95, 1.2), trunk(0.95, -1.2));
    }
  },
  // Twine: a doll somebody sewed, with a bow tie. The strings are still on.
  tophat: (k, stage) => {
    const { c, trunk, bones, joints, tint, m } = k, thread = '#1f9d5a';
    const seam = (s: Space, from: number, to: number, n: number) => { if (k.flat) return; line(k, 0.8, thread, s(from, 0), s(to, 0)); for (let i = 0; i < n; i++) { const q = from + ((to - from) * (i + 0.5)) / n; line(k, 0.8, thread, s(q, 0.42), s(q, -0.42)); } };
    if (stage === 'behind' && !k.flat) for (const [i, h] of [[4, 104], [6, 118]] as const) { // nobody is holding them
      const p = joints[i], sway = Math.sin(clock.t * 0.05 + i) * 6, g = c.createLinearGradient(0, p.y, 0, p.y - h);
      g.addColorStop(0, 'rgba(94,255,160,0.8)'); g.addColorStop(1, 'rgba(94,255,160,0)');
      c.strokeStyle = g; c.lineWidth = 1.1; c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(p.x + sway * 0.4, p.y - h * 0.5, p.x + sway, p.y - h); c.stroke();
    }
    if (stage === 'trunk') seam(trunk, 0.34, 0.9, 4);
    if (stage === 'frontLeg') seam(bones[5], 0.2, 0.7, 2);
    if (stage === 'frontArm') {
      seam(bones[7], 0.12, 0.6, 2);
      const [x, y] = trunk(0.1, 0.5), s = m * 1.15, bow = (w: number): P2[] => [[x, y - 0.2 * s], [x + w * 1.5 * s, y - 0.9 * s], [x + w * 1.6 * s, y + 0.75 * s], [x, y + 0.2 * s]];
      piece(k, bow(-1), tint, 1.1); piece(k, bow(1), tint, 1.1); piece(k, [[x - 0.4 * s, y - 0.42 * s], [x + 0.4 * s, y - 0.42 * s], [x + 0.4 * s, y + 0.42 * s], [x - 0.4 * s, y + 0.42 * s]], tone(tint, 0.66), 0.9);
    }
  },
};
export const dress = (item: Item, stage: Stage, k: Kit) => DRESS[item]?.(k, stage);
export const dressed = (item: Item) => !!DRESS[item];

// ---------- heads ----------

/** What is behind a head around (0, 0): a knot, a comet's tail, whatever sticks out of it. */
export function behindHead(c: Ctx, item: Item, r: number, way: number, tint: string, flat: boolean) {
  const k = { c, flat, tint }, w = r * 0.17, S = (...pts: P2[]): P2[] => pts.map(([x, y]) => [x * r * way, y * r]);
  if (item === 'spikes' && !flat && clock.lit) {
    glow(c, ROSE, -way * r * 0.7, -r * 0.8, r * 3, 0.55);
    for (const [x, y, a, s, l] of [[-0.6, -0.5, 3.0, 0.8, 3.6], [-0.4, -0.9, 3.6, 0.86, 4]]) burn(c, x * r * way, y * r, r * s, way > 0 ? a : Math.PI - a, clock.t * 0.8 + x * 40, l, ['#d4349a', '#ff9a6a', '#fff0c8']);
  }
  if (item === 'headband') { piece(k, S([-0.9, -0.5], [-1.34, -0.96], [-1.5, -0.6], [-1.12, -0.34]), tone(tint, 0.7), w, true); piece(k, S([-0.9, -0.46], [-1.5, -0.4], [-1.42, 0], [-1, -0.2]), tint, w, true); }
  if (item === 'antenna') { // it struck him, and it stayed
    const f = Math.floor(clock.t / 5), tip = S([-0.86, -2.5])[0], bolt = BOLT.map(([x, y]): P2 => { const u = -0.14 - 0.72 * y + x * 0.9, v = -0.72 - 1.86 * y - x * 0.36; return [u * r * way, v * r]; });
    if (!flat && clock.lit) glow(c, ELECTRIC, tip[0], tip[1], r * (1.5 + 0.5 * hash(f)), 0.9);
    piece(k, bolt, tint, w); patch(k, bolt.map(([x, y], i): P2 => (i > 3 || !i ? [x + r * 0.12 * way, y] : [x - r * 0.18 * way, y])), tone(tint, 1.5));
    if (!flat && clock.lit) for (let i = 0; i < 3; i++) { const a = hash(f + i * 7) * TAU, l = r * (0.5 + 0.6 * hash(f + i)); line(k, r * 0.13, '#ffffff', [tip[0] + Math.cos(a) * r * 0.2, tip[1] + Math.sin(a) * r * 0.2], [tip[0] + Math.cos(a + 0.5) * l * 0.6, tip[1] + Math.sin(a + 0.5) * l * 0.6], [tip[0] + Math.cos(a) * l, tip[1] + Math.sin(a) * l]); }
  }
}

/** Where the two eyes are on a head half turned to you: [how far ahead, half as wide as this, on which side the nose is]. */
const EYES = [[0.58, 0.2, -1], [-0.06, 0.27, 1]] as const;
interface EyeLook { /** The color inside them, when they are big enough to see it. */ iris?: string; fill: string; /** How tall, and how low the lid comes at the nose when they mean it. */ tall: number; slant: number; y?: number; line?: string }
function look(c: Ctx, r: number, way: number, mood: Mood, e: EyeLook) {
  const y0 = e.y ?? -0.06;
  c.save();
  c.scale(way * r, r);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = e.line ?? e.fill;
  for (const [x, w, nose] of EYES) {
    c.beginPath();
    if (mood === 'hurt' || mood === 'dizzy' || mood === 'happy') {
      const u = (k: number, v: number): P2 => [x - nose * w * k, y0 + v]; // k 1: away from the nose
      if (mood === 'hurt') { c.moveTo(...u(0.9, -0.24)); c.lineTo(...u(-0.8, 0)); c.lineTo(...u(0.9, 0.22)); }
      else if (mood === 'dizzy') { c.moveTo(...u(-0.8, -0.2)); c.lineTo(...u(0.8, 0.2)); c.moveTo(...u(0.8, -0.2)); c.lineTo(...u(-0.8, 0.2)); }
      else { c.moveTo(...u(-1, 0.12)); c.lineTo(...u(0, -0.2)); c.lineTo(...u(1, 0.12)); }
      c.lineWidth = 0.17; c.stroke();
      continue;
    }
    const slant = e.slant * (mood === 'angry' ? 1 : 0.35), h = e.tall, top = (k: number) => y0 - h + slant * h * (1 + k * nose) * 0.62, low = y0 + h * 0.86;
    c.moveTo(x - w, top(-1)); c.lineTo(x + w, top(1)); c.quadraticCurveTo(x + w * 0.96, low, x, low); c.quadraticCurveTo(x - w * 0.96, low, x - w, top(-1)); c.closePath();
    if (e.line) { c.lineWidth = 0.17; c.stroke(); }
    c.fillStyle = e.iris ?? e.fill; c.fill();
    if (e.iris) { // lit from the inside
      c.save(); c.clip(); c.translate(x, y0 + h * 0.06); c.scale(0.74, 0.7); c.translate(-x, -y0);
      c.beginPath(); c.moveTo(x - w, top(-1)); c.lineTo(x + w, top(1)); c.quadraticCurveTo(x + w * 0.96, low, x, low); c.quadraticCurveTo(x - w * 0.96, low, x - w, top(-1)); c.fillStyle = e.fill; c.fill(); c.restore();
    }
    if (e.line) { c.lineWidth = 0.19; c.beginPath(); c.moveTo(x - w * 1.1, top(-1.1) - 0.03); c.lineTo(x + w * 1.1, top(1.1) - 0.03); c.stroke(); } // the lid
  }
  c.restore();
}

/** For a head that is seen from close by: colors of its own, light in the eyes, a mouth wide open; `wake` 0 has no eyes. */
export interface Near { color?: string; dark?: string; big?: boolean; roar?: boolean; wake?: number; /** What a beating left on their skin, under what they wear. */ hurt?: () => void; /** What Arsen holds: his eyes have its color. */ light?: Arm }
const IRIS: Partial<Record<Item, string>> = { headband: '#ffb02e', helmet: '#b46bff', scarf: '#1fc9a4', antenna: '#5fe4ff', spikes: '#ff7ccb', tophat: '#12b864', vesper: '#fff4d0' };
/** Their face, on a head of radius `r` around (0, 0) that looks `way`. */
export function features(c: Ctx, item: Item, r: number, way: number, mood: Mood, o: Near) {
  const k = { c, flat: false }, S = (...pts: P2[]): P2[] => pts.map(([x, y]) => [x * r * way, y * r]), { eyes: fill } = HIDE[item], beaten = mood === 'hurt' || mood === 'dizzy', mean = mood === 'angry', wake = o.wake ?? 1, iris = o.big ? IRIS[item] : undefined;
  if (o.roar && item !== 'sen') { // at the top of their voice
    path(c, S([-0.08, 0.34], [0.4, 0.3], [0.86, 0.3], [0.84, 0.74], [0.44, 0.98], [0, 0.8]), true); c.strokeStyle = INK; c.lineWidth = r * 0.16; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#4a0716'; c.fill();
    c.save(); c.clip(); c.fillStyle = '#ffffff'; path(c, S([-0.3, 0.1], [1, 0.1], [1, 0.48], [0.4, 0.53], [-0.3, 0.5]), false); c.fill(); c.fillStyle = '#f0405e'; c.beginPath(); c.ellipse(0.42 * r * way, 0.94 * r, r * 0.27, r * 0.17, 0, 0, TAU); c.fill(); c.restore();
  }
  if (item === 'sen') { // two eyes, and nothing else: there is nothing he wants to say
    c.save(); c.scale(way, 1); gleam(c, r, { ...GAZE, yaw: 30, open: wake <= 0 || mood === 'dizzy' ? 0 : beaten ? 0.24 : mean ? 0.62 : 0.46, lit: clock.lit ? 0.8 : 0 }); c.restore();
    return;
  }
  if (wake <= 0 && item !== 'kj') return;
  const stroke = (w: number, ...pts: P2[]) => line(k, w * r, INK, ...S(...pts));
  /** An open mouth with teeth in it. */
  const teeth = (pts: P2[], ...gaps: number[]) => { path(c, S(...pts), true); c.strokeStyle = INK; c.lineWidth = r * 0.2; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#ffffff'; c.fill(); for (const x of gaps) stroke(0.05, [x, 0.36], [x, 0.76]); };
  const ow = () => { path(c, S([0.12, 0.42], [0.42, 0.34], [0.7, 0.42], [0.66, 0.72], [0.4, 0.8], [0.16, 0.7]), true); c.fillStyle = INK; c.fill(); };
  if (item === 'headband') {
    look(c, r, way, mood, { fill, iris, tall: 0.27, slant: 1, line: INK });
    if (o.roar) return; if (beaten) ow(); else if (mean || mood === 'happy') teeth([[-0.02, 0.44], [0.4, 0.54], [0.86, 0.26], [0.74, 0.68], [0.36, 0.8], [0.06, 0.66]], 0.26, 0.5); else stroke(0.13, [0.1, 0.56], [0.46, 0.58], [0.78, 0.38]);
  } else if (item === 'helmet') {
    look(c, r, way, mood, { fill, iris, tall: 0.19, slant: 0.5, y: 0.02, line: INK });
    if (o.roar) return; if (beaten) ow(); else if (mean) teeth([[0, 0.46], [0.42, 0.44], [0.84, 0.44], [0.82, 0.76], [0.4, 0.78], [0, 0.76]], 0.2, 0.42, 0.64); else stroke(0.15, [0.08, 0.6], [0.76, 0.58]);
  } else if (item === 'scarf') look(c, r, way, mood, { fill, iris, tall: 0.23, slant: 1.05, y: -0.2 });
  else if (item === 'antenna') {
    look(c, r, way, mood, { fill, iris, tall: mean ? 0.28 : 0.17, slant: mean ? 0.8 : 0.2, line: INK });
    if (o.roar) return; if (beaten) ow(); else stroke(0.13, [0.16, 0.6], [0.5, 0.62], [0.76, mean ? 0.44 : 0.54]);
  } else if (item === 'spikes') {
    look(c, r, way, mood, { fill, iris, tall: 0.31, slant: 0.9, line: INK });
    if (o.roar) return; if (beaten) ow(); else if (mean || mood === 'happy') { teeth([[-0.04, 0.36], [0.4, 0.44], [0.88, 0.28], [0.76, 0.76], [0.38, 0.94], [0.04, 0.72]]); patch(k, S([0.16, 0.72], [0.4, 0.62], [0.68, 0.68], [0.58, 0.82], [0.36, 0.88]), '#e0304e', true); } else stroke(0.13, [0.04, 0.46], [0.36, 0.66], [0.82, 0.38]);
  } else if (item === 'tophat') {
    look(c, r, way, mood, { fill, iris, tall: 0.27, slant: 1.1, line: INK });
    if (o.roar) return;
    stroke(0.12, ...(beaten ? [[0.02, 0.7], [0.4, 0.56], [0.86, 0.66]] : [[-0.24, 0.34], [0.08, 0.6], [0.46, 0.68], [0.92, 0.3]]) as P2[]);
    for (const [x, y] of beaten ? [[0.16, 0.64], [0.42, 0.57], [0.68, 0.6]] : [[-0.06, 0.52], [0.2, 0.65], [0.46, 0.67], [0.7, 0.5]]) stroke(0.09, [x - 0.03, y - 0.15], [x + 0.03, y + 0.15]);
  } else if (item === 'vesper') { // under the hood it is night already. Only the eyes are lit
    c.fillStyle = '#081512'; c.beginPath(); c.arc(0, 0, r * 0.97, 0, TAU); c.fill();
    if (r > 30 || clock.lit) glow(c, EMBERS, way * r * 0.42, -r * 0.05, r * 1.15, beaten ? 0.2 : 0.55);
    look(c, r, way, mood, { fill, iris, tall: mean ? 0.25 : 0.19, slant: mean ? 1.25 : 0.95, y: 0, line: INK });
  } else if (item === 'kj') { // a white face, and a few red lines on it
    c.fillStyle = '#f3d3cc'; c.beginPath(); c.arc(0, 0, r * 0.86, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(way * r * 0.07, -r * 0.08, r * 0.78, 0, TAU); c.fill();
    c.strokeStyle = LINE; c.lineWidth = r * 0.17; c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    for (const [ex, side] of [[0.56, 1], [-0.12, -1]]) {
      const at = (u: number, v: number): P2 => [way * r * (ex + u * side), r * v]; // u: away from the nose, which is at 0.22
      if (beaten) { c.moveTo(...at(-0.2, 0.06)); c.lineTo(...at(0, 0.1)); c.lineTo(...at(0.2, 0.02)); } // shut
      else if (mean) { c.moveTo(...at(0.24, -0.42)); c.lineTo(...at(-0.2, -0.06)); c.moveTo(...at(0.2, 0.02)); c.lineTo(...at(-0.08, 0.16)); }
      else { c.moveTo(...at(-0.2, -0.1)); c.lineTo(...at(0.2, -0.16)); c.moveTo(...at(0, -0.08)); c.lineTo(...at(0, 0.08)); } // bored
    }
    c.stroke();
  } else if (item === 'arsen') { // nothing on it but what he is holding
    look(c, r, way, mood, { fill: o.light ? HUE[o.light][2] : INK, iris: o.light ? HUE[o.light][1] : undefined, tall: 0.31, slant: 1.02, y: 0, line: INK });
    if (o.roar) return; if (beaten) ow(); else if (mood === 'happy') stroke(0.12, [0.1, 0.52], [0.46, 0.6], [0.8, 0.4]);
  } else if (item === 'jun') eyes(c, r, way, mood, wake); // dark, and only his eyes show
  else stare(c, r, way, mood, wake); // blank, but for the light in them
}

/** What they wear on their head, over the face. */
function onHead(c: Ctx, item: Item, r: number, way: number, tint: string, flat: boolean) {
  const S = (...pts: P2[]): P2[] => pts.map(([x, y]) => [x * r * way, y * r]), k = { c, flat, tint }, w = r * 0.17, dim = tone(tint, 0.66), lit = tone(tint, 1.45);
  if (item === 'headband') {
    piece(k, S([-1.05, -0.24], [-0.99, -0.74], [0, -0.7], [0.96, -0.82], [1.06, -0.4], [0.1, -0.3]), tint, w);
    patch(k, S([-1.02, -0.26], [-1, -0.44], [0.1, -0.46], [1.03, -0.56], [1.05, -0.42], [0.1, -0.31]), dim);
  } else if (item === 'helmet') { // a bucket of iron, and the band that holds it together
    piece(k, S([-1.12, -0.24], [-1.04, -1.1], [-0.5, -1.5], [0.5, -1.5], [1.04, -1.1], [1.12, -0.24]), '#56607a', w);
    patch(k, S([-0.2, -0.4], [-0.3, -1.38], [0.46, -1.38], [0.92, -1.02], [0.98, -0.4]), '#8793ad');
    piece(k, S([-1.24, -0.1], [-1.22, -0.5], [0, -0.58], [1.24, -0.52], [1.28, -0.12], [0, -0.2]), tint, w);
    patch(k, S([-1.2, -0.12], [-1.2, -0.28], [0, -0.36], [1.24, -0.3], [1.26, -0.14], [0, -0.22]), dim);
    if (!flat) { c.fillStyle = lit; for (const x of [-0.74, 0, 0.74]) { c.beginPath(); c.arc(x * r * way, -0.42 * r, r * 0.09, 0, TAU); c.fill(); } }
  } else if (item === 'scarf') {
    piece(k, S([0.5, -0.76], [-0.1, -0.98], [-1.16, -1.86], [-0.94, -1.3], [-1.9, -1.56], [-1.3, -0.96], [-1.86, -0.72], [-0.92, -0.5], [-0.3, -0.72]), '#e9f7f4', w); patch(k, S([-0.2, -0.76], [-1.1, -0.98], [-1.7, -1.4], [-1.2, -0.94], [-1.7, -0.74], [-0.9, -0.56]), '#9fc3c4'); // his hair, still catching up
    piece(k, S([-1.08, 0.06], [-0.2, 0.18], [0.44, 0.14], [1.08, 0.02], [1.06, 0.56], [0.56, 1.1], [-0.34, 1.12], [-1.04, 0.66]), tint, w);
    patch(k, S([-1, 0.6], [0, 0.86], [1, 0.52], [0.52, 1.04], [-0.32, 1.06]), dim); line(k, r * 0.09, dim, ...S([-0.86, 0.36], [0.1, 0.48], [0.9, 0.28]));
  } else if (item === 'spikes') {
    piece(k, S([1.02, -0.36], [1.3, -1.3], [0.62, -1.06], [0.62, -2.1], [-0.02, -1.36], [-0.56, -2.4], [-0.78, -1.3], [-1.76, -2.0], [-1.34, -0.96], [-2.2, -0.78], [-1.24, -0.34], [-1.6, 0.26], [-0.86, 0.1], [-0.56, -0.44], [0.2, -0.62]), tint, w);
    patch(k, S([0.86, -0.62], [1.08, -1.06], [0.5, -0.86], [0.46, -1.66], [-0.08, -1.08], [-0.52, -1.9], [-0.62, -1.08], [-1.34, -1.56], [-0.98, -0.82], [0.14, -0.78]), lit);
  } else if (item === 'vesper') hood(c, r, way, tint, flat);
  else if (item === 'tophat') { // tall, and broken in the middle
    piece(k, S([-0.86, -0.6], [-0.94, -1.6], [-1.6, -2.6], [0.1, -2.98], [0.7, -1.74], [0.88, -0.6]), '#2a2438', w);
    patch(k, S([0.1, -0.7], [0.02, -1.7], [-0.5, -2.62], [0, -2.76], [0.54, -1.72], [0.72, -0.7]), '#4a4262');
    piece(k, S([-0.9, -0.66], [-0.92, -1.16], [0, -1.08], [0.84, -1.16], [0.9, -0.66]), tint, w * 0.7); patch(k, S([-0.88, -0.68], [-0.9, -0.88], [0, -0.82], [0.87, -0.88], [0.88, -0.68]), dim);
    piece(k, S([-1.76, -0.42], [-1.3, -0.82], [0, -0.7], [1.3, -0.86], [1.8, -0.6], [1.2, -0.36], [0, -0.36], [-1.2, -0.28]), '#2a2438', w, true);
  }
}

/** A whole head around (0, 0), without the lines around it and without what is behind it. `shape` is its outline. */
export function drawHead(c: Ctx, item: Item, r: number, way: number, tint: string, flat: boolean, mood: Mood, o: Near = {}) {
  const { color, dark } = { ...HIDE[item], ...o }, was = c.globalAlpha;
  c.fillStyle = flat ? tint : dark;
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  if (!flat && item === 'sen') dusk(c, r, way);
  else if (!flat && item !== 'kj') {
    c.fillStyle = color; c.beginPath(); c.arc(way * r * 0.07, -r * 0.09, r * 0.9, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.globalAlpha = was * (item === 'jun' ? 0.16 : 0.42); c.beginPath(); c.ellipse(way * r * 0.42, -r * 0.6, r * 0.24, r * 0.12, way * 0.6, 0, TAU); c.fill(); c.globalAlpha = was;
  } else if (!flat) { c.fillStyle = color; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
  if (!flat) features(c, item, r, way, mood, o);
  o.hurt?.();
  onHead(c, item, r, way, tint, flat);
}
