import type { Character, CharacterDef, Hitbox, MoveDef } from '../types';
import { WEAPON_MOVES } from './weapons';

/** What a move counts as in a combo, by its key (see `Character.groups`). */
const group = (key: string) => (key.startsWith('ult') ? 6 : /^w\d/.test(key) ? 5 : key === 'counterStrike' ? 3 : /^m\d/.test(key) ? Number(key[1]) : 0);
const kind = (key: string) => (/^(a\d|shot)$/.test(key) ? 'J' : ({ up: 'W', low: 'S', dive: 'X', rush: 'D', air: 'D' })[key] ?? String(group(key)));

/** Index a character's moves so the state can refer to them by number. */
export function defineCharacter(def: CharacterDef): Character {
  const moves = { ...def.moves, ...WEAPON_MOVES };
  for (const key of ['rush', 'low']) moves[key] = { ...moves[key], stops: true };
  const moveKeys = Object.keys(moves);
  return {
    ...def,
    moves,
    moveKeys,
    moveList: moveKeys.map((k) => moves[k]),
    moveIndex: Object.fromEntries(moveKeys.map((k, i) => [k, i])),
    groups: moveKeys.map(group),
    kinds: moveKeys.map(kind),
  };
}

/** Where a grab catches. */
export const reach = (x: number, y: number, r: number): Hitbox => ({ x, y, r, dmg: 0, base: 0, growth: 0, angle: 0 });
/** Damage to someone being held. */
export const hurt = (start: number, dmg: number): Hitbox => ({ ...reach(0, 0, 0), start, dmg });
/** What an ultimate turns into once it has caught someone: `lead` frames of that on the stage, a cutscene of `length` frames (render/scenes/ is cut to it), then the blow. */
export const cutscene = (name: string, desc: string, lead: number, length: number, blow: Partial<Hitbox>): MoveDef => {
  const all = lead + length;
  return {
    name, desc, startup: all, active: 3, recovery: 40, heavy: true,
    ult: true, cutscene: all, lead, invulnFrom: 1, invulnTo: all + 43, gravity: 0, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }],
    hold: [[lead, 34, 6], [all - 20, 52, 12]],
    hitboxes: [{ ...hurt(all + 1, 45), base: 64, growth: 132, angle: 40, ...blow }],
  };
};
