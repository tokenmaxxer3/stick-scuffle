// Every client message is checked here and rebuilt from known fields only, so nothing extra is ever relayed.
import {
  CHARACTER_IDS, STAGE_IDS, COLORS, MAX_PLAYERS, MAX_NAME_LENGTH, MAX_INPUTS_PER_MESSAGE,
  MIN_STOCKS, MAX_STOCKS, MAX_BREAKOUTS, MAX_INPUT, ROOM_CODE_LENGTH, ROOM_CODE_ALPHABET, type ClientMsg, type CharacterPick, type MatchSettings,
} from '@stick/shared';

const MAX_FRAME = 10_000_000;

const int = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const intArray = (v: unknown, minLen: number, maxLen: number, lo: number, hi: number): v is number[] =>
  Array.isArray(v) && v.length >= minLen && v.length <= maxLen && v.every((x) => int(x, lo, hi));

/** Letters, digits, space and a little punctuation; at most 16 characters. */
export function cleanName(n: unknown): string {
  const s = typeof n === 'string' ? n.slice(0, 64).replace(/[^\p{L}\p{N} _.\-!?']/gu, '').trim().slice(0, MAX_NAME_LENGTH) : '';
  return s || 'Player';
}

export function cleanCode(c: unknown): string | null {
  if (typeof c !== 'string') return null;
  const s = c.trim().toUpperCase();
  return s.length === ROOM_CODE_LENGTH && [...s].every((ch) => ROOM_CODE_ALPHABET.includes(ch)) ? s : null;
}

function settings(v: unknown): MatchSettings | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (!STAGE_IDS.includes(o.stage as never) || !int(o.stocks, MIN_STOCKS, MAX_STOCKS) || typeof o.timer !== 'boolean' || typeof o.weapons !== 'boolean' || typeof o.ez !== 'boolean' || !int(o.breakouts, 0, MAX_BREAKOUTS)) return null;
  return { stage: o.stage as MatchSettings['stage'], stocks: o.stocks, timer: o.timer, weapons: o.weapons, ez: o.ez, breakouts: o.breakouts };
}

export function parseMessage(raw: string): ClientMsg | null {
  let m: unknown;
  try {
    m = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
  const o = m as Record<string, unknown>;
  switch (o.t) {
    case 'create':
      return { t: 'create', name: cleanName(o.name) };
    case 'join': {
      const code = cleanCode(o.code);
      return code ? { t: 'join', code, name: cleanName(o.name) } : null;
    }
    case 'resume':
      return typeof o.token === 'string' && /^[0-9a-f]{32}$/.test(o.token) ? { t: 'resume', token: o.token } : null;
    case 'leave':
    case 'start':
    case 'over':
      return { t: o.t };
    case 'char':
      return o.char === 'random' || CHARACTER_IDS.includes(o.char as never) ? { t: 'char', char: o.char as CharacterPick } : null;
    case 'color':
      return int(o.color, 0, COLORS.length - 1) ? { t: 'color', color: o.color } : null;
    case 'ready':
      return typeof o.ready === 'boolean' ? { t: 'ready', ready: o.ready } : null;
    case 'settings': {
      const s = settings(o.settings);
      return s ? { t: 'settings', settings: s } : null;
    }
    case 'in':
      return int(o.f, 0, MAX_FRAME) && intArray(o.b, 1, MAX_INPUTS_PER_MESSAGE, 0, MAX_INPUT) && int(o.fr, 0, MAX_FRAME) && intArray(o.d, 0, MAX_PLAYERS, -MAX_FRAME, MAX_FRAME)
        ? { t: 'in', f: o.f, b: o.b, fr: o.fr, d: o.d }
        : null;
    case 'ck':
      return int(o.f, 0, MAX_FRAME) && int(o.h, 0, 0xffffffff) ? { t: 'ck', f: o.f, h: o.h } : null;
    case 'ping':
      return typeof o.ts === 'number' && Number.isFinite(o.ts) ? { t: 'ping', ts: o.ts } : null;
    case 'rtt':
      return int(o.ms, 0, 60_000) ? { t: 'rtt', ms: o.ms } : null;
    default:
      return null;
  }
}
