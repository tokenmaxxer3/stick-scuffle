import ace from './ace';
import type { Character } from '../types';

/** Registered characters, in the same order as CHARACTER_IDS in shared. */
export const ROSTER: Character[] = [ace];

export function charIndex(id: string): number {
  const i = ROSTER.findIndex((c) => c.id === id);
  return i < 0 ? 0 : i;
}
