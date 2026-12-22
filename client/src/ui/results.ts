// After a match: the winner up front, and how everybody did.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import type { GameState } from '../sim/types';
import { swift } from '../render/lettering';
import { calm } from '../render/paint';
import { drawTile, type Face } from '../render/portrait';
import { btn, h, lettering } from './dom';
import { animate, fit } from './pictures';

const PLACES = ['1st', '2nd', '3rd', '4th'];

export function resultsScreen(s: GameState, names: string[], actions: [string, () => void][]): HTMLElement {
  const order = s.fighters.map((_, i) => i).sort((a, b) => {
    if (a === s.winner) return -1;
    if (b === s.winner) return 1;
    const fa = s.fighters[a], fb = s.fighters[b];
    return fb.stocks - fa.stocks || fb.kos - fa.kos || fa.percent - fb.percent;
  });
  const won = s.winner >= 0, title = !won ? 'It’s a draw' : names[s.winner] === 'You' ? 'You win!' : `${names[s.winner]} wins!`;
  const accent = (i: number) => `--accent:${COLORS[s.fighters[i].color]}`;
  const pictures: [HTMLCanvasElement, number, Face, number][] = [];
  const picture = (i: number, mood: Face, zoom: number) => { const cv = h('canvas', {}); pictures.push([cv, i, mood, zoom]); return h('span', { class: 'slant' }, cv); };
  const counting: { el: HTMLElement; to: number; unit: string; row: number }[] = [];
  const stat = (label: string, to: number, unit: string, row: number) => {
    const el = h('dd', {}, `${to}${unit}`);
    counting.push({ el, to, unit, row });
    return h('div', {}, h('dt', {}, label), el);
  };
  const el = h('div', { class: 'rs', 'data-view': 'results', style: accent(order[0]) },
    h('div', { class: 'cs-back', 'aria-hidden': 'true' }),
    h('div', { class: 'champs' }, ...(won ? [s.winner] : order.slice(0, 2)).map((i) => h('div', { class: 'champ', style: accent(i) }, picture(i, won ? 'angry' : 'hurt', 1)))),
    h('h1', { class: 'rs-title', style: `--len:${title.length}` }, lettering(title)),
    h('p', { class: 'rs-who' }, won ? `${ROSTER[s.fighters[s.winner].char].name}, ${ROSTER[s.fighters[s.winner].char].title.toLowerCase()}` : 'Nobody was left standing.'),
    h('ol', { class: 'places' }, ...order.map((i, row) => {
      const f = s.fighters[i], best = won && row === 0;
      return h('li', { class: `place${best ? ' best' : ''}`, style: `${accent(i)};--n:${row}` },
        h('div', { class: 'place-art' }, picture(i, best ? 'angry' : f.stocks > 0 ? 'hurt' : 'out', 1.1), won ? lettering(PLACES[row], 'place-no') : null),
        h('div', { class: 'place-text' },
          h('p', {}, h('b', {}, names[i]), ROSTER[f.char].name),
          h('dl', {}, stat('KOs', f.kos, '', row), stat('Falls', f.falls, '', row), stat('Damage', Math.round(f.damageDealt), '%', row), stat('Best combo', f.longestCombo, f.longestCombo === 1 ? ' hit' : ' hits', row))));
    })),
    h('div', { class: 'rs-actions' }, ...actions.map(([label, fn], i) => btn(label, fn, { class: i === 0 ? 'fight' : 'plain' }))),
  );
  animate(el, (t) => {
    for (const [cv, i, mood, zoom] of pictures) {
      const on = fit(cv), f = s.fighters[i];
      if (on) drawTile(...on, f.char, f.color, t + i * 40, { mood, zoom, n: zoom === 1 ? 1 : 0.5 });
    }
    if (!calm) for (const c of counting) {
      const text = `${Math.round(c.to * swift(Math.max(0, Math.min(1, (t - 34 - c.row * 9) / 46))))}${c.unit}`;
      if (c.el.textContent !== text) c.el.textContent = text;
    }
  });
  return el;
}
