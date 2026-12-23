// Who they are, from their skin outward: what they are made of, what they wear, and what never quite goes out in them.
// The bodies come from flesh.ts; this is laid over them limb by limb. A silhouette only gets what changes its outline.
import type { Body } from '../sim/types';
import { glow, halo } from './downpour';
import { burn } from './fire';
import { darken, hash, rgbOf, TAU, type Ctx } from './paint';
import type { Mood } from './motion';

type P2 = [number, number];
/** A place on a bone: how far along it, how far toward the front (in line widths). */
export type Space = (along: number, front: number) => P2;
export interface Rig { trunk: Space; bones: Space[]; hands: Space[] }
/** Which part of the body has just been painted. */
export type Stage = 'behind' | 'backArm' | 'backLeg' | 'trunk' | 'frontLeg' | 'frontArm';
interface Kit extends Rig { c: Ctx; joints: { x: number; y: number }[]; way: number; m: number; tint: string; deep: string; flat: boolean; near: boolean; tail: { x: number; y: number }[]; anchor: { x: number; y: number }; b: Body }

/** The clock of everything that glows, waves or burns on somebody, in frames. Whoever draws them sets it. */
export const clock = { t: 0 };

/** Skin of their own. Their player's color is in what they wear, and in the line around them. */
export const HIDE: Partial<Record<Body['accessory'], { color: string; light: string; dark: string; eyes: string }>> = {
  headband: { color: '#5a322a', light: '#96553a', dark: '#1c0d0b', eyes: '#ffc861' }, // charred, and still hot
  helmet: { color: '#80756a', light: '#b9ad9a', dark: '#2b2527', eyes: '#d9b8ff' }, // stone
  scarf: { color: '#2c3650', light: '#5b719c', dark: '#0c101d', eyes: '#9dffe6' }, // the night he runs through
  antenna: { color: '#39466f', light: '#6d8fd0', dark: '#10142c', eyes: '#d8fbff' }, // struck once, and it stayed
  spikes: { color: '#4d2a86', light: '#a05fe0', dark: '#1a0c3a', eyes: '#fff0c4' }, // the sky between the stars
  tophat: { color: '#cba678', light: '#f0dcb4', dark: '#5b3f27', eyes: '#8dffb9' }, // carved
};

const EMBERS = halo('255,120,30'), VIOLET = halo('176,107,255'), ELECTRIC = halo('90,200,255'), ROSE = halo('255,120,190'), GREEN = halo('94,255,160');

// ---------- tools ----------

/** A smooth closed shape through the middles between its corners. */
const soft = (c: Ctx, pts: P2[]) => { const n = pts.length; c.beginPath(); c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath(); };
const hard = (c: Ctx, pts: P2[]) => { c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); c.closePath(); };
/** Cloth or metal with a dark edge of its own. */
function piece(k: Kit, pts: P2[], color: string, o: { sharp?: boolean; line?: number; edge?: string } = {}) {
  const { c } = k;
  (o.sharp ? hard : soft)(c, pts);
  if (!k.flat && o.line !== 0) { c.strokeStyle = o.edge ?? '#0b0709'; c.lineWidth = (o.line ?? 1.1) * 2; c.stroke(); }
  c.fillStyle = k.flat ? k.tint : color;
  c.fill();
}
const line = (k: Kit, w: number, color: string, ...pts: P2[]) => { if (k.flat) return; const { c } = k; c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke(); };
/** Something wound around a limb, from `a` to `b` along it. */
const cuff = (k: Kit, s: Space, a: number, b: number, front: number, back: number, color: string, w = 0.9) => piece(k, [s(a, front), s(b, front * 0.96), s(b, -back * 0.96), s(a, -back)], color, { sharp: true, line: w });
/** Bandages: a sleeve with its windings showing. */
function wraps(k: Kit, s: Space, a: number, b: number, front: number, back: number, color: string, shade: string) {
  cuff(k, s, a, b, front, back, color, 0.8);
  const n = Math.max(2, Math.round((b - a) * 7));
  for (let i = 1; i < n; i++) { const q = a + ((b - a) * i) / n; line(k, 0.7, shade, s(q - 0.04, front * 0.95), s(q + 0.05, -back * 0.95)); }
}
/** Light that comes out of somebody: a line with a hot middle. */
const vein = (k: Kit, outer: string, inner: string, w: number, a: number, ...pts: P2[]) => { if (k.flat) return; const was = k.c.globalAlpha; k.c.globalAlpha = was * a; line(k, w, outer, ...pts); line(k, w * 0.42, inner, ...pts); k.c.globalAlpha = was; };
/** A strip of cloth through some points: `w0` wide where it is tied, `w1` at its end. */
export function ribbon(c: Ctx, pts: { x: number; y: number }[], w0: number, w1: number, color: string, edge?: string, wave = 0) {
  if (pts.length < 2) return;
  const n = pts.length - 1, L: P2[] = [], R: P2[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, w = (w0 + (w1 - w0) * (i / n)) / 2, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, off = wave ? Math.sin(clock.t * 0.22 - i * 1.1 + wave) * wave * (i / n) : 0;
    L.push([p.x + nx * (w + off), p.y + ny * (w + off)]); R.push([p.x - nx * (w - off), p.y - ny * (w - off)]);
  });
  const run = (s: P2[]) => { for (let i = 0; i < s.length; i++) { const q = s[Math.min(s.length - 1, i + 1)]; c.quadraticCurveTo(s[i][0], s[i][1], (s[i][0] + q[0]) / 2, (s[i][1] + q[1]) / 2); } };
  c.beginPath(); c.moveTo(...L[0]); run(L); c.lineTo(...R[n]); run(R.reverse()); c.closePath();
  if (edge) { c.strokeStyle = edge; c.lineWidth = 2; c.stroke(); }
  c.fillStyle = color; c.fill();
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

// ---------- each of them ----------

/** Trousers or trunks: around the hips, and down both thighs to `to`. */
const shorts = (k: Kit, stage: Stage, to: number, color: string, wide = 1.15, stripe?: string) => {
  const leg = (s: Space, col: string) => { piece(k, [s(-0.12, 0.72 * wide), s(0.2, 1.02 * wide), s(to, 1.14 * wide), s(to + 0.03, 0), s(to, -1.02 * wide), s(0.2, -0.98 * wide), s(-0.12, -0.86)], col, { sharp: true, line: 0.9 }); if (stripe) line(k, 1.3, stripe, s(0, -0.3), s(to - 0.02, -0.34)); };
  if (stage === 'backLeg') leg(k.bones[2], tone(color, 0.62));
  if (stage === 'frontLeg') { leg(k.bones[4], color); piece(k, [k.trunk(0.82, 0.96), k.trunk(1.2, 0.72), k.trunk(1.22, -0.7), k.trunk(1.06, -1.06), k.trunk(0.84, -0.82)], color, { sharp: true, line: 0.6 }); }
};

type Dress = (k: Kit, stage: Stage) => void;
const DRESS: Partial<Record<Body['accessory'], Dress>> = {
  // Ace: a boxer who has burned for so long that it shows through the cracks.
  headband: (k, stage) => {
    const { c, trunk, bones, hands, tint } = k, heat = 0.62 + 0.2 * Math.sin(clock.t * 0.07) + 0.12 * Math.sin(clock.t * 0.19), crack = (...p: P2[]) => vein(k, '#ff6a14', '#ffe9a6', 1.7, heat, ...p);
    if (stage === 'behind' && k.tail.length) {
      const pts = [k.anchor, ...k.tail], end = pts[pts.length - 1], up = pts.map((p, i) => ({ x: p.x + (i / pts.length) * 1.5, y: p.y - i * 1.6 - (i / pts.length) * 5 }));
      ribbon(c, up, 3.4, 2.4, k.flat ? tint : tone(tint, 0.6), k.flat ? undefined : '#120709', 1.6);
      ribbon(c, pts, 4, 3, tint, k.flat ? undefined : '#120709', 1.8);
      if (!k.flat) for (const [e, r] of [[end, 3], [up[up.length - 1], 2.3]] as const) { glow(c, EMBERS, e.x, e.y, 11, 0.8); burn(c, e.x, e.y + 1, r, -Math.PI / 2 - k.way * 0.5, clock.t, 5.5); }
    }
    if (stage === 'backArm') { wraps(k, bones[1], 0.42, 1.02, 0.62, 0.6, '#a59a86', '#5b4f43'); crack(bones[1](0.02, -0.2), bones[1](0.2, 0.2), bones[1](0.4, -0.1)); }
    if (stage === 'trunk' && !k.flat) {
      glow(c, EMBERS, ...trunk(0.32, 0.4), k.m * 4.2, 0.42 * heat);
      crack(trunk(0.02, 0.1), trunk(0.16, 0.5), trunk(0.26, 0.24), trunk(0.4, 0.62), trunk(0.56, 0.3), trunk(0.78, 0.46));
      crack(trunk(0.26, 0.24), trunk(0.3, -0.3), trunk(0.44, -0.62)); crack(trunk(0.16, 0.5), trunk(0.12, 1), trunk(0.22, 1.36)); crack(trunk(0.4, 0.62), trunk(0.44, 1.04));
    }
    shorts(k, stage, 0.62, tint, 1.22, tone(tint, 1.75));
    if (stage === 'frontLeg') { cuff(k, trunk, 0.78, 0.95, 0.9, 0.86, '#f0e6d2', 0.7); crack(bones[5](0.1, 0.2), bones[5](0.34, -0.2), bones[5](0.6, 0.1)); }
    if (stage === 'frontArm') {
      crack(bones[6](0.1, 0.3), bones[6](0.4, 0), bones[6](0.62, 0.3), bones[6](0.95, 0)); crack(bones[7](0, 0), bones[7](0.24, 0.3), bones[7](0.42, 0));
      wraps(k, bones[7], 0.42, 1.04, 0.62, 0.6, '#e4d8c0', '#8b7a65');
      if (!k.flat) line(k, 0.8, '#8b7a65', hands[1](0.3, 0.62), hands[1](0.36, -0.6)); if (!k.flat) glow(c, EMBERS, ...hands[1](0.6, 0), k.m * 2.1, 0.5 * heat);
    }
  },
  // Brick: a wall that got up. What holds it together is not mortar.
  helmet: (k, stage) => {
    const { c, trunk, bones, hands, tint, m } = k, pulse = 0.6 + 0.3 * Math.sin(clock.t * 0.05), seam = (...p: P2[]) => vein(k, '#8a3df0', '#f0dcff', 1.8, pulse, ...p);
    const slab = (pts: P2[], dark = 1) => { piece(k, pts, dark < 1 ? '#544b47' : '#8d8276', { sharp: true, line: 1.2 }); if (k.flat) return; const [mx, my] = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length]; const top = pts.map(([x, y]): P2 => [mx + (x - mx) * 0.82 - k.way * -0.4, my + (y - my) * 0.8 - 1]).filter(([, y]) => y < my + 1); if (top.length > 2) { hard(c, top); c.fillStyle = dark < 1 ? '#776b62' : '#c3b7a3'; c.fill(); } };
    const shoulder = (s: Space, dark: number) => slab([s(-0.34, -0.7), s(-0.3, 0.55), s(0.02, 1.12), s(0.4, 0.98), s(0.5, 0.3), s(0.46, -0.72), s(0.1, -1.08)], dark);
    const gauntlet = (s: Space, h: Space, dark: number) => { slab([s(0.18, 0.7), s(0.44, 1.02), s(0.8, 0.9), s(1, 0.7), s(1, -0.7), s(0.72, -0.96), s(0.3, -0.82)], dark); slab([h(-0.3, 0.86), h(0.5, 1.06), h(1.16, 0.7), h(1.26, -0.2), h(0.9, -0.92), h(0, -0.94)], dark); seam(s(0.2, 0.3), s(0.52, 0), s(0.98, 0.24)); };
    if (stage === 'backArm') { gauntlet(bones[1], hands[0], 0.6); shoulder(bones[0], 0.6); }
    if (stage === 'backLeg') slab([bones[3](0.2, 0.62), bones[3](0.6, 0.72), bones[3](0.98, 0.5), bones[3](0.98, -0.5), bones[3](0.3, -0.76)], 0.6);
    if (stage === 'trunk') {
      slab([trunk(0, 0.5), trunk(0.05, 1.42), trunk(0.3, 1.56), trunk(0.42, 1), trunk(0.36, 0.26)]); slab([trunk(0, 0.1), trunk(0.34, 0), trunk(0.4, -1.1), trunk(0.1, -1.46), trunk(-0.02, -0.8)], 0.6);
      if (!k.flat) glow(c, VIOLET, ...trunk(0.42, 0.2), m * 3.4, 0.5 * pulse);
      seam(trunk(-0.02, 0.26), trunk(0.38, 0.14), trunk(0.46, 0.9)); seam(trunk(0.38, 0.14), trunk(0.6, 0.36), trunk(0.84, 0.1));
    }
    if (stage === 'frontLeg') {
      slab([bones[5](0.2, 0.66), bones[5](0.6, 0.8), bones[5](1, 0.56), bones[5](1, -0.5), bones[5](0.3, -0.78)]);
      piece(k, [trunk(0.96, 0.5), trunk(1.72, 0.92), trunk(1.76, -0.1), trunk(0.98, -0.28)], tone(tint, 0.8), { sharp: true }); // the cloth
      cuff(k, trunk, 0.8, 1.06, 1, 0.98, tint, 1.1); cuff(k, trunk, 0.78, 1.08, 0.62, -0.08, '#d9c08a', 0.9);
    }
    if (stage === 'frontArm') { gauntlet(bones[7], hands[1], 1); shoulder(bones[6], 1); seam(bones[6](-0.2, 0.3), bones[6](0.1, 0.1), bones[6](0.42, 0.4)); }
  },
  // Zip: somebody the wind would like to have back.
  scarf: (k, stage) => {
    const { c, trunk, bones, tint } = k, trim = (...p: P2[]) => line(k, 1.1, '#46dcbc', ...p);
    if (stage === 'behind' && k.tail.length) {
      const pts = [k.anchor, ...k.tail], two = pts.map((p, i) => ({ x: p.x, y: p.y + i * 1.5 * Math.sin(clock.t * 0.11 + 1) + i * 1.9 }));
      ribbon(c, two.slice(0, -1), 5, 5.4, k.flat ? tint : tone(tint, 0.58), k.flat ? undefined : '#0a0c14', 2.4);
      ribbon(c, pts, 6.4, 7, tint, k.flat ? undefined : '#0a0c14', 2.8);
      if (!k.flat) for (let i = 2; i < pts.length - 1; i += 2) { c.strokeStyle = tone(tint, 1.5); c.lineWidth = 0.9; c.beginPath(); c.moveTo(pts[i].x, pts[i].y - 1.2); c.lineTo(pts[i + 1].x, pts[i + 1].y - 1.6); c.stroke(); }
    }
    if (stage === 'backArm') wraps(k, bones[1], 0.12, 1, 0.66, 0.62, '#8f98a6', '#4a5262');
    if (stage === 'backLeg') wraps(k, bones[3], 0.16, 0.94, 0.62, 0.68, '#8f98a6', '#4a5262');
    if (stage === 'trunk') { trim(trunk(0, 0.9), trunk(0.4, 0.2), trunk(0.8, 0.5)); trim(trunk(0.02, -0.9), trunk(0.4, -0.2), trunk(0.8, -0.1)); }
    if (stage === 'frontLeg') { trim(bones[4](0.06, 0.1), bones[4](0.95, 0)); wraps(k, bones[5], 0.16, 0.94, 0.64, 0.7, '#dbe2ea', '#7f8a9a'); cuff(k, trunk, 0.78, 1, 0.98, 0.98, tint, 0.9); piece(k, [trunk(0.86, -0.7), trunk(1.3, -2.1), trunk(1.62, -1.7), trunk(1, -0.5)], tone(tint, 0.75), { sharp: true, line: 0.8 }); }
    if (stage === 'frontArm') { trim(bones[6](0.02, 0), bones[6](1, 0)); wraps(k, bones[7], 0.12, 1, 0.68, 0.64, '#dbe2ea', '#7f8a9a'); }
    if (stage === 'trunk') piece(k, [trunk(-0.34, 0.9), trunk(-0.1, 1.5), trunk(0.1, 1.2), trunk(0.12, 0), trunk(0.06, -1.3), trunk(-0.14, -1.4), trunk(-0.36, -0.7)], tint, { line: 1 }); // around the neck
  },
  // Volt: the lightning went in at the head and never found its way out.
  antenna: (k, stage) => {
    const { c, trunk, bones, hands, tint, m } = k, f = Math.floor(clock.t / 6), live = 0.7 + 0.3 * hash(f), scar = (...p: P2[]) => vein(k, '#39b8ff', '#ffffff', 1.5, live, ...p);
    const coil = (s: Space, dark: boolean) => { for (const q of [0.5, 0.66, 0.82]) cuff(k, s, q, q + 0.09, 0.72, 0.7, dark ? '#7b4f27' : '#e09a50', 0.7); };
    if (stage === 'backArm') { coil(bones[1], true); scar(bones[0](0.1, 0), bones[0](0.4, 0.3), bones[0](0.7, -0.1), bones[0](1, 0.2)); }
    if (stage === 'trunk' && !k.flat) { // where it branched
      glow(c, ELECTRIC, ...trunk(0.2, 0.5), m * 4, 0.5 * live);
      scar(trunk(-0.12, 0.1), trunk(0.1, 0.34), trunk(0.2, 0.12), trunk(0.4, 0.4), trunk(0.52, 0.16), trunk(0.76, 0.4)); scar(trunk(0.1, 0.34), trunk(0.12, 0.9), trunk(0.26, 1.2)); scar(trunk(0.2, 0.12), trunk(0.26, -0.5), trunk(0.18, -1.1)); scar(trunk(0.4, 0.4), trunk(0.46, 0.86)); scar(trunk(0.26, -0.5), trunk(0.44, -0.8));
    }
    // Trousers that did not survive it.
    if (stage === 'backLeg') { piece(k, [bones[2](-0.1, 0.8), bones[2](0.5, 1.1), bones[2](1, 0.86), bones[2](1.02, -0.84), bones[2](0.4, -1.04), bones[2](-0.1, -0.9)], tone(tint, 0.55), { sharp: true, line: 0.8 }); piece(k, [bones[3](-0.06, 0.8), bones[3](0.44, 0.86), bones[3](0.36, 0.34), bones[3](0.62, 0.1), bones[3](0.4, -0.3), bones[3](0.56, -0.92), bones[3](-0.06, -0.84)], tone(tint, 0.55), { sharp: true, line: 0.8 }); }
    if (stage === 'frontLeg') { piece(k, [bones[5](-0.08, 0.84), bones[5](0.5, 0.9), bones[5](0.38, 0.4), bones[5](0.7, 0.16), bones[5](0.44, -0.28), bones[5](0.62, -0.96), bones[5](-0.08, -0.86)], tint, { sharp: true, line: 0.8 }); piece(k, [bones[4](-0.1, 0.8), bones[4](0.5, 1.12), bones[4](1.02, 0.86), bones[4](1.02, -0.86), bones[4](0.4, -1.04), bones[4](-0.1, -0.9)], tint, { sharp: true, line: 0.8 }); piece(k, [trunk(0.86, 0.92), trunk(1.2, 0.66), trunk(1.22, -0.7), trunk(1.02, -1), trunk(0.88, -0.8)], tint, { sharp: true, line: 0.5 }); cuff(k, trunk, 0.82, 0.93, 0.92, 0.86, '#23180f', 0.6); }
    if (stage === 'frontArm') { scar(bones[6](0.04, 0.2), bones[6](0.3, -0.1), bones[6](0.56, 0.3), bones[6](0.9, 0)); scar(bones[6](0.56, 0.3), bones[6](0.7, 0.6)); coil(bones[7], false); if (!k.flat) glow(c, ELECTRIC, ...hands[1](0.6, 0), m * 2.2, 0.6 * live); }
  },
  // Comet: a piece of the night sky, with the stars still in it.
  spikes: (k, stage) => {
    const { c, trunk, bones, hands, tint, m } = k;
    const stars = (s: Space, seed: number, n: number, wide: number, a: number) => { if (k.flat) return; const was = c.globalAlpha; for (let i = 0; i < n; i++) { const [x, y] = s(0.04 + 0.9 * hash(seed + i), (hash(seed + i + 7) - 0.45) * wide), tw = 0.45 + 0.55 * Math.sin(clock.t * (0.04 + 0.05 * hash(seed + i + 3)) + i * 2) ** 2, r = (0.45 + 0.75 * hash(seed + i + 11) ** 2) * (m / 4.5); c.globalAlpha = was * a * tw; c.fillStyle = i % 3 ? '#ffffff' : '#ffc6ea'; c.beginPath(); c.moveTo(x, y - r * 1.9); c.lineTo(x + r * 0.5, y); c.lineTo(x, y + r * 1.9); c.lineTo(x - r * 0.5, y); c.fill(); c.fillRect(x - r * 1.3, y - r * 0.28, r * 2.6, r * 0.56); } c.globalAlpha = was; };
    const gold = '#ffd98a', dim = '#a8763f';
    if (stage === 'backArm') { stars(bones[0], 40, 4, 1, 0.6); cuff(k, bones[1], 0.34, 1.02, 0.76, 0.72, dim, 0.9); piece(k, [bones[1](0.36, -0.7), bones[1](0.12, -1.5), bones[1](0.6, -0.7)], dim, { sharp: true, line: 0.8 }); }
    if (stage === 'backLeg') { stars(bones[2], 50, 5, 1.3, 0.6); cuff(k, bones[3], 0.4, 1, 0.68, 0.7, dim, 0.9); }
    if (stage === 'trunk' && !k.flat) { glow(c, ROSE, ...trunk(0.28, 0.7), m * 3.6, 0.55); stars(trunk, 3, 13, 2.1, 1); }
    if (stage === 'frontLeg') { stars(bones[4], 20, 7, 1.4, 1); cuff(k, bones[5], 0.36, 1, 0.72, 0.74, gold, 1); piece(k, [bones[5](0.36, 0.7), bones[5](0.06, 1.1), bones[5](0.6, 0.72)], gold, { sharp: true, line: 0.9 }); cuff(k, trunk, 0.8, 1, 0.96, 0.96, tint, 1); const [x, y] = trunk(0.9, 0.5); if (!k.flat) { c.fillStyle = '#fff6da'; hard(c, Array.from({ length: 10 }, (_, i): P2 => { const a = (i / 10) * TAU - Math.PI / 2, r = m * (i % 2 ? 0.34 : 0.8); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; })); c.fill(); } }
    if (stage === 'frontArm') { stars(bones[6], 30, 5, 1.1, 1); cuff(k, bones[7], 0.3, 1.02, 0.8, 0.76, gold, 1); piece(k, [bones[7](0.34, -0.74), bones[7](0.08, -1.7), bones[7](0.62, -0.76)], gold, { sharp: true, line: 0.9 }); cuff(k, bones[7], 0.5, 0.64, 0.86, 0.82, tint, 0.5); if (!k.flat) glow(c, ROSE, ...hands[1](0.5, 0), m * 1.9, 0.6); }
  },
  // Twine: carved, dressed, and hung up. Then he started to move by himself.
  tophat: (k, stage) => {
    const { c, trunk, bones, hands, joints, tint, m } = k, cloth = '#1d1a28', dusk = '#12101a';
    const knob = (i: number, r: number, dark = false) => { const p = joints[i]; if (k.flat) return; c.fillStyle = '#2d1c10'; c.beginPath(); c.arc(p.x, p.y, m * r + 0.9, 0, TAU); c.fill(); c.fillStyle = dark ? '#8a6a44' : '#e8cd9c'; c.beginPath(); c.arc(p.x, p.y, m * r, 0, TAU); c.fill(); c.fillStyle = dark ? '#5b3f27' : '#a07a4c'; c.beginPath(); c.arc(p.x, p.y, m * r * 0.4, 0, TAU); c.fill(); };
    if (stage === 'behind') {
      if (!k.flat) for (const [i, h] of [[4, 118], [6, 132], [3, 92]] as const) { // the strings nobody is holding
        const p = joints[i], sway = Math.sin(clock.t * 0.05 + i) * 6, g = c.createLinearGradient(0, p.y, 0, p.y - h);
        g.addColorStop(0, 'rgba(94,255,160,0.75)'); g.addColorStop(1, 'rgba(94,255,160,0)');
        c.strokeStyle = g; c.lineWidth = 0.9; c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(p.x + sway * 0.4, p.y - h * 0.5, p.x + sway, p.y - h); c.stroke();
      }
      if (k.tail.length) { const pts = [k.anchor, ...k.tail], two = pts.map((p, i) => ({ x: p.x + k.way * i * 1.6, y: p.y + (i ? 1.5 : 0) })); ribbon(c, two, 7, 3, k.flat ? tint : dusk, k.flat ? undefined : '#070509', 0.8); ribbon(c, pts, 8, 2.4, k.flat ? tint : tone(tint, 0.55), k.flat ? undefined : '#070509', 0.8); }
    }
    if (stage === 'backArm') { piece(k, [bones[0](-0.14, 1), bones[0](0.4, 1.12), bones[0](0.98, 0.86), bones[0](0.98, -0.86), bones[0](0.3, -1.1), bones[0](-0.14, -0.9)], dusk, { sharp: true, line: 0.8 }); knob(3, 0.62, true); cuff(k, bones[1], 0.72, 0.92, 0.9, 0.9, '#9a93a0', 0.6); }
    if (stage === 'backLeg') { cuff(k, bones[2], -0.1, 0.92, 1, 1, dusk, 0.8); knob(7, 0.72, true); }
    if (stage === 'trunk') {
      piece(k, [trunk(-0.08, 1.1), trunk(0.08, 1.75), trunk(0.4, 1.4), trunk(0.84, 1.02), trunk(1.16, 0.9), trunk(1.2, -1), trunk(0.8, -0.9), trunk(0.4, -1.4), trunk(0.06, -1.7), trunk(-0.08, -1)], cloth, { line: 1 });
      piece(k, [trunk(0, 0.2), trunk(0.1, 1.2), trunk(0.5, 0.96), trunk(0.92, 0.8), trunk(1.06, 0.34), trunk(0.7, 0.1)], tint, { sharp: true, line: 0.5 }); // the waistcoat
      if (!k.flat) { c.fillStyle = '#f2e6c8'; for (const t of [0.4, 0.62, 0.84]) { const [x, y] = trunk(t, 0.56); c.beginPath(); c.arc(x, y, m * 0.24, 0, TAU); c.fill(); } }
      piece(k, [trunk(-0.02, 0.9), trunk(-0.06, 0), trunk(0.12, 0.42)], '#f4ecd8', { sharp: true, line: 0.6 }); piece(k, [trunk(-0.02, 0.5), trunk(0.14, 1.16), trunk(0.2, 0.62)], tone(tint, 1.4), { sharp: true, line: 0.5 }); // collar and bow
    }
    if (!k.flat && (stage === 'frontLeg' || stage === 'frontArm')) { const s = bones[stage === 'frontLeg' ? 5 : 7]; line(k, 0.6, '#8f6a42', s(0.16, 0.2), s(0.5, 0.05), s(0.9, 0.2)); line(k, 0.6, '#8f6a42', s(0.2, -0.3), s(0.6, -0.24), s(0.94, -0.1)); }
    if (stage === 'frontLeg') { cuff(k, bones[4], -0.04, 0.92, 1.06, 1.04, cloth, 0.8); if (!k.flat) line(k, 0.7, '#4a4460', bones[4](0.1, 0), bones[4](0.9, 0)); knob(9, 0.78); }
    if (stage === 'frontArm') {
      piece(k, [bones[6](-0.18, 1.1), bones[6](0.4, 1.2), bones[6](0.98, 0.9), bones[6](0.98, -0.9), bones[6](0.3, -1.16), bones[6](-0.18, -1)], cloth, { sharp: true, line: 0.8 }); if (!k.flat) line(k, 0.8, '#4a4460', bones[6](0, 0.5), bones[6](0.9, 0.42));
      knob(5, 0.68); cuff(k, bones[7], 0.7, 0.94, 0.98, 0.98, '#f4ecd8', 0.7); if (!k.flat) glow(c, GREEN, ...hands[1](0.6, 0), m * 3, 0.45);
    }
  },
};
export const dress = (stage: Stage, k: Kit) => DRESS[k.b.accessory]?.(k, stage);

// ---------- heads ----------

/** What is behind a head around (0, 0): hair, knots, tails of light. */
export function behindHead(c: Ctx, b: Body, r: number, way: number, tint: string, flat: boolean) {
  if (b.accessory === 'spikes' && !flat) { // his tail is always behind him, even when he stands still
    glow(c, ROSE, -way * r * 0.7, -r * 0.8, r * 3, 0.6);
    for (const [x, y, a, s, l] of [[-0.5, -0.2, 2.9, 0.74, 3.9], [-0.4, -0.6, 3.5, 0.86, 4.6], [0, -0.8, 4.02, 0.7, 3.8]]) burn(c, x * r * way, y * r, r * s, way > 0 ? a : Math.PI - a, clock.t * 0.8 + x * 40, l, ['#d4349a', '#ff9a6a', '#fff0c8']);
  }
  if (b.accessory === 'headband') { c.fillStyle = flat ? tint : tone(tint, 0.6); c.beginPath(); c.ellipse(-way * r * 1.02, -r * 0.42, r * 0.24, r * 0.32, 0, 0, TAU); c.fill(); }
  if (b.accessory === 'antenna') { // his hair never lay down again, and there is a spike of iron driven in
    const n = Math.floor(clock.t / 6), pts: P2[] = [[-way * r * 0.98, r * 0.2]];
    for (let i = 0; i < 9; i++) { const a = Math.PI * 1.02 + i * 0.155 * Math.PI * 0.62, l = i % 2 ? 1.14 : 1.72 + 0.34 * hash(i * 5) + 0.12 * hash(n + i); pts.push([Math.cos(a) * r * l * way, Math.sin(a) * r * l]); }
    pts.push([way * r * 0.4, -r * 0.6]);
    piece({ c, flat, tint } as Kit, pts, '#cfeaf7', { sharp: true, line: r * 0.1 });
    c.save(); c.translate(-way * r * 0.34, -r * 0.6); c.rotate(-way * 0.42);
    const iron: P2[] = [[-r * 0.2, r * 0.4], [-r * 0.17, -r * 0.8], [-r * 0.34, -r * 0.86], [-r * 0.3, -r * 1.12], [-r * 0.1, -r * 1.12], [0, -r * 2], [r * 0.1, -r * 1.12], [r * 0.3, -r * 1.12], [r * 0.34, -r * 0.86], [r * 0.17, -r * 0.8], [r * 0.2, r * 0.4]];
    hard(c, iron); if (!flat) { c.strokeStyle = '#0a0c14'; c.lineWidth = r * 0.2; c.stroke(); }
    c.fillStyle = flat ? tint : '#8b98a8'; c.fill();
    if (!flat) { c.fillStyle = '#d6e2ec'; c.fillRect(-r * 0.02, -r * 1.5, r * 0.08, r * 1.7); const f = Math.floor(clock.t / 6); glow(c, ELECTRIC, 0, -r * 2, r * (1.3 + 0.5 * hash(f)), 1); c.strokeStyle = '#d8f6ff'; c.lineWidth = r * 0.1; for (let i = 0; i < 3; i++) { const a = hash(f + i * 7) * TAU, l = r * (0.5 + 0.6 * hash(f + i)); c.beginPath(); c.moveTo(0, -r * 2); c.lineTo(Math.cos(a) * l * 0.5 + r * 0.12, -r * 2 + Math.sin(a) * l * 0.5); c.lineTo(Math.cos(a) * l, -r * 2 + Math.sin(a) * l); c.stroke(); } }
    c.restore();
  }
}
/** What is on it, over the face. */
export function onHead(c: Ctx, b: Body, r: number, way: number, tint: string, flat: boolean, mood: Mood) {
  const S = (...pts: P2[]): P2[] => pts.map(([x, y]) => [x * r * way, y * r]), k = { c, flat, tint } as Kit, w = r * 0.1;
  const crease = (color: string, lw: number, ...pts: P2[]) => { if (!flat) line(k, lw * r, color, ...S(...pts)); };
  if (b.accessory === 'headband') {
    crease('#1c0d0b', 0.12, [0.34, 0.6], [0.6, 0.6], [0.86, mood === 'hurt' || mood === 'dizzy' ? 0.68 : 0.44]);
    vein(k, '#ff6a14', '#ffe9a6', r * 0.15, 0.75, ...S([-0.86, 0.1], [-0.52, 0.24], [-0.4, 0.5], [-0.1, 0.58]));
    piece(k, S([-1.06, -0.3], [-1, -0.78], [0, -0.72], [1, -0.84], [1.06, -0.46], [0, -0.32]), tint, { sharp: true, line: w }); crease(tone(tint, 1.6), 0.1, [-0.7, -0.6], [0.1, -0.56], [0.8, -0.68]);
  } else if (b.accessory === 'helmet') {
    crease('#2b2527', 0.13, [0.2, 0.62], [0.56, 0.54], [0.86, 0.6]); vein(k, '#8a3df0', '#f0dcff', r * 0.13, 0.8, ...S([0.1, 0.98], [-0.06, 0.5], [0.14, 0.24]));
    piece(k, S([-1.12, 0.62], [-1.36, -0.5], [-1.02, -1.3], [-0.2, -1.62], [0.62, -1.4], [1.04, -0.62], [0.9, -0.44], [-0.2, -0.46], [-0.42, 0.1], [-0.36, 0.62]), '#4d5866', { sharp: true, line: w * 1.2 });
    if (!flat) { hard(c, S([-0.7, -1.16], [-0.14, -1.46], [0.52, -1.24], [0.8, -0.84], [0.2, -1.1])); c.fillStyle = '#9aa8b8'; c.fill(); }
    piece(k, S([-1.32, -0.2], [-1.2, -0.62], [0, -0.78], [1.12, -0.74], [1.18, -0.38], [0, -0.4]), tint, { sharp: true, line: w }); piece(k, S([-0.3, -1.6], [-0.2, -2.02], [0.24, -1.72], [0.18, -1.44]), tint, { sharp: true, line: w });
    if (!flat) { c.fillStyle = '#f1e2bd'; for (const x of [-0.8, -0.3, 0.2, 0.7]) { c.beginPath(); c.arc(x * r * way, -0.56 * r, r * 0.09, 0, TAU); c.fill(); } }
  } else if (b.accessory === 'scarf') {
    for (const [pts, col] of [[[[-0.2, -0.9], [-1.5, -1.5], [-2.3, -1.2], [-1.5, -1.06], [-2.1, -0.56], [-0.95, -0.4]], '#9fb7bd'], [[[0.9, -0.7], [0.3, -1.42], [-0.9, -1.66], [-1.7, -1.5], [-0.9, -1.24], [-1.4, -0.86], [-0.5, -0.72], [0.1, -0.86], [0.42, -0.5], [0.52, -0.84]], '#e9f7f4']] as [P2[], string][]) piece(k, S(...pts), col, { sharp: true, line: w });
    piece(k, S([-1.04, 0.1], [-0.2, 0.2], [0.42, 0.12], [1.08, 0.04], [1, 0.56], [0.5, 1.12], [-0.3, 1.14], [-1, 0.62]), tint, { sharp: true, line: w }); crease(tone(tint, 0.6), 0.1, [-0.9, 0.42], [0.1, 0.52], [0.94, 0.3]); crease(tone(tint, 0.6), 0.1, [-0.7, 0.74], [0.1, 0.84], [0.8, 0.62]);
  } else if (b.accessory === 'antenna') {
    crease('#10142c', 0.11, [0.3, 0.62], [0.6, 0.66], [0.84, 0.58]);
    const a = 0.7 + 0.3 * hash(Math.floor(clock.t / 6) + 3);
    vein(k, '#39b8ff', '#ffffff', r * 0.16, a, ...S([-0.5, -1], [-0.34, -0.6], [-0.56, -0.3], [-0.3, 0.06], [-0.44, 0.4], [-0.14, 0.7])); vein(k, '#39b8ff', '#ffffff', r * 0.12, a, ...S([-0.34, -0.6], [0, -0.72], [0.3, -0.62])); vein(k, '#39b8ff', '#ffffff', r * 0.12, a, ...S([-0.3, 0.06], [-0.02, 0.3], [-0.06, 0.46]));
  } else if (b.accessory === 'spikes') {
    const teeth = mood === 'angry' || mood === 'happy';
    crease('#1a0c3a', teeth ? 0.26 : 0.13, [0.24, 0.52], [0.56, 0.64], [0.9, 0.42]); if (teeth) crease('#ffffff', 0.12, [0.3, 0.55], [0.56, 0.63], [0.84, 0.47]);
    piece(k, S([1, -0.42], [1.02, -0.96], [0.6, -1.3], [0.5, -2.06], [-0.04, -1.5], [-0.72, -2.4], [-0.86, -1.42], [-1.96, -1.98], [-1.42, -1.02], [-2.3, -0.84], [-1.3, -0.4], [-1.72, 0.18], [-0.9, 0.12], [-0.5, -0.46], [0.24, -0.56], [0.5, -0.78]), tint, { sharp: true, line: w });
    if (!flat) { c.fillStyle = tone(tint, 1.5); hard(c, S([0.72, -0.84], [0.46, -1.16], [0.36, -1.66], [-0.08, -1.2], [-0.62, -1.9], [-0.68, -1.16], [-1.42, -1.56], [-1, -0.88], [-0.3, -0.84], [0.3, -0.76])); c.fill(); c.fillStyle = tone(tint, 1.85); hard(c, S([0.5, -0.94], [0.3, -1.3], [-0.06, -1.02], [-0.5, -1.46], [-0.4, -0.96], [0.1, -0.9])); c.fill(); }
  } else if (b.accessory === 'tophat') {
    crease('#5b3f27', 0.1, [-0.62, -0.3], [-0.44, 0.16], [-0.6, 0.44], [-0.4, 0.8]); // a crack in the wood
    crease('#2d1c10', 0.13, [0.02, 0.42], [0.42, 0.66], [0.92, 0.34]); for (const [x, y] of [[0.14, 0.52], [0.36, 0.62], [0.58, 0.58], [0.8, 0.44]] as const) crease('#2f9a5e', 0.1, [x - 0.02, y - 0.17], [x + 0.02, y + 0.17]);
    piece(k, S([-0.86, -0.62], [-0.98, -1.5], [-1.5, -2.5], [-1.34, -3.1], [0.2, -3.3], [0.44, -2.9], [0.38, -2.1], [0.9, -1.46], [0.88, -0.62]), '#211d2c', { sharp: true, line: w }); crease('#514a68', 0.12, [-0.94, -1.7], [-0.2, -1.52], [0.56, -1.78]); crease('#514a68', 0.1, [-0.5, -2.9], [-0.5, -2.2], [-0.2, -1.7]);
    piece(k, S([-0.98, -0.72], [-1, -1.24], [0, -1.14], [0.92, -1.24], [0.94, -0.72], [0, -0.62]), tint, { sharp: true, line: w * 0.6 });
    piece(k, S([-1.8, -0.4], [-1.2, -0.82], [0, -0.74], [1.3, -0.84], [1.8, -0.56], [1, -0.42], [0, -0.44], [-1, -0.34]), '#211d2c', { line: w });
  }
}
