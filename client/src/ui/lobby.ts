import { STAGE_IDS, MIN_STOCKS, MAX_STOCKS, MAX_BREAKOUTS, DEFAULT_BREAKOUTS, type ClientMsg, type ServerMsg, type MatchSettings, type CharacterId } from '@stick/shared';
import { ROSTER, charIndex } from '../sim/characters';
import type { Model, Rule } from './select';

export type LobbyState = Extract<ServerMsg, { t: 'lobby' }>;

type Combat = Pick<MatchSettings, 'ez' | 'breakouts'>;
/** How combos work, on every screen that sets up a fight. Without `set` you can only look. */
export const combatRules = (now: Combat, set?: (c: Combat) => void): Rule[] => [
  // EZ Mode is the game from before there were ways out, so it starts without any.
  { label: 'EZ Mode', value: now.ez, options: [false, true], show: (v) => (v ? 'On' : 'Off'), set: set && ((v) => set({ ez: v, breakouts: v ? 0 : DEFAULT_BREAKOUTS })), note: now.ez ? 'Land a hit, then press 1, 2, 3 and 4 in any order.' : undefined },
  { label: 'Breakouts', value: now.breakouts, options: Array.from({ length: MAX_BREAKOUTS + 1 }, (_, i) => i), show: (v) => (v ? `${v} per life` : 'None'), set: set && ((v) => set({ ...now, breakouts: v })) },
];

/** What the character select shows in a room. Null when you have no seat in it. */
export function lobbyModel(L: LobbyState, mySlot: number, send: (m: ClientMsg) => void, actions: { copyLink: () => void; leave: () => void }): Model | null {
  const me = L.players.find((p) => p.slot === mySlot);
  if (!me) return null;
  const isHost = L.host === mySlot;
  const everyoneReady = L.players.length >= 2 && L.players.every((p) => p.ready && p.connected);
  const s = L.settings;
  const set = (patch: Partial<MatchSettings>) => send({ t: 'settings', settings: { ...L.settings, ...patch } });
  const rule = (label: string, value: unknown, options: unknown[], show: (v: never) => string, change: (v: never) => void): Rule => ({ label, value, options, show, set: isHost ? change : undefined });
  const players = [...L.players].sort((a, b) => a.slot - b.slot);
  const waiting = L.players.filter((p) => !p.ready || !p.connected).map((p) => (p === me ? 'you' : p.name));
  return {
    title: 'Choose your fighter',
    code: L.code,
    copy: actions.copyLink,
    seats: [...players.map((p) => ({
      who: p.name, color: p.color, char: p.char === 'random' ? -1 : charIndex(p.char), ready: p.ready, away: !p.connected,
      note: [p.slot === mySlot ? 'you' : '', p.slot === L.host ? 'host' : '', p.connected ? `${p.ping} ms` : 'reconnecting…'].filter(Boolean).join(', '),
    })), ...Array.from({ length: 4 - players.length }, () => null)],
    active: players.indexOf(me),
    pick: (c) => { send({ t: 'char', char: c < 0 ? 'random' : (ROSTER[c].id as CharacterId) }); return false; },
    random: true,
    open: 'Open seat',
    setColor: (color) => send({ t: 'color', color }),
    stage: Math.max(0, STAGE_IDS.indexOf(s.stage)),
    setStage: isHost ? (i) => set({ stage: STAGE_IDS[i] }) : undefined,
    rules: [
      rule('Stocks', s.stocks, Array.from({ length: MAX_STOCKS - MIN_STOCKS + 1 }, (_, i) => MIN_STOCKS + i), String, (v) => set({ stocks: v })),
      rule('Timer', s.timer, [false, true], (v) => (v ? '3 minutes' : 'Off'), (v) => set({ timer: v })),
      rule('Weapons and orbs', s.weapons, [true, false], (v) => (v ? 'On' : 'Off'), (v) => set({ weapons: v })),
      ...combatRules(s, isHost ? set : undefined),
    ],
    buttons: [
      { label: 'Leave room', run: actions.leave },
      { label: me.ready ? 'Not ready' : 'Ready!', fight: !me.ready, run: () => send({ t: 'ready', ready: !me.ready }) },
      ...(isHost ? [{ label: 'Fight!', fight: true, disabled: !everyoneReady || L.inMatch, run: () => send({ t: 'start' }) }] : []),
    ],
    hint: L.inMatch ? 'The last match is still wrapping up for someone.'
      : L.players.length < 2 ? 'Send a friend the invite link to fight them.'
      : !everyoneReady ? `Waiting for ${waiting.join(', ')}.`
      : isHost ? 'Everybody is ready.' : 'Waiting for the host to start.',
  };
}
