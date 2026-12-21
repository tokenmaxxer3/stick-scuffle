import ace from './ace';
import brick from './brick';
import zip from './zip';
import volt from './volt';
import type { Character } from '../types';

/** Registered characters, in the same order as CHARACTER_IDS in shared. */
export const ROSTER: Character[] = [ace, brick, zip, volt];

export function charIndex(id: string): number {
  const i = ROSTER.findIndex((c) => c.id === id);
  return i < 0 ? 0 : i;
}
