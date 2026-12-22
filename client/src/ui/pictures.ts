// Pictures that move on the menu screens.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import { Figure } from '../render/figure';
import { burst, INK, letter } from '../render/lettering';
import { sample } from '../render/motion';
import { calm, darken, TAU, type Ctx } from '../render/paint';
import { animOf, STANCE } from '../render/poses';
import { colorsOf, drawElement, shadeOf } from '../render/portrait';
import { aura } from '../render/powers';
import { h } from './dom';

export const RANDOM = -1;

/** Calls `draw` 30 times a second for as long as `el` is on the page, with the time in 60ths and how many went by. */
export function animate(el: HTMLElement, draw: (t: number, steps: number) => void) {
  let seen = false, last = 0, t = 0;
  const loop = (now: number) => {
    if (seen && !el.isConnected) return; // another screen took over
    requestAnimationFrame(loop);
    const steps = Math.min(4, Math.round((now - last) / (1000 / 60)));
    if (steps < 2 || !el.isConnected) return;
    const first = !seen;
    seen = true;
    last = now;
    if (calm && !first && t) return draw(t, 0); // nothing moves
    t += steps;
    draw(t, calm ? 0 : steps);
  };
  requestAnimationFrame(loop);
}

/** Sized to where it is on the page. Null while it isn't. */
export function fit(cv: HTMLCanvasElement): [Ctx, number, number] | null {
  const k = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * k), hh = Math.round(cv.clientHeight * k);
  if (!w || !hh) return null;
  if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
  const c = cv.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  return [c, w, hh];
}

/** Nobody in particular: every shape in the roster, one after the other. */
export function drawRandom(c: Ctx, w: number, hh: number, t: number, hex: string, zoom = 1) {
  const g = c.createLinearGradient(0, 0, w * 0.4, hh), k = (Math.max(w, hh) / 640) * zoom;
  g.addColorStop(0, darken(hex, 0.25)); g.addColorStop(1, darken(hex, 0.8));
  c.fillStyle = g;
  c.fillRect(0, 0, w, hh);
  c.drawImage(shadeOf(Math.floor(t / 9) % ROSTER.length), w / 2 - 344 * k, hh * 0.46 - 320 * k, 640 * k, 640 * k);
  const size = Math.min(w, hh) * 0.62;
  letter(c, '?', w / 2, hh * 0.5 + size * 0.36, size * (1 + 0.04 * Math.sin(t * 0.08)), { align: 'center', fill: ['#ffffff', hex] });
}

/** The fighter themselves, going through their moves. */
export class Demo {
  private char = -2;
  private fig = new Figure(ROSTER[0].body);
  private t = 0;
  draw(c: Ctx, w: number, hh: number, char: number, color: number, steps: number, time: number) {
    const hex = COLORS[color % COLORS.length];
    if (char < 0) { drawRandom(c, w, hh, time, hex, 0.9); this.char = char; return; }
    const ch = ROSTER[char], rest = STANCE[ch.id], [deep, mid, hot] = colorsOf(char), k = hh / 122;
    if (char !== this.char) { this.char = char; this.fig = new Figure(ch.body); this.t = -14; }
    const g = c.createLinearGradient(0, 0, 0, hh);
    g.addColorStop(0, darken(deep, 0.22)); g.addColorStop(0.72, darken(deep, 0.7)); g.addColorStop(0.73, darken(deep, 0.34)); g.addColorStop(1, INK);
    c.fillStyle = g;
    c.fillRect(0, 0, w, hh);
    c.save();
    c.globalAlpha = 0.55;
    c.translate(w / 2 - 330 * (w / 700), hh * 0.5 - 300 * (w / 700));
    c.scale(w / 700, w / 700);
    drawElement(c, char, time, 'back', 0.5);
    c.restore();
    c.translate(w * 0.42, hh * 0.9);
    c.scale(k, k);
    c.fillStyle = 'rgba(5,2,10,0.55)';
    c.beginPath(); c.ellipse(0, 1, 30, 4.5, 0, 0, TAU); c.fill();
    const list = ['a1', 'a2', 'a3', 'm1', 'm3', 'm4', 'up'], PACE = 17, LONG = PACE * 3 + 12;
    const fig = this.fig, move = list[Math.floor(Math.max(0, this.t) / LONG) % list.length], anim = animOf(ch.id, move, false);
    let at = 0, on = false;
    for (let i = 0; i < Math.max(1, steps); i++) {
      if (steps) this.t++;
      at = (Math.max(0, this.t) % LONG) / PACE;
      on = this.t > 0 && at > 0.88 && at < 1.5;
      const p = this.t > 0 && at < 3 ? sample(anim, at, rest) : { pose: rest, rot: 0, turn: 0 };
      fig.update(0, 0, 1, { ...p, limp: 0, strike: on ? anim.limb : -1 }, true);
    }
    const tip = fig.pts[anim.limb];
    fig.draw(c, hex, INK, 1, 1, 0, 'angry', [mid, hot]);
    if (on) {
      aura(c, ch.id, move, tip.x, tip.y, tip.x - tip.px, tip.y - tip.py, time);
      if (at > 1 && at < 1.22) { c.fillStyle = hot; burst(c, tip.x + 6, tip.y, 21, Math.floor(this.t / 2), 9, 0.4); c.fillStyle = mid; burst(c, tip.x + 6, tip.y, 12, Math.floor(this.t / 2), 9, 0.4); }
    }
  }
}

/** A fighter going through their moves. */
export function performer(char: number, color: number, cls = 'performer'): HTMLCanvasElement {
  const cv = h('canvas', { class: cls, 'aria-hidden': 'true' }), demo = new Demo();
  animate(cv, (t, steps) => { const on = fit(cv); if (on) demo.draw(...on, char, color, steps, t); });
  return cv;
}
