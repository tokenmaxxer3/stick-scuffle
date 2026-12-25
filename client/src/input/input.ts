import { IN_LEFT, IN_RIGHT, IN_DOWN, IN_JUMP, IN_DODGE, IN_GRAB, IN_MOVES, IN_UP, IN_ATTACK, IN_BLOCK, IN_AIM } from '../sim/constants';

export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'm1', 'm2', 'm3', 'm4', 'm5', 'block', 'dodge', 'grab', 'aimLeft', 'aimRight', 'aimUp', 'aimDown'] as const;
export type Action = (typeof ACTIONS)[number];
export const ACTION_BITS: Record<Action, number> = {
  left: IN_LEFT, right: IN_RIGHT, down: IN_DOWN, jump: IN_JUMP, dodge: IN_DODGE, grab: IN_GRAB,
  up: IN_UP, attack: IN_ATTACK, block: IN_BLOCK,
  m1: IN_MOVES[0], m2: IN_MOVES[1], m3: IN_MOVES[2], m4: IN_MOVES[3], m5: IN_MOVES[4],
  aimLeft: IN_AIM[0], aimRight: IN_AIM[1], aimUp: IN_AIM[2], aimDown: IN_AIM[3],
};
export const ACTION_LABELS: Record<Action, string> = {
  left: 'Left (tap twice to dash)', right: 'Right (tap twice to dash)', up: 'Up (with attack: launcher)', down: 'Down, fall faster (with attack: low hit, or dive in the air)', jump: 'Jump (Space also skips cutscenes)', attack: 'Attack, fire the gun',
  m1: 'Move 1', m2: 'Move 2', m3: 'Move 3', m4: 'Move 4: the finisher (hold to delay it)', m5: 'Weapon ability or ultimate', block: 'Block (hold it, or tap to parry)', dodge: 'Dodge, slip a finisher, break out of a combo', grab: 'Grab; catch the orb, pick up or throw a weapon',
  aimLeft: 'Aim gun left', aimRight: 'Aim gun right', aimUp: 'Aim gun up', aimDown: 'Aim gun down',
};
export const MOVE_ACTIONS = ['m1', 'm2', 'm3', 'm4', 'm5'] as const;

export interface Bindings {
  keys: Record<Action, string[]>; // KeyboardEvent.code values
  pad: Record<Action, number[]>; // standard-mapping button indices
}

export const DEFAULT_BINDINGS: Bindings = {
  keys: {
    left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space'], attack: ['KeyJ'], block: ['KeyF'],
    m1: ['Digit1', 'Numpad1'], m2: ['Digit2', 'Numpad2'], m3: ['Digit3', 'Numpad3'], m4: ['Digit4', 'Numpad4'], m5: ['Digit5', 'Numpad5'],
    dodge: ['KeyQ', 'ShiftLeft', 'ShiftRight'], grab: ['KeyE'],
    aimLeft: ['ArrowLeft'], aimRight: ['ArrowRight'], aimUp: ['ArrowUp'], aimDown: ['ArrowDown'],
  },
  pad: { left: [14], right: [15], up: [12], down: [13], jump: [0], attack: [2], m1: [3], m2: [1], m3: [5], m4: [7], m5: [11], block: [6], dodge: [4], grab: [10], aimLeft: [], aimRight: [], aimUp: [], aimDown: [] },
};

const STORAGE_KEY = 'stick-scuffle.bindings';

export function loadBindings(): Bindings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_BINDINGS);
    const b = JSON.parse(raw) as Bindings;
    for (const a of ACTIONS) {
      if (a.startsWith('aim')) { // newer than the rest: keep the player's other keys
        b.keys[a] ??= DEFAULT_BINDINGS.keys[a].filter((c) => !Object.values(b.keys).flat().includes(c));
        b.pad[a] ??= [];
      }
      if (!Array.isArray(b.keys?.[a]) || !Array.isArray(b.pad?.[a])) return structuredClone(DEFAULT_BINDINGS);
    }
    return b;
  } catch {
    return structuredClone(DEFAULT_BINDINGS);
  }
}

export function saveBindings(b: Bindings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(b));
}

export function keyLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  if (code.startsWith('Arrow')) return { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' }[code] ?? code;
  return code.replace('Left', ' L').replace('Right', ' R');
}

const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'LS', 'RS', 'D↑', 'D↓', 'D←', 'D→'];
export function padLabel(i: number): string {
  return PAD_NAMES[i] ?? `B${i}`;
}

/** How long a tap waits for the fight to look at it, in ms. Longer than any slow picture, shorter than anybody would notice. */
const TAP_WAITS = 250;

/** Reads keyboard and gamepad into the input mask. */
export class InputReader {
  bindings = loadBindings();
  private down = new Set<string>();
  private taps = new Map<string, number>(); // keys pressed since the last look, and when: one may be up again by then
  private stale = 0; // what confirmed something in a menu means nothing to the fight until it is let go
  enabled = true;

  constructor() {
    window.addEventListener('keydown', (e) => {
      if (isTyping(e)) return;
      this.down.add(e.code);
      if (this.enabled && !e.repeat) this.taps.set(e.code, performance.now());
      if (this.isGameKey(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); this.taps.clear(); });
  }

  private isGameKey(code: string) {
    return ACTIONS.some((a) => this.bindings.keys[a].includes(code));
  }

  /** While a cutscene is on (`film`), Jump is the vote to skip it, and that is always Space. */
  read(film = false): number {
    if (!this.enabled) { this.stale = IN_JUMP | IN_ATTACK; return 0; }
    let bits = 0;
    const now = performance.now(), hit = (c: string) => this.down.has(c) || now - (this.taps.get(c) ?? -Infinity) < TAP_WAITS;
    for (const a of ACTIONS) if ((film && a === 'jump' ? ['Space'] : this.bindings.keys[a]).some(hit)) bits |= ACTION_BITS[a];
    this.taps.clear();
    for (const pad of navigator.getGamepads?.() ?? []) {
      if (!pad) continue;
      for (const a of ACTIONS) if (this.bindings.pad[a].some((i) => pad.buttons[i]?.pressed)) bits |= ACTION_BITS[a];
      const [ax = 0, ay = 0, rx = 0, ry = 0] = pad.axes;
      if (ax < -0.5) bits |= IN_LEFT;
      if (ax > 0.5) bits |= IN_RIGHT;
      if (ay > 0.5) bits |= IN_DOWN;
      if (ay < -0.5) bits |= IN_UP;
      if (rx < -0.5) bits |= IN_AIM[0];
      if (rx > 0.5) bits |= IN_AIM[1];
      if (ry < -0.5) bits |= IN_AIM[2];
      if (ry > 0.5) bits |= IN_AIM[3];
    }
    // Opposite directions cancel out.
    if ((bits & (IN_LEFT | IN_RIGHT)) === (IN_LEFT | IN_RIGHT)) bits &= ~(IN_LEFT | IN_RIGHT);
    this.stale &= bits;
    return bits & ~this.stale;
  }
}

function isTyping(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
}
