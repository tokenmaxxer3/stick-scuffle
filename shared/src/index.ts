// Shared between client and server: roster ids, limits and the network protocol.

export const CHARACTER_IDS = ['ace', 'brick', 'zip', 'volt', 'comet', 'twine', 'kj', 'jun', 'shinji', 'arsen', 'sen', 'vesper'] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];
export type CharacterPick = CharacterId | 'random';

export const STAGE_IDS = ['plateau', 'flatline', 'drift', 'downpour', 'undertow', 'singularity', 'lagoon', 'blossom', 'catnap'] as const;
export type StageId = (typeof STAGE_IDS)[number];

export const MAX_PLAYERS = 4;
export const MAX_NAME_LENGTH = 16;
export const ROOM_CODE_LENGTH = 5;
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O, they read like 1 and 0
export const MAX_MESSAGE_BYTES = 1024;
export const ROOM_IDLE_MS = 30 * 60 * 1000;
export const RECONNECT_GRACE_MS = 10_000;
export const MIN_STOCKS = 1;
export const MAX_STOCKS = 5;
export const MAX_BREAKOUTS = 5;
export const DEFAULT_BREAKOUTS = 2;
export const MAX_INPUTS_PER_MESSAGE = 16;
export const MAX_INPUT = 262143; // 18 input bits, see client/src/sim/constants.ts

/** Player colors; each player in a room has a different one. */
export const COLORS = ['#ff4d5e', '#3fa9ff', '#ffd23f', '#3ee07a', '#b77dff', '#ff8f3a', '#3fe0d0', '#ff6ec7'] as const;

export interface MatchSettings {
  stage: StageId;
  stocks: number;
  timer: boolean; // 3-minute timer
  weapons: boolean;
  ez: boolean; // every hit goes into every move, and nobody can stop a combo
  breakouts: number; // how many ways out of a combo everybody has on each life
}

export const DEFAULT_SETTINGS: MatchSettings = { stage: 'lagoon', stocks: 3, timer: false, weapons: true, ez: false, breakouts: DEFAULT_BREAKOUTS };

export interface LobbyPlayer {
  slot: number;
  name: string;
  char: CharacterPick;
  color: number;
  ready: boolean;
  ping: number;
  connected: boolean;
}

export interface StartPlayer {
  slot: number;
  name: string;
  char: CharacterId;
  color: number;
}

export type ClientMsg =
  | { t: 'create'; name: string }
  | { t: 'join'; code: string; name: string }
  | { t: 'resume'; token: string }
  | { t: 'leave' }
  | { t: 'char'; char: CharacterPick }
  | { t: 'color'; color: number }
  | { t: 'ready'; ready: boolean }
  | { t: 'settings'; settings: MatchSettings }
  | { t: 'start' }
  /** inputs for frames f, f+1, ...; fr = sender's current frame; d[slot] = sender frame minus last frame seen from slot */
  | { t: 'in'; f: number; b: number[]; fr: number; d: number[] }
  | { t: 'ck'; f: number; h: number }
  | { t: 'over' }
  | { t: 'ping'; ts: number }
  | { t: 'rtt'; ms: number };

export type ServerMsg =
  | { t: 'joined'; code: string; slot: number; token: string }
  | { t: 'lobby'; code: string; host: number; players: LobbyPlayer[]; settings: MatchSettings; inMatch: boolean }
  | { t: 'start'; seed: number; players: StartPlayer[]; settings: MatchSettings }
  | { t: 'in'; p: number; f: number; b: number[]; fr: number; d: number[] }
  | { t: 'ck'; p: number; f: number; h: number }
  | { t: 'left'; slot: number; name: string }
  | { t: 'err'; msg: string }
  | { t: 'pong'; ts: number };
