import { MAX_NAME_LENGTH } from '@stick/shared';

export interface Settings {
  name: string;
  inputDelay: number; // 0-4 frames
  volume: number; // 0-1
  lowDetail: boolean;
}

const KEY = 'stick-scuffle.settings';
const DEFAULTS: Settings = { name: '', inputDelay: 2, volume: 0.7, lowDetail: false };

export function loadSettings(): Settings {
  try {
    const s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } as Settings;
    s.inputDelay = Math.max(0, Math.min(4, Math.round(Number(s.inputDelay)) || 0));
    s.volume = Math.max(0, Math.min(1, Number(s.volume) || 0));
    s.lowDetail = s.lowDetail === true;
    s.name = cleanName(String(s.name ?? ''));
    return s;
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

/** Plain text, at most 16 characters (the server checks this too). */
export function cleanName(n: string): string {
  return n.replace(/[^\p{L}\p{N} _.\-!?']/gu, '').trim().slice(0, MAX_NAME_LENGTH);
}
