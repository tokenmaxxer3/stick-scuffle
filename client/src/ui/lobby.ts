import { COLORS, STAGE_IDS, MIN_STOCKS, MAX_STOCKS, type ClientMsg, type ServerMsg, type MatchSettings, type CharacterId } from '@stick/shared';
import { ROSTER, charIndex } from '../sim/characters';
import { STAGES } from '../sim/stages';
import type { GameState } from '../sim/types';
import { h, btn, stepper } from './dom';
import { charCard, randomCard } from './cards';

export type LobbyState = Extract<ServerMsg, { t: 'lobby' }>;

const stageName = (id: string) => STAGES[Math.max(0, STAGE_IDS.indexOf(id as never))].name;

/** Gives an element a stable key so focus survives a re-render. */
function key<T extends HTMLElement>(el: T, k: string): T {
  el.dataset.k = k;
  return el;
}

export function lobbyScreen(L: LobbyState, mySlot: number, send: (m: ClientMsg) => void, actions: { copyLink: () => void; leave: () => void }): HTMLElement | null {
  const me = L.players.find((p) => p.slot === mySlot);
  if (!me) return null;
  const isHost = L.host === mySlot;
  const takenColors = new Set(L.players.filter((p) => p !== me).map((p) => p.color));
  const everyoneReady = L.players.length >= 2 && L.players.every((p) => p.ready && p.connected);
  const setSettings = (patch: Partial<MatchSettings>) => send({ t: 'settings', settings: { ...L.settings, ...patch } });

  const players = h('div', { class: 'lobby-players' },
    ...L.players.map((p) =>
      h('div', { class: `lobby-player${p.ready ? ' is-ready' : ''}`, style: `--accent:${COLORS[p.color]}` },
        h('span', { class: 'swatch-dot' }),
        h('span', { class: 'pname' }, p.name, p.slot === L.host ? h('small', {}, 'host') : null, p.slot === mySlot ? h('small', {}, 'you') : null),
        h('span', { class: 'pchar' }, p.char === 'random' ? 'Random' : ROSTER[charIndex(p.char)].name),
        h('span', { class: 'pping' }, p.connected ? `${p.ping} ms` : 'reconnecting…'),
        h('span', { class: 'pready' }, p.ready ? 'Ready' : 'Picking'),
      )),
    ...Array.from({ length: 4 - L.players.length }, () => h('div', { class: 'lobby-player empty' }, 'Open seat')),
  );

  const cards = h('div', { class: 'cards' },
    ...ROSTER.map((c, i) => key(charCard(i, me.color, me.char === c.id, () => send({ t: 'char', char: c.id as CharacterId })), `char-${c.id}`)),
    key(randomCard(me.color, me.char === 'random', () => send({ t: 'char', char: 'random' })), 'char-random'),
  );

  const swatches = h('div', { class: 'swatches', role: 'group', 'aria-label': 'Color' },
    ...COLORS.map((hex, i) =>
      key(h('button', {
        class: `nav swatch${i === me.color ? ' selected' : ''}`,
        style: `--accent:${hex}`,
        disabled: takenColors.has(i),
        'aria-label': `Color ${i + 1}${takenColors.has(i) ? ' (taken)' : ''}`,
        'aria-pressed': String(i === me.color),
        onclick: () => send({ t: 'color', color: i }),
      }), `color-${i}`)),
  );

  const s = L.settings;
  const stocks = Array.from({ length: MAX_STOCKS - MIN_STOCKS + 1 }, (_, i) => MIN_STOCKS + i);
  const rules = isHost
    ? h('div', { class: 'rules' },
        key(stepper('Stage', [...STAGE_IDS], s.stage, stageName, (v) => setSettings({ stage: v })), 'stage'),
        key(stepper('Stocks', stocks, s.stocks, String, (v) => setSettings({ stocks: v })), 'stocks'),
        key(stepper('Timer', [false, true], s.timer, (v) => (v ? '3 minutes' : 'Off'), (v) => setSettings({ timer: v })), 'timer'),
        key(stepper('Weapons and orbs', [true, false], s.weapons, (v) => (v ? 'On' : 'Off'), (v) => setSettings({ weapons: v })), 'weapons'),
      )
    : h('p', { class: 'rules-text' }, `${stageName(s.stage)}, ${s.stocks} stock${s.stocks === 1 ? '' : 's'}, timer ${s.timer ? '3 minutes' : 'off'}, weapons and orbs ${s.weapons ? 'on' : 'off'}. The host picks these.`);

  return h('div', { class: 'panel lobby', style: `--accent:${COLORS[me.color]}` },
    h('div', { class: 'lobby-head' },
      h('h1', {}, 'Room ', h('span', { class: 'code' }, L.code)),
      key(btn('Copy invite link', actions.copyLink), 'copy'),
    ),
    players,
    h('h2', {}, 'Your fighter'),
    cards,
    swatches,
    h('h2', {}, 'Rules'),
    rules,
    L.inMatch ? h('p', { class: 'hint' }, 'The last match is still wrapping up for someone.') : null,
    h('div', { class: 'actions' },
      key(btn(me.ready ? 'Not ready' : 'Ready', () => send({ t: 'ready', ready: !me.ready }), { class: me.ready ? '' : 'primary' }), 'ready'),
      isHost ? key(btn('Start match', () => send({ t: 'start' }), { class: 'primary', disabled: !everyoneReady || L.inMatch }), 'start') : null,
      key(btn('Leave room', actions.leave), 'leave'),
    ),
    !isHost ? h('p', { class: 'hint' }, everyoneReady ? 'Waiting for the host to start.' : 'The host starts once everyone is ready.') : null,
  );
}

/** Winner, then every player's KOs, falls, damage dealt and longest combo. */
export function resultsScreen(s: GameState, names: string[], actions: [string, () => void][]): HTMLElement {
  const order = s.fighters.map((_, i) => i).sort((a, b) => {
    if (a === s.winner) return -1;
    if (b === s.winner) return 1;
    const fa = s.fighters[a], fb = s.fighters[b];
    return fb.stocks - fa.stocks || fb.kos - fa.kos || fa.percent - fb.percent;
  });
  const title = s.winner >= 0 ? `${names[s.winner]} wins` : 'Draw';
  const w = s.winner >= 0 ? s.fighters[s.winner] : null;
  return h('div', { class: 'panel results', style: `--accent:${w ? COLORS[w.color] : 'var(--chalk)'}` },
    h('h1', {}, title),
    h('table', { class: 'moves' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Player'), h('th', {}, 'Fighter'), h('th', { class: 'num' }, 'KOs'), h('th', { class: 'num' }, 'Falls'), h('th', { class: 'num' }, 'Damage dealt'), h('th', { class: 'num' }, 'Longest combo'))),
      h('tbody', {},
        ...order.map((i) => {
          const f = s.fighters[i];
          return h('tr', { style: `--accent:${COLORS[f.color]}` },
            h('td', { class: 'input' }, h('span', { class: 'swatch-dot' }), names[i]),
            h('td', {}, ROSTER[f.char].name),
            h('td', { class: 'num' }, f.kos),
            h('td', { class: 'num' }, f.falls),
            h('td', { class: 'num' }, `${Math.round(f.damageDealt)}%`),
            h('td', { class: 'num' }, f.longestCombo > 1 ? `${f.longestCombo} hits` : '–'),
          );
        })),
    ),
    h('div', { class: 'actions' }, ...actions.map(([label, fn], i) => btn(label, fn, { class: i === 0 ? 'primary' : '' }))),
  );
}
