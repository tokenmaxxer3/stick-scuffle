import { IN_LEFT, IN_RIGHT, IN_UP, IN_DOWN, IN_JUMP, IN_LIGHT, IN_HEAVY, IN_DODGE } from '../sim/constants';

export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'light', 'heavy', 'dodge'] as const;
export type Action = (typeof ACTIONS)[number];
export const ACTION_BITS: Record<Action, number> = {
  left: IN_LEFT, right: IN_RIGHT, up: IN_UP, down: IN_DOWN,
  jump: IN_JUMP, light: IN_LIGHT, heavy: IN_HEAVY, dodge: IN_DODGE,
};
export const ACTION_LABELS: Record<Action, string> = {
  left: 'Left', right: 'Right', up: 'Up / aim', down: 'Down / aim',
  jump: 'Jump', light: 'Light attack', heavy: 'Heavy attack', dodge: 'Dodge',
};

export interface Bindings {
  keys: Record<Action, string[]>; // KeyboardEvent.code values
  pad: Record<Action, number[]>; // standard-mapping button indices
}

export const DEFAULT_BINDINGS: Bindings = {
  keys: {
    left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
    jump: ['Space'], light: ['KeyJ'], heavy: ['KeyK'], dodge: ['KeyL', 'ShiftLeft', 'ShiftRight'],
  },
  pad: { left: [14], right: [15], up: [12], down: [13], jump: [0], light: [2], heavy: [1], dodge: [6, 7] },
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
  if (code.startsWith('Arrow')) return { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' }[code] ?? code;
  return code.replace('Left', ' L').replace('Right', ' R');
}

const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'LS', 'RS', 'D↑', 'D↓', 'D←', 'D→'];
export function padLabel(i: number): string {
  return PAD_NAMES[i] ?? `B${i}`;
}

/** Reads keyboard and gamepad into the 1-byte input mask. */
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
      if (ay < -0.5) bits |= IN_UP;
      if (ay > 0.5) bits |= IN_DOWN;
    }
    // Opposite directions cancel out.
    if ((bits & (IN_LEFT | IN_RIGHT)) === (IN_LEFT | IN_RIGHT)) bits &= ~(IN_LEFT | IN_RIGHT);
    if ((bits & (IN_UP | IN_DOWN)) === (IN_UP | IN_DOWN)) bits &= ~(IN_UP | IN_DOWN);
    return bits;
  }
}

function isTyping(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
}
