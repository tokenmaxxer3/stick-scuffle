import { MAX_NAME_LENGTH } from '@stick/shared';
import { GROUPS, type Group, type Mix } from './audio/sound';

/** Where combos are counted: at the left edge of the screen, over whoever is being hit, or nowhere. */
export const COMBO_PLACES = ['side', 'over', 'off'] as const;
export type ComboPlace = (typeof COMBO_PLACES)[number];

export interface Settings {
  name: string;
  inputDelay: number; // 0-4 frames
  volume: number; // everything, 0-1
  mix: Mix; // each group of sounds, 0-2
  lowDetail: boolean;
  combos: ComboPlace;
}

const KEY = 'stick-scuffle.settings';
/** Every group at its normal volume, except where `saved` holds something sensible. */
const mixFrom = (saved: Partial<Mix> = {}) => Object.fromEntries((Object.keys(GROUPS) as Group[]).map((g) => {
  const v = saved?.[g];
  return [g, typeof v === 'number' && v >= 0 && v <= 2 ? v : 1];
})) as Mix;
const DEFAULTS: Omit<Settings, 'mix'> = { name: '', inputDelay: 2, volume: 0.7, lowDetail: false, combos: 'side' };

export function loadSettings(): Settings {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } as Settings;
    s.inputDelay = Math.max(0, Math.min(4, Math.round(Number(s.inputDelay)) || 0));
    s.volume = Math.max(0, Math.min(1, Number(s.volume) || 0));
    s.mix = mixFrom(s.mix);
    s.lowDetail = s.lowDetail === true;
    if (!COMBO_PLACES.includes(s.combos)) s.combos = DEFAULTS.combos;
    s.name = cleanName(String(s.name ?? ''));
    return s;
  } catch {
    return { ...DEFAULTS, mix: mixFrom() };
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

/** Plain text, at most 16 characters (the server checks this too). */
export function cleanName(n: string): string {
  return n.replace(/[^\p{L}\p{N} _.\-!?']/gu, '').trim().slice(0, MAX_NAME_LENGTH);
}
