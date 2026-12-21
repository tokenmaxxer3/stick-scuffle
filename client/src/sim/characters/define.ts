import type { Character, CharacterDef } from '../types';

/** Index a character's moves so the state can refer to them by number. */
export function defineCharacter(def: CharacterDef): Character {
  const moveKeys = Object.keys(def.moves);
  return {
    ...def,
    moveKeys,
    moveList: moveKeys.map((k) => def.moves[k]),
    moveIndex: Object.fromEntries(moveKeys.map((k, i) => [k, i])),
  };
}
