import type { Character, MoveDef } from '../sim/types';
import { FPS } from '../sim/constants';
import { h } from './dom';

function damage(mv: MoveDef): string {
  if (!mv.hitboxes.length) return mv.projectile ? `${mv.projectile.dmg}` : '-';
  const multi = mv.hitboxes.find((b) => b.hits);
  if (multi) {
    const fin = mv.hitboxes.filter((b) => !b.hits).reduce((m, b) => Math.max(m, b.dmg), 0);
    return `${multi.hits}×${multi.dmg}${fin ? ` + ${fin}` : ''}`;
  }
  return `${Math.max(...mv.hitboxes.map((b) => b.dmg))}`;
}

/** The five moves with their inputs; the string continues by pressing 1 again. */
export function moveRows(ch: Character) {
  const rows: { input: string; mv: MoveDef }[] = [];
  for (const n of [1, 2, 3, 4, 5]) {
    let input = `${n}`;
    for (let key: string | undefined = `m${n}`; key; key = ch.moves[key].next) {
      rows.push({ input, mv: ch.moves[key] });
      input += `, ${n}`;
    }
  }
  return rows;
}

export function moveListTable(ch: Character): HTMLElement {
  return h('div', { class: 'movelist-wrap' },
    h('table', { class: 'moves' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Press'), h('th', {}, 'Move'), h('th', {}, 'Damage'), h('th', {}, 'Cooldown'), h('th', {}, 'Notes'))),
      h('tbody', {}, ...moveRows(ch).map(({ input, mv }) =>
        h('tr', {},
          h('td', { class: 'input' }, input),
          h('td', {}, mv.name),
          h('td', { class: 'num' }, damage(mv)),
          h('td', { class: 'num' }, mv.cd ? `${+(mv.cd / FPS).toFixed(1)} s` : '-'),
          h('td', { class: 'desc' }, mv.desc),
        ))),
    ));
}
