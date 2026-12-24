// What Sen's cutscene is staged with: him, the sword and the ribbon on it, his face from close by, and breath one can see.
import { clamp, crescent, lerp, type Who } from '../cinema';
import { glow, halo } from '../downpour';
import { ink, tube, type Pt } from '../kj';
import { hash, poly, TAU, type Ctx } from '../paint';
import { globe, type Draw } from './drawn';
import { blade, fist, frame, grab, loose, man, N, prey, type Flesh, type Tone, type Way } from './near';

export const NIGHT = '#171a4a', DEEP = '#090a26', INKY = '#04051a', RIM = '#8fe0cf', CLOTH = ['#7fa9a6', '#d3ece0', '#fbfff6'] as const;
/** The only light he has: along the edge, and in his eyes. */
export const EDGE = ['#1c7d2b', '#8dff45', '#f6ffe0'] as const, LIME = halo('141,255,69');
const RAD = Math.PI / 180;

// ---------- the sword ----------

export const LONG = 64, HILT = 21; // of the blade and the grip, in his own units
/** The way the blade runs: it bends a little, away from its edge. */
const bow = (x: number) => -5.4 * (Math.max(0, x) / LONG) ** 2;
/** The sword at (0, 0), where the guard is, pointing right with its edge down. `lit` is how much light runs along it, `from`..1 the part that is lit. */
export function sword(c: Ctx, lit = 1, o: { flat?: string; from?: number; rim?: string } = {}) {
  const { flat, from = 0 } = o, side = (off: number, a: number, b: number, n = 9): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(a, b, i / n); return [x, bow(x) + off * (1 - 0.16 * (x / LONG))]; });
  const shape = (p: Pt[]) => { c.beginPath(); for (const q of p) c.lineTo(...q); c.closePath(); c.fill(); };
  c.fillStyle = flat ?? '#0c0e2c'; shape([...side(-1.9, 1, LONG - 5), [LONG, bow(LONG) - 0.6], ...side(1.9, 1, LONG - 5).reverse()]);
  if (!flat) {
    c.fillStyle = '#3c4a7c'; shape([...side(-1.9, 1, LONG - 6), ...side(-1.1, 1, LONG - 6).reverse()]); // the back of it
    if (lit > 0) {
      const was = c.globalAlpha, a = LONG * from; c.globalAlpha = was * Math.min(1, lit);
      for (const [color, h, q] of [[EDGE[0], 0.1, 1], [EDGE[1], 0.75, 1], [EDGE[2], 1.4, 0.985]] as const) { c.fillStyle = color; shape([...side(h, Math.max(1.5, a), (LONG - 5) * q), [LONG * q, bow(LONG) - 0.5], ...side(1.95, Math.max(1.5, a), (LONG - 5) * q).reverse()]); }
      c.globalAlpha = was;
    }
    c.fillStyle = '#c9b77a'; c.fillRect(0.6, -2.3, 3.4, 4.5); // the collar
  }
  c.fillStyle = flat ?? '#23275f'; c.beginPath(); c.roundRect(-HILT, -2.6, HILT, 5.2, 2); c.fill();
  if (!flat) {
    c.fillStyle = '#d9efe3'; for (let i = 0; i < 5; i++) { const x = -2.6 - i * 3.7; poly(c, [x - 1.4, 0], [x, -1.5], [x + 1.4, 0], [x, 1.5]); }
    c.fillStyle = INKY; for (let i = 0; i < 6; i++) { const x = -0.8 - i * 3.7; poly(c, [x - 0.35, -2.6], [x + 0.35, -2.6], [x - 1.5, 0], [x + 0.35, 2.6], [x - 0.35, 2.6], [x - 2.2, 0]); }
    c.fillStyle = '#c9b77a'; c.beginPath(); c.roundRect(-HILT - 0.8, -2.7, 2.6, 5.4, 1.2); c.fill();
  }
  c.fillStyle = flat ?? INKY; c.beginPath(); c.ellipse(0, 0, 1.7, 6, 0, 0, TAU); c.fill();
  if (!flat) { c.fillStyle = '#c9b77a'; c.beginPath(); c.ellipse(-0.35, 0, 0.8, 5.2, 0, 0, TAU); c.fill(); }
}
/** What it sleeps in: the mouth is at (0, 0), the rest lies behind it. */
export function scabbard(c: Ctx, flat?: string) {
  const at = (k: number, off: number): Pt => { const x = k * (LONG + 2); return [-x, 5 * k * k + off]; }, line = (off: number) => Array.from({ length: 9 }, (_, i) => at(i / 8, off * (1 - 0.14 * (i / 8))));
  c.fillStyle = flat ?? INKY; c.beginPath(); for (const p of [...line(-3.4), ...line(3.4).reverse()]) c.lineTo(...p); c.fill();
  if (flat) return;
  c.fillStyle = '#10133a'; c.beginPath(); for (const p of [...line(-2.6), ...line(2.4).reverse()]) c.lineTo(...p); c.fill();
  c.fillStyle = '#5f7aa8'; ink(c, line(-1.7) as Pt[], 0.75, 0.3);
  c.fillStyle = '#c9b77a'; c.fillRect(-3, -3.3, 3, 6.6); const [ex, ey] = at(1, 0); c.beginPath(); c.arc(ex + 1.2, ey, 2.7, 0, TAU); c.fill();
  c.fillStyle = CLOTH[1]; for (const x of [-13, -16.5]) poly(c, [x - 0.9, -3.5], [x + 0.9, -3.5], [x + 0.9, 3.9], [x - 0.9, 3.9]); // the cord
}

/** A ribbon tied to the end of the grip. It hangs when he is still: nothing shows better that he isn't moving. `wind` is where it is blown, 1 as hard as it gets. */
export function ribbon(c: Ctx, [x, y]: Pt, s: number, time: number, [wx, wy]: Pt = [0, 0], flat?: string, size = 1) {
  const blow = Math.min(1, Math.hypot(wx, wy)), hang = 1 - blow;
  for (const [n, long, wide] of [[1, 25, 1.5], [0, 35, 1.8]] as const) {
    const pts = Array.from({ length: 10 }, (_, i): number[] => {
      const k = i / 9, sway = Math.sin(time * 8 + n * 1.9 - i * 0.85) * k * (2 + 7 * blow) * (blow > 0.02 ? 1 : 0), idle = (Math.sin(k * 3.6 + n * 1.3) * 1.5 + (n ? -4 : 3) * k + Math.sin(time * 1.1 + n - k * 2) * k * 0.8) * hang, far = long * (1 + 0.5 * blow);
      return [x + s * size * (wx * far * k - wy * sway + idle), y + s * size * (far * k * (wy + hang * 0.96) + Math.abs(wx) * sway + n * 2), s * size * wide * (0.35 + 0.65 * Math.abs(Math.cos(k * 3.4 + n * 1.3 + blow * Math.sin(time * 5 - i * 0.5) * 0.9))) * (k > 0.95 ? 0.7 : 1)];
    });
    const p = tube(pts, 5);
    if (flat) { c.fillStyle = flat; c.fill(p); continue; }
    c.lineJoin = 'round'; c.strokeStyle = INKY; c.lineWidth = 1.3 * s * size; c.stroke(p); c.fillStyle = n ? CLOTH[1] : CLOTH[2]; c.fill(p);
    c.save(); c.clip(p); c.fillStyle = n ? CLOTH[0] : CLOTH[1]; c.fill(tube(pts.map(([a, b, r]) => [a + r * 0.6, b + r * 0.6, r * 0.75]), 5)); c.restore();
  }
}

// ---------- him ----------

export const near: Tone = { color: NIGHT, shade: DEEP, light: RIM, line: INKY }, far: Tone = { color: '#101238', shade: '#06071d', light: '#3b6f86', line: INKY };
const tone = (color: string): Tone => ({ color, shade: color, light: color, line: color });
export interface Him {
  rot?: number; time?: number; wind?: Pt; flat?: string;
  /** Where the mouth of the scabbard is, from his hip, and where the grip points. */ sheath?: [x: number, y: number, ang: number];
  /** How far the sword is out of it, 0 to 1; or at which angle he has it in his hand, 0 ahead and 90 up. */ out?: number; ang?: number;
  /** His hands go where they belong: this one on the grip, the other one at the mouth of the scabbard. */ grip?: boolean; steady?: boolean;
  lit?: number; eyes?: Partial<Gaze>; /** The color of the light on him, instead of dawn; and all around his edge, where it is dark. */ rim?: string; halo?: string;
  /** The sword stands behind the hand along the other side: an underhand grip. */ under?: boolean;
}
/** Puts the palm of a hand on a place: the elbow finds its own. */
function hold(d: number[], i: 6 | 9, [x, y]: Pt) { for (let n = 0; n < 4; n++) { const p = frame(d)[i === 6 ? 'p1' : 'p2']; d[i] += x - p[0]; d[i + 1] += y - p[1]; } }
/** Everything about him that depends on the drawing: where the scabbard and the grip are. */
function gear(d: Draw, o: Him) {
  const D = [...d], [mx, my, a] = o.sheath ?? [11, 4, 14], J = frame(D), mouth: Pt = [J.hip[0] + mx, J.hip[1] + my], ca = Math.cos(a * RAD), sa = Math.sin(a * RAD), along = (l: number): Pt => [mouth[0] + ca * l, mouth[1] + sa * l];
  const pull = (o.out ?? 0) * LONG;
  if (o.steady) hold(D, 9, along(-5));
  if (o.grip) hold(D, 6, along(pull + 10));
  const inHand = o.ang !== undefined, p = frame(D).p1, b = inHand ? o.ang! : a + 180, guard: Pt = inHand ? [p[0] + Math.cos(b * RAD) * 9, p[1] + Math.sin(b * RAD) * 9] : along(pull);
  return { D, mouth, a, b, guard, end: [guard[0] - Math.cos(b * RAD) * HILT, guard[1] - Math.sin(b * RAD) * HILT] as Pt };
}
/** From his own units to the picture. */
const onto = ([px, py]: Pt, x: number, y: number, s: number, way: number, rot = 0): Pt => { const a = px * s * way, b = (45 - py) * s; return [x + a * Math.cos(rot) - b * Math.sin(rot), y - 45 * s + a * Math.sin(rot) + b * Math.cos(rot)]; };
/** Him at (x, y), `s` pixels to a unit, 100 units tall, like `man`. */
export function sen(c: Ctx, d: Draw, x: number, y: number, s: number, way: number, o: Him = {}) {
  const { rot = 0, flat, time = 0, wind = [0, 0] } = o, g = gear(d, o), inHand = o.ang !== undefined;
  const k: Flesh = flat ? { near: tone(flat), far: tone(flat), flat, head: (q) => { q.fillStyle = flat; q.beginPath(); q.arc(0, 0, 1.03, 0, TAU); q.fill(); } } : { near: o.rim ? { ...near, light: o.rim } : near, far, head: (q) => gaze(q, 0, 0, 1, { yaw: 32, ...o.eyes }, o.rim) };
  const put = (only: Way['only']) => man(c, g.D, x, y, s, way, k, { rot, only, line: 1.1 });
  const inside = ([px, py]: Pt, ang: number, draw: () => void) => { c.save(); c.translate(x, y - 45 * s); c.rotate(rot); c.scale(s * way, s); c.translate(px, 45 - py); c.rotate(-ang * RAD); draw(); c.restore(); };
  const steel = () => inside(g.guard, g.b, () => { if (o.under) c.scale(1, -1); sword(c, o.lit ?? 1, { flat }); }); // it is worn with its edge up
  if (o.halo) { const O = { ...o, halo: undefined, flat: o.halo }; for (const [dx, dy] of [[-0.9 * way, -1.3], [0.3 * way, -1.1]]) sen(c, d, x + dx * s, y + dy * s, s, way, O); }
  put('back');
  if (!inHand) steel();
  inside(g.mouth, g.a, () => scabbard(c, flat));
  put('middle');
  if (inHand) steel();
  ribbon(c, onto(g.end, x, y, s, way, rot), s, time, [wind[0] * way, wind[1]], flat);
  put('front');
}
/** A place on the sword in his hand, `dist` from the guard; or his palm. */
export const tip = (d: Draw, o: Him, x: number, y: number, s: number, way: number, dist = LONG): Pt => { const g = gear(d, o); return onto([g.guard[0] + Math.cos(g.b * RAD) * dist, g.guard[1] + Math.sin(g.b * RAD) * dist], x, y, s, way, o.rot); };

/** His drawings. He faces right. */
export const SEN = {
  rest: N([0, 83], [0, 52], 0.08, 0.02, [5, 49, -0.8], loose(), [12, 54, -0.45], grab(), [6, 0, 0.5], [-7, 0, 0.6]),
  // They come, and he isn't there.
  duck: N([16, 46], [-10, 32], 0, 0.8, [6, 24, -1], loose(), [2, 32, -0.4], grab(), [18, 0, 1.2], [-32, 0, 1]),
  past: N([10, 77], [-2, 48], 0.1, 0.1, [-4, 44, -1], loose(), [10, 50, -0.45], grab(), [20, 0, 0.7], [-20, 2, 0.6]),
  turn: N([-3, 81], [0, 50], 0.08, 0.05, [2, 48, -0.9], loose(), [10, 52, -0.45], grab(), [9, 0, 0.6], [-10, 0, 0.6]),
  bow: N([26, 53], [-6, 42], -0.1, 0.45, [12, 34, -0.9], loose(), [8, 42, -0.4], grab(), [15, 0, 0.9], [-16, 0, 0.7]),
  jab: N([-9, 81], [0, 49], 0.25, 0.1, [6, 50, -0.8], loose(), [4, 50, -0.45], grab(), [12, 0, 0.8], [-14, 0, 0.5]),
  // Now.
  ready: N([15, 62], [-8, 40], -0.36, 0.3, [18, 44, -1], fist(), [2, 42, -0.4], grab(), [22, 0, 1], [-32, 0, 0.9]),
  low: N([22, 52], [-10, 33], -0.62, 0.4, [18, 38, -1], fist(), [-2, 36, -0.35], grab(), [26, 0, 1.1], [-42, 0, 0.9]),
  drawn: N([20, 60], [-7, 38], -0.62, -0.1, [55, 50, 0.15], fist(), [-18, 48, -1], grab(), [30, 0, 1], [-54, 0, 0.3]),
  after: N([18, 59], [-7, 37], -0.3, 0.15, [52, 44, 0.2], fist(), [-16, 46, -1], grab(), [28, 0, 1], [-52, 0, 0.35]),
  walk1: N([3, 82], [0, 50.5], 0.14, 0.05, [10, 48, -0.8], loose(), [10, 53, -0.45], grab(), [-15, 3, 0.7], [15, 0, 0.4]),
  walk2: N([3, 83.5], [1, 52], 0.14, 0.05, [4, 48, -0.8], loose(), [11, 54, -0.45], grab(), [1, 0, 0.5], [2, 8, 1]),
  walk3: N([3, 82], [0, 50.5], 0.14, 0.05, [-4, 49, -0.8], loose(), [12, 53, -0.45], grab(), [15, 0, 0.4], [-15, 3, 0.7]),
};
/** Whoever it is done to, with the hands they need for it. */
export const foe = (d: Draw, a = fist(), b = fist()): Draw => [...d.slice(0, 18), ...a, ...b];
export const FOE = { hang: loose(), out: blade(), prey };

// ---------- his face ----------

/** Two eyes and nothing else. `open` 0 shut, 0.5 as much as he bothers, 1 wide; `lid` how flat the upper one lies on it; `look` where. */
export interface Gaze { yaw: number; pitch: number; roll: number; open: number; lid: number; look: Pt; lit: number; dark: number }
export const GAZE: Gaze = { yaw: 0, pitch: 0, roll: 0, open: 0.5, lid: 1, look: [0, 0], lit: 1, dark: 0 };
export function gaze(c: Ctx, x: number, y: number, r: number, o: Partial<Gaze> = {}, rim = RIM) {
  const M = { ...GAZE, ...o }, from = M.yaw < 0 ? -1 : 1, big = r > 40;
  c.save(); c.translate(x, y); c.rotate(M.roll * RAD);
  c.fillStyle = INKY; c.beginPath(); c.arc(0, 0, r * 1.03, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  c.fillStyle = rim; c.fillRect(-r, -r, r * 2, r * 2); // the light comes from above and behind him, so all there is of it is a line
  c.fillStyle = NIGHT; c.beginPath(); c.arc(from * r * 0.03, r * 0.075, r * 0.985, 0, TAU); c.fill();
  c.fillStyle = '#11133a'; c.beginPath(); c.arc(from * r * 0.1, r * 0.2, r * 0.97, 0, TAU); c.fill();
  c.fillStyle = DEEP; c.beginPath(); c.arc(from * r * 0.2, r * 0.4, r * 0.96, 0, TAU); c.fill();
  if (big) { // brushed on, not poured
    c.strokeStyle = 'rgba(70,86,160,0.35)'; c.lineWidth = r * 0.01; for (let i = 0; i < 9; i++) { const a = -2.5 + i * 0.13 + 0.05 * hash(i), d = r * (0.8 + 0.1 * hash(i + 4)); c.beginPath(); c.arc(0, r * 0.05, d, a, a + 0.16 + 0.2 * hash(i + 9)); c.stroke(); }
  }
  if (M.dark > 0) { c.fillStyle = `rgba(2,3,14,${M.dark})`; c.fillRect(-r, -r, r * 2, r * 2); }
  c.restore();
  const at = globe(0, 0, r * 0.96, M.yaw, M.pitch, 0), W = 0.25, top = 0.29, low = 0.2;
  for (const s of [-1, 1]) {
    const mid = s * 0.37, P = (u: number, v: number) => at(mid + u, v + 0.02), curve = (h: number, n = 14): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const u = -1 + (2 * i) / n; return P(u * W, h * Math.sqrt(1 - u * u)); });
    const shape = (p: Pt[]) => { c.beginPath(); for (const q of p) c.lineTo(...q); c.closePath(); };
    // The upper lid is a straight line that cuts off the top of the eye.
    const cutAt = (u: number) => lerp(low * 0.96, -top, M.open) + M.lid * 0.035 * u * s * (1 - 0.4 * M.open), eye = (k: number): Pt[] => { const up: Pt[] = [], down: Pt[] = []; for (let i = 0; i <= 40; i++) { const u = -Math.cos((Math.PI * i) / 40), e = Math.sqrt(1 - u * u); up.push([u, Math.max(-top * e, Math.min(low * e, cutAt(u)))]); down.push([u, low * e]); } return [...up, ...down.reverse()].map(([u, v]) => P(u * W * k + M.look[0] * 0.1, lerp(cutAt(u), v, k) + M.look[1] * 0.05)); };
    c.lineJoin = c.lineCap = 'round';
    if (M.open > 0.03) {
      const [gx, gy] = P(0, low * 0.4), a = Math.min(1, M.lit);
      if (M.lit > 0) glow(c, LIME, gx, gy, r * (0.42 + 0.34 * M.open) * (0.6 + 0.4 * M.lit), 0.62 * a);
      c.save(); shape(eye(1)); c.fillStyle = INKY; c.fill(); c.clip(); c.globalAlpha *= a;
      c.fillStyle = EDGE[0]; shape(eye(1)); c.fill(); c.fillStyle = EDGE[1]; shape(eye(0.9)); c.fill();
      const [px, py] = P(M.look[0] * 0.1, low * 0.42 + M.look[1] * 0.05); c.fillStyle = EDGE[2]; c.beginPath(); c.ellipse(px, py, r * 0.1 * Math.cos((M.yaw + s * 22) * RAD), r * 0.125, 0, 0, TAU); c.fill();
      c.restore();
      if (big) { c.strokeStyle = INKY; c.lineWidth = r * 0.03; c.beginPath(); for (let i = 0; i <= 30; i++) { const u = -Math.cos((Math.PI * i) / 30) * 1.06; c.lineTo(...P(u * W, Math.max(-top * Math.sqrt(Math.max(0, 1 - (u / 1.06) ** 2)), cutAt(u)) - 0.012)); } c.stroke(); c.strokeStyle = 'rgba(96,120,190,0.55)'; c.lineWidth = r * 0.012; c.beginPath(); for (let i = 0; i <= 8; i++) { const u = -1 + i / 4; c.lineTo(...P(u * W * 1.06, Math.max(-top * 1.2, cutAt(u)) - 0.075 - 0.03 * (1 - u * u))); } c.stroke(); }
    } else { c.strokeStyle = 'rgba(143,224,207,0.85)'; c.lineWidth = r * (big ? 0.026 : 0.07); c.beginPath(); for (const p of curve(low * 0.62).slice(1, -1)) c.lineTo(...p); c.stroke(); if (big) { c.strokeStyle = 'rgba(96,120,190,0.4)'; c.lineWidth = r * 0.012; c.beginPath(); for (const p of curve(-top * 0.55).slice(2, -2)) c.lineTo(...p); c.stroke(); } }
  }
  c.restore();
}

// ---------- air ----------

const MIST = halo('236,252,246');
/** Breath in the cold, leaving (x, y) along `ang`: `q` 0..1 from the lips until there is none left. */
export function breath(c: Ctx, x: number, y: number, ang: number, r: number, q: number, seed: number, a = 0.4) {
  if (q <= 0 || q >= 1) return;
  const was = c.globalAlpha;
  for (let i = 0; i < 16; i++) { // let go of bit by bit, so it is a stream and not a cloud
    const k = clamp((q - i * 0.032) / 0.52); if (k <= 0 || k >= 1) continue;
    const d = r * (0.1 + 2.5 * Math.sqrt(k)), w = (hash(seed + i) - 0.5) * 0.55; const s = r * (0.2 + 0.85 * k) * (0.7 + 0.6 * hash(seed + i * 3)); c.globalAlpha = was * a * (1 - k) * Math.min(1, k * 9); c.drawImage(MIST(), x + Math.cos(ang + w) * d - s, y + Math.sin(ang + w) * d - r * 0.55 * k * k - s, s * 2, s * 2);
  }
  c.globalAlpha = was;
}
/** The way of the edge through the air: flat, and gone as fast as it came. */
export const sweep = (c: Ctx, x: number, y: number, r: number, from: number, to: number, w: number, k: number, gone = 0, squash = 1) => { if (k <= 0 || gone >= 1) return; c.save(); c.translate(x, y); c.scale(1, squash); crescent(c, 0, 0, r, from, to, w, k, gone, [INKY, ...EDGE]); c.restore(); };
export type { Who };
