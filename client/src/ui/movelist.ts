import type { Character, MoveDef } from '../sim/types';
import { h } from './dom';

/** Move slots in the order players learn them; the controls are the same for everyone. */
export const SLOTS: [string, string][] = [
  ['nL', 'Light'], ['sL', 'Side + Light'], ['uL', 'Up + Light'], ['dL', 'Down + Light'],
  ['nH', 'Heavy'], ['sH', 'Side + Heavy'], ['uH', 'Up + Heavy'], ['dH', 'Down + Heavy'],
  ['dash', 'Run + Light'],
  ['anL', 'Air Light'], ['asL', 'Air Side + Light'], ['auL', 'Air Up + Light'], ['adL', 'Air Down + Light'],
  ['anH', 'Air Heavy'], ['asH', 'Air Side + Heavy'], ['auH', 'Air Up + Heavy'], ['adH', 'Air Down + Heavy'],
];

function damage(mv: MoveDef): string {
  if (!mv.hitboxes.length) return mv.projectile ? `${mv.projectile.dmg}` : '-';
  const multi = mv.hitboxes.find((b) => b.hits);
  if (multi) {
    const fin = mv.hitboxes.filter((b) => !b.hits).reduce((m, b) => Math.max(m, b.dmg), 0);
    return `${multi.hits}×${multi.dmg}${fin ? ` + ${fin}` : ''}`;
  }
  return `${Math.max(...mv.hitboxes.map((b) => b.dmg))}`;
}

export function moveRows(ch: Character) {
  const rows: { input: string; mv: MoveDef; key: string }[] = [];
  for (const [key, input] of SLOTS) {
    const mv = ch.moves[key];
    if (!mv) continue;
    rows.push({ input, mv, key });
    // Follow jab strings: Light, Light, Light...
    let next = mv.next;
    let seq = input;
    while (next && ch.moves[next]) {
      seq += ', Light';
      rows.push({ input: seq, mv: ch.moves[next], key: next });
      next = ch.moves[next].next;
    }
  }
  return rows;
}

export function moveListTable(ch: Character): HTMLElement {
  const notes = (mv: MoveDef) => [mv.desc, mv.chargeable ? 'Hold to charge.' : '', mv.armor ? `Armor while charging (hits under ${mv.armor}%).` : ''].filter(Boolean).join(' ');
  return h('div', { class: 'movelist-wrap' },
    h('table', { class: 'moves' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Input'), h('th', {}, 'Move'), h('th', {}, 'Damage'), h('th', {}, 'Hits on'), h('th', {}, 'Total'), h('th', {}, 'Notes'))),
      h('tbody', {}, ...moveRows(ch).map(({ input, mv }) =>
        h('tr', {},
          h('td', { class: 'input' }, input),
          h('td', {}, mv.name),
          h('td', { class: 'num' }, damage(mv)),
          h('td', { class: 'num' }, mv.hitboxes.length || mv.projectile ? `${mv.projectile ? mv.projectile.frame : mv.startup + 1}` : '-'),
          h('td', { class: 'num' }, `${mv.startup + mv.active + mv.recovery}`),
          h('td', { class: 'desc' }, notes(mv)),
        ))),
    ));
}
