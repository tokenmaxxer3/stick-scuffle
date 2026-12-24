// The victory screen: the winner has the stage to themselves and does what only they do, one dark beat, and then the same pose slams in as a poster with their line on it.
// It only looks at who won, so everybody online sees the same. What is on it comes from posters.ts, the large pictures from heroes.ts.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import type { Who } from './cinema';
import { DEEP } from './bust';
import { Figure } from './figure';
import { BOX, hero } from './heroes';
import { burst, FONT, INK, land, swift } from './lettering';
import { posed, round, type Stand } from './life';
import { calm, canvas, darken, hash, type Ctx } from './paint';
import { shadowOf } from './portrait';
import { dots, POSTERS, type Poster, type Stage } from './posters';

/** In frames: the act, the dark beat, and how long the poster stays. */
export const ACT = 80, BEAT = 6, HOLD = 165;
export const SLAM = ACT + BEAT;
export const END = SLAM + HOLD;
/** From here on it may be skipped: before that, somebody is still hammering their attack button. */
export const SKIPPABLE = SLAM + 24;

const LEAN = 0.2, TILT = -0.09;
const BEATEN: Stand[] = [[0, 0.3, -30, 0, 16, 0, 96, -40, 60, 20, 100, 30], [0, 0.42, -26, 0, 14, 0, 58, 40, 30, 20, 40, 10], [0, 0.28, -20, 0, 34, 0, -88, 30, -120, 30, 30, 40]];
const FLUNG: Stand[] = [[0, 1, -26, 20, 20, 44, -34, -40, -120, 40, 120, 30], [0, 1, 10, 30, 34, 10, 40, 40, 150, 20, -100, 40], [0, 1, -30, 6, 4, 50, -60, 20, 100, 30, -60, 70]];

export class Finish {
  private p: Poster;
  private id: string;
  private fig: Figure;
  private foeFigs: Figure[];
  private size = '';
  private art: { hero?: HTMLCanvasElement; back?: HTMLCanvasElement; ink?: HTMLCanvasElement; rows?: HTMLCanvasElement[]; line?: HTMLCanvasElement[] } = {};
  /** `name` is who plays the winner. */
  constructor(readonly won: Who, private lost: Who[], private name: string) {
    this.id = ROSTER[won.char].id;
    this.p = POSTERS[this.id];
    this.fig = new Figure(ROSTER[won.char].body);
    this.foeFigs = lost.map((f) => new Figure(ROSTER[f.char].body));
  }
  /** What it says, for those who can't see it. */
  get words() { return `${this.who}. ${this.p.line.join(' ')}`; }
  private get who() { return this.name === 'You' ? 'You win' : `${this.name} wins`; }

  /** Paints the next of the large pictures, so none of them holds up a frame that counts. False when there is nothing left to paint. */
  warm(w: number, h: number): boolean {
    const u = Math.min(w / 1280, h / 720), { art, p } = this, size = `${w} ${h}`;
    if (size !== this.size) { this.size = size; art.back = art.ink = art.rows = art.line = undefined; }
    if (!art.hero) art.hero = hero(this.won.char, this.won.color, !p.left);
    else if (!art.back) art.back = this.paintBack(w, h, u);
    else if (!art.ink) art.ink = this.paintInk(u);
    else if (!art.rows) art.rows = p.words ? [true, false].map((solid) => this.paintRow(u, solid)) : [];
    else if (!art.line) art.line = [...p.line.map((s, i) => this.paintSlab(u, s, i)), this.paintName(u)];
    else return false;
    return true;
  }

  private paintBack(w: number, h: number, u: number) {
    const [cv, c] = canvas(w, h), { p } = this, [x, y, zoom] = this.head(h / 2 / u);
    c.setTransform(p.left ? -u : u, 0, 0, u, w / 2, h / 2);
    c.lineJoin = 'round';
    p.back(c, w / 2 / u, h / 2 / u, [x, y], (color, dx, dy, k = 1) => { c.save(); c.translate(x + dx, y + dy); this.stamp(c, shadowOf(this.art.hero!, color), zoom * k); c.restore(); });
    return cv;
  }
  /** Where the winner's head is on the poster, and how large they are. */
  private head(Y: number) { const [x, y, zoom] = this.p.at ?? [366, -84, 1.16]; return [x, y + Y - 360, zoom]; } // in an upright window they still stand on its lower edge
  /** The large picture with the head at (0, 0), looking left. */
  private stamp(c: Ctx, img: HTMLCanvasElement, k: number) { c.scale(-k, k); c.drawImage(img, BOX[0] - 326, BOX[1] - 236, BOX[2], BOX[3]); }

  /** What is left of them: a burst of ink that the line is written on. */
  private paintInk(u: number) {
    const [cv, c] = canvas(1000 * u, 760 * u); // room for the longest splinters
    c.setTransform(u, 0, 0, u, 420 * u, 470 * u);
    c.fillStyle = this.p.ink ?? DEEP;
    c.save(); c.scale(1.25, 0.86); burst(c, 0, 0, 440, 5 + this.won.char, 15, 0.56); c.restore();
    for (let i = 0; i < 34; i++) { const a = -Math.PI * hash(i + 3), d = 250 + 230 * hash(i + 40), r = 3 + 15 * hash(i + 80) ** 2; c.beginPath(); c.ellipse(Math.cos(a) * d * 1.15, Math.sin(a) * d * 0.9, r * 1.7, r, a, 0, Math.PI * 2); c.fill(); }
    return cv;
  }
  /** One round of what drifts by behind them, solid or only as an outline. */
  private paintRow(u: number, solid: boolean) {
    const { words, tone } = this.p, z = 176 * u, draw = (c: Ctx) => {
      if (typeof words !== 'string') return words(c, z);
      c.font = `700 ${z}px ${FONT}`; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
      c.strokeStyle = tone; c.lineWidth = solid ? z * 0.05 : z * 0.022;
      if (solid) c.fillText(words, 0, z * 0.84);
      c.strokeText(words, 0, z * 0.84);
      return c.measureText(words).width + z * 0.34;
    };
    const [cv, c] = canvas(1, 1); c.fillStyle = tone;
    const one = draw(c), n = Math.max(1, Math.round((900 * u) / one));
    cv.width = Math.round(one * n); cv.height = Math.ceil(z * 1.06);
    for (let i = 0; i < n; i++) { c.setTransform(1, 0, 0, 1, i * one, 0); c.fillStyle = tone; if (typeof words !== 'string' && !solid) c.globalAlpha = 0.45; draw(c); }
    return cv;
  }
  private paintSlab(u: number, s: string, i: number) {
    const { line, accent, field } = this.p, z = [0, 216, 160, 122][line.length] * u, last = i === line.length - 1, [cv, c] = canvas(1, 1), font = `700 ${z}px ${FONT}`;
    c.font = font;
    const w = Math.min(520 * u, c.measureText(s).width), k = w / c.measureText(s).width, pad = z * 0.24, hh = z * 1.02;
    cv.width = w + pad * 2 + hh * LEAN + z * 0.2; cv.height = hh + z * 0.2;
    const slab = (dx: number, dy: number, color: string) => { c.fillStyle = color; c.beginPath(); c.moveTo(dx, dy + hh); c.lineTo(dx + hh * LEAN, dy); c.lineTo(dx + w + pad * 2 + hh * LEAN, dy); c.lineTo(dx + w + pad * 2, dy + hh); c.fill(); };
    slab(z * 0.09, z * 0.1, last ? '#ffffff' : field); slab(0, 0, last ? accent : '#ffffff');
    c.font = font; c.fillStyle = c.strokeStyle = INK; c.lineWidth = z * 0.045; c.lineJoin = 'round';
    c.setTransform(k, 0, -LEAN, 1, pad + hh * LEAN * 0.82, hh * 0.84);
    c.strokeText(s, 0, 0); c.fillText(s, 0, 0);
    return cv;
  }
  private paintName(u: number) {
    const s = this.who, z = 40 * u, [cv, c] = canvas(1, 1), font = `700 ${z}px ${FONT}`, hh = z * 1.36, color = COLORS[this.won.color % COLORS.length];
    c.font = font;
    const full = c.measureText(s).width, w = Math.min(600 * u, full);
    cv.width = w + z * 1.2 + hh * LEAN; cv.height = hh;
    c.fillStyle = color; c.beginPath(); c.moveTo(0, hh); c.lineTo(hh * LEAN, 0); c.lineTo(cv.width, 0); c.lineTo(cv.width - hh * LEAN, hh); c.fill();
    c.font = font; c.setTransform(w / full, 0, -LEAN, 1, z * 0.6 + hh * LEAN * 0.8, hh * 0.76);
    c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = z * 0.2; c.strokeText(s, 0, 0); c.fillStyle = '#ffffff'; c.fillText(s, 0, 0);
    return cv;
  }

  /** Fills w x h. `t` in frames since it began; `still` is what was on the screen before. */
  draw(c: Ctx, w: number, h: number, t: number, still?: CanvasImageSource) {
    while (this.warm(w, h));
    const u = Math.min(w / 1280, h / 720), X = w / 2 / u, Y = h / 2 / u;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    if (t >= SLAM) return this.poster(c, w, h, u, X, Y, t - SLAM);
    if (t >= ACT) { c.fillStyle = DEEP; c.fillRect(0, 0, w, h); return; }
    const side = this.p.left ? -1 : 1, open = calm ? 1 : swift(t / 11);
    c.save();
    if (open < 1) { // their color cuts across the fight
      if (still) c.drawImage(still, 0, 0, w, h); else c.clearRect(0, 0, w, h);
      c.setTransform(u * side, 0, 0, u, w / 2, h / 2);
      const edge = (k: number) => X + Y * 0.6 + 40 - k * (2 * X + Y * 1.2 + 80);
      for (const [color, k] of [[DEEP, open], [this.p.accent, swift((t - 2) / 10)], [this.p.stage ?? this.p.field, swift((t - 3.5) / 7.5)]] as const) { const x = edge(k); c.fillStyle = color; c.beginPath(); c.moveTo(x + Y * 0.6, -Y); c.lineTo(X + Y * 2, -Y); c.lineTo(X + Y * 2, Y); c.lineTo(x - Y * 0.6, Y); c.fill(); if (color === (this.p.stage ?? this.p.field)) c.clip(); }
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    this.act(c, w, h, u, X, Y, t, side);
    c.restore();
  }

  private act(c: Ctx, w: number, h: number, u: number, X: number, Y: number, t: number, side: number) {
    const { p, fig } = this, q = Math.min(1, t / ACT), zoom = 1.08 + (calm ? 0.2 : 0.36 * q * q * (3 - 2 * q)), S = 4.7, hx = 170, floor = 178;
    c.fillStyle = p.stage ?? p.field; c.fillRect(0, 0, w, h);
    c.setTransform(u * side, 0, 0, u, w / 2, h / 2);
    const jolt = calm || this.id !== 'brick' ? 0 : Math.max(0, 1 - Math.abs(t - 29) / 10) * (t >= 28 ? 14 : 0);
    c.translate(hx * 0.9, -20 + (hash(t) - 0.5) * jolt * 2); c.scale(zoom, zoom); c.translate(-hx, 20);
    if (!p.stage) dots(c, p.tone, X * 1.6, floor, -Y * 0.9, 34);
    c.save(); c.translate(hx, floor - 14); c.scale(-1, 1); p.set(c, X * 1.5, t); c.restore();
    for (let i = 0; i < 12; i++) { c.save(); c.translate((hash(i + 1) * 2 - 1) * X, ((hash(i + 31) * 900 + 1800 - t * (0.5 + hash(i))) % 900) - 640); c.rotate(i + t * 0.02); c.scale(0.9, 0.9); p.bit(c, i); c.restore(); }
    c.fillStyle = DEEP; c.beginPath(); c.moveTo(-X * 2, floor + 26); c.lineTo(X * 2, floor - 34); c.lineTo(X * 2, Y * 3); c.lineTo(-X * 2, Y * 3); c.fill();
    c.translate(hx, floor); c.scale(-S, S); // now one unit is a pixel of a fight, and they look toward the others
    const slope = (x: number) => x * 0.03 * 1 + 1, stand = posed(ROSTER[this.won.char].body, round({ frames: 9999, keys: [...p.keys, [9998, p.keys[p.keys.length - 1][1]]] }, t));
    const person = (f: Figure, pose: ReturnType<typeof posed>, x: number, y: number, rot: number) => f.update(x, y, 1, { pose, rot, turn: 0, limp: 0, strike: -1, snap: true }, true);
    const drawn = new Set<number>();
    const stage: Stage = {
      foes: this.lost.length,
      me: (o = {}) => {
        const own = !o.flat, f = own ? fig : new Figure(ROSTER[this.won.char].body), color = o.flat ?? COLORS[this.won.color % COLORS.length];
        f.held = o.held ?? []; f.blade = o.blade ?? 'sheathed';
        person(f, stand, o.x ?? 0, o.y ?? 0, o.rot ?? 0);
        f.draw(c, color, o.flat ?? darken(color), 1, o.alpha ?? 1, 0, o.mood ?? 'calm');
        c.globalAlpha = 1;
        return f;
      },
      foe: (i, s, x, y = 0) => {
        const f = this.foeFigs[i], body = ROSTER[this.lost[i].char].body;
        drawn.add(i);
        f.blade = 'sheathed';
        person(f, posed(body, s ?? BEATEN[i % 3]), x, y + slope(x), 0);
        f.draw(c, DEEP, DEEP, -1, 1);
        c.globalAlpha = 1;
        return f;
      },
    };
    c.save();
    p.act(c, t, stage);
    c.restore();
    this.lost.forEach((_, i) => { if (!drawn.has(i)) stage.foe(i, null, 78 + i * 40); });
  }

  private poster(c: Ctx, w: number, h: number, u: number, X: number, Y: number, t: number) {
    const { p, art } = this, side = p.left ? -1 : 1, [hx, hy, zoom] = this.head(Y), at = calm ? 60 : t, drift = calm ? 0 : t;
    const mirror = () => c.setTransform(u * side, 0, 0, u, w / 2, h / 2);
    if (at < 3) { // for a moment, only that somebody is there
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
      mirror(); c.translate(hx, hy); c.globalAlpha = 1; this.stamp(c, this.black ??= shadowOf(art.hero!, DEEP), zoom * 1.3);
      return;
    }
    c.fillStyle = p.field; c.fillRect(0, 0, w, h);
    c.setTransform(1, 0, 0, 1, w / 2, h / 2); c.rotate(TILT);
    const gap = 184 * u, far = Math.hypot(w, h) / 2;
    if (art.rows!.length) for (let i = -Math.ceil(far / gap); i * gap < far; i++) {
      const cv = art.rows![Math.abs(i) % 2], x0 = ((drift * (i % 2 ? 1.5 : -1.1) * u + i * 260 * u) % cv.width) - cv.width;
      for (let x = -far + x0; x < far; x += cv.width) c.drawImage(cv, x, (i - 0.5) * gap);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(art.back!, 0, 0);
    mirror();
    if (this.id === 'sen') for (let i = 0; i < 3; i++) { const k = ((drift + i * 60) % 180) / 180; c.strokeStyle = `rgba(241,255,246,${0.8 * (1 - k)})`; c.lineWidth = 4; c.beginPath(); c.ellipse(hx, Y - 70, 120 + 760 * k, (120 + 760 * k) * 0.11, 0, 0, Math.PI * 2); c.stroke(); }
    const bits = (from: number, to: number, k: number) => { for (let i = from; i < to; i++) { const sp = 0.25 + 0.5 * hash(i + 7), x = ((hash(i + 1) * 2 * X + drift * sp * 1.6) % (2 * X + 80)) - X - 40, y = ((hash(i + 31) * 2 * Y + 4 * Y - drift * sp) % (2 * Y + 80)) - Y - 40; c.save(); c.translate(-x, y); c.rotate(hash(i + 3) * 6 + drift * 0.012 * (i % 2 ? 1 : -1)); c.scale(k, k); p.bit(c, i); c.restore(); } };
    bits(0, 14, 1.1);
    // The ink bursts out of them, and takes them along.
    const grow = land(Math.min(1, (at - 2) / 9)), ix = -X + 390, iy = Y - 190;
    c.save(); c.translate(ix, iy); c.scale(0.4 + 0.6 * grow, 0.4 + 0.6 * grow); c.drawImage(art.ink!, -420, -470, 1000, 760);
    c.restore();
    this.lost.forEach((_, i) => {
      const f = this.foeFigs[i], n = this.lost.length, x = ix - 190 + (i - (n - 1) / 2) * 190 + (n > 1 ? 60 : 0), y = iy - 210 - 60 * grow - (i % 2) * 40 - drift * 0.06;
      c.save(); c.translate(x, y); c.rotate((this.id === 'twine' ? 0 : i % 2 ? -0.7 : 0.5) + drift * 0.0011 * (i % 2 ? 1 : -1)); c.scale(3.8 * grow, 3.8 * grow);
      f.pts = []; f.update(0, 34, 1, { pose: posed(ROSTER[this.lost[i].char].body, FLUNG[i % 3]), rot: 0, turn: 0, limp: 0, strike: -1, snap: true }, true);
      if (this.id === 'twine') for (const j of [0, 4, 6]) { c.fillStyle = '#d9ffe8'; c.fillRect(f.pts[j].x - 0.4, f.pts[j].y - 300, 0.8, 300); } // they still hang from him
      f.draw(c, p.ink ?? DEEP, p.ink ?? DEEP, 1, 1); c.restore(); c.globalAlpha = 1;
    });
    // And there they are.
    const come = land(Math.min(1, (at - 2) / 10));
    c.save(); c.translate(hx + (1 - come) * 420 - drift * 0.09, hy + (1 - come) * 60); c.rotate((1 - come) * -0.1);
    this.stamp(c, art.hero!, zoom * (1 + 0.22 * (1 - come) + drift * 0.00012)); c.restore();
    bits(14, 19, 2.6);
    // What there is to say about it. Letters are never mirrored, so this side of it is worked out by hand.
    const line = art.line!, slabs = line.length - 1, tall = line[0].height / u, step = tall * 0.86, foot = Y - 74, wide = Math.max(...line.map((l, i) => l.width / u + (i < slabs ? (slabs - 1 - i) * 26 : 0)));
    line.forEach((cv, i) => {
      const k = land(Math.min(1, Math.max(0, (at - 7 - i * 4) / 8)));
      if (k <= 0) return;
      const x0 = p.left ? X - 54 - wide : -X + 54, x = x0 + (i < slabs ? (slabs - 1 - i) * 26 : 30), y = i < slabs ? foot - (slabs - i) * step : foot + 10;
      c.setTransform(u, 0, 0, u, w / 2, h / 2); c.translate(x0, foot); c.rotate(-0.055); c.translate(x - x0 - (1 - k) * (p.left ? -900 : 900) + drift * 0.05 * (p.left ? -1 : 1), y - foot);
      c.drawImage(cv, 0, 0, cv.width / u, cv.height / u);
    });
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  private black?: HTMLCanvasElement;
}
