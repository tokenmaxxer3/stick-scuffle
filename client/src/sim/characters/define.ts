import type { Character, CharacterDef, Hitbox } from '../types';
import { WEAPON_MOVES } from './weapons';

/** Index a character's moves so the state can refer to them by number. */
export function defineCharacter(def: CharacterDef): Character {
  const moves = { ...def.moves, ...WEAPON_MOVES };
  const moveKeys = Object.keys(moves);
  return {
    ...def,
    moves,
    moveKeys,
    moveList: moveKeys.map((k) => moves[k]),
    moveIndex: Object.fromEntries(moveKeys.map((k, i) => [k, i])),
  };
}

/** Where a grab catches. */
export const reach = (x: number, y: number, r: number): Hitbox => ({ x, y, r, dmg: 0, base: 0, growth: 0, angle: 0 });
/** Damage to someone being held. */
export const hurt = (start: number, dmg: number): Hitbox => ({ ...reach(0, 0, 0), start, dmg });
