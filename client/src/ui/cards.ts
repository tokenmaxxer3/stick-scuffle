import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import { Figure } from '../render/figure';
import { STANCE } from '../render/poses';
import { darken } from '../render/renderer';
import { h } from './dom';

/** Small canvas with the character standing in a color. */
export function figureCanvas(char: number, color: number, size = 110): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = size * dpr;
  c.style.width = c.style.height = `${size}px`;
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr * (size / 110), dpr * (size / 110));
  const ch = ROSTER[char];
  const fig = new Figure(ch.body);
  fig.update(55, 100, 1, { pose: STANCE[ch.id], rot: 0, turn: 0, limp: 0, strike: -1 }, true);
  const hex = COLORS[color % COLORS.length];
  fig.draw(ctx, hex, darken(hex), 1, 1);
  return c;
}

function tally(n: number) {
  return h('span', { class: 'tally' }, ...[1, 2, 3, 4, 5].map((i) => h('i', { class: i <= n ? 'on' : '' })));
}

export function charCard(char: number, color: number, selected: boolean, onPick: () => void): HTMLElement {
  const ch = ROSTER[char];
  const card = h('button', { class: `nav card${selected ? ' selected' : ''}`, onclick: onPick },
    figureCanvas(char, color),
    h('span', { class: 'name' }, ch.name),
    h('span', { class: 'play' }, ch.playstyle),
    h('span', { class: 'bars' },
      'Speed', tally(ch.bars.speed), 'Power', tally(ch.bars.power), 'Weight', tally(ch.bars.weight), 'Range', tally(ch.bars.range)),
  );
  card.style.setProperty('--accent', COLORS[color % COLORS.length]);
  return card;
}

/** The "Random" pick: the server chooses a character when the match starts. */
export function randomCard(color: number, selected: boolean, onPick: () => void): HTMLElement {
  const card = h('button', { class: `nav card${selected ? ' selected' : ''}`, onclick: onPick },
    h('span', { class: 'random-mark', 'aria-hidden': 'true' }, '?'),
    h('span', { class: 'name' }, 'Random'),
    h('span', { class: 'play' }, 'Picked for you when the match starts.'),
  );
  card.style.setProperty('--accent', COLORS[color % COLORS.length]);
  return card;
}
