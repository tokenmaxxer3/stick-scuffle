// Pictures that move on the menu screens.
import { ROSTER } from '../sim/characters';
import { letter } from '../render/lettering';
import { calm, darken, type Ctx } from '../render/paint';
import { shadeOf } from '../render/portrait';
import { h } from './dom';
import { Theater } from './theater';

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

/** How many pixels something shows on the page, at no more than `most` for each of the page's own. */
export function sizeOf(cv: HTMLCanvasElement, most = 1.5): [number, number] | null {
  const k = Math.min(most, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * k), hh = Math.round(cv.clientHeight * k);
  return w && hh ? [w, hh] : null;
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

/** A fighter going through their moves, on a stage of their own. */
export function performer(char: number, color: number, cls = 'performer'): HTMLCanvasElement {
  const cv = h('canvas', { class: cls, 'aria-hidden': 'true', width: 520, height: 220 }), theater = new Theater(cv, 460);
  theater.tour(char, color, (char + 4) % ROSTER.length);
  animate(cv, (_, steps) => { const on = sizeOf(cv); if (on) theater.draw(steps, ...on); });
  return cv;
}
