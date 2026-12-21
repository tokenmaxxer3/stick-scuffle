import { IN_LEFT, IN_RIGHT, IN_DOWN, IN_JUMP, IN_DODGE, IN_GRAB, IN_MOVES } from '../sim/constants';

export const ACTIONS = ['left', 'right', 'down', 'jump', 'm1', 'm2', 'm3', 'm4', 'm5', 'dodge', 'grab'] as const;
export type Action = (typeof ACTIONS)[number];
export const ACTION_BITS: Record<Action, number> = {
  left: IN_LEFT, right: IN_RIGHT, down: IN_DOWN, jump: IN_JUMP, dodge: IN_DODGE, grab: IN_GRAB,
  m1: IN_MOVES[0], m2: IN_MOVES[1], m3: IN_MOVES[2], m4: IN_MOVES[3], m5: IN_MOVES[4],
};
export const ACTION_LABELS: Record<Action, string> = {
  left: 'Left', right: 'Right', down: 'Drop / fall faster', jump: 'Jump', dodge: 'Dodge', grab: 'Grab / throw weapon',
  m1: 'Move 1: string', m2: 'Move 2: launcher', m3: 'Move 3: approach', m4: 'Move 4: special', m5: 'Move 5: finisher',
};
export const MOVE_ACTIONS = ['m1', 'm2', 'm3', 'm4', 'm5'] as const;

export interface Bindings {
  keys: Record<Action, string[]>; // KeyboardEvent.code values
  pad: Record<Action, number[]>; // standard-mapping button indices
}

export const DEFAULT_BINDINGS: Bindings = {
  keys: {
    left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], down: ['KeyS', 'ArrowDown'], jump: ['Space', 'KeyW', 'ArrowUp'],
    m1: ['Digit1', 'Numpad1'], m2: ['Digit2', 'Numpad2'], m3: ['Digit3', 'Numpad3'], m4: ['Digit4', 'Numpad4'], m5: ['Digit5', 'Numpad5'],
    dodge: ['KeyQ', 'ShiftLeft', 'ShiftRight'], grab: ['KeyE'],
  },
  pad: { left: [14], right: [15], down: [13], jump: [0], m1: [2], m2: [3], m3: [1], m4: [5], m5: [7], dodge: [6], grab: [4] },
};

const STORAGE_KEY = 'stick-scuffle.bindings';

export function loadBindings(): Bindings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_BINDINGS);
    const b = JSON.parse(raw) as Bindings;
    for (const a of ACTIONS) {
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

/** Reads keyboard and gamepad into the input mask. */
export class InputReader {
  bindings = loadBindings();
  private down = new Set<string>();
  enabled = true;

  constructor() {
    window.addEventListener('keydown', (e) => {
      if (isTyping(e)) return;
      this.down.add(e.code);
      if (this.isGameKey(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
  }

  private isGameKey(code: string) {
    return ACTIONS.some((a) => this.bindings.keys[a].includes(code));
  }

  read(): number {
    if (!this.enabled) return 0;
    let bits = 0;
    for (const a of ACTIONS) if (this.bindings.keys[a].some((c) => this.down.has(c))) bits |= ACTION_BITS[a];
    for (const pad of navigator.getGamepads?.() ?? []) {
      if (!pad) continue;
      for (const a of ACTIONS) if (this.bindings.pad[a].some((i) => pad.buttons[i]?.pressed)) bits |= ACTION_BITS[a];
      const [ax = 0, ay = 0] = pad.axes;
      if (ax < -0.5) bits |= IN_LEFT;
      if (ax > 0.5) bits |= IN_RIGHT;
      if (ay > 0.5) bits |= IN_DOWN;
    }
    // Opposite directions cancel out.
    if ((bits & (IN_LEFT | IN_RIGHT)) === (IN_LEFT | IN_RIGHT)) bits &= ~(IN_LEFT | IN_RIGHT);
    return bits;
  }
}

function isTyping(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
}
