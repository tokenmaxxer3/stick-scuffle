// Puts the water between two menus on the page (render/tide.ts draws it).
import { ROSTER } from '../sim/characters';
import { Figure } from '../render/figure';
import { drawTide, TIDES, type Course } from '../render/tide';
import { h } from './dom';
import { sizeOf } from './pictures';

/** Lets it run over everything in `root`. `covered` is called once, when nothing of the page can be seen. Returns what ends it early. */
export function flow(root: HTMLElement, course: Course, covered: () => void): () => void {
  const cv = h('canvas', { class: 'tide', 'aria-hidden': 'true' }), fig = new Figure(ROSTER[course.who.char].body), [full, over] = TIDES[course.kind];
  let last = 0, ms = 0, done = false, ended = false;
  const cover = () => { if (!done) { done = true; covered(); } };
  const end = () => { ended = true; cover(); cv.remove(); };
  root.append(cv);
  const loop = (now: number) => {
    if (ended) return;
    if (!cv.isConnected) return end();
    ms += Math.min(34, now - (last || now)); // a new screen can take a moment to paint: the water waits for it
    last = now;
    const on = sizeOf(cv, 1);
    if (ms >= over || !on) return end();
    if (cv.width !== on[0] || cv.height !== on[1]) [cv.width, cv.height] = on;
    drawTide(cv.getContext('2d')!, ...on, course, fig, ms);
    if (ms >= full) cover();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  setTimeout(end, over + 400); // a hidden tab draws nothing, and must not stay covered
  return end;
}
