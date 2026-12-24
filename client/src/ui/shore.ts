// The beach behind character select, Fighters, pause and results: the Lagoon as a still picture, with rays of sun turning over it
// and leaves nodding in the corners. `see` leaves out the picture, for screens that have a fight behind them.
import { STAGES } from '../sim/stages';
import { apart, drawBackground } from '../render/background';
import { calm, canvas, poly, TAU } from '../render/paint';
import { FLOWERS, frond, MONSTERA, sprig } from '../render/tropics';
import { h } from './dom';
import { animate, sizeOf } from './pictures';

const LAGOON = STAGES.findIndex((s) => s.id === 'lagoon');
/** [which leaf, x from the side, y, size, angle] in the upper corners; [flower or -1 for a leaf, x, y from below, size, angle] in the lower ones. */
const ABOVE = [[4, -30, 92, 0.86, 0.5], [0, -34, 40, 1.05, 0.12], [2, -20, -30, 1, 0.72], [1, -44, 150, 0.8, 0.3]], BELOW = [[-1, -14, 6, 150, 0.35], [-1, 24, 26, 130, 0.95], [-1, -8, -56, 120, 1.0], [0, 26, -20, 58, 1], [2, 64, 4, 42, 2]];

export function shore(see = false): HTMLCanvasElement {
  const cv = h('canvas', { class: 'shore', 'aria-hidden': 'true' });
  let view: HTMLCanvasElement | null = null, size = '';
  animate(cv, (t) => {
    const on = sizeOf(cv, 1);
    if (!on) return;
    const [w, hh] = on, u = hh / 720, now = `${w} ${hh}`;
    if (now !== size) {
      size = now; cv.width = w; cv.height = hh;
      if (!see) { const [img, c] = canvas(w, hh); apart(() => drawBackground(c, LAGOON, w, hh, { x: 0, y: -100 }, u, 200, 0, true)); view = img; }
    }
    const c = cv.getContext('2d')!, W = w / u;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, hh);
    if (view) c.drawImage(view, 0, 0);
    c.setTransform(u, 0, 0, u, 0, 0);
    c.save(); c.translate(W / 2, 800); c.rotate((calm ? 0 : t) * 0.0009); c.fillStyle = see ? 'rgba(190,255,240,0.09)' : 'rgba(255,250,205,0.2)';
    for (let i = 0; i < 18; i++) { c.rotate(TAU / 18); poly(c, [0, 0], [-W * 0.11, -W], [W * 0.11, -W]); }
    c.restore();
    const nod = (i: number) => (calm ? 0 : 0.05 * Math.sin(t * 0.02 + i * 1.7) + 0.02 * Math.sin(t * 0.047 + i));
    for (const way of [1, -1]) {
      c.save();
      if (way < 0) { c.translate(W, 0); c.scale(-1, 1); }
      ABOVE.forEach(([n, x, y, s, a], i) => frond(c, n, x, y, s, a + nod(i + way)));
      BELOW.forEach(([n, x, y, r, a], i) => sprig(c, n < 0 ? MONSTERA : FLOWERS[n + (way < 0 ? 1 : 0)], x, 720 + y, r, a + nod(i + way * 3), n < 0));
      c.restore();
    }
  });
  return cv;
}
