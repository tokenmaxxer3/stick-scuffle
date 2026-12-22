import type { Character, CharacterDef, Hitbox, MoveDef } from '../types';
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
/** What an ultimate turns into once it has caught someone: a cutscene of `length` frames (render/scenes/ is cut to it), then the blow. */
export const cutscene = (name: string, desc: string, length: number, blow: Partial<Hitbox>): MoveDef => ({
  name, desc, startup: length, active: 3, recovery: 40, heavy: true,
  ult: true, cutscene: length, invulnFrom: 1, invulnTo: length + 43, gravity: 0, noDrift: true, lunge: [{ frame: 1, vx: 0, vy: 0 }],
  hold: [[1, 34, 6], [length - 20, 52, 12]],
  hitboxes: [{ ...hurt(length + 1, 45), base: 64, growth: 132, angle: 40, ...blow }],
});
