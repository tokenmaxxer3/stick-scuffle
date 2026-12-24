// The pause menu: your fighter, what you can do, and the combos you were about to forget.
import { ROSTER } from '../sim/characters';
import { land } from '../render/lettering';
import { calm } from '../render/paint';
import { colorsOf, drawTile } from '../render/portrait';
import { btn, h, lettering } from './dom';
import { keycaps } from './fighters';
import { moveGroups } from './movelist';
import { animate, fit } from './pictures';
import { shore } from './shore';

export function pauseScreen(me: { char: number; color: number }, ez: boolean, items: [label: string, run: () => void][]): HTMLElement {
  const ch = ROSTER[me.char], art = h('canvas', {});
  const el = h('div', { class: 'pz', style: `--accent:${colorsOf(me.char)[1]}` }, shore(true),
    h('div', { class: 'pz-art' }, h('span', { class: 'slant' }, art), lettering(ch.name, 'fx-name')),
    h('nav', { class: 'pz-menu', 'aria-label': 'Paused' }, h('h1', {}, lettering('Paused')), ...items.map(([label, run], i) => btn(label, run, { class: i ? 'plain' : 'plain main' }))),
    h('section', { class: 'pz-combos' }, h('h2', {}, `${ch.name}’s ${ez ? 'EZ Mode ' : ''}combos`),
      ...moveGroups(ch)[ez ? 4 : 3].entries.map((c) => h('div', {}, h('b', {}, c.name), keycaps(c.keys)))));
  animate(el, (t) => {
    const on = fit(art);
    if (on) drawTile(...on, me.char, me.color, t, { zoom: 1.12 * (calm ? 1 : 1.25 - 0.25 * land(t / 14)), top: 0.08, n: 1 });
  });
  return el;
}
