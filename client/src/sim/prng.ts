import type { GameState } from './types';

/** Seeded PRNG (mulberry32) whose whole state is one uint32 kept in GameState. */
export function seedRng(seed: number): number {
  return seed >>> 0 || 0x9e3779b9;
}

/** Next float in [0, 1). Integer ops only, so every browser gets the same sequence. */
export function rand(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
