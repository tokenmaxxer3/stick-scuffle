// The victory screen between a match and its results (render/finish.ts draws it). It moves on by itself; anything pressed once the poster is up moves it on sooner.
import { END, SKIPPABLE, type Finish } from '../render/finish';
import { h, type Screen } from './dom';
import { sizeOf } from './pictures';

/** How large it is painted, before it is on the page. */
export function finishSize(low: boolean): [number, number] {
  const k = Math.min(low ? 1 : 1.5, window.devicePixelRatio || 1);
  return [Math.round(innerWidth * k), Math.round(innerHeight * k)];
}

/** `still` is the last picture of the fight. `at` hears how far it is, in seconds, for the sound; `done` is called once, unless something else took its place. */
export function finishScreen(finish: Finish, still: HTMLCanvasElement, low: boolean, at: (seconds: number) => void, done: () => void): Screen {
  const cv = h('canvas', { 'aria-hidden': 'true' });
  let began = 0, t = 0, over = false;
  const next = () => { if (over || !el.isConnected) return; over = true; done(); };
  const el = h('button', { class: 'nav finish', 'data-view': 'finish', 'aria-label': `${finish.words} Continue`, onclick: () => { if (t >= SKIPPABLE) next(); } }, cv);
  const loop = (now: number) => {
    if (over || (began && !el.isConnected)) return; // the next match has already begun
    requestAnimationFrame(loop);
    const on = el.isConnected && sizeOf(cv, low ? 1 : 1.5);
    if (!on) return;
    began ||= now;
    t = ((now - began) * 60) / 1000;
    if (cv.width !== on[0] || cv.height !== on[1]) [cv.width, cv.height] = on;
    finish.draw(cv.getContext('2d')!, ...on, t, still);
    at(t / 60);
    if (t >= END) next();
  };
  requestAnimationFrame(loop);
  return { el, back: () => el.click(), sudden: true };
}
