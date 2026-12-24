import ace from './ace';
import brick from './brick';
import zip from './zip';
import volt from './volt';
import comet from './comet';
import twine from './twine';
import kj from './kj';
import jun from './jun';
import shinji from './shinji';
import arsen from './arsen';
import sen from './sen';
import type { Character } from '../types';

/** Registered characters, in the same order as CHARACTER_IDS in shared. Whoever isn't finished comes last and is only there on the dev server and in the tests: the page people play leaves them out. */
export const ROSTER: Character[] = [ace, brick, zip, volt, comet, twine, kj, jun, shinji, arsen, ...(import.meta.env?.DEV ? [sen] : [])];

export function charIndex(id: string): number {
  const i = ROSTER.findIndex((c) => c.id === id);
  return i < 0 ? 0 : i;
}
