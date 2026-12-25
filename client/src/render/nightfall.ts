// Vesper's hands: what is in them on every frame, and what his moves look like. Only pictures. The blades themselves are in vesper.ts.
// The katana is always in his near hand and the short one in his far hand, point down, and there is no move that uses only one of them
// if two will do. Quick cuts are light; whatever is heavy burns black, with an edge like the sun behind the moon.
import { ST } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import type { Fighter } from '../sim/types';
import { drawHeld, type Held } from './armory';
import { heldIn, Rack, type Hold } from './arsen';
import { crescent, cut, wave } from './cinema';
import { glow } from './downpour';
import { blackSun } from './eclipse';
import type { Motion } from './motion';
import type { Cast, Power } from './moves';
import { hash, TAU, type Ctx } from './paint';
import { clamp01, easeOut, twinkle } from './powers';
import { AFTERGLOW, blackfire, dial, EVEN, flakes, gloam, nightfire, PITCH, SHADE } from './vesper';

type Draw = (c: Ctx, p: Cast) => void;
const all = (...parts: Draw[]): Draw => (c, p) => { for (const d of parts) d(c, p); };

/** The short one, held the other way round: its point is down and behind him unless a move says something else. */
const kept = (...keys: Hold['keys']): Hold => ({ arm: 'daybreak', at: 4, keys: keys.length ? keys : [[0, -24], [3, -24]] });
const LOW = 200, OVER = LOW + 360; // the katana trails behind him, and comes back there over his head
/** As in arsen.ts. */
export const TOOLS: Record<string, Hold[]> = {
  a1: [{ arm: 'evenfall', keys: [[0, LOW], [0.6, 212], [0.85, 216], [1, 368], [1.5, 410], [2.3, 418], [3, OVER]] }, kept()],
  a2: [{ arm: 'evenfall', keys: [[0, 60], [0.6, 150], [1, 204], [3, LOW]] }, kept([0, -24], [0.55, -150], [0.85, -158], [1, 8], [1.5, 46], [2.3, 52], [3, -24])],
  a3: [{ arm: 'evenfall', keys: [[0, LOW], [0.6, 214], [2.3, 206], [3, LOW]] }, kept([0, -24], [1, 40], [2.3, 44], [3, -24])],
  a4: [{ arm: 'evenfall', keys: [[0, LOW], [0.5, 236], [0.85, 262], [1, 384], [1.6, 444], [2.4, 450], [3, OVER]] }, kept([0, -24], [0.5, -90], [0.85, -112], [1, 30], [1.6, 100], [2.4, 106], [3, -24])],
  up: [{ arm: 'evenfall', keys: [[0, LOW], [0.6, 238], [0.86, 244], [1, 388], [1.6, 446], [2.4, 452], [3, OVER]] }, kept([0, -24], [0.6, -110], [0.86, -118], [1, 34], [1.6, 104], [2.4, 110], [3, -24])],
  low: [{ arm: 'evenfall', keys: [[0, LOW], [0.6, 182], [0.86, 176], [1, 20], [1.6, -8], [2.4, -14], [3, -160]], tilt: 0.34, size: 0.96 }, kept([0, -24], [0.5, -90], [2.5, -90], [3, -24])],
  rush: [{ arm: 'evenfall', keys: [[0, LOW], [0.8, 188], [1.2, 184], [1.45, 20], [2.3, -12], [3, -160]] }, kept([0, -24], [1.2, 160], [2.3, 176], [3, -24])],
  air: [{ arm: 'evenfall', keys: [[0, 60], [0.6, 6], [2.2, 0], [3, 20]] }, kept([0, -24], [0.6, 176], [2.2, 180], [3, -24])],
  dive: [{ arm: 'evenlit', keys: [[0, LOW], [0.5, 250], [0.86, 268], [3, 270]], both: -9 }],
  m1: [{ arm: 'evenlit', keys: [[0, LOW], [0.8, 226], [1, 372], [2, 392], [3, OVER]] }, kept([0, -24], [0.8, 150], [2, 168], [3, -24])],
  m2: [{ arm: 'evenfall', keys: [[0, LOW], [0.12, 66], [0.76, 60], [0.9, 118], [1, -4], [1.6, -40], [2.4, -44], [3, -160]] }, kept([0, -24], [0.12, 116], [0.76, 122], [0.9, 60], [1, 170], [2.4, 184], [3, -24])],
  m2t: [{ arm: 'evenlit', keys: [[0, 60], [0.4, 130], [0.82, 150], [1, -6], [1.6, -46], [2.4, -50], [3, -160]] }, kept([0, 122], [0.5, 40], [1, 176], [2.4, 186], [3, -24])],
  m3: [{ arm: 'evenfall', keys: [[0, LOW], [1, 206], [3, LOW]] }, { ...kept([0, -24], [0.6, 120], [0.9, 128], [1, 4]), till: 1 }],
  m3t: [{ arm: 'evenfall', keys: [[0, 206], [0.12, 210], [0.24, 30], [0.34, -30], [0.42, -40], [0.5, 60], [0.58, 110], [0.68, 120], [0.8, -60], [1, -70], [2.2, -70], [3, -160]] }, { ...kept([0.2, -24], [0.42, 150], [0.52, 0], [0.7, 30], [3, -24]), from: 0.2 }],
  m4: [{ arm: 'evenfall', keys: [[0, LOW], [0.24, 150], [0.36, 122]], till: 0.36 }, { arm: 'evenlit', keys: [[0.36, 122], [0.6, 132], [0.92, 146], [1, 2], [1.4, -18], [2.3, -20], [2.7, -90], [3, -160]], both: -9, from: 0.36, size: 1.12 }],
  m4t: [{ arm: 'evenfall', keys: [[0, LOW], [0.25, 206], [0.5, 170]], till: 0.5 }, { arm: 'evenlit', keys: [[0.5, 170], [0.72, 112], [0.94, 118], [1, -14], [1.6, -48], [2.4, -50], [2.8, -150]], from: 0.5, till: 2.8, size: 1.1 }, kept([0, -24], [0.12, 150], [0.24, 4], [0.9, 6], [1.02, 120], [2.4, 150], [3, -24])],
  ult: [{ arm: 'evenfall', keys: [[0, LOW], [0.16, 120], [0.34, 90]], till: 0.34 }, { arm: 'evenlit', keys: [[0.34, 90], [0.6, 90], [0.74, 196], [0.95, 192], [1, 4], [1.6, -6], [2.6, -20], [3, -160]], from: 0.34, size: 1.12 }, kept([0, -24], [0.16, 60], [0.34, 90], [0.62, 90], [0.74, 20], [1, -10], [3, -24])],
  ult2: [{ arm: 'evenlit', keys: [[0, -34], [0.95, -34], [0.985, 30], [1, -52], [2.3, -56], [3, -160]], size: 1.12 }, kept([0, 150], [2.3, 150], [3, -24])],
};

export class Blades extends Rack {
  hold(f: Fighter, m: Motion) {
    const free = f.state === ST.IDLE || f.state === ST.RUN || f.state === ST.AIR || f.state === ST.LAND || f.state === ST.JUMPSQUAT || f.state === ST.DASH || f.state === ST.RESPAWN, run = f.state === ST.RUN || f.state === ST.DASH, air = f.state === ST.AIR;
    const still: Held[] = [{ arm: 'evenfall', at: 6, ang: run ? 186 : air ? 214 : LOW }, { arm: 'daybreak', at: 4, ang: run ? 196 : air ? 12 : -24 }];
    this.held = f.weapon ? [] : m.at >= 0 ? heldIn(ROSTER[f.char].moveKeys[f.move], m.at, TOOLS) : f.state === ST.BLOCK ? [{ arm: 'evenfall', at: 6, ang: 62 }, { arm: 'daybreak', at: 4, ang: 118 }] : free ? still : [];
    this.since = this.held.length ? this.since + 1 : 0;
    if (m.at >= 0 && ['air', 'm1'].includes(ROSTER[f.char].moveKeys[f.move])) this.hush(); // he turns too fast for a trail; the rings around him are drawn below
  }
  /** What hangs at his side meanwhile (see Figure.blade): only the sheath, or the sword in it. */
  get hip() { return this.held.some((h) => h.arm !== 'daybreak') ? 'front' : 'sheathed'; }
  protected stay() {}
}

// ---------- the moves ----------

const LIGHTED = ['#8a5a14', '#ffd27a', '#ffffff'] as const, PALE = ['#6b5a34', '#ffe9bf', '#ffffff'] as const;
/** The path of a blade, there at once and thinner from then on. */
const slash = (x: number, y: number, r: number, from: number, to: number, w: number, late = 0, colors: readonly string[] = LIGHTED): Draw => (c, { on }) => { const n = on - late; if (n >= -1 && n < 9) crescent(c, x, y, r, from, to, w, easeOut((n + 2) / 3), clamp01((n - 1) / 8), colors); };
/** The same with the burning one: black, torn, and there for longer. */
const rend = (x: number, y: number, r: number, from: number, to: number, w: number, last = 13): Draw => (c, { on, since, time }) => {
  if (on < -1 || since >= last) return;
  const gone = clamp01((since - 2) / (last - 2)); // it stays black and gets thinner: it is never half there
  gloam(c, dial(x, y, r + since * 1.6, from, to, w * (1 - gone), easeOut((on + 2) / 3)), w * 0.24 * (1 - 0.6 * gone), Math.floor(time / 2));
};
const spark = (x: number, y: number, r: number): Draw => (c, { since, time }) => { if (since >= 0 && since < 7) twinkle(c, x, y, r * (1 - since / 7), time * 0.05, '#fff4d0'); };
const pulse = (x: number, y: number, r: number, many = 2, flat = 1): Draw => (c, { since }) => {
  for (let i = 0; i < many; i++) { const q = (since - i * 3) / 14; if (q > 0 && q < 1) { c.save(); c.globalAlpha *= 1 - q; c.translate(x, y); c.scale(1, flat); wave(c, 0, 0, r * (0.25 + 0.85 * easeOut(q)), 7 * (1 - q), i % 2 ? EVEN[1] : EVEN[0]); c.restore(); } }
};
const dust = (x: number, w: number): Draw => (c, { on }) => {
  if (on < 0 || on > 18) return;
  const q = on / 18; c.fillStyle = 'rgba(40,44,46,0.75)';
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, d = w * (0.2 + hash(i + x)) * easeOut(q); c.beginPath(); c.arc(x + s * d, -2 - 13 * hash(i + 4) * q, (5 + 5 * hash(i)) * (1 - q), 0, TAU); c.fill(); }
};
/** Fire on the blade while it is held up. */
const kindled = (from: number, size: number): Draw => (c, { on, wind, time, rack }) => {
  if (on >= 0 || !rack || wind < from) return;
  const k = easeOut((wind - from) / 0.25), [x, y] = rack.tip(58), [x0, y0] = rack.tip(16);
  glow(c, SHADE, x, y, 74 * k * size, 0.8); glow(c, AFTERGLOW, x, y, 46 * k * size, 0.6);
  nightfire(c, Array.from({ length: 6 }, (_, i) => { const q = i / 5; return [x0 + (x - x0) * q * 1.5, y0 + (y - y0) * q * 1.5 + 4, (15 + 8 * q) * size, (26 + 24 * hash(i)) * k * size, i * 3, -16 * q] as const; }), time);
};
/** Something in his way is on fire now, and it is not him. */
const wake = (x: number, w: number, h: number, many = 5, late = 0): Draw => (c, { on, time }) => {
  const n = on - late; if (n < 0 || n > 26) return;
  const k = easeOut((n + 1) / 4) * (1 - clamp01((n - 8) / 18));
  nightfire(c, Array.from({ length: many }, (_, i) => { const q = many > 1 ? i / (many - 1) : 0.5; return [x + w * (q - 0.5), 4, 20 + 15 * hash(i + 3), h * (0.5 + 0.6 * Math.sin(Math.PI * (0.15 + 0.75 * q))) * k, i * 2.7, 14 * (q - 0.3)] as const; }), time);
};
/** Crossed, and waiting: a line of light runs down both of them to where they meet. */
const ready: Draw = (c, { on, fr, time }) => {
  if (on >= 0 || fr < 2 || fr > 11) return;
  const k = Math.min(1, (fr - 1) / 3), x = 27, y = -56;
  glow(c, AFTERGLOW, x, y, 34 * k, 0.8); twinkle(c, x, y, 17 + 5 * Math.sin(time * 0.5), time * 0.05, '#ffffff');
  c.save(); c.globalAlpha *= 0.8 * k; for (const [r, w] of [[34, 2.6], [40, 1.1]] as const) { c.strokeStyle = EVEN[0]; c.lineWidth = w; c.beginPath(); c.arc(8, -44, r, -1.15, 0.95); c.stroke(); } c.restore();
};
/** Their blow goes past him in sparks, and he is already through. */
const turned: Draw = (c, { fr, time }) => {
  if (fr > 8) return;
  const q = fr / 8; glow(c, AFTERGLOW, 28, -54, 88 * (1 - q * 0.5), 1);
  for (let i = 0; i < 12; i++) { const a = -0.7 + (hash(i) - 0.5) * 2.4, d = 14 + 80 * easeOut(q) * (0.3 + hash(i + 3)); cut(c, 28 + Math.cos(a) * d, -54 + Math.sin(a) * d, a, 2.8 * (1 - q), 1, [EVEN[0], EVEN[1], '#ffffff'], 13); }
  twinkle(c, 28, -54, 58 * (1 - q), time * 0.08, '#ffffff');
};
/** The short one in the air, end over end, with a thin black line behind it. */
const thrown: Draw = (c, { on, mv, time }) => {
  if (on < 0 || on > mv.active + 5) return;
  const q = easeOut((on + 1.5) / 4), x = 30 + 112 * q, gone = clamp01((on - mv.active) / 5);
  c.save(); c.globalAlpha *= 1 - gone;
  gloam(c, [[12, -41.5], [x - 14, -43.5], [x, -41], [x - 14, -38.5]], 4, Math.floor(time / 2)); glow(c, AFTERGLOW, x, -41, 24, 0.7);
  drawHeld(c, { arm: 'daybreak', at: 4, ang: on > 3 ? 0 : -on * 130 }, { x: x - 18, y: -41 }, 1, { rot: 0, turn: 0 });
  c.restore();
};
/** Gone from there, and here. Then three cuts that are all in the air at once. */
const arrived: Draw = (c, { fr, time, held, f, on, since }) => {
  if (fr < 14) { const q = clamp01((fr - 2) / 11), w = 13 * (1 - q); if (fr >= 2 && w > 0.4) gloam(c, [[-118, -42], [-30, -42 - w], [14, -44 - w * 0.4], [14, -36 + w * 0.4], [-30, -34 + w]], 9 * (1 - q), Math.floor(time / 2)); if (fr < 5 && held) blackfire(c, (held.x - f.x) * f.facing, held.y - f.y + 2, 34, 84 * (fr / 5), time, 4); }
  for (const [at, a, r] of [[7, -0.7, 74], [12, 0.62, 80], [17, -0.12, 88]] as const) { const n = fr - at; if (n >= 0 && n < 11) cut(c, 34, -46, a, 8 * (1 - n / 11), easeOut((n + 1) / 2), n < 2 ? ['#ffffff'] : [EVEN[0], PITCH], r); }
  if (on >= -1 && on < 9) crescent(c, 10, -40, 62, 1.1, -1.7, 24, easeOut((on + 2) / 3), clamp01((on - 1) / 8), PALE);
  if (since >= 0 && since < 8) twinkle(c, 38, -66, 40 * (1 - since / 8), 0.3, '#ffffff');
};
/** Down it comes, and the ground burns as far as he can see. */
const slam: Draw = (c, p) => {
  const { on, since } = p; if (on < -1) return;
  rend(4, -44, 104, -2.7, 0.55, 76, 17)(c, p);
  if (on < 0) return;
  for (let i = 0; i < 4; i++) wake(46 + i * 30, 26, 74 + i * 16, 2, i * 2)(c, p); // it runs away from him
  pulse(70, -4, 150, 3, 0.3)(c, p); dust(66, 100)(c, p); flakes(c, 70, -20, 22, 5, -1, 2.2, 190, 8, (since + 1) / 30);
  if (since < 8) twinkle(c, 70, -20, 74 * (1 - since / 8), 0.4, '#fff4d0');
};
/** The short one goes in and stays there. It gets dark; and then nobody has seen the other one move. */
const lightsOut: Draw = (c, p) => {
  const { fr, on, since, rack } = p;
  if (fr >= 6 && fr < 16) { const q = (fr - 6) / 10; twinkle(c, 34, -46, 40 * (1 - q), 0.5, '#ffffff'); for (let i = 0; i < 9; i++) { const a = (hash(i) - 0.5) * 2.2, d = 60 * easeOut(q) * (0.4 + hash(i + 4)); cut(c, 34 + Math.cos(a) * d, -46 + Math.sin(a) * d, a, 2.6 * (1 - q), 1, [EVEN[0], EVEN[1]], 12); } }
  if (on < 0) { kindled(0.5, 1.35)(c, p); if (rack && fr > 19) twinkle(c, ...rack.tip(90), 34 * Math.sin(((fr - 19) / 6) * Math.PI), 0.2, '#ffffff'); return; }
  rend(8, -46, 112, -2.2, 0.8, 92, 20)(c, p);
  const n = since / 16; if (n < 1) for (const [a, w] of [[0.5, 15], [0.5, 6]] as const) cut(c, 46, -44, a, w * (1 - n), 1, w > 10 ? [EVEN[0], PITCH] : ['#ffffff'], 300 * easeOut((since + 1) / 3)); // through them, and through everything behind them
  flakes(c, 58, -44, 26, 5, 0.3, 2.4, 210, 8, (since + 1) / 32); pulse(50, -42, 170, 3)(c, p);
};
const twilight: Draw = (c, { on, fr, since }) => {
  const k = on < 0 ? clamp01((fr - 6) / 6) : 1 - clamp01((since - 3) / 14);
  if (k > 0) { c.save(); c.globalAlpha *= 0.66 * k; c.fillStyle = PITCH; c.fillRect(-3000, -3000, 6000, 6000); c.restore(); }
};
/** Gone for a moment: only the line he takes is there. */
const passing: Draw = (c, { on, fade, time }) => {
  if (on < -2 || fade <= 0) return;
  gloam(c, [[-120, -40], [-40, -52 * fade - 4], [26, -46], [26, -34], [-40, -40 + 22 * fade]], 8 * fade, Math.floor(time / 2));
};
const falling: Draw = (c, p) => {
  const { on, f, rack, fade, time } = p, n = f.grounded ? rack?.landed ?? 0 : -1;
  if (n < 0) { if (on >= 0) nightfire(c, ([[-12, 104], [4, 140], [17, 90]] as const).map(([d, h]) => [d, -8, 26, h * fade, d, -10] as const), time); return; }
  wake(4, 110, 78, 6)(c, { ...p, on: n } as Cast); pulse(4, -2, 110, 2, 0.3)(c, { ...p, since: n } as Cast); dust(4, 74)(c, { ...p, on: n } as Cast);
};
/** A ring of fire around him that goes up with him. */
const corona = (front: boolean): Draw => (c, { on, fade, time, wind }) => {
  const k = on < 0 ? wind * wind : fade; if (k <= 0.05) return;
  for (let i = 0; i < 3; i++) { c.save(); c.translate(2, -14 - i * 27); c.scale(1, 0.3); const a = time * 0.52 + i * 2.1, s = Math.sin(a) > 0 === front; if (s) gloam(c, dial(0, 0, 50 - i * 5, a - 2.5, a, 17 * k), 6, Math.floor(time / 2) + i); c.restore(); }
  if (!front && on >= 0) nightfire(c, [-20, 0, 20].map((d) => [d, 26, 26, 66 * fade, d, 0] as const), time);
};
const pinwheel: Draw = (c, { on, wind, fade, time }) => {
  if (wind < 1 || fade <= 0) return;
  const a = (on / 7) * TAU;
  gloam(c, dial(4, -34, 58, a - 2.5, a, 21 * fade), 6, Math.floor(time / 2)); crescent(c, 4, -34, 40, a - 2.1 + Math.PI, a + Math.PI, 12, 1, 1 - fade, PALE);
};
const sweep: Draw = (c, { on, time }) => { if (on < -1 || on > 11) return; c.save(); c.translate(2, -8); c.scale(1, 0.3); gloam(c, dial(0, 0, 80, 2.9, -0.7, 34 * (1 - clamp01((on - 2) / 9)), easeOut((on + 2) / 3)), 9, Math.floor(time / 2)); c.restore(); };

export const NIGHTFALL: Record<string, Power> = {
  a1: { front: all(slash(4, -40, 58, 2.3, -0.9, 20), spark(46, -52, 26)) },
  a2: { front: all(slash(6, -42, 46, -1.7, 0.9, 16, 0, PALE), spark(46, -42, 24)) },
  a3: { front: all(pulse(42, -40, 40), spark(42, -40, 34)) },
  a4: { front: all(rend(0, -40, 66, 2, -1.5, 30, 11), slash(4, -40, 50, 2.2, -1.7, 18, 2, PALE), spark(36, -74, 38)) },
  up: { front: all(rend(2, -46, 66, 1.7, -1.7, 28, 11), slash(0, -46, 52, 1.8, -1.9, 16, 1, PALE), spark(20, -100, 36)) },
  low: { back: dust(48, 46), front: sweep },
  rush: { back: passing, front: all(rend(20, -40, 56, -1.8, 0.8, 26, 11), spark(56, -40, 34)) },
  air: { front: pinwheel }, dive: { back: falling },
  m1: { back: corona(false), front: corona(true) },
  m2: { front: all(ready, slash(10, -44, 64, -1.9, 0.9, 30), slash(8, -44, 54, 1.2, -1.2, 20, 2, PALE), spark(58, -42, 38)) },
  m2t: { front: all(turned, rend(14, -44, 82, -2.2, 0.9, 50, 15), pulse(52, -42, 90, 3)) },
  m3: { front: thrown }, m3t: { front: arrived },
  m4: { front: all(kindled(0.36, 1.2), slam) }, m4t: { back: twilight, front: lightsOut },
};

// ---------- somebody's stance ----------

/** How far it is worn down: a sun at their feet that gets covered bit by bit, and cracks that open in the air around them. Whole, there is nothing to see. */
export function worn(c: Ctx, v: Fighter, max: number, h: number, time: number) {
  const k = clamp01(v.stance / max), y = v.y - h * 0.5;
  if (k <= 0) return;
  if (k >= 1) { // on their knees: nobody can miss it
    const beat = 1 + 0.14 * Math.max(0, Math.sin(time * 0.3)) ** 3;
    glow(c, SHADE, v.x, y, 90, 0.6);
    for (let i = 0; i < 2; i++) { const p = (time * 0.034 + i / 2) % 1; c.save(); c.globalAlpha *= 1 - p; wave(c, v.x, y, 62 * (1 - p) + 14, 3.6 * p + 0.6, EVEN[1 - i]); c.restore(); } // it closes in on them
    blackSun(c, v.x, v.y - h - 36, 13 * beat, time / 14);
    return;
  }
  const near = k > 0.72, blink = near && time % 12 < 5, a0 = -Math.PI / 2, r = 27;
  c.save(); c.translate(v.x, v.y + 4); c.scale(1, 0.32); c.lineCap = 'butt';
  c.strokeStyle = 'rgba(7,9,12,0.7)'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
  c.strokeStyle = blink ? '#ffffff' : near ? EVEN[0] : '#ffd27a'; c.lineWidth = 5.6; c.beginPath(); c.arc(0, 0, r, a0, a0 + TAU * k); c.stroke();
  c.restore();
  if (k > 0.34) for (let i = 0; i < Math.floor(k * 8); i++) { const a = i * 2.2 + 0.6, d = 17 + 4 * hash(i); cut(c, v.x + Math.cos(a) * d, y + Math.sin(a) * d * 1.5, a + 0.9 * (hash(i + 5) - 0.5), 1.8 + 1.6 * k, 1, [PITCH, near ? EVEN[0] : '#ffd27a'], 8 + 10 * k * hash(i + 2)); }
}
