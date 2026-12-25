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
import vesper from './vesper';
import type { Character } from '../types';

/** Registered characters, in the same order as CHARACTER_IDS in shared. */
export const ROSTER: Character[] = [ace, brick, zip, volt, comet, twine, kj, jun, shinji, arsen, sen, vesper];

export function charIndex(id: string): number {
  const i = ROSTER.findIndex((c) => c.id === id);
  return i < 0 ? 0 : i;
}
