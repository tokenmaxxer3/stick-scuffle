// Vesper's hands: what is in them on every frame, and what his moves look like. Only pictures. The gear itself is in vesper.ts.
// Ordinary blows are steel and brass, and ring: a double line of sound runs out of them. The dark is saved for Last Bell and Evenfall.
import { ST } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import type { Fighter } from '../sim/types';
import type { Held } from './armory';
import { heldIn, Rack, type Hold } from './arsen';
import { crescent, cut, wave } from './cinema';
import { glow } from './downpour';
import type { Motion } from './motion';
import type { Cast, Power } from './moves';
import { hash, TAU, type Ctx } from './paint';
import { clamp01, easeOut, twinkle } from './powers';
import { AFTERGLOW, BONE, BRASS, dial, EVEN, flakes, gloam, GREEN, HAND, hook, LINEN, PITCH, rope, SHADE } from './vesper';

type Draw = (c: Ctx, p: Cast) => void;
const all = (...parts: Draw[]): Draw => (c, p) => { for (const d of parts) d(c, p); };

/** As in arsen.ts. Whatever isn't listed here he does with nothing in his hands. */
export const TOOLS: Record<string, Hold[]> = {
  a1: [{ arm: 'breaker', keys: [[0, 60], [0.55, 128], [0.85, 132], [1, 0], [1.5, -34], [2.3, -40], [3, 30]] }],
  a2: [{ arm: 'breaker', keys: [[0, -30], [0.55, -70], [0.85, -74], [1, 12], [1.5, 40], [2.3, 46], [3, 30]], flip: true }],
  a3: [{ arm: 'breaker', keys: [[0, 40], [0.6, 70], [1, 120], [2.3, 124], [3, 40]] }],
  a4: [{ arm: 'breaker', keys: [[0, 0], [0.5, -40], [1, 14], [1.6, 62], [2.4, 70], [3, 40]] }],
  up: [{ arm: 'breaker', keys: [[0, -40], [0.6, -110], [0.86, -114], [1, 24], [1.6, 92], [2.4, 98], [3, 40]], flip: true }],
  low: [{ arm: 'casket', keys: [[0, 176], [0.6, 172], [0.86, 170], [1, 8], [1.6, 2], [2.4, 2], [3, 60]], tilt: 0.78, from: 0.16, till: 2.7 }],
  rush: [{ arm: 'breaker', keys: [[0, 140], [0.8, 168], [1.2, 160], [1.45, 2], [2.3, -6], [3, 30]] }],
  air: [{ arm: 'breaker', keys: [[0, 60], [0.6, 84], [1, 50], [2, 50], [3, 40]] }],
  dive: [{ arm: 'casket', keys: [[0, 60], [0.4, 40], [0.86, -90], [3, -90]], both: 9, from: 0.16, till: 2.75 }],
  m1: [{ arm: 'breaker', keys: [[0, 0], [0.8, -40], [1, 10], [1.5, 20], [1.66, 70], [2.2, 104], [3, 40]] }],
  m2: [{ arm: 'breaker', keys: [[0, 40], [0.12, 84], [0.76, 90], [0.88, 140], [1, 0], [1.6, -30], [2.4, -34], [3, 30]] }],
  m2t: [{ arm: 'breaker', keys: [[0, 90], [0.5, 150], [0.82, 160], [1, -6], [1.6, -46], [2.4, -50], [3, 30]] }],
  m3: [{ arm: 'breaker', keys: [[0, 30], [1, -120], [3, -60]] }],
  m3t: [{ arm: 'breaker', keys: [[0, -120], [0.4, 60], [0.9, 80], [3, 30]] }],
  m4: [{ arm: 'casket', keys: [[0, 120], [0.3, 128], [0.6, 158], [0.92, 166], [1, 6], [1.4, -16], [2.35, -18], [2.7, 60], [3, 100]], both: 10, from: 0.18, till: 2.86, size: 1.1 }],
  m4t: [{ arm: 'breaker', keys: [[0, 60], [0.16, 0], [0.4, 30]], till: 0.32 }, { arm: 'evenfall', keys: [[0.32, 128], [0.5, 100], [0.6, 90], [0.955, 90], [1, -28], [1.6, -58], [2.4, -58], [2.7, 80]], from: 0.32, till: 2.62 }],
  ult: [{ arm: 'evenfall', keys: [[0.4, 150], [0.62, 96], [0.7, 90], [0.96, 90], [1, 4], [1.5, -4], [3, -4]], from: 0.4, till: 2.5 }],
  ult2: [{ arm: 'evenfall', keys: [[0, -4], [1, -4]], till: 0.03 }],
};

export class Belfry extends Rack {
  hold(f: Fighter, m: Motion) {
    const free = f.state === ST.IDLE || f.state === ST.RUN || f.state === ST.AIR || f.state === ST.LAND || f.state === ST.JUMPSQUAT || f.state === ST.DASH || f.state === ST.RESPAWN;
    const low: Held = { arm: 'breaker', at: 6, ang: f.state === ST.RUN || f.state === ST.DASH ? 196 : f.state === ST.AIR ? 20 : -34 };
    this.held = f.weapon ? [] : m.at >= 0 ? heldIn(ROSTER[f.char].moveKeys[f.move], m.at, TOOLS) : f.state === ST.BLOCK ? [{ arm: 'breaker', at: 6, ang: 78 }] : free ? [low] : [];
    this.since = this.held.length ? this.since + 1 : 0;
  }
  /** What is on his back meanwhile (see Figure.blade): the case with the sword in it, without it, or nothing. */
  get hip() { return this.held.some((h) => h.arm === 'casket') ? 'gone' : this.held.some((h) => h.arm === 'evenfall') ? 'front' : 'sheathed'; }
  protected stay() {}
}

// ---------- the moves ----------

const STEEL = ['#2c5a48', '#a9cdbb', '#ffffff'] as const, TONE = [BRASS[0], '#e8cf8a', '#fffbe6'] as const;
/** The path of the blade, there at once and thinner from then on. */
const slash = (x: number, y: number, r: number, from: number, to: number, w: number): Draw => (c, { on }) => { if (on >= -1 && on < 9) crescent(c, x, y, r, from, to, w, easeOut((on + 2) / 3), clamp01((on - 1) / 8), STEEL); };
/** It rings: two lines at a time, out of the place that was struck. `ang` is the way it goes, `wide` how much of the circle. */
const ring = (x: number, y: number, r: number, ang = 0, many = 2, wide = 1): Draw => (c, { since }) => {
  if (since < 0) return;
  for (let i = 0; i < many; i++) {
    const q = (since - i * 3) / 15; if (q <= 0 || q >= 1) continue;
    for (const [d, w] of [[0, 3.4], [6, 1.4]] as const) { c.strokeStyle = i % 2 ? TONE[1] : TONE[2]; c.lineWidth = w * (1 - q); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * (0.3 + 0.8 * easeOut(q)) + d, ang - wide, ang + wide); c.stroke(); }
  }
};
const spark = (x: number, y: number, r: number): Draw => (c, { since, time }) => { if (since >= 0 && since < 7) twinkle(c, x, y, r * (1 - since / 7), time * 0.05, '#fffbe6'); };
const dust = (x: number, w: number): Draw => (c, { on }) => {
  if (on < 0 || on > 18) return;
  const q = on / 18; c.fillStyle = 'rgba(226,212,176,0.8)';
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, d = w * (0.2 + hash(i + x)) * easeOut(q); c.beginPath(); c.arc(x + s * d, -2 - 13 * hash(i + 4) * q, (5 + 5 * hash(i)) * (1 - q), 0, TAU); c.fill(); }
};
/** The rope goes up into nowhere: there is a tower wherever he is. */
const climb: Draw = (c, { on, wind, fade, time, rack }) => {
  const [x, y] = rack?.tip(0, true) ?? [2, -70], up = on < 0 ? 120 * wind * wind : 250 * fade;
  if (up < 6) return;
  rope(c, [x, -76 + Math.min(0, y * 0)], [x + 26, -76 - up], 0, time, on < 0 ? 9 * (1 - wind) : 0);
  c.save(); c.translate(x + 26, -76 - up); c.rotate(-1.4); hook(c); c.restore();
};
const lifted: Draw = (c, { on }) => { for (const [n, r] of [[0, 56], [9, 62]]) if (on - n >= -1 && on - n < 8) crescent(c, 4, -44, r, 1.5, -1.9, n ? 26 : 18, easeOut((on - n + 2) / 3), clamp01((on - n - 1) / 7), STEEL); };
/** The teeth, ready: a glint that runs along them, and the place where he wants it. */
const ready: Draw = (c, { on, fr, time }) => {
  if (on >= 0 || fr < 2 || fr > 11) return;
  const k = Math.min(1, (fr - 1) / 3), q = (fr - 2) / 9;
  c.save(); c.globalAlpha *= 0.85 * k; c.strokeStyle = TONE[1]; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.arc(8, -42, 40, -1.15, 1.0); c.stroke(); c.lineWidth = 1; c.beginPath(); c.arc(8, -42, 46, -0.95 * k, 0.8 * k); c.stroke(); c.restore();
  twinkle(c, 27, -84 + 34 * q, 15, time * 0.06, '#ffffff');
};
/** What struck him is still in the teeth when he answers. */
const turned: Draw = (c, { fr, on, time }) => {
  if (fr < 7) { const q = fr / 7; glow(c, AFTERGLOW, 26, -52, 74 * (1 - q * 0.5), 0.9); for (let i = 0; i < 9; i++) { const a = -0.4 + (hash(i) - 0.5) * 3, d = 12 + 58 * easeOut(q) * hash(i + 3); cut(c, 26 + Math.cos(a) * d, -52 + Math.sin(a) * d, a, 2.6 * (1 - q), 1, TONE, 9); } twinkle(c, 26, -52, 46 * (1 - q), time * 0.08, '#ffffff'); }
  if (on >= -1) { crescent(c, 14, -42, 66, -2, 1, 34, easeOut((on + 2) / 3), clamp01((on - 1) / 9), STEEL); }
};
/** Out it goes, and it hangs in the air for as long as it can catch somebody. */
const thrown: Draw = (c, { on, wind, fr, mv, time, rack }) => {
  const [hx, hy] = rack?.tip(0, true) ?? [28, -42], x0 = on < 0 ? -20 - 8 * wind : 26, y0 = on < 0 ? -58 : -42;
  if (on < 0) { const a = fr * 0.9; for (let i = 0; i < 2; i++) { c.save(); c.globalAlpha *= i ? 1 : 0.35; c.translate(x0 + Math.cos(a - (1 - i) * 0.6) * 25, y0 - 14 + Math.sin(a - (1 - i) * 0.6) * 25); if (i) rope(c, [-Math.cos(a) * 25, -Math.sin(a) * 25], [0, 0], 0); c.rotate(a + 1.6); hook(c, i ? undefined : TONE[1]); c.restore(); } return; }
  const out = on < mv.active ? easeOut((on + 2) / 4) : Math.max(0, 1 - (on - mv.active) / 12), far = 26 + 118 * out;
  if (out <= 0.02) return;
  rope(c, [x0, y0], [far, -40], on < mv.active ? 0 : 16 * (1 - out), time, on < mv.active ? 6 * (1 - out) : 5);
  c.save(); c.translate(far, -40); hook(c); c.restore();
  if (on < 5) for (const d of [-8, 8]) cut(c, far - 40, -40 + d, 0, 2 * (1 - on / 5), 1, STEEL, 46);
  void hx; void hy;
};
const reeled: Draw = (c, { fr, f, held, time, on, since }) => {
  if (held && fr < 14) { const x = (held.x - f.x) * f.facing, y = held.y - f.y - 38; rope(c, [16, -46], [x - 6, y], 0, time, fr < 4 ? 4 : 0, 2.4); c.save(); c.translate(x - 9, y); hook(c); c.restore(); }
  if (fr >= 13 && fr < 22) { const n = fr - 13; for (let i = 0; i < 2; i++) wave(c, 28, -42, (16 + 34 * easeOut(n / 9)) * (1 - i * 0.3), 3.6 * (1 - n / 9), TONE[2 - i]); if (n < 6) twinkle(c, 30, -44, 34 * (1 - n / 6), 0.3, '#ffffff'); }
  if (on >= 0) { ring(34, -8, 74, -0.6, 2, 1.2)(c, { since } as Cast); dust(34, 52)(c, { on } as Cast); }
};
/** Something in there hums, and it gets a little darker around it. */
const hum: Draw = (c, { on, wind, time, rack }) => {
  if (on >= 0) return;
  const [x, y] = rack?.tip(46) ?? [-20, -90], k = clamp01(wind * 1.6 - 0.4); if (k <= 0) return;
  glow(c, SHADE, x, y, 78 * k, 0.75);
  for (let i = 0; i < 3; i++) { const q = 1 - ((time * 0.045 + i / 3) % 1); c.save(); c.globalAlpha *= k * (1 - q); wave(c, x, y, 12 + 46 * q, 2, TONE[1]); c.restore(); }
};
const slam: Draw = (c, { on, since }) => {
  if (on < -1) return;
  if (on < 9) crescent(c, 4, -36, 86, -2.5, 0.7, 48, easeOut((on + 2) / 3), clamp01((on - 1) / 9), [BRASS[0], LINEN, '#fffbe6']);
  if (on < 0) return;
  ring(64, -6, 128, -Math.PI / 2, 4, 1.5)(c, { since } as Cast); dust(66, 96)(c, { on } as Cast);
  if (since < 8) twinkle(c, 66, -16, 66 * (1 - since / 8), 0.4, '#fffbe6');
  const q = clamp01((on - 2) / 22); c.fillStyle = PITCH; if (q < 1) for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.08 + 0.84 * (i / 6)), l = (20 + 26 * hash(i + 2)) * easeOut((on + 1) / 4) * (1 - q); c.save(); c.translate(66, 1); c.scale(1, 0.28); c.rotate(a + Math.PI); c.fillRect(6, -1.6, l * 1.6, 3.2); c.restore(); }
};
/** One stroke of the evening bell. The sword goes up to twelve and stays there; then it is six. */
const lastBell: Draw = (c, { fr, on, since, wind, mv, time, rack, fade }) => {
  const step = Math.floor(time / 3), [x, y] = [6, -46];
  if (on < 0) {
    const k = clamp01((fr - 14) / 8); if (k <= 0) return;
    const [tx, ty] = rack?.tip(HAND * 0.7) ?? [10, -150];
    glow(c, SHADE, tx, ty, 120 * k, 0.8); glow(c, AFTERGLOW, tx, ty, 34 * k, 0.55);
    for (let i = 0; i < 7; i++) { const q = 1 - ((time * 0.035 + i / 7) % 1), a = i * 2.4 + 0.3, d = 20 + 84 * q; c.save(); c.globalAlpha *= k * (1 - q); gloam(c, [[tx + Math.cos(a) * d, ty + Math.sin(a) * d], [tx + Math.cos(a) * (d + 20) - 3 * Math.sin(a), ty + Math.sin(a) * (d + 20) + 3 * Math.cos(a)], [tx + Math.cos(a) * (d + 20) + 3 * Math.sin(a), ty + Math.sin(a) * (d + 20) - 3 * Math.cos(a)]], 3, i + step); c.restore(); } // the light around it runs into it
    if (wind > 0.94) twinkle(c, tx, ty - 30, 40, 0.2, '#ffffff');
    return;
  }
  const gone = clamp01((on - 3) / 14); // it stays black and gets thinner: the dark is never half there
  if (gone < 1) { c.save(); c.globalAlpha *= 1 - gone ** 7; gloam(c, dial(x, y, 104, -Math.PI / 2 - 0.25, 1.15, 62 * (1 - gone), easeOut((since + 2) / 3)), 17 * (1 - 0.5 * gone), step + 3); c.restore(); }
  flakes(c, 62, -40, 22, 5, -0.5, 2.4, 170, 7, (since + 1) / 30);
  for (let i = 0; i < 3; i++) { const q = (since - i * 5) / 24; if (q > 0 && q < 1) { c.save(); c.globalAlpha *= 1 - q; wave(c, 50, -40, 26 + 150 * easeOut(q), 5 * (1 - q), i % 2 ? EVEN[1] : BONE); c.restore(); } }
  if (on > mv.active) glow(c, AFTERGLOW, 40, -30, 90 * fade, 0.4 * fade);
};
/** While it points at twelve there is no other light. */
const twilight: Draw = (c, { on, fr, since }) => {
  const k = on < 0 ? clamp01((fr - 12) / 14) : 1 - clamp01((since - 2) / 14);
  if (k > 0) { c.save(); c.globalAlpha *= 0.62 * k; c.fillStyle = '#060b0a'; c.fillRect(-3000, -3000, 6000, 6000); c.restore(); }
};
const passing: Draw = (c, { on, fade }) => { if (on < -2 || fade <= 0) return; for (let i = 0; i < 4; i++) cut(c, -26 - 12 * i, -18 - i * 15, 0, 2.6 * fade, 1, [GREEN, BONE, '#ffffff'], 30 + 22 * hash(i)); };
const falling: Draw = (c, { on, f, rack, fade }) => {
  const n = f.grounded ? rack?.landed ?? 0 : -1;
  if (n < 0) { if (on >= 0) for (const d of [-12, 4, 18]) cut(c, d, -118 - Math.abs(d) * 2, Math.PI / 2, 3.2 * fade, 1, [GREEN, BONE, '#ffffff'], 60); return; }
  ring(4, 0, 92, -Math.PI / 2, 3, 1.4)(c, { since: n } as Cast); dust(4, 74)(c, { on: n } as Cast);
};

export const BELFRY: Record<string, Power> = {
  a1: { front: all(slash(8, -42, 42, -1.5, 0.9, 16), spark(44, -42, 22)) }, a2: { front: all(slash(6, -38, 46, 1.2, -1.1, 17), spark(46, -40, 24)) }, a3: { front: ring(32, -36, 34, 0, 2, 1.2) }, a4: { front: all(slash(2, -40, 60, 1.9, -1.7, 32), ring(30, -58, 58, -1.1)) },
  up: { front: all(slash(2, -46, 60, 1.6, -1.9, 26), spark(22, -96, 34)) }, low: { back: dust(48, 46), front: all((c, { on }) => { if (on >= -1 && on < 9) { c.save(); c.translate(2, -8); c.scale(1, 0.3); crescent(c, 0, 0, 74, 2.8, -0.5, 30, easeOut((on + 2) / 3), clamp01((on - 1) / 8), [BRASS[0], LINEN, '#fffbe6']); c.restore(); } }, ring(56, -8, 40, -0.3)) },
  rush: { back: passing, front: all(slash(22, -40, 46, -1.2, 1, 20), ring(40, -40, 50, 0)) }, air: { front: (c, { on, wind, fade }) => { if (wind < 1) return; const a = (on / 7) * TAU; if (fade > 0) for (const s of [0, Math.PI]) crescent(c, 4, -34, 50, a - 2.4 + s, a + s, s ? 8 : 18, 1, 1 - fade, STEEL); } }, dive: { back: falling },
  m1: { back: climb, front: lifted }, m2: { front: all(ready, slash(10, -42, 60, -1.7, 1, 28), spark(56, -40, 34)) }, m2t: { front: all(turned, ring(48, -42, 72, 0, 3, 1.1)) }, m3: { front: thrown }, m3t: { front: reeled },
  m4: { back: hum, front: slam }, m4t: { back: twilight, front: lastBell },
};

// ---------- somebody's stance ----------

/** How far it is worn down: a ring of the clock at their feet that closes, and cracks that open in the air around them. Whole, there is nothing to see. */
export function worn(c: Ctx, v: Fighter, max: number, h: number, time: number) {
  const k = clamp01(v.stance / max), y = v.y - h * 0.5;
  if (k <= 0) return;
  if (k >= 1) { // on their knees: nobody can miss it
    const q = (time * 0.028) % 1, up = v.y - h - 34 + 3 * Math.sin(time * 0.12);
    glow(c, SHADE, v.x, y, 86, 0.55);
    for (let i = 0; i < 2; i++) { const p = (q + i / 2) % 1; c.save(); c.globalAlpha *= 1 - p; wave(c, v.x, y, 16 + 48 * p, 3.4 * (1 - p), TONE[2 - i]); c.restore(); }
    c.save(); c.translate(v.x, up); c.scale(0.98, 0.98); // a bell over them
    for (const [color, w] of [['#0d0b12', 3.2], ['', 0]] as const) { c.beginPath(); c.moveTo(-9, 7); c.quadraticCurveTo(-6.4, 4, -6, -3); c.quadraticCurveTo(-5, -10, 0, -10); c.quadraticCurveTo(5, -10, 6, -3); c.quadraticCurveTo(6.4, 4, 9, 7); c.closePath(); if (color) { c.lineJoin = 'round'; c.strokeStyle = color; c.lineWidth = w; c.stroke(); } else { c.fillStyle = BRASS[1]; c.fill(); c.fillStyle = BRASS[2]; c.fillRect(-3.4, -6, 2, 10); } }
    c.fillStyle = '#0d0b12'; c.beginPath(); c.arc(4 * Math.sin(time * 0.24), 9.4, 2.6, 0, TAU); c.fill(); c.restore();
    return;
  }
  const near = k > 0.72, blink = near && time % 12 < 5, a0 = -Math.PI / 2, r = 27;
  c.save(); c.translate(v.x, v.y + 4); c.scale(1, 0.32); c.lineCap = 'butt';
  c.strokeStyle = 'rgba(10,15,13,0.62)'; c.lineWidth = 8.4; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
  c.strokeStyle = blink ? '#ffffff' : near ? '#ff9d5c' : TONE[1]; c.lineWidth = 5.4; c.beginPath(); c.arc(0, 0, r, a0, a0 + TAU * k); c.stroke();
  c.strokeStyle = PITCH; c.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4)); c.lineTo(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4)); c.stroke(); }
  c.restore();
  if (k > 0.34) for (let i = 0; i < Math.floor(k * 7); i++) { const a = i * 2.2 + 0.6, d = 17 + 4 * hash(i); cut(c, v.x + Math.cos(a) * d, y + Math.sin(a) * d * 1.5, a + 0.9 * (hash(i + 5) - 0.5), 1.8 + 1.4 * k, 1, [PITCH, near ? '#ffb27a' : TONE[1]], 7 + 9 * k * hash(i + 2)); }
}
