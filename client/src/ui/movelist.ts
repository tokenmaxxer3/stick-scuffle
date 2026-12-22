import type { Character, MoveDef } from '../sim/types';
import { FPS, MARKS } from '../sim/constants';
import { h } from './dom';

function damage(ch: Character, mv: MoveDef): string {
  if (mv.grab) return `${+ch.moves[mv.grab].hitboxes.reduce((sum, b) => sum + b.dmg, 0).toFixed(1)}`;
  if (mv.ult) return `up to ${Math.round(mv.hitboxes.reduce((sum, b) => sum + b.dmg * (b.hits ?? 1), 0))}`;
  if (!mv.hitboxes.length) return mv.projectile ? `${mv.projectile.volley ? `${mv.projectile.volley.length}×` : ''}${mv.projectile.dmg}` : '-';
  const multi = mv.hitboxes.find((b) => b.hits);
  if (multi) {
    const fin = mv.hitboxes.filter((b) => !b.hits).reduce((m, b) => Math.max(m, b.dmg), 0);
    return `${multi.hits}×${multi.dmg}${fin ? ` + ${fin}` : ''}`;
  }
  return `${Math.max(...mv.hitboxes.map((b) => b.dmg))}`;
}

/** Everything a fighter can press, in order; the basic string continues by pressing J again. */
export function moveRows(ch: Character) {
  const rows: { input: string; mv: MoveDef; damage: string }[] = [];
  const add = (input: string, key: string) => rows.push({ input, mv: ch.moves[key], damage: damage(ch, ch.moves[key]) });
  let input = 'J';
  for (let key: string | undefined = 'a1'; key; key = ch.moves[key].next, input += ', J') add(input, key);
  add('W + J', 'up');
  for (const n of [1, 2, 3, 4]) add(`${n}`, `m${n}`);
  add('5 with the orb', 'ult');
  add('5 with a sword', 'w1');
  add('5 with a hammer', 'w2');
  add('5 with a gun', 'w3');
  add('J with a gun', 'shot');
  return rows;
}

export function moveListTable(ch: Character): HTMLElement {
  return h('div', { class: 'movelist-wrap' },
    ch.mark ? h('p', { class: 'mark' }, h('b', {}, ch.mark.name), ` ${ch.mark.desc} Up to ${MARKS.max} at a time${ch.mark.fuse ? '' : `, gone ${MARKS.life / FPS} seconds after the last one`}.`) : '',
    h('table', { class: 'moves' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Press'), h('th', {}, 'Move'), h('th', {}, 'Damage'), h('th', {}, 'Cooldown'), h('th', {}, 'Notes'))),
      h('tbody', {}, ...moveRows(ch).map(({ input, mv, damage }) =>
        h('tr', {},
          h('td', { class: 'input' }, input),
          h('td', {}, mv.name),
          h('td', { class: 'num' }, damage),
          h('td', { class: 'num' }, mv.cd ? `${+(mv.cd / FPS).toFixed(1)} s` : '-'),
          h('td', { class: 'desc' }, mv.desc),
        ))),
    ));
}
