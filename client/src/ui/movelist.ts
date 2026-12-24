// What a fighter can do, as data for the Fighters screen: every attack with its keys, its numbers and how to show it.
import type { Character, MoveDef } from '../sim/types';
import { FPS, MARKS } from '../sim/constants';
import type { Act } from './theater';

export function damage(ch: Character, mv: MoveDef): string {
  if (mv.grab) return `${+ch.moves[mv.grab].hitboxes.reduce((sum, b) => sum + b.dmg, 0).toFixed(1)}`;
  if (mv.counter) return `${Math.max(...ch.moves[mv.counter.strike].hitboxes.map((b) => b.dmg))}`;
  if (mv.ult) return `up to ${Math.round(mv.hitboxes.reduce((sum, b) => sum + b.dmg * (b.hits ?? 1), 0))}`;
  if (!mv.hitboxes.length) return mv.projectile ? `${mv.projectile.volley ? `${mv.projectile.volley.length} \u00d7 ` : ''}${mv.projectile.dmg}` : '';
  if (mv.hitboxes.some((b) => b.hits)) {
    const each = [...new Set(mv.hitboxes.filter((b) => b.hits).map((b) => (b.hits! > 1 ? `${b.hits} \u00d7 ${b.dmg}` : `${b.dmg}`)))].join(' + ');
    const fin = mv.hitboxes.filter((b) => !b.hits).reduce((m, b) => Math.max(m, b.dmg), 0);
    return `${each}${fin ? ` + ${fin}` : ''}`;
  }
  return `${Math.max(...mv.hitboxes.map((b) => b.dmg))}`;
}

export interface Entry {
  id: string;
  name: string;
  /** Pressed one after the other; a word is a hint, everything else a key. */
  keys: string[];
  /** The move whose picture stands for it. */
  icon: string;
  notes: string;
  damage: string;
  cooldown: string;
  /** What it links into, as keys. */
  into: string[];
  act: Act;
}
/** The letters of `links` as keys. */
const PRESS: Record<string, string> = { J: 'J', W: 'W+J', S: 'S+J', X: 'S+J', 1: '1', 2: '2', 3: '3', 4: '4' };
export const intoOf = (ch: Character, key: string): string[] => {
  const kind = ch.kinds[ch.moveIndex[key]];
  if (kind === '4' || ch.moves[key].ult) return [];
  return [...new Set([...(ch.links[kind] ?? '1234')].map((k) => PRESS[k]).filter(Boolean))].sort((a, b) => a.length - b.length || (a === 'J' ? -1 : b === 'J' ? 1 : a.localeCompare(b)));
};

/** What the player has put the keys J, W, S and 1 to 5 on. */
export const KEYS: Record<string, string> = {};

/** Everything a fighter can press, in groups. The combos of EZ Mode come last. */
export function moveGroups(ch: Character): { title: string; entries: Entry[] }[] {
  const entry = (key: string, keys: string[], act: Act, more: Partial<Entry> = {}): Entry => {
    const mv = ch.moves[key];
    return { id: key, name: mv.name, keys, icon: key, notes: mv.desc, damage: damage(ch, mv), cooldown: mv.cd ? `${+(mv.cd / FPS).toFixed(1)} s` : '', into: intoOf(ch, key), act, ...more };
  };
  const string: string[] = [];
  for (let key: string | undefined = 'a1'; key; key = ch.moves[key].next) string.push(key);
  return [
    { title: 'Moves', entries: [
      ...[1, 2, 3, 4].map((n) => entry(`m${n}`, [`${n}`], { keys: [`${n}`] })),
      entry('ult', ['5'], { keys: ['5'] }, { notes: `Needs the glowing orb: hit it, or grab it with E. ${ch.moves.ult.desc}` }),
    ] },
    { title: 'Attacks', entries: [
      entry(string[string.length - 1], string.map(() => 'J'), { keys: string.map(() => 'J') }, { id: 'string', name: string.map((k) => ch.moves[k].name).join(', '), icon: 'a1', damage: string.map((k) => damage(ch, ch.moves[k])).join(' + '), notes: `Your basic string, ${string.length} hits long. Any of them can go into something else.`, into: intoOf(ch, 'a1') }),
      entry('up', ['W+J'], { keys: ['W+J'] }),
      entry('low', ['S+J'], { keys: ['S+J'] }),
      entry('rush', ['dash', 'J'], { keys: ['dash J'] }),
      entry('air', ['jump', 'J'], { keys: ['jump J'] }),
      entry('dive', ['jump', 'S+J'], { keys: ['jump S+J'] }),
    ] },
    { title: 'Weapons', entries: [
      entry('w1', ['sword', '5'], { keys: ['5'], weapon: 1 }),
      entry('w2', ['hammer', '5'], { keys: ['5'], weapon: 2 }),
      entry('w3', ['gun', '5'], { keys: ['5'], weapon: 3 }),
    ] },
    ...([['Combos', ch.combos], ['EZ Mode', ch.ezCombos]] as const).map(([title, combos]) => ({ title, entries: combos.map((c, i) => ({
      id: `${title}${i}`, name: c.name, keys: c.keys.split(' '), icon: 'm4', damage: '', cooldown: '', into: [],
      notes: `${c.hits} hits${c.from > 0 || c.to < 100 ? `, from ${c.from} to ${c.to}%` : ''}. Press each key as the one before it lands.`, act: { keys: c.keys.split(' '), ez: title === 'EZ Mode' },
    })) })),
  ];
}

/** What their marks do, in words. */
export const markNote = (ch: Character) => ch.mark && `${ch.mark.desc} Up to ${MARKS.max} at a time${ch.mark.fuse ? '' : `, gone ${MARKS.life / FPS} seconds after the last one`}.`;
