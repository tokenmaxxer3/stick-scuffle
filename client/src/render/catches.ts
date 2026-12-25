// The moment an ultimate catches somebody. First you see it happen, on the stage and up close: a short blow of its own for every fighter.
// Then the stage goes, each time in another way, and the cutscene is what is behind it. Drawn from the move's frame alone, like ultimates.ts.
import { ROSTER } from '../sim/characters';
import { EVENFALL } from '../sim/characters/vesper';
import { platformX, STAGES } from '../sim/stages';
import type { Body, GameState } from '../sim/types';
import { drawHeld, HUE, LIGHT, SIZE, type Arm, type Held } from './armory';
import { planted } from './field';
import { clamp, crescent, cut, ease, lerp, net, out, rays, steady, wave, wire, type Ink, type Who } from './cinema';
import { opening } from './cutscene';
import { glow } from './downpour';
import { solvePose } from './figure';
import { gush } from './gore';
import { ring, rings } from './lake';
import { EDGE, LIME } from './sen';
import { glyph, INK, puff, RAGGED } from './jun';
import { flare, type Pt } from './kj';
import { calm, canvas, hash, once, poly, TAU, type Ctx } from './paint';
import { shadowOf } from './portrait';
import { CUT, IAI, LANDED, STANCE, type Pose } from './poses';
import { ELEMENT, GRAVITY, lurker, silhouette, thread, twinkle } from './powers';
import { boom, boulder, CRUSH, CYAN, DISCHARGE, DRAPE, FIRE, FIREBALL, FIRES, fork, GREEN, lick, PINK, pyre, ROSE, STARBURST, STORM, VIOLET, WHITE } from './sets';
import { CYAN as BOLT, FIRE as FIST, ICE, SPARK, HEAT as WARM, surge } from './shinji';
import { ultOf, type Ult } from './ultimates';
import { AFTERGLOW, EVEN, flakes, gloam, katana, nightfire, SHADE as DIM } from './vesper';

/** Where somebody stands on that frame, forward and up from the feet of whoever caught them, and how. */
type Beat = [frame: number, x: number, y: number, pose: Pose, rot?: number, turn?: number];
export interface Stand { x: number; y: number; pose: Pose; rot: number; turn: number }
export interface Moment { u: Ult; fr: number; lead: number; me: Stand; foe: Stand; who: Who; whom: Who; slots: [number, number]; /** The feet of whoever was lower, and how deep the ground under them is; 0 in the air. */ floor: number; ground: number }
/** The screen: where a point next to him is on it, how many pixels a unit is, and the cutscene's first picture. */
export interface View { at: (x: number, up: number) => Pt; px: number; next: HTMLCanvasElement }
interface Catch {
  me: (gap: number, floor: number) => Beat[];
  foe: (gap: number, lift: number) => Beat[];
  inks: [from: number, ...Ink[]][]; // impact frames, three frames each, or two if there are more than three
  cam?: (m: Moment) => [x: number, up: number, zoom: number];
  draw: (c: Ctx, m: Moment, time: number, front: boolean) => void;
  from?: number; // when the stage starts to go
  /** What the cutscene comes in with; without it there is none, and all of it happens here. */
  enter?: (c: Ctx, w: number, h: number, k: number, m: Moment, v: View) => void;
}

const MID = 44; // the middle of a body, above its feet
const after = (fr: number, from: number, frames: number) => clamp((fr - from) / frames);
const both = (color: string, bg: string, blot: string, rays?: string): Ink => ({ bg, blot, rays, me: color, foe: color });
const veil = (c: Ctx, color: string, a: number) => { if (a <= 0) return; c.globalAlpha = a; c.fillStyle = color; c.fillRect(-2600, -2600, 5200, 5200); c.globalAlpha = 1; };
/** The joints of one of them, from his feet: 0 head, 1 neck, 2 hip, 3-6 arms, 7-10 legs. */
const joints = (s: Stand, w: Who, way: number): Pt[] => solvePose(s.pose, ROSTER[w.char].body, true).map(([x, y]) => [s.x + x * way, -s.y - y]);

const HELD: Pose = [-16, -62, 40, 88, 50, -20, 40, 40, 62], BENT: Pose = [44, 104, -10, 82, 12, 34, 24, 52, 10], REACH: Pose = [34, 78, 10, 97, 2, -56, 10, 46, 40];
const DRIVE: Pose = [40, -104, 6, 92, 0, -78, 4, 62, 64], HANG: Pose = [-10, -24, 30, 22, 44, -10, 20, 12, 34], THROWN: Pose = [-34, -112, 20, 122, 20, -8, 30, 42, 50], FLAT: Pose = [-72, -130, 18, 150, 14, -52, 24, 70, 20];

/** Vesper: through them, across them, and what is left of them meanwhile. */
const THROUGH: Pose = [60, -84, 10, 98, 0, -92, 2, 74, 86], ACROSS: Pose = [24, 112, 4, -84, 8, -60, 40, 70, 96], DOWNWARD: Pose = [44, -100, 14, 40, 4, 40, 96, 86, 120], SKY: Pose = [-22, 166, 14, 172, 12, -14, 40, 58, 104], FLUNG: Pose = [-20, -118, 24, 152, 30, -8, 28, 38, 46];
/** The thirteen: when, and where he comes out of each, from the middle of whoever is in it. */
const THIRTEEN: [fr: number, x: number, up: number, pose: Pose][] = [
  [3, 104, -6, THROUGH], [13, -100, 22, THROUGH], [21, 78, 74, ACROSS], [28, -92, 40, DOWNWARD], [34, 96, -40, THROUGH], [39, -78, -46, ACROSS], [43, 64, 78, DOWNWARD],
  [47, -96, 0, THROUGH], [50, 92, 6, ACROSS], [53, -56, 80, DOWNWARD], [56, 70, -58, THROUGH], [59, -80, 52, ACROSS], [62, 60, 60, DOWNWARD],
];
const HOVER = 84, STILL = 66, STROKE = 90, OPENS = 97; // where they hang; when it gets quiet, when it falls, and when the sky finds out
/** How high they are by then. */
const lifted = (fr: number) => 34 + 58 * Math.min(1, fr / 62);

/** Arsen: he has let go of it, he shows what is coming, and he holds out his hand. */
const HURL: Pose = [44, -100, 16, 94, 0, -68, 6, 60, 64], OPEN: Pose = [-10, -98, -6, 100, 6, -16, 6, 20, 14], CALL: Pose = [-8, -30, 50, 164, 8, -20, 8, 24, 20];
/** What falls around them: [how far away, which, how it leans, 1 in front of everybody]. */
const FALLING: [number, Arm, number, 0 | 1][] = [[-46, 'katana', 10, 0], [92, 'greatsword', -8, 0], [-22, 'dagger', -14, 1], [128, 'scythe', 6, 0], [-86, 'trident', -8, 0], [74, 'longsword', 9, 1], [168, 'staff', -6, 0], [-118, 'greatsword', 9, 1], [148, 'katana', 12, 1]];

/** The ground breaks: `k` how far. */
function cracks(c: Ctx, m: Moment, x: number, r: number, k: number, light: string, seed = 5) {
  if (k <= 0 || !m.ground) return;
  c.save();
  c.beginPath(); c.rect(x - r * 1.4, -m.floor, r * 2.8, m.ground); c.clip();
  wire(c, net(x, -m.floor, [0.16, 0.42, 0.72, 1].map((q) => q * r * out(k)), 11, seed, 0.5), [['rgba(8,4,12,0.92)', 5], [light, 1.5]]);
  c.restore();
}
const ASHES = [0, 1, 2, 3].map((n) => ['#ff5a1c', '#5a0d04', '#000000'].map((color) => once(() => shadowOf(FIRES[n](), color))));
/** Pictures of theirs that take a moment to paint. */
export const CATCH_PARTS: Record<string, (() => HTMLCanvasElement)[]> = { ace: ASHES.flat() };

/** One more of Jun, with just enough light behind him to be seen. */
function another(c: Ctx, b: Body, pose: Pose, x: number, y: number, way: number, a: number) {
  for (const [dx, dy] of [[-1.6, -0.8], [1.6, -0.8]]) silhouette(c, b, pose, x + dx, y + dy, way, ELEMENT.jun[0], a);
  lurker(c, b, pose, x, y, way, a);
}

/** Black bars above and below, as the cutscene has them; `k` how far they have come. */
function bars(c: Ctx, w: number, h: number, k: number) {
  const tall = Math.max(0, (h - 390 * Math.min(w / 800, h / 390)) / 2) * k;
  c.fillStyle = '#000000'; c.fillRect(0, 0, w, tall); c.fillRect(0, h - tall, w, tall);
}
const copy = once(() => canvas(1, 1));
/** What is on the screen now. */
function snapshot(c: Ctx, w: number, h: number): HTMLCanvasElement {
  const [cv, q] = copy();
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  q.globalCompositeOperation = 'copy';
  q.drawImage(c.canvas, 0, 0);
  return cv;
}

export const CATCHES: Record<string, Catch> = {
  // One fist in the stomach. He straightens up with them still hanging on it, and has a look.
  kj: {
    me: () => [[1, 0, 0, REACH], [3, 6, 0, DRIVE], [17, 8, 0, DRIVE], [27, 2, 0, [-3, -8, 14, 100, 8, -10, 6, 14, 12]], [50, 2, 0, [-5, -8, 14, 102, 8, -10, 6, 14, 12]]],
    foe: (gap, lift) => [[1, gap, lift, HELD], [3, 60, 5, BENT], [17, 64, 6, BENT], [27, 50, 24, [58, 74, 8, 56, 14, 26, 30, 44, 18]], [50, 50, 26, [62, 70, 6, 52, 12, 22, 30, 40, 18]]],
    inks: [[3, both('#050308', '#ffffff', '#ff2f6d', '#050308'), both('#ffffff', '#050308', '#c3142a', '#ffffff'), both('#050308', '#ffffff', '#ffffff', '#ff2f6d')]],
    from: 33,
    draw: (c, m, _, front) => {
      const { fr, foe } = m, k = out(after(fr, 3, 9)), gone = after(fr, 10, 14), x = 58, y = -MID;
      if (!front) {
        glow(c, ROSE, x + 30, y, 260 * k, 0.9 * (1 - gone * 0.6));
        if (gone < 1) for (let i = 0; i < 15; i++) { // it comes out of their back
          const a = (hash(i) - 0.5) * 0.9, l = (220 + 520 * hash(i + 5)) * k, w = (5 + 17 * hash(i + 9)) * (1 - gone), [ca, sa] = [Math.cos(a), Math.sin(a)];
          c.fillStyle = [ELEMENT.kj[0], '#ffffff', ELEMENT.kj[1], '#12060a'][i % 4];
          poly(c, [x, y], [x + ca * l * 0.4 - sa * w, y + sa * l * 0.4 + ca * w], [x + ca * l, y + sa * l], [x + ca * l * 0.4 + sa * w, y + sa * l * 0.4 - ca * w]);
        }
        cracks(c, m, 16, 170, after(fr, 3, 5), ELEMENT.kj[1]);
        return;
      }
      for (const i of [0, 1, 2]) { const q = after(fr, 3 + i * 3, 16); if (q > 0 && q < 1) { c.globalAlpha = 1 - q; wave(c, x + 34 + i * 46 + 90 * out(q), y, 92 * out(q) + 8, 9 * (1 - q) + 1, i % 2 ? ELEMENT.kj[1] : '#ffffff', 0.3, Math.PI / 2); c.globalAlpha = 1; } }
      if (fr >= 3 && fr < 15) flare(c, x - 6, y, 11 * (1 - after(fr, 3, 12)), 420 * (1 - after(fr, 3, 12)));
      if (fr >= 4) gush(c, foe.x - 34, -foe.y - 60, -2.1, 40, after(fr, 4, 24), 1);
      for (let i = 0; i < 5; i++) { const q = after(fr, 26 + i * 4, 9); if (q > 0 && q < 1) { c.fillStyle = '#a80e1c'; c.beginPath(); c.ellipse(foe.x - 34 + i, -foe.y - 38 + q * q * 60, 1.5, 3.2, 0, 0, TAU); c.fill(); } } // it is quiet enough to hear it drip
    },
    // Straight into his face: the head on the stage becomes the one that fills the picture.
    enter: (c, w, h, k, m, v) => {
      const k0 = Math.min(w / 800, h / 390), [hx, hy] = joints(m.me, m.who, 1)[0], [x0, y0] = v.at(hx, -hy), r0 = ROSTER[m.who.char].body.headR * v.px, r1 = 197 * k0;
      const q = clamp(k * 1.15), r = r0 * (r1 / r0) ** (q * q), to = (Math.log(r / r0) / Math.log(r1 / r0)) ** 0.6, [x, y] = [lerp(x0, (w - 800 * k0) / 2 + 417 * k0, to), lerp(y0, (h - 390 * k0) / 2 + 176 * k0, to)];
      c.fillStyle = '#ffffff'; c.globalAlpha = clamp(k * 2.6); c.fillRect(0, 0, w, h);
      if (k < 0.92) { c.globalAlpha = clamp(k * 5) * clamp((0.92 - k) * 5); rays(c, x, y, k < 0.4 ? '#050308' : ELEMENT.kj[1], calm ? 0 : Math.floor(k * 4), Math.hypot(w, h) * (0.6 + k * 0.7)); }
      c.globalAlpha = clamp(k * 6);
      c.save(); c.beginPath(); c.arc(x, y, r * (q >= 1 ? 40 : 1.02), 0, TAU); c.clip();
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
      if (q < 1) { c.strokeStyle = '#c04a3c'; c.lineWidth = r * 0.075; c.beginPath(); c.arc(x, y, r * 0.965, 0, TAU); c.stroke(); } // the picture stops a little below the top of it
      const s = r / r1, [px, py] = [(w - 800 * k0) / 2, (h - 390 * k0) / 2]; c.translate(x, y); c.scale(s, s); c.translate(-417 * k0, -176 * k0); c.drawImage(v.next, px, py, 800 * k0, 390 * k0, 0, 0, 800 * k0, 390 * k0); c.restore();
      c.globalAlpha = 1;
      bars(c, w, h, ease(k));
    },
  },

  // By the collar, forehead first. Then up at the end of one arm, while the fire climbs it.
  ace: {
    me: () => [[1, 0, 0, REACH], [4, 0, 0, [-32, 66, 30, 90, 16, -50, 20, 44, 50]], [7, 10, 0, [44, 58, 30, 84, 10, -66, 14, 62, 66]], [14, 10, 0, [40, 56, 34, 84, 10, -66, 14, 62, 66]], [25, 4, 0, [-10, -66, 50, 160, 6, -34, 24, 40, 40]], [48, 4, 0, [-14, -70, 46, 162, 6, -34, 24, 40, 40]]],
    foe: (gap, lift) => [[1, gap, lift, HELD], [4, 48, 2, [6, -40, 40, 60, 50, -20, 30, 30, 44]], [7, 58, 3, [-44, -84, 30, 74, 40, -8, 30, 36, 50]], [14, 63, 5, [-40, -80, 30, 74, 40, -8, 30, 36, 50]], [25, 27, 34, HANG], [48, 27, 38, HANG]],
    inks: [[7, both('#fff3b0', '#1c0308', '#ff4a1c', '#ffa21f'), both('#1c0308', '#ff8a1e', '#fff3b0', '#c81e0a'), both('#ffffff', '#1c0308', '#c81e0a', '#fff3b0')]],
    from: 30,
    draw: (c, m, time, front) => {
      const { fr, foe, me, who } = m, hit = after(fr, 7, 20), up = after(fr, 18, 10);
      if (!front) {
        glow(c, FIRE, 30, -60, 150 + 190 * out(hit), 0.9);
        if (hit > 0) boom(c, FIREBALL, 44, -66, 170, 0.12 + hit * 0.85, 0.4);
        for (let i = 0; i < 15; i++) lick(c, -120 + i * 21, 3 - m.floor, (9 + 11 * hash(i)) * clamp(hit * 3) * (1 + up * 0.8), -Math.PI / 2 + (hash(i + 3) - 0.5) * 0.3, time + i * 5, 3.1);
        if (up > 0) for (let i = 0; i < 9; i++) lick(c, foe.x + (hash(i) - 0.5) * 46, -foe.y + 6 - i * 10, (13 + 9 * hash(i + 3)) * up, -Math.PI / 2 + (hash(i + 5) - 0.5) * 0.7, time + i * 9, 3);
        return;
      }
      if (hit > 0 && hit < 1) { wave(c, 40, -66, 150 * out(hit), 10 * (1 - hit), '#fff3b0'); for (let i = 0; i < 12; i++) { const a = hash(i) * TAU, d = 170 * out(hit) * (0.4 + hash(i + 4)); c.fillStyle = ELEMENT.ace[1 + (i & 1)]; c.globalAlpha = 1 - hit; c.fillRect(40 + Math.cos(a) * d, -66 + Math.sin(a) * d + 40 * hit * hit, 4, 4); } c.globalAlpha = 1; }
      if (hit > 0) gush(c, 66, -78, -0.8, 54, after(fr, 7, 22), 2);
      if (up > 0) { // up his arm, and on from there
        const [, neck, , , , elbow, hand] = joints(me, who, 1);
        for (let i = 0; i < 7; i++) { const q = i / 6; if (up * 1.6 < q) break; const [p, r] = q < 0.5 ? [neck, elbow] : [elbow, hand], j = (q % 0.5) * 2; lick(c, lerp(p[0], r[0], j), lerp(p[1], r[1], j) + 3, 7 + 4 * hash(i), -Math.PI / 2, time + i * 7, 2.8); }
        for (let i = 0; i < 5 * clamp(up * 2 - 0.8); i++) lick(c, foe.x + (i % 2 ? 9 : -9) + (hash(i) - 0.5) * 8, -foe.y - 2 - i * 12, 7 + 5 * hash(i + 3), -Math.PI / 2 + (hash(i + 5) - 0.5) * 0.5, time + i * 9, 3);
      }
    },
    // It takes the whole stage. Then there is nothing left to burn, and only one spark comes back down.
    enter: (c, w, h, k, _, v) => {
      const s = w / 800, H = h / s, rise = out(k / 0.44), t = calm ? 1 : 1 + k * 0.5, top = H * (1.05 - 1.35 * rise), die = clamp((k - 0.46) / 0.4), low = H * (1.3 - 1.75 * die ** 1.3);
      if (die < 1) {
        c.save(); c.scale(s, s);
        c.fillStyle = '#ffd873'; c.fillRect(0, top + 196, 800, H * 2.6);
        for (const [i, d] of [0, 0.26, 0.55, 0.85].entries()) { // one row in front of the other, and each goes on below, so none of them ends in a line
          const y = top + 200 + d * H, tall = 270 + i * 40;
          c.save(); c.translate(0, 2 * y - 1); c.scale(1, -1); pyre(c, y, tall, t, 1, i * 3); c.restore();
          pyre(c, y, tall, t, 1, i * 3);
        }
        const near = c.createLinearGradient(0, top + 20, 0, top + 230); near.addColorStop(0, 'rgba(255,150,40,0)'); near.addColorStop(1, 'rgba(255,150,40,0.76)'); c.fillStyle = near; c.fillRect(0, top + 40, 800, H * 2.6); // so close that you see the glow more than the flames
        if (die > 0) for (const [i, up] of [46, 20, 0].entries()) { // and burns out the same way it came
          const n = calm ? 0 : Math.floor(k * 5);
          for (let x = -((n * 83 + i * 60) % 400) - 40; x < 800; x += 400) c.drawImage(ASHES[(n + i) % 4][i](), x, low - 300 - up, 401, 300);
          c.fillStyle = ['#ff5a1c', '#5a0d04', '#000000'][i]; c.fillRect(0, low - up - 1, 800, H * 2);
        }
        c.restore();
      } else { c.fillStyle = '#000000'; c.fillRect(0, 0, w, h); }
      if (k > 0.72) { c.globalAlpha = clamp((k - 0.72) / 0.2) * clamp((k - 0.8) / 0.1); c.drawImage(v.next, 0, 0); c.globalAlpha = 1; }
      if (k > 0.6) { const q = clamp((k - 0.6) / 0.4), y = lerp(h * 0.4, (h - 390 * Math.min(s, h / 390)) / 2, ease(q)); glow(c, FIRE, w / 2, y, h * 0.34 * (1 - q * 0.75), 0.9 * (1 - q * 0.5)); }
    },
  },

  // They fall toward him, he lets them hang over his head for a moment, and then they weigh what a mountain weighs.
  brick: {
    me: () => [[1, 0, 0, [-10, 64, 40, 98, 20, -40, 36, 44, 48]], [10, 0, 0, [-22, 142, 22, 156, 18, -34, 24, 38, 34]], [18, 0, 0, [-34, 166, 12, 182, 6, -34, 28, 38, 42]], [21, 10, 0, [66, 42, 0, 58, 0, -62, 66, 62, 114]], [54, 10, 0, [62, 40, 2, 56, 2, -60, 64, 60, 112]]],
    foe: (gap, lift) => [[1, gap, lift, HELD], [10, 20, 84, [-8, -78, 14, 82, 16, -14, 26, 10, 38], -40], [18, 6, 96, [-8, -84, 14, 88, 16, -14, 26, 10, 38], -80], [21, 62, -4, FLAT], [25, 62, 2, FLAT], [28, 62, -4, FLAT]],
    inks: [[21, both('#f3e2ff', '#12061f', '#6a2bd9', '#b46bff'), both('#12061f', '#f3e2ff', '#c98f5c', '#12061f'), both('#ffffff', '#12061f', '#b46bff', '#f3e2ff'), both('#12061f', '#ffffff', '#ffffff', '#6a2bd9')]],
    cam: ({ fr }) => (fr < 21 ? [22, 84, 2.35] : [48, 46, 2.75]),
    from: 35,
    draw: (c, m, time, front) => {
      const { fr, foe, ground } = m, pull = 1 - after(fr, 16, 5), hit = after(fr, 21, 28);
      if (!hit) {
        if (!front) { glow(c, VIOLET, 0, -96, 150, 0.9); for (let i = 0; i < 4; i++) { const t = (fr * 0.06 + i / 4) % 1; c.globalAlpha = pull * Math.sin(t * Math.PI); wave(c, foe.x, -foe.y - 40, 150 * (1 - t) + 14, 2 + 5 * t, GRAVITY[i % 3], 0.55); } c.globalAlpha = 1; }
        for (let i = 0; i < 9; i++) { const a = i * 1.4 + time * 0.08, deep = Math.sin(a); if (deep > 0 === front) boulder(c, i, foe.x + Math.cos(a) * (62 + 8 * (i % 4)), -foe.y - 40 + deep * 20, 5 + (i % 4) * 3, a * 2); }
        return;
      }
      if (!front) {
        glow(c, VIOLET, 62, -10, 330 * (1 - hit * 0.5), 0.9);
        for (const s of [-1, 1]) boom(c, CRUSH, 62 + s * 92 * out(hit * 2), -26, 120, 0.12 + hit * 0.8, s);
        boom(c, CRUSH, 62, -40, 190, 0.05 + hit * 0.85, 0.6);
        cracks(c, m, 62, 300, hit * 5, GRAVITY[1], 3);
        if (ground) for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, n = i >> 1, up = out((fr - 21 - n) / 4), r = 21 - n * 1.6 + 5 * hash(i); boulder(c, i, 62 + side * (62 + n * 27), 14 - m.floor - up * (26 - n * 2), r, side * (0.3 + n * 0.5)); } // the edge of the hole
        return;
      }
      for (let i = 0; i < 22; i++) { const t = fr - 21, x = 62 + (hash(i) - 0.5) * 40 * t * 0.7, y = -t * (4 + hash(i + 3) * 10) + t * t * 0.24; if (y < 6) boulder(c, i, x, y, 3 + hash(i + 6) ** 2 * 11, t * 0.12 + i); }
      for (const q of [after(fr, 21, 14), after(fr, 24, 18)]) if (q < 1) { c.globalAlpha = 1 - q; wave(c, 62, -4, 250 * out(q), 9 * (1 - q) + 1, '#f3e2ff', 0.16); c.globalAlpha = 1; }
    },
    // The stage goes the way they did: all of it falls into one open hand.
    enter: (c, w, h, k, m, v) => {
      const s = (1 - clamp(k * 1.08)) ** 1.7, S = snapshot(c, w, h), k0 = Math.min(w / 800, h / 390), hand: Pt = [(w - 800 * k0) / 2 + 405 * k0, (h - 390 * k0) / 2 + 150 * k0], from = v.at(m.foe.x, 20), far = Math.hypot(w, h);
      c.drawImage(v.next, 0, 0);
      const [x, y] = [lerp(from[0], hand[0], ease(k * 1.2)), lerp(from[1], hand[1], ease(k * 1.2))];
      if (s > 0.004) {
        for (let i = 0; i < 9; i++) { // the middle turns fastest
          c.save();
          c.beginPath(); c.arc(x, y, far * s * (1 - i / 9) ** 1.3, 0, TAU); c.clip();
          c.translate(x, y); c.rotate(-(k ** 1.6) * (0.7 + i * 0.42) * 2.2); c.scale(s, s); c.translate(-from[0], -from[1]);
          c.drawImage(S, 0, 0);
          c.restore();
        }
        glow(c, VIOLET, x, y, h * 0.16 + far * 0.3 * s, 0.7 * clamp(k * 3)); // darkest where it is going
        const pit = c.createRadialGradient(x, y, 0, x, y, far * 0.22 * s + 1); pit.addColorStop(0, `rgba(6,2,12,${clamp(k * 2.4)})`); pit.addColorStop(0.55, `rgba(6,2,12,${0.8 * clamp(k * 2.4)})`); pit.addColorStop(1, 'rgba(6,2,12,0)'); c.fillStyle = pit; c.beginPath(); c.arc(x, y, far * 0.22 * s + 1, 0, TAU); c.fill();
        for (let i = 0; i < 26; i++) { const q = (k * 2.4 + hash(i)) % 1, a = hash(i + 7) * TAU - q * 2.4, d = far * 0.62 * (1 - q) ** 1.4; boulder(c, i, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, (6 + 26 * hash(i + 3) ** 2) * (h / 720) * (1 - q * 0.8), a * 3); }
      }
      const f = 1 - Math.abs(k - 0.9) / 0.1;
      if (f > 0) { glow(c, VIOLET, x, y, h * 0.7 * f, 1); glow(c, WHITE, x, y, h * 0.24 * f, 1); }
    },
  },

  // He walks through them. Nothing happens. He puts his hand down, and then it does.
  zip: {
    me: (gap) => [[1, 0, 0, [27, -72, 22, 36, 104, -44, 46, 42, 64]], [4, -4, 0, [54, -80, 30, -40, 60, -50, 90, 60, 112]], [6, gap + 76, 0, [46, -128, 0, 88, 0, -70, 8, 60, 58]], [15, gap + 84, 0, [44, -124, 4, 86, 0, -68, 8, 58, 58]], [27, gap + 86, 0, [2, -12, 14, 10, 22, -10, 8, 12, 10]], [52, gap + 86, 0, [0, -10, 14, 8, 20, -9, 8, 11, 10]]],
    foe: (gap, lift) => [[1, gap, lift, [-4, -22, 26, 30, 34, -16, 14, 20, 20]], [28, gap, lift, [-6, -22, 26, 30, 34, -16, 14, 20, 20]], [30, gap - 4, lift + 10, THROWN], [52, gap - 6, lift + 22, [-40, -118, 14, 130, 16, 2, 34, 48, 54]]],
    inks: [[29, both('#ffffff', '#02030a', '#35d6b4', '#e6fff7'), both('#02030a', '#e6fff7', '#35d6b4', '#02030a'), both('#35d6b4', '#02030a', '#02030a', '#ffffff')]],
    cam: ({ me, foe }) => [(me.x + foe.x) / 2 + 6, 46, 2.6],
    from: 41,
    draw: (c, { fr, foe, me }, time, front) => {
      const x = foe.x, y = -foe.y - MID, open = after(fr, 29, 20);
      if (!front) {
        veil(c, '#02030a', 0.78 * after(fr, 6, 9) * (1 - 0.35 * open));
        if (open > 0) glow(c, CYAN, x, y, 260 * (1 - open * 0.5), 0.9);
        return;
      }
      const go = 1 - after(fr, 6, 12);
      if (fr >= 4 && go > 0) for (const [col, w] of [['#3a2a7a', 26], [ELEMENT.zip[1], 15], ['#ffffff', 7]] as const) { c.fillStyle = col; poly(c, [-90, -46], [x, -46 - w * go], [me.x + 60, -46], [x, -46 + w * go]); }
      for (let i = 0; i < 9; i++) { // thin as a hair, one after another
        const t = after(fr, 9 + i * 2, 4), a = [-0.5, 0.42, 1.2, -1.1, 0.06, -0.26, 0.9, -0.8, 1.4][i], ox = (hash(i + 2) - 0.5) * 22, oy = (i - 4) * 9;
        if (t > 0 && !open) cut(c, x + ox, y + oy, a, 0.9 + 1.6 * (1 - t), 1, [ELEMENT.zip[1], '#ffffff'], 34 * out(t));
        if (open > 0 && open < 1 && i < 6) cut(c, x + ox * 2.4, y + oy * 1.5, a, 10 * (1 - open) ** 1.4, 1, [ELEMENT.zip[1], '#ffffff'], 60 + 300 * hash(i + 3) * out(open * 2.2));
      }
      if (fr >= 24 && fr < 32) twinkle(c, me.x + 14, -34, 34 * Math.sin(after(fr, 24, 8) * Math.PI), time * 0.05, '#ffffff'); // done
      if (open > 0) { gush(c, x, y, -2.6, 72, open, 0); gush(c, x, y, -0.5, 80, open, 3); }
    },
    // You are the one who was cut: the eyes close, open once more, and close. When they open it is midnight.
    enter: (c, w, h, k, _, v) => {
      const keys = [[0, 0], [0.16, 0.8], [0.27, 0.42], [0.42, 1], [0.64, 1], [1, 0]], i = keys.findIndex(([t]) => t > k), [a, b] = i < 0 ? [keys[5], keys[5]] : [keys[i - 1], keys[i]], shut = lerp(a[1], b[1], i < 0 ? 0 : ease((k - a[0]) / (b[0] - a[0])));
      if (k > 0.42) c.drawImage(v.next, 0, 0);
      for (const [grow, alpha] of [[0.07, 0.35], [0.035, 0.55], [0, 1]] as const) {
        const y = (h / 2) * (1 - 1.1 * shut - grow * Math.min(1, shut * 4)), bow = h * 0.3 * (1 - shut);
        if (shut <= 0) break;
        c.globalAlpha = alpha; c.fillStyle = '#000004';
        for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-10, h / 2 + s * h); c.lineTo(-10, h / 2 + s * Math.max(0, y - bow)); c.quadraticCurveTo(w / 2, h / 2 + s * Math.max(0, y + bow), w + 10, h / 2 + s * Math.max(0, y - bow)); c.lineTo(w + 10, h / 2 + s * h); c.fill(); }
      }
      c.globalAlpha = 1;
      const lit = Math.min(clamp((k - 0.42) / 0.06), clamp((0.7 - k) / 0.06)), r = h * 0.075; // someone else's are open
      if (lit > 0) for (const s of [-1, 1]) { const x = w / 2 + s * r * 1.5, y = h / 2; c.globalAlpha = lit; glow(c, CYAN, x, y, r * 2.6, 0.9); c.fillStyle = ELEMENT.zip[2]; poly(c, [x - s * r, y + r * 0.34], [x + s * r, y - r * 0.42], [x + s * r * 0.8, y + r * 0.1], [x - s * r * 0.2, y + r * 0.42]); }
      c.globalAlpha = 1;
    },
  },

  // On the end of the lash and up into the air. He points at the sky, and it comes.
  volt: {
    me: () => [[1, 0, 0, [40, -96, 20, 92, 0, -66, 6, 58, 62]], [9, 0, 0, [36, -92, 24, 96, 0, -62, 6, 56, 60]], [16, 0, 0, [-14, -44, 40, 172, 4, -18, 10, 22, 20]], [26, 0, 0, [-16, -46, 40, 176, 4, -18, 10, 22, 20]], [29, 2, 0, [24, -70, 40, 62, 0, -40, 14, 42, 48]], [52, 2, 0, [22, -68, 40, 60, 2, -38, 14, 40, 46]]],
    foe: (gap, lift) => { const g = Math.max(gap, 84); return [[1, gap, lift, HELD], [4, g, 10, [-22, -110, 10, 120, 10, -30, 10, 40, 10]], [9, g, 14, [-14, -96, 20, 104, 20, -24, 20, 30, 24]], [16, g, 58, [-24, -116, 10, 126, 10, -30, 10, 40, 10]], [27, g, 64, [-20, -108, 14, 118, 14, -26, 14, 36, 14]], [30, g, 40, [-40, -130, 10, 140, 10, -40, 20, 50, 20]], [52, g, 44, THROWN]]; },
    inks: [[1, both('#ffffff', '#04092a', '#2f7bff', '#6df0ff')], [28, both('#ffffff', '#04092a', '#2f7bff', '#ffffff'), both('#04092a', '#ffffff', '#6df0ff', '#2f7bff'), both('#04092a', '#d9fbff', '#ffffff', '#04092a')]],
    cam: ({ foe }) => [foe.x / 2, 70, Math.min(2.5, 1280 / (foe.x + 290))],
    from: 34,
    draw: (c, { fr, foe, me, who }, time, front) => {
      const n = calm ? 1 : Math.floor(time / 5), x = foe.x, y = -foe.y - MID, hand = joints(me, who, 1)[6], hit = after(fr, 28, 24);
      if (!front) { glow(c, CYAN, x, y, 170 + 240 * out(hit), 1); veil(c, '#04092a', 0.35 * after(fr, 10, 8) * (1 - hit)); return; }
      if (fr < 28) {
        for (let i = 0; i < 3; i++) fork(c, hand[0], hand[1], x + (hash(n + i) - 0.5) * 20, y + (hash(n + i + 4) - 0.5) * 44, 8 - i * 2, n * 3 + i);
        for (let i = 0; i < 5; i++) { const a = hash(n * 2 + i) * TAU, d = 34 + 60 * hash(n + i + 8); fork(c, x, y, x + Math.cos(a) * d, y + Math.sin(a) * d, 4, n + i); }
        if (fr > 14) for (let i = 0; i < 3; i++) if (hash(n + i * 5) > 0.5) fork(c, hand[0], hand[1], hand[0] + (hash(n + i) - 0.5) * 160, hand[1] - 380, 5, n + i); // it answers
        glow(c, WHITE, hand[0], hand[1], 40, 0.9);
        return;
      }
      for (let i = 0; i < 4; i++) fork(c, x + (hash(n + i) - 0.5) * (i ? 260 : 60), -900, x + (hash(n + i + 5) - 0.5) * 26, y + 30, (i ? 13 : 46) * (1 - hit * 0.7), n + i * 3);
      boom(c, DISCHARGE, x, y, 170, 0.1 + hit * 0.85, 1.2);
      for (let i = 0; i < 6; i++) { const a = Math.PI * hash(n + i), d = 220 * out(hit * 2); fork(c, x, -8, x + Math.cos(a) * d, -Math.sin(a) * 40, 6 * (1 - hit), n * 5 + i); }
    },
    // Back up along the bolt, faster than the eye, to where it came from.
    enter: (c, w, h, k, m, v) => {
      const S = snapshot(c, w, h), q = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2, far = h * 5, down = q * far, [x] = v.at(m.foe.x, 0), n = calm ? 1 : Math.floor(k * 4), fast = Math.sin(k * Math.PI);
      c.fillStyle = '#050a22'; c.fillRect(0, 0, w, h);
      const tall = h * 1.5;
      for (let y = down - h * 0.4; y > -far; y -= tall) if (y > -tall && y < h * 2) for (const s of [0, 1, 2]) c.drawImage(STORM(), 0, 0, 640, 240, (s % 2) * w * 0.5 - w * 0.1, y - tall * (s > 1 ? 0.5 : 1) + h * 0.4, w * (s > 1 ? 1.2 : 0.7), tall * 1.15);
      if (down < h) {
        c.drawImage(S, 0, down);
        const mist = c.createLinearGradient(0, down, 0, down + h * 0.5); mist.addColorStop(0, '#0a1640'); mist.addColorStop(1, 'rgba(10,22,64,0)'); // it is lost in the rain
        c.fillStyle = mist; c.globalAlpha = clamp(k * 6); c.fillRect(0, down - 1, w, h * 0.5); c.globalAlpha = 1;
      }
      const py = (h - 390 * Math.min(w / 800, h / 390)) / 2;
      if (down > far - h) c.drawImage(v.next, 0, py, w, h - py * 2, 0, down - far + py, w, h - py * 2);
      c.fillStyle = '#d9fbff'; // everything it passes
      for (let i = 0; i < 46; i++) { const l = h * (0.2 + hash(i)) * fast; c.globalAlpha = (0.05 + 0.2 * hash(i + 3)) * fast; c.fillRect(w * hash(i + 5), ((down * (1.2 + hash(i + 9)) + hash(i + 7) * h * 3) % (h + l)) - l, 1 + (w / 500) * hash(i + 8) ** 2 * 3, l); }
      c.globalAlpha = 1;
      for (let i = 0; i < 2; i++) fork(c, lerp(x, w / 2, q) + (hash(n + i) - 0.5) * w * 0.05, -h * 0.1, lerp(x, w / 2, q) + (hash(n + i + 5) - 0.5) * w * 0.05, h * 1.1, (w / 34) * (1 - k ** 4) * (i ? 0.4 : 1), n + i * 3);
      glow(c, CYAN, lerp(x, w / 2, q), h / 2, h * 0.8, 0.5 * (1 - k));
      bars(c, w, h, ease(k * 1.6 - 0.6));
    },
  },

  // The star comes down on them. He takes a good hold, looks up, and bends his knees.
  comet: {
    me: (_, g) => [[1, 0, 0, [52, -96, 30, 10, 60, -60, 30, 60, 100]], [3, 8, g * 0.4, [46, 62, 30, 84, 10, -62, 20, 58, 50]], [11, 10, g, [30, 66, 30, 90, 10, -54, 30, 52, 50]], [20, 6, g, [38, 52, 40, 84, 16, -54, 108, 64, 118]], [25, 6, g, [42, 50, 40, 82, 16, -56, 114, 66, 124]], [52, 200, 2600, [-8, 70, 30, 172, 4, -12, 12, 14, 44]]],
    foe: (gap, lift) => [[1, gap, lift, HELD], [3, 50, Math.min(0, lift) * 0.4 + 4, BENT], [11, 52, Math.min(0, lift) + 4, BENT], [20, 46, Math.min(0, lift), HELD], [25, 46, Math.min(0, lift) - 2, HELD], [52, 232, 2580, [-20, -110, 20, 120, 20, -20, 30, 30, 40]]],
    inks: [[3, both('#ffffff', '#160530', '#ff3fa4', '#ffd35c'), both('#160530', '#ffffff', '#ffd35c', '#ff3fa4'), both('#ffd35c', '#160530', '#ff3fa4', '#ffffff')]],
    cam: ({ fr, me, floor }) => [28, floor + 48 + (fr < 25 ? 0 : (me.y - floor) * 0.2), fr < 25 ? 2.7 + fr * 0.012 : 1.35],
    from: 34,
    draw: (c, m, time, front) => {
      const { fr, me, floor } = m, hit = after(fr, 3, 22), go = after(fr, 25, 16), y0 = -floor - 46;
      if (!front) {
        glow(c, PINK, 30, y0, 120 + 200 * out(hit), 0.9);
        if (hit > 0) boom(c, STARBURST, 34, y0, 150, 0.1 + hit * 0.88, 0.7);
        for (let i = 0; i < 12; i++) { const q = (fr * 0.05 + hash(i)) % 1; if (fr > 11 && fr < 27) { c.globalAlpha = Math.sin(q * Math.PI); c.fillStyle = i % 3 ? ELEMENT.comet[1] : '#ffffff'; c.fillRect(-80 + 210 * hash(i + 4), -floor - 170 * q, 2.5, 14); } } // everything loose starts to go up
        c.globalAlpha = 1;
        if (go > 0) { // and there they went
          const x = me.x + 14, y = -me.y - 20, w = 30;
          for (const [col, m] of [[ELEMENT.comet[0], 1], [ELEMENT.comet[1], 0.62], ['#ffffff', 0.3]] as const) { c.fillStyle = col; poly(c, [20 - w * m * 1.6 * (1 - go), 6 - floor], [x - w * m, y], [x + w * m, y], [20 + w * m * 1.6 * (1 - go), 6 - floor]); }
          if (go < 1) { c.globalAlpha = 1 - go; wave(c, 24, -floor, 300 * out(go), 12 * (1 - go), '#ffffff', 0.18); c.globalAlpha = 1; for (const s of [-1, 0, 1]) boom(c, STARBURST, 24 + s * 130 * out(go), -floor - 14, s ? 80 : 120, 0.1 + go * 0.85, s); }
          cracks(c, m, 24, 190, go * 3, ELEMENT.comet[1], 9);
        }
        return;
      }
      if (hit > 0 && hit < 1) { const s = 210 * out(hit * 2) * (1 - hit); twinkle(c, 40, y0, s, 0.2 + hit, '#ffffff'); twinkle(c, 40, y0, s * 0.6, -hit, ELEMENT.comet[1]); for (let i = 0; i < 12; i++) { const a = i * 0.53, d = 190 * out(hit) * (0.5 + hash(i)); twinkle(c, 40 + Math.cos(a) * d, y0 + Math.sin(a) * d * 0.8, 20 * (1 - hit), time * 0.1 + i, ELEMENT.comet[i % 3]); } }
      if (fr > 15 && fr < 26) twinkle(c, 30, y0 - 22, 22 * Math.sin(after(fr, 15, 11) * Math.PI), 0, '#ffffff'); // he has an idea
    },
    // Off the ground so fast that the stage is a marble, and then a light among the others.
    enter: (c, w, h, k, _, v) => {
      const S = snapshot(c, w, h), far = Math.hypot(w, h), r = far * 0.56 * (1 - clamp(k / 0.62)) ** 2.4, [x, y] = [w / 2, h * (0.5 + 0.34 * ease(k * 1.7))];
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a0420'); g.addColorStop(1, '#3a1058');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      glow(c, PINK, x, y, h * 0.9, 0.7 * (1 - k));
      for (let i = 0; i < 90; i++) { // the sky rushes past, toward where they came from
        const a = hash(i) * TAU, q = (hash(i + 9) + k * (1.6 + hash(i + 4))) % 1, d = far * 0.75 * (1 - q) ** 1.6 + r, l = far * 0.42 * (1 - q) * Math.sin(clamp(k * 1.3) * Math.PI) + 3, wide = (h / 130) * (0.4 + hash(i + 2)) * (1 - q), [ca, sa] = [Math.cos(a), Math.sin(a)];
        c.fillStyle = i % 4 ? '#ffffff' : ELEMENT.comet[i % 8 ? 1 : 0]; c.globalAlpha = 0.35 + 0.65 * hash(i + 6);
        poly(c, [x + ca * d, y + sa * d], [x + ca * (d + l) - sa * wide, y + sa * (d + l) + ca * wide], [x + ca * (d + l) + sa * wide, y + sa * (d + l) - ca * wide]);
      }
      c.globalAlpha = 1;
      if (r > 2) {
        c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
        const s = Math.max(2 * r / w, 2 * r / h) * 1.02; c.drawImage(S, x - (w * s) / 2, y - (h * s) / 2, w * s, h * s);
        const d = c.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.3, x, y, r); d.addColorStop(0, 'rgba(10,4,32,0)'); d.addColorStop(1, `rgba(10,4,32,${0.8 * clamp(k * 5)})`); c.fillStyle = d; c.fillRect(x - r, y - r, r * 2, r * 2);
        c.restore();
        c.strokeStyle = ELEMENT.comet[1]; c.lineWidth = (h / 160) * (r / far + 0.3); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
      } else twinkle(c, x, y, h * 0.34 * clamp((0.86 - k) * 5), k * 3, '#ffffff');
      const q = clamp((k - 0.62) / 0.38), white = clamp((k - 0.5) / 0.12);
      if (white > 0 && q <= 0) { c.globalAlpha = white ** 2; c.fillStyle = '#1b0a3e'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
      if (q > 0) { const s = 1 + 1.3 * (1 - q) ** 2.2; c.save(); c.translate(w / 2, h * 0.46); c.scale(s, s); c.translate(-w / 2, -h * 0.46); c.drawImage(v.next, 0, 0); c.restore(); c.globalAlpha = (1 - q) ** 2.4; c.fillStyle = '#1b0a3e'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    },
  },

  // On the strings: he tries them out. An arm, a leg, a bow.
  twine: {
    me: () => [[1, 0, 0, [26, 80, 6, 100, 0, -50, 8, 46, 46]], [5, 0, 0, [24, 78, 8, 98, 2, -48, 8, 44, 46]], [12, 0, 0, [-14, 120, 40, 150, 30, -16, 10, 20, 16]], [18, 0, 0, [-10, 96, 70, 164, 10, -16, 10, 20, 16]], [24, 0, 0, [-6, 160, 10, 92, 60, -16, 10, 20, 16]], [31, 0, 0, [-16, 150, 24, 172, 8, -16, 10, 20, 16]], [36, 0, 0, [-6, -92, 10, 94, 6, -12, 6, 14, 10]], [56, 0, 0, [-6, -92, 10, 94, 6, -12, 6, 14, 10]]],
    foe: (gap, lift) => { const g = Math.max(gap, 92); return [[1, gap, lift, HELD], [5, g, 8, [-26, -108, 10, 110, 10, -20, 20, 30, 30]], [12, g, 40, [8, -104, 84, 104, -84, -20, 50, 34, 60]], [18, g, 34, [-8, -152, -10, 96, -84, -26, 40, 70, 76]], [24, g, 38, [10, -96, 88, 156, 12, -64, 66, 14, 24]], [31, g, 34, [-4, -150, -14, 150, 14, -24, 40, 30, 40]], [36, g, 26, [70, -60, 50, 96, -70, -10, 14, 12, 20]], [56, g, 26, [72, -60, 50, 96, -70, -10, 14, 12, 20]]]; },
    inks: [[1, both('#f2fff8', '#04140c', '#0f8a54', '#5effa0'), both('#04140c', '#f2fff8', '#5effa0', '#04140c')]],
    cam: ({ foe }) => [foe.x / 2, 66, Math.min(2.5, 1280 / (foe.x + 290))],
    from: 37,
    draw: (c, { fr, foe, me, who, whom }, time, front) => {
      const x = foe.x, up = after(fr, 5, 8), f = joints(foe, whom, -1), m = joints(me, who, 1);
      if (!front) {
        veil(c, '#0a0410', 0.62 * up);
        if (up > 0) { // a spotlight finds them
          const g = c.createLinearGradient(0, -520, 0, 0); g.addColorStop(0, 'rgba(255,246,206,0.75)'); g.addColorStop(1, 'rgba(255,240,190,0.22)');
          c.fillStyle = g; c.globalAlpha = up; poly(c, [x - 14, -520], [x + 14, -520], [x + 92, 2], [x - 92, 2]);
          c.fillStyle = 'rgba(255,246,206,0.5)'; c.beginPath(); c.ellipse(x, 2, 92, 9, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
        }
        glow(c, GREEN, x, -foe.y - MID, 120, 0.6);
        return;
      }
      const hum = Math.sin(time * 1.3) * (1 - up) * 5;
      for (const [i, j] of [4, 6, 8, 10, 0].entries()) {
        const [px, py] = f[j];
        if (up < 1) { c.globalAlpha = 1 - up; const h = m[i % 2 ? 4 : 6]; thread(c, h[0], h[1], px, py, hum + (1 - after(fr, 1, 4)) * 20 * (i % 2 ? 1 : -1), 2); }
        c.globalAlpha = up; if (up > 0) thread(c, px, py, px + (i - 2) * 5, -760, 0, 1.4);
        c.globalAlpha = 1; twinkle(c, px, py, 9 + 6 * Math.sin(time * 0.5 + i), 0, ELEMENT.twine[1]);
      }
      for (const j of [4, 6]) for (let i = 0; i < 3; i++) { c.globalAlpha = up * 0.9; thread(c, m[j][0], m[j][1], m[j][0] + (i - 1) * 16, -760, 0, 0.9); }
      c.globalAlpha = 1;
      const pop = after(fr, 1, 14); if (pop < 1) for (let i = 0; i < 9; i++) { const a = i * 0.7; cut(c, x + Math.cos(a) * 70 * out(pop), -foe.y - MID + Math.sin(a) * 60 * out(pop), a, 3 * (1 - pop), 1, [ELEMENT.twine[1], '#ffffff'], 22); }
      if (fr >= 34 && fr < 44) twinkle(c, m[6][0], m[6][1], 40 * Math.sin(after(fr, 34, 10) * Math.PI), 0.3, '#ffffff'); // and that was the signal
    },
    // Curtain. When the lights are out, somebody is already sitting there.
    enter: (c, w, h, k, _, v) => {
      const shut = clamp(k / 0.5), q = shut < 0.8 ? ease(shut / 0.8) * 1.05 : 1.05 - 0.05 * ease((shut - 0.8) / 0.2), wide = w * 0.62;
      for (const s of [-1, 1]) {
        c.save(); c.translate(w / 2, 0); c.scale(s, 1);
        c.transform(1, 0, 0.16 * (1 - q) * (shut < 1 ? 1 : 0), 1, 0, 0);
        c.drawImage(DRAPE(), w / 2 - (w / 2) * q - w * 0.01, -h * 0.03, wide, h * 1.08);
        c.restore();
      }
      if (k < 0.62) for (let i = 0; i < 22; i++) { const t = clamp((k - 0.4) / 0.22); if (t <= 0) break; c.globalAlpha = (1 - t) * 0.5; c.fillStyle = '#c9a08a'; c.beginPath(); c.arc(w / 2 + (hash(i) - 0.5) * w * 0.9, h * (1 - 0.12 * t * hash(i + 4)), h * 0.05 * (0.4 + t) * hash(i + 7), 0, TAU); c.fill(); } // dust off the boards
      const dark = ease((k - 0.42) / 0.34);
      if (dark > 0) { // one lamp after another
        c.globalAlpha = 1;
        const g = c.createRadialGradient(w / 2, h * 0.5, 0, w / 2, h * 0.5, Math.hypot(w, h) * 0.56 * (1.05 - dark) + 1);
        g.addColorStop(0, `rgba(4,2,8,${dark ** 3})`); g.addColorStop(1, `rgba(4,2,8,${clamp(dark * 2.2)})`);
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      }
      c.globalAlpha = clamp((k - 0.62) / 0.26); if (k > 0.62) c.drawImage(v.next, 0, 0);
      c.globalAlpha = 1;
    },
  },

  // Nobody is caught by him alone. All of them have a hand on you before he uses his own.
  jun: {
    me: () => [[1, 0, 0, [56, 60, 10, 84, 0, -70, 10, 64, 40]], [4, 0, 0, [22, 66, 30, 92, 4, -60, 20, 54, 56]], [18, 0, 0, [18, 66, 32, 92, 6, -58, 20, 52, 56]], [23, -8, 0, [-12, 34, 118, 46, 116, -52, 52, 48, 66]], [26, 14, 0, [16, 84, 6, 95, 2, -80, 2, 66, 68]], [50, 16, 0, [18, 84, 6, 95, 2, -80, 2, 66, 68]]],
    foe: (gap, lift) => [[1, gap, lift, HELD], [4, 50, 4, [-20, -70, 40, 70, 80, -18, 36, 34, 56]], [23, 48, 5, [-12, -84, 20, 96, 30, -18, 30, 30, 46]], [26, 74, 6, BENT], [50, 92, 12, BENT]],
    inks: [[25, both('#fff6dc', '#0a0307', '#8e1020', '#ffb52e'), both('#0a0307', '#ffb52e', '#8e1020', '#0a0307'), both('#ffffff', '#0a0307', '#ffb52e', '#fff6dc'), both('#0a0307', '#fff6dc', '#8e1020', '#8e1020')]],
    from: 35,
    cam: ({ fr }) => [fr < 25 ? 38 : 48, 48, 2.8 + fr * 0.006],
    draw: (c, { fr, foe, who }, _, front) => {
      const b = ROSTER[who.char].body, hit = after(fr, 26, 22);
      if (!front) {
        veil(c, '#1a0409', 0.62 * after(fr, 4, 8) * (1 - hit * 0.8));
        glow(c, FIRE, 46, -40, 190, 0.5 * after(fr, 4, 8) * (1 - hit));
        if (hit > 0) { const r = out(hit * 2.4); c.globalAlpha = 1 - after(fr, 40, 12) * 0.5; c.drawImage(RAGGED(), 70 - 330 * r, -46 - 190 * r, 660 * r, 380 * r); c.save(); c.translate(120, -66); c.scale((c.getTransform().a < 0 ? -1 : 1), 1); glyph(c, '破', 0, 0, 190 * (1.3 - 0.3 * r), ELEMENT.jun[1], clamp(hit * 5)); c.restore(); c.globalAlpha = 1; }
        for (const [i, [x, s]] of [[96, -1], [-34, 1], [128, -1], [74, -1], [-66, 1], [160, -1]].entries()) { const q = after(fr, 4 + i * 2, 5); if (q > 0 && hit < 0.5) another(c, b, i % 2 ? STANCE.jun : REACH, x + (1 - out(q)) * s * -70, i % 3 ? 0 : -3, s, q * (1 - hit * 2)); }
        return;
      }
      for (const [i, [x, s]] of [[82, -1], [22, 1]].entries()) { const q = after(fr, 8 + i * 4, 5); if (q > 0 && hit < 0.35) another(c, b, REACH, x + (1 - out(q)) * s * -60, 5, s, q * (1 - hit * 3)); }
      for (const [i, x] of [96, -30, 60, 140].entries()) puff(c, x, -14, 34, after(fr, 4 + i * 3, 22), i);
      if (hit > 0) {
        for (const [i, m] of [1, 1.7].entries()) if (hit * m < 1) { c.globalAlpha = 1 - hit * m; wave(c, 82 + i * 60 * hit, -MID, 120 * out(hit * 2), 9 * (1 - hit), i ? ELEMENT.jun[1] : '#ffffff', 0.34, Math.PI / 2); } c.globalAlpha = 1;
        for (let i = 0; i < 4; i++) crescent(c, foe.x, -foe.y - MID, 58 + i * 15, -1.1, 1.1, 9 * (1 - hit), out(hit * 3), hit, [ELEMENT.jun[0], ELEMENT.jun[1]]);
        gush(c, foe.x + 10, -foe.y - MID, -0.2, 84, hit, 2);
        const q = after(fr, 26, 14); if (q < 1) flare(c, 62, -MID, 9 * (1 - q), 460 * (1 - q), '255,190,60');
      }
    },
    // Painted over: five strokes of a wide brush, and what they leave is the next picture.
    enter: (c, w, h, k, _, v) => {
      const N = 5, HAIRS = 30, tall = h / N, thick = (tall / HAIRS) * 1.5;
      const stroke = (i: number, ahead: number) => { // how the bristles stand
        const q = clamp((k * 1.32 - i * 0.13) / 0.72), way = i % 2 ? -1 : 1;
        if (q <= 0) return;
        for (let j = 0; j < HAIRS; j++) {
          const bundle = hash(i * 31 + (j >> 2)), l = w * (ease(q) * 1.5 - 0.34 * bundle - 0.1 * hash(i * 19 + j)) + ahead * (0.5 + 0.9 * hash(i * 17 + j)), y = i * tall + (j / HAIRS) * tall, tip = w * (0.05 + 0.13 * hash(i * 23 + j));
          if (l <= 0) continue;
          const at = (x: number) => (way > 0 ? x : w - x);
          c.moveTo(at(-2), y - thick * 0.3); c.lineTo(at(Math.max(0, l - tip)), y - thick * 0.3); c.lineTo(at(l), y + thick * 0.35); c.lineTo(at(Math.max(0, l - tip)), y + thick); c.lineTo(at(-2), y + thick); c.closePath();
        }
      };
      for (const [ahead, col] of [[w * 0.13, INK], [w * 0.085, ELEMENT.jun[0]], [w * 0.018, ELEMENT.jun[1]]] as const) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < N; i++) stroke(i, ahead); c.fill(); }
      c.save(); c.beginPath(); for (let i = 0; i < N; i++) stroke(i, 0); c.clip(); c.drawImage(v.next, 0, 0); c.restore();
      if (k > 0.96) c.drawImage(v.next, 0, 0);
    },
  },

  // The first blow stops them. Then he is everywhere for as long as a blink, and they feel nothing. Yet.
  shinji: {
    me: (gap) => { const x = Math.min(56, gap); return [[1, 0, 0, DRIVE], [9, 4, 0, DRIVE], [10, x + 62, 0, [36, 98, 0, -84, 70, -76, 4, 62, 66], 0, 180], [12, x + 60, 0, [36, 98, 0, -84, 70, -76, 4, 62, 66], 0, 180], [13, x - 14, 92, [-14, -96, 20, 60, 40, -30, 100, 20, 0]], [15, x - 14, 90, [-14, -96, 20, 60, 40, -30, 100, 20, 0]], [16, x - 58, 0, [-10, -70, 40, 160, 4, -30, 14, 44, 40]], [18, x - 56, 0, [-10, -70, 40, 160, 4, -30, 14, 44, 40]], [19, x + 48, 0, [44, -110, 20, 96, 0, -82, 2, 66, 68], 0, 180], [21, x + 48, 0, [44, -110, 20, 96, 0, -82, 2, 66, 68], 0, 180], [22, x - 74, 0, [4, -26, 20, 12, 28, -20, 16, 22, 24], 0, 180], [52, x - 76, 0, [2, -20, 18, 10, 26, -16, 14, 18, 20], 0, 180]]; },
    foe: (gap, lift) => { const x = Math.min(56, gap); return [[1, gap, lift, HELD], [3, x, 4, BENT], [26, x + 2, 6, BENT], [28, x + 6, 10, [-34, -70, 40, 96, 40, 4, 20, 40, 36]], [30, x, 13, [40, 24, 60, 52, 60, -34, 34, 16, 44]], [32, x + 5, 16, THROWN], [34, x - 1, 19, BENT], [36, x + 4, 22, [-40, -84, 30, 74, 40, -8, 30, 36, 50]], [52, x + 6, 32, THROWN]]; },
    inks: [[2, both('#ffffff', '#04070d', '#ffbf1f', '#ffffff'), both('#ffffff', '#04070d', '#1b8fb8', '#4fe3ff')], [27, both('#ffffff', '#04070d', '#04070d', '#4fe3ff'), both('#4fe3ff', '#04070d', '#04070d', '#ffffff'), both('#04070d', '#ffbf1f', '#ffffff', '#04070d'), both('#04070d', '#ffffff', '#ffbf1f', '#04070d')]],
    cam: ({ foe }) => [foe.x - 14, 62, 2.45],
    from: 38,
    draw: (c, { fr, foe, who, u }, time, front) => {
      const b = ROSTER[who.char].body, x = foe.x, y = -foe.y - MID, seed = calm ? 1 : Math.floor(time / 5), gone = after(fr, 24, 5), late = fr >= 27;
      const spots: [number, number, number, number][] = [[10, x + 60, 0, -1], [13, x - 14, 92, 1], [16, x - 57, 0, 1], [19, x + 48, 0, -1], [22, x - 74, 0, -1]];
      if (!front) {
        veil(c, '#03262f', 0.7 * after(fr, 3, 6) * (1 - 0.4 * gone));
        glow(c, SPARK, x, y, 150, 0.7);
        if (late) glow(c, WARM, x, y, 320 * out(after(fr, 27, 6)), 1);
        const poses = CATCHES.shinji.me(x, 0);
        spots.forEach(([at, sx, sy, way], i) => { const q = after(fr, at + 2, 12); if (fr > at + 1 && i < 4 && q < 1) silhouette(c, b, poses[2 + i * 2][3], sx, -sy, way, i % 2 ? ICE : BOLT, 0.85 * (1 - q)); }); // he is still in all of these places
        return;
      }
      if (fr > 1 && fr < 10) { const q = after(fr, 2, 9); if (fr > 1) flare(c, x - 8, y, 13 * (1 - q), 520 * (1 - q), '255,190,70'); for (let i = 0; i < 6; i++) surge(c, x, y, x + 60 + 190 * hash(seed + i), y + (hash(seed + i * 3) - 0.5) * 170, seed + i, 10 * (1 - q * 0.6)); }
      let from: Pt = [10, -40];
      for (const [at, sx, sy] of spots) { const q = after(fr, at, 7), to: Pt = [sx, -sy - 40]; if (fr >= at && q < 1) { c.globalAlpha = 1 - q; surge(c, ...from, ...to, at + (seed & 1), 15); surge(c, ...from, ...to, at + 9 + (seed & 1), 7); c.globalAlpha = 1; } from = to; }
      if (late) for (let i = 0; i < 7; i++) { // and now they feel it
        const q = after(fr, 27 + i * 1.6, 9), a = i * 2.4 + u.ox, px = x + Math.cos(a) * 17, py = y + Math.sin(a) * 26;
        if (q <= 0 || q >= 1) continue;
        if (i % 3 === 0) rays(c, px, py, i % 2 ? '#ffffff' : FIST, i, 120 * out(q * 2)); c.globalAlpha = 1 - q;
        wave(c, px, py, 74 * out(q), 7 * (1 - q), i % 3 ? '#ffffff' : BOLT); surge(c, px, py, px + Math.cos(a) * 130, py + Math.sin(a) * 130, seed + i, 11); c.globalAlpha = 1;
        if (i % 2) gush(c, px, py, a, 80, q, i);
      }
    },
    // The world splits along one bolt, and his eyes are behind it.
    enter: (c, w, h, k, _, v) => {
      const S = snapshot(c, w, h), k0 = Math.min(w / 800, h / 390), y0 = (h - 390 * k0) / 2 + 183 * k0, open = k < 0.7 ? 0.22 * out((k - 0.08) / 0.3) : 0.22 + 0.9 * ((k - 0.7) / 0.3) ** 2.2, gap = Math.max(0, open) * h * 0.62, tilt = h * 0.05 * (1 - clamp((k - 0.7) / 0.3));
      const edge = Array.from({ length: 15 }, (_, i): Pt => [(w * i) / 14, y0 + (i % 2 ? -1 : 1) * h * 0.018 * (0.4 + hash(i)) - (i / 14 - 0.5) * tilt * 2]);
      c.drawImage(v.next, 0, 0);
      for (const s of [-1, 1]) {
        c.save(); c.translate(0, s * gap);
        c.beginPath(); for (const p of edge) c.lineTo(...p); c.lineTo(w, y0 + s * h * 2); c.lineTo(0, y0 + s * h * 2); c.closePath(); c.save(); c.clip(); c.drawImage(S, -w * 0.04 + s * gap * 0.12, -h * 0.04, w * 1.08, h * 1.08);
        if (!calm && k > 0.28 && k < 0.62) { c.globalCompositeOperation = 'color'; c.fillStyle = BOLT; c.fillRect(0, -h * 2, w, h * 5); } c.restore(); // all of it in the color of the bolt, and not a bit brighter
        c.lineJoin = 'miter';
        for (const [col, lw] of [['rgba(20,120,190,0.6)', 0.02], [BOLT, 0.011], ['#ffffff', 0.005]] as const) { c.strokeStyle = col; c.lineWidth = lw * w * clamp(1.4 - k); c.beginPath(); for (const p of edge) c.lineTo(...p); c.stroke(); }
        c.restore();
      }
      const n = calm ? 1 : Math.floor(k * 5);
      if (k < 0.3) surge(c, -10, y0 + tilt, w + 10, y0 - tilt, n, h * 0.06 * (1 - k / 0.3) + 4);
      for (let i = 0; i < 4; i++) { const x = w * hash(n + i), s = i % 2 ? 1 : -1; surge(c, x, y0 + s * gap, x + (hash(n + i + 3) - 0.5) * w * 0.2, y0 + s * (gap + h * 0.24 * hash(n + i + 6)), n + i, h * 0.014); }
    },
  },

  // One cut, from where he stands. He puts the sword away and turns his back, and only then do their knees find out.
  sen: {
    me: () => [[1, 2, 0, CUT], [13, 4, 0, CUT], [21, 2, 0, IAI], [25, 2, 0, IAI], [36, 0, 0, [2, -21, 67, 5, 14, -5, 3, 7, 5], 0, 180], [58, 0, 0, [1, -21, 67, 5, 14, -5, 3, 7, 5], 0, 180]],
    foe: (gap, lift) => [[1, gap, lift, HELD], [3, gap + 5, lift, BENT], [17, gap + 8, lift, BENT], [24, gap + 6, lift, [30, 60, 70, 74, 60, -20, 40, 26, 50]], [33, gap + 4, lift, [40, 46, 70, 62, 66, -16, 116, 76, 92]], [58, gap + 4, lift, [48, 38, 70, 52, 70, -16, 118, 78, 96]]],
    inks: [[2, both('#f6ffe0', '#04051a', '#1c7d2b'), both('#04051a', '#8dff45', '#1c7d2b', '#f6ffe0'), both('#04051a', '#f6ffe0', '#8dff45')]],
    cam: ({ foe, fr }) => [foe.x * 0.5, 50, Math.min(2.7, 1000 / (foe.x + 230)) + fr * 0.003],
    from: 36,
    draw: (c, m, _, front) => {
      const { fr, foe } = m, x = foe.x, y = -foe.y - 42, gone = after(fr, 9, 16), hum = calm ? 0 : Math.sin(fr * 2.6) * 1.2 * (1 - gone);
      if (!front) {
        veil(c, '#062a38', 0.5 * after(fr, 2, 6));
        rings(c, 0, 1 - m.floor, (fr - 2) / 22, 130, 3, 0.8); if (fr > 30) rings(c, x, 1 - m.floor, (fr - 31) / 20, 110, 3, 0.9);
        glow(c, LIME, x, y, 130 * (1 - gone), 0.8);
        gush(c, x + 6, y + 2, -0.06, 96, after(fr, 8, 26), 4);
        return;
      }
      if (gone < 1) { // the line stays in the air a little longer than he does
        cut(c, x * 0.5 + 40, -42 + hum, 0, 8 * (1 - gone), 1, EDGE, x * 0.5 + 340);
        c.save(); c.translate(0, -42); c.scale(1, 0.13); crescent(c, 30, 0, x + 20, 2.5, -0.9, 120 * (1 - gone), 1, after(fr, 5, 16), EDGE); c.restore();
      }
      if (fr >= 25 && fr < 33) twinkle(c, 16, -33, 30 * Math.sin(after(fr, 24, 9) * Math.PI), 0.3, EDGE[2]); // back where it belongs
      for (let i = 0; i < 5; i++) { const q = after(fr, 28 + i * 4, 10); if (q > 0 && q < 1) { c.fillStyle = '#8c0c17'; c.beginPath(); c.ellipse(x + 2 + i * 2, y + 6 + q * q * 34, 1.6, 3.2, 0, 0, TAU); c.fill(); } }
    },
    // The water comes up, the stage stands on its own reflection, and what is under the surface is already the lake.
    enter: (c, w, h, k, _, v) => {
      const S = snapshot(c, w, h), k0 = Math.min(w / 800, h / 390), shore = (h - 390 * k0) / 2 + 206 * k0, y = Math.round(lerp(h * 1.03, shore, ease(k / 0.62))), band = Math.max(2, Math.round(h / 240)), wild = (h / 70) * (1 - clamp((k - 0.5) / 0.42)) ** 1.5;
      const below = ease((k - 0.24) / 0.42), above = ease((k - 0.52) / 0.4), t = calm ? 0 : k * 15, off = (j: number) => wild * Math.min(1, 0.25 + j * band / (h * 0.3)) * (Math.sin(j * band * (55 / h) - t) + 0.5 * Math.sin(j * band * (160 / h) + t * 1.3)), rows = Math.ceil((h - y) / band);
      c.save(); c.beginPath(); c.rect(0, 0, w, y); c.clip();
      const fog = Math.sin(clamp((k - 0.16) / 0.8) * Math.PI) * 0.7; if (fog > 0) { const g = c.createLinearGradient(0, y - h * 0.62, 0, y); g.addColorStop(0, 'rgba(205,236,220,0)'); g.addColorStop(1, '#d8f0e4'); c.globalAlpha = fog; c.fillStyle = g; c.fillRect(0, 0, w, y); }
      if (above > 0) { c.globalAlpha = above; c.drawImage(v.next, 0, 0); }
      c.restore();
      if (rows > 0 && below < 1) { // upside down, and moving
        c.save(); c.translate(0, 2 * y); c.scale(1, -1);
        for (let j = 0; j < rows; j++) { const sy = y - (j + 1) * band; if (sy >= 0) c.drawImage(S, 0, sy, w, band, off(j) - w * 0.02, sy - 0.4, w * 1.04, band + 0.8); }
        c.restore();
        c.globalAlpha = 0.46; c.fillStyle = '#1f5b6b'; c.fillRect(0, y, w, h - y);
      }
      if (below > 0) { c.globalAlpha = below; for (let j = 0; j < rows; j++) { const from = shore + j * band; if (from + band <= h) c.drawImage(v.next, 0, from, w, band, off(j) - w * 0.02, y + j * band, w * 1.04, band + 0.8); } }
      const lit = 1 - clamp((k - 0.62) / 0.3); // where it touches the air
      if (lit > 0) { c.globalAlpha = lit; for (const [color, th] of [['rgba(10,44,58,0.7)', 0.009], ['#f3fff9', 0.004]] as const) { c.fillStyle = color; c.beginPath(); for (let i = 0; i <= 24; i++) c.lineTo((w * i) / 24, y - h * th * (0.7 + 0.6 * Math.sin(i * 1.7 + t))); for (let i = 24; i >= 0; i--) c.lineTo((w * i) / 24, y + h * th * 0.5); c.fill(); } for (let i = 0; i < 5; i++) { const q = (k * 2.4 + hash(i)) % 1; ring(c, w * (0.1 + 0.8 * hash(i + 5)), y + (h - y) * (0.2 + 0.6 * hash(i + 9)), w * 0.13 * q, (1 - q) * lit * 0.8, h / 300); } }
      c.globalAlpha = 1;
      if (k > 0.97) c.drawImage(v.next, 0, 0);
    },
  },

  // It stops in the middle of their guard, and the guard is what gives. Then it is twelve.
  vesper: {
    me: (gap) => [[1, 0, 0, THROUGH], ...THIRTEEN.flatMap(([at, x, up, pose], i): Beat[] => {
      const [y0, x0] = i ? [lifted(at), HOVER] : [6, gap], here = [x0 + x, Math.max(0, y0 + up), pose, 0, x < 0 ? 180 : 0] as const, until = THIRTEEN[i + 1]?.[0] ?? STILL - 2;
      return [[at, ...here], [Math.max(at + 0.5, until - 1.5), ...here]];
    }), [STILL, 20, 164, SKY, 0, 0], [STROKE - 1, 22, 182, SKY, 0, 0], [STROKE + 1, -36, 0, LANDED, 0, 0], [EVENFALL - 12, -36, 0, LANDED, 0, 0], [EVENFALL - 5, 0, 0, LANDED, 0, 0], [EVENFALL, 0, 0, LANDED, 0, 0]],
    foe: (gap, lift) => [[1, gap, lift, HELD], [3, gap + 6, lift + 4, FLUNG], ...THIRTEEN.slice(1).map(([at], i): Beat => [at, HOVER + (i % 2 ? 7 : -6), lifted(at) - 8, i % 2 ? FLUNG : BENT, i % 2 ? -12 : 9]), [STILL, HOVER, 86, HANG, 0], [STROKE, HOVER, 92, HANG, 0], [STROKE + 2, HOVER, 88, FLAT, 0], [106, HOVER, 84, FLAT, 0], [117, 52, 12, BENT, 0], [EVENFALL, 52, 12, BENT, 0]],
    inks: [[3, both('#c8720c', EVEN[2], '#7a4206', '#7a4206')], [STROKE + 1, both(EVEN[1], EVEN[2], EVEN[0], EVEN[1]), both(EVEN[0], EVEN[2], EVEN[1], EVEN[0])]],
    cam: ({ foe, fr }) => {
      const wide = ease((fr - STILL + 4) / 8), shut = ease((fr - STROKE) / 4), back = ease((fr - 104) / 13), z = lerp(lerp(2.1, 2.7, clamp(fr / 60)), 1.08, wide);
      return [lerp(lerp(foe.x * 0.94, 54, wide), 46, shut), lerp(lerp(46 + foe.y * 0.92, 238, wide), lerp(104, 66, back), shut), lerp(lerp(z, 1.62, shut), 2.3, back) + (fr > STILL && fr < STROKE ? (fr - STILL) * 0.005 : 0)];
    },
    draw: (c, m, time, front) => {
      const { fr, foe, me, who } = m, x = foe.x, y = -foe.y - MID, step = Math.floor(time / 9), i = THIRTEEN.filter(([at]) => fr >= at).length - 1, hush = fr >= STILL && fr < STROKE, open = out(after(fr, OPENS, 10)), shut = ease(after(fr, 108, 18));
      const mid = (k: number): Pt => { const [at] = THIRTEEN[k]; return k ? [HOVER, 8 - lifted(at) - MID] : [m.foe.x, y]; }, ang = (k: number) => { const [, dx, up] = THIRTEEN[k]; return Math.atan2(-up, dx); };
      if (!front) {
        veil(c, EVEN[2], 0.4 * after(fr, 1, 4) + 0.22 * after(fr, STILL - 6, 10) * (1 - open));
        if (hush) glow(c, DIM, x, y, 210, 0.7);
        if (open > 0) { // the sky, from top to bottom, and what was behind it
          const w = 92 * open * (1 - 0.72 * shut), X = 62, wedge = (k: number): Pt[] => [[X - w * k * 1.5, -900], [X + w * k * 1.7, -900], [X + w * k * 0.9, -260], [X + w * k * 1.1, 420], [X - w * k * 0.9, 420], [X - w * k * 1.1, -240]];
          glow(c, AFTERGLOW, X, -90, 420 * open, 0.9 * (1 - shut * 0.5)); gloam(c, wedge(1), 46 * open, step, EVEN[0], 26); gloam(c, wedge(0.82), 34 * open, step + 5, EVEN[1], 24); gloam(c, wedge(0.5), 20 * open, step + 9, '#ffffff', 24);
          flakes(c, X, -240, 34, 8, Math.PI / 2, 5.4, 420, 15, after(fr, OPENS, 46)); // pieces of it come down
        }
        cracks(c, m, 40, 190, after(fr, STROKE + 1, 4), EVEN[0]);
        return;
      }
      // Every cut stays in the air, as thin as a hair, until the last one.
      for (let k = 0; k <= i; k++) {
        const [at] = THIRTEEN[k], n = fr - at, [px, py] = mid(k), a = ang(k), off = fr - OPENS - k * 0.8, gone = clamp(off / 10);
        if (gone >= 1) continue;
        if (n < 7) { const q = n / 7, L = 150, [ca, sa] = [Math.cos(a), Math.sin(a)], w = 23 * (1 - q); gloam(c, [[px - ca * L * (1 - q * 0.6), py - sa * L * (1 - q * 0.6)], [px + ca * 20 - sa * w, py + sa * 20 + ca * w], [px + ca * (L - 26), py + sa * (L - 26)], [px + ca * 20 + sa * w * 0.7, py + sa * 20 - ca * w * 0.7]], 11 * (1 - q) + 2, step); if (n < 4) twinkle(c, px, py, 34 * (1 - n / 4), a, '#ffffff'); }
        const hair = off > 0 ? 9 * (1 - gone) : 2.4 + 0.8 * Math.sin(time * 0.3 + k); cut(c, px, py, a, hair, 1, off > 0 ? ['#ffffff'] : [EVEN[0], EVEN[1]], off > 0 ? 190 * (1 - gone * 0.4) : 96);
        if (off > 0) flakes(c, px + Math.cos(a) * 40, py + Math.sin(a) * 40, 5, k * 7, a, 2.4, 110, 6, gone);
      }
      if (i >= 0 && fr < STILL) gush(c, x, y, i % 2 ? Math.PI - 0.5 : -0.5, 42, after(fr, THIRTEEN[i][0], 12), i);
      const way = Math.cos((me.turn * Math.PI) / 180) < 0 ? -1 : 1, J = joints(me, who, way), hold = (q: Held, p: Pt) => drawHeld(c, q, { x: p[0], y: p[1] }, way, { rot: 0, turn: 0 }), quick = fr < STILL - 1;
      if (quick) { hold({ arm: 'evenlit', at: 6, ang: i % 3 === 1 ? 196 : i % 3 === 2 ? -48 : 2 }, J[6]); hold({ arm: 'daybreak', at: 4, ang: i % 3 === 1 ? 6 : 176 }, J[4]); }
      else if (hush) { // it grows, and everything that is left of the light goes into it
        const k = out(after(fr, STILL, 14)), [hx, hy] = J[6], s = 0.92 + 1.5 * k, beat = fr > STROKE - 9 ? Math.sin(((fr - STROKE + 9) / 9) * Math.PI) : 0;
        glow(c, DIM, hx, hy - 110 * k, 210 * k, 0.9); glow(c, AFTERGLOW, hx, hy - 90 * k, 110 * k, 0.7);
        nightfire(c, Array.from({ length: 6 }, (_, q) => [hx + (q - 2.5) * 7, hy - 10 - q * 24 * k, 36, (90 + 40 * hash(q)) * k, q * 3, -22] as const), time);
        for (let q = 0; q < 14; q++) { const p = 1 - ((time * 0.045 + q / 14) % 1), a = q * 2.4, d = 40 + 210 * p; cut(c, hx + Math.cos(a) * d, hy - 90 + Math.sin(a) * d, a, 2.6 * (1 - p) * k, 1, [EVEN[0], EVEN[1]], 22); }
        c.save(); c.translate(hx, hy); c.rotate(-Math.PI / 2 - 0.12); c.scale(s, s); gloam(c, katana, 11, step, undefined, 5); c.restore(); hold({ arm: 'evenlit', at: 6, ang: 97 }, J[6]);
        if (beat > 0) twinkle(c, hx + 18, hy - 96 * s, 80 * beat, 0.2, '#ffffff');
      } else {
        const q = clamp((fr - STROKE) / 13), w = 84 * (1 - q) ** 1.3; // there it was
        if (w > 0.6) gloam(c, [[58, -900], [66, -900], [62 + w, -210], [66, 4 - m.floor], [56, 4 - m.floor], [62 - w * 0.6, -190]], 20 * (1 - q) + 2, step, undefined, 16);
        nightfire(c, Array.from({ length: 8 }, (_, k) => [14 + k * 25, 6 - m.floor, 40, (150 - 14 * k) * out(after(fr, STROKE + 1, 4)) * (1 - after(fr, STROKE + 9, 16)), k * 2, 34] as const), time);
        for (let k = 0; k < 3; k++) { const p = after(fr, STROKE + 1 + k * 4, 20); if (p > 0 && p < 1) { c.globalAlpha = 1 - p; wave(c, 50, -m.floor, 40 + 250 * out(p), 10 * (1 - p), k % 2 ? EVEN[1] : EVEN[0], 0.24); c.globalAlpha = 1; } }
        const flick = fr > 121 ? ease(after(fr, 121, 5)) : 0; hold({ arm: 'evenlit', at: 6, ang: lerp(-34, 30, flick), size: 1.12 }, J[6]); hold({ arm: 'daybreak', at: 4, ang: 150 }, J[4]);
        if (flick > 0) twinkle(c, J[6][0] + 60, J[6][1] - 10, 46 * Math.sin(flick * Math.PI), 0.3, '#ffffff');
      }
      if (fr > 100 && fr < 124) { const [hx, hy] = J[0]; glow(c, AFTERGLOW, hx + 5, hy, 24, 0.8 * Math.sin(after(fr, 100, 24) * Math.PI)); } // he looks up
    },
  },

  // The trident nails them down. Then everything else comes out of the sky, and stands around them.
  arsen: {
    me: () => [[1, 0, 0, HURL], [12, 0, 0, HURL], [20, 2, 0, OPEN], [30, 2, 0, OPEN], [35, 0, 0, CALL], [52, 0, 0, CALL]],
    foe: (gap, lift) => [[1, gap, lift, HELD], [3, gap + 6, lift, BENT], [6, gap + 30, lift, BENT], [10, gap + 38, lift + 3, HANG], [12, gap + 37, lift + 3, [-22, -40, 22, 40, 34, -16, 26, 20, 40]], [52, gap + 38, lift + 3, HANG]],
    inks: [[3, both('#ffffff', '#0c0a26', '#e5142e', '#ffffff'), both('#0c0a26', '#ffffff', '#ffffff', '#e5142e')]],
    cam: ({ fr, foe, me }) => { const k = ease((fr - 10) / 10); return [lerp(foe.x + 6, (foe.x + me.x) / 2 + 10, k), lerp(52, 74, k), lerp(2.7, Math.min(2.1, 1000 / (foe.x + 260)), k)]; },
    from: 38,
    draw: (c, m, time, front) => {
      const { fr, foe, me, who } = m, x = foe.x, y = -foe.y - MID, land = -m.floor;
      if (!front) { veil(c, '#0d0b30', 0.5 * after(fr, 2, 8)); glow(c, WHITE, x, y, 210 * (1 - after(fr, 4, 22)), 0.8); }
      const held = (q: Held, px: number, py: number) => drawHeld(c, q, { x: px, y: py }, 1, { rot: 0, turn: 0 });
      if (front) { // through them, and on into the ground
        const k = after(fr, 1, 2), down = ease(after(fr, 6, 4)), ang = -38 * down, tip = 98 * SIZE.trident, [tx, ty] = [lerp(lerp(40, x + 34, k), x + 46, down), lerp(y, m.ground ? land - 1 : y + 40, down)], r = (ang * Math.PI) / 180, shake = calm || fr > 24 ? 0 : 3 * Math.sin(fr * 2.4) * (1 - after(fr, 8, 16));
        held({ arm: 'trident', at: 6, ang: ang + shake }, tx - Math.cos(r) * tip, ty + Math.sin(r) * tip);
        if (fr < 12) { const q = 1 - after(fr, 3, 9); for (const [i, color] of HUE.trident.entries()) cut(c, x - 90, y, 0, (12 - i * 4) * q, 1, [color], 250); flare(c, x, y, 11 * q, 520 * q, '255,200,90'); if (fr >= 3) gush(c, x + 8, y, 0.05, 120, after(fr, 3, 14), 3); }
        if (fr > 9 && fr < 24) { const q = after(fr, 9, 14); wave(c, x + 46, land - 2, 80 * out(q), 5 * (1 - q), '#ffffff', 0.24); }
      } else cracks(c, m, x + 40, 90, after(fr, 9, 4), HUE.trident[1]);
      FALLING.forEach(([dx, arm, lean, near], i) => {
        const at = 13 + i * 2.1, q = clamp((fr - at + 3) / 3), n = fr - at; if ((near === 1) !== front || q <= 0) return;
        const px = x + dx, py = land + (near ? 7 : 0), s = near ? 1.3 : 1.05, [deep, mid] = HUE[arm];
        if (q < 1) for (const [color, w] of [[deep, 8], [mid, 4], ['#ffffff', 1.6]] as const) cut(c, px, py - 260 * (1 - q) - 150, -Math.PI / 2, w, 1, [color], 190);
        const wobble = calm || n < 0 ? 0 : 7 * Math.sin(n * 1.7) * Math.max(0, 1 - n / 10);
        if (!m.ground) c.globalAlpha = 0.9;
        c.save(); c.translate(0, -300 * (1 - q)); planted(c, arm, px, py, s, lean + wobble, 0, undefined, false); c.restore(); c.globalAlpha = 1;
        if (n >= 0 && n < 11) { const k = n / 11; c.globalAlpha = 1 - k; wave(c, px, py - 2, 54 * out(k), 4 * (1 - k), '#ffffff', 0.25); for (let j = 0; j < 5; j++) { const a = -Math.PI * (0.12 + 0.76 * hash(j + i)), d = 40 * out(k) * (0.5 + hash(j + i * 3)); c.fillStyle = j % 2 ? '#eef2ff' : mid; c.fillRect(px + Math.cos(a) * d, py + Math.sin(a) * d + 18 * k * k, 4 * (1 - k) + 1, 4 * (1 - k) + 1); } c.globalAlpha = 1; }
      });
      if (front && fr > 27) { // the last one falls into his hand
        const p = joints(me, who, 1)[6], q = after(fr, 27, 8), s = 1 - q;
        if (q < 1) for (const [i, color] of HUE.longsword.entries()) cut(c, p[0], p[1] - 330 * s - 120, -Math.PI / 2, 9 - i * 3, 1, [color], 200);
        held({ arm: 'longsword', at: 6, ang: q < 1 ? -90 : lerp(-90, 118, ease(after(fr, 35, 5))) }, p[0], p[1] - 330 * s);
        if (fr >= 35) { const k = after(fr, 35, 9), e = Math.sin(Math.PI * k); glow(c, LIGHT.longsword, p[0], p[1], 90 * (1 - k * 0.5), 0.9); twinkle(c, p[0], p[1], 44 * e, time * 0.04, '#ffffff'); }
      }
    },
    // Blades as wide as a door come down one after another, and in each of them is already what comes next.
    enter: (c, w, h, k, _, v) => {
      const N = 6, each = w / N, tip = h * 0.34, order = [2, 4, 0, 5, 1, 3];
      for (let j = 0; j < N; j++) {
        const i = order[j], q = clamp((k - 0.02 - j * 0.1) / 0.24); if (q <= 0) continue;
        const y = -tip + (h + tip * 2.1) * q * q, x0 = i * each - 1, x1 = (i + 1) * each + 1, mid = x0 + each * (i % 2 ? 0.3 : 0.7), lit = clamp(1.25 - k) * (1 - clamp((k - 0.82) / 0.14));
        const blade = () => { c.beginPath(); c.moveTo(x0, -4); c.lineTo(x1, -4); c.lineTo(x1, y - tip); c.lineTo(mid, y); c.lineTo(x0, y - tip * 0.72); c.closePath(); };
        c.save(); c.shadowColor = 'rgba(4,2,16,0.8)'; blade(); c.save(); c.clip(); c.drawImage(v.next, 0, (1 - q) * -h * 0.3); c.fillStyle = `rgba(214,226,255,${0.4 * (1 - q)})`; c.fillRect(x0, 0, each + 2, h);
        const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, `rgba(255,255,255,${0.42 * lit})`); g.addColorStop(0.16, 'rgba(255,255,255,0)'); g.addColorStop(0.8, 'rgba(10,8,34,0)'); g.addColorStop(1, `rgba(10,8,34,${0.5 * lit})`); c.fillStyle = g; c.fillRect(x0, 0, each + 2, h); c.restore();
        if (lit > 0) { c.lineJoin = 'miter'; for (const [color, lw] of [['#0d0b18', 0.009], ['#dfe8ff', 0.0032]] as const) { c.globalAlpha = lit; c.strokeStyle = color; c.lineWidth = lw * w; blade(); c.stroke(); } c.globalAlpha = 1; }
        c.restore();
      }
      if (k > 0.97) c.drawImage(v.next, 0, 0);
    },
  },
};

/** Between the beats of a performance. */
function stand(beats: Beat[], fr: number): Stand {
  let i = 0;
  while (i < beats.length - 1 && beats[i + 1][0] <= fr) i++;
  const [t0, x0, y0, p0, r0 = 0, w0 = 0] = beats[i], [t1, x1, y1, p1, r1 = 0, w1 = 0] = beats[Math.min(i + 1, beats.length - 1)], k = t1 > t0 ? ease((fr - t0) / (t1 - t0)) : 0;
  return { x: lerp(x0, x1, k), y: lerp(y0, y1, k), pose: p0.map((v, j) => lerp(v, p1[j], k)), rot: lerp(r0, r1, k), turn: lerp(w0, w1, k) };
}
/** Somebody being caught right now, if that is what is going on. */
export function catchOf(s: GameState, u = ultOf(s)): Moment | null {
  const lead = u?.mv.lead ?? 0;
  if (!u || u.fr > lead || u.f.grab < 0) return null;
  const { f, fr, id } = u, v = s.fighters[f.grab], { me, foe } = CATCHES[id], gap = Math.max(24, (v.x - f.x) * f.facing), lift = f.y - v.y, floor = Math.min(0, lift), y = f.y - floor;
  const under = STAGES[s.stage].platforms.find((p) => Math.abs(p.y - y) < 14 && f.x > platformX(p, s.frame) && f.x < platformX(p, s.frame) + p.w);
  return { u, fr, lead, me: stand(me(gap, floor), fr), foe: stand(foe(gap, lift), fr), who: f, whom: v, slots: [f.slot, v.slot], floor, ground: under?.h ?? 0 };
}
/** The impact frame to show instead of the stage, and which one it is. */
export function inkOf({ fr, u }: Moment): [Ink, number] | null {
  if (calm) return null; // not for those who asked for less motion
  for (const [from, ...inks] of CATCHES[u.id].inks) { const i = Math.floor((fr - from) / (inks.length > 3 ? 2 : 3)); if (i >= 0 && i < inks.length) return [steady(inks)[i], from + i * 7]; }
  return null;
}
export const hitsNow = ({ fr, u }: Moment) => CATCHES[u.id].inks.some(([from]) => from === fr);
/** Where the camera wants to be. */
export function closeUpOf(m: Moment): [x: number, y: number, zoom: number] {
  const [x, up, zoom] = CATCHES[m.u.id].cam?.(m) ?? [(m.me.x + m.foe.x) / 2, 48 + (m.me.y + m.foe.y) * 0.3, Math.min(2.9, 1280 / (Math.abs(m.foe.x - m.me.x) + 300)) + m.fr * 0.006];
  return [m.u.f.x + x * m.u.f.facing, m.u.f.y - up, zoom];
}
/** What the blow itself looks like, around his feet: `front` covers the two of them. */
export function drawCatch(c: Ctx, m: Moment, time: number, front: boolean) {
  c.save();
  c.translate(m.u.f.x, m.u.f.y);
  c.scale(m.u.f.facing, 1);
  CATCHES[m.u.id].draw(c, m, time, front);
  c.restore();
}
/** The stage goes, and the cutscene is there. `at` turns a place next to him into one on the screen. */
export function drawEnter(c: Ctx, w: number, h: number, m: Moment, at: View['at'], px: number, low: boolean) {
  const { from = 0, enter } = CATCHES[m.u.id];
  if (!enter) return;
  if (m.fr === 6) opening(w, h, m.who, m.whom, low); // painted while nothing much moves
  if (m.fr <= from) return;
  c.save();
  enter(c, w, h, (m.fr - from) / (m.lead - from), m, { at, px, next: opening(w, h, m.who, m.whom, low) });
  c.restore();
}
