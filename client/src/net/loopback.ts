// Loopback testing: two rollback clients in one page, joined by a fake link with lag and jitter.
import { IN_LEFT, IN_RIGHT, IN_JUMP, IN_LIGHT, IN_HEAVY, IN_UP, IN_DOWN, IN_DODGE } from '../sim/constants';
import type { GameState } from '../sim/types';
import type { NetMsg } from './rollback';

/** Delivers messages one-way after `lag` ms ± `jitter` ms, keeping their order (like a WebSocket). */
export class FakeLink {
  private lastAt = 0;
  private queue: NetMsg[] = [];
  constructor(private lag: number, private jitter: number, private deliver: (m: NetMsg) => void) {}

  send(m: NetMsg) {
    const now = performance.now();
    const at = Math.max(this.lastAt, now + this.lag + (Math.random() * 2 - 1) * this.jitter);
    this.lastAt = at;
    this.queue.push(structuredClone(m));
    // Timers can fire out of order when their deadlines round; each one delivers the oldest message.
    setTimeout(() => this.deliver(this.queue.shift()!), at - now);
  }
}

/** Throwaway opponent for loopback until the real CPU exists: walks in, attacks, jumps. */
export function simpleBot(): (s: GameState, slot: number) => number {
  let hold = 0;
  let current = 0;
  return (s, slot) => {
    if (hold-- > 0) return current;
    const me = s.fighters[slot];
    const foe = s.fighters.find((f) => f.slot !== slot);
    if (!me || !foe) return 0;
    const dx = foe.x - me.x;
    const toward = dx > 0 ? IN_RIGHT : IN_LEFT;
    const r = Math.random();
    if (me.x < -360 || me.x > 360 || me.y > 20) current = (me.x < 0 ? IN_RIGHT : IN_LEFT) | (r < 0.3 ? IN_JUMP : 0) | (r > 0.85 ? IN_UP | IN_HEAVY : 0);
    else if (Math.abs(dx) > 90) current = toward | (r < 0.05 ? IN_JUMP : 0);
    else if (r < 0.35) current = [IN_LIGHT, IN_HEAVY, IN_UP | IN_LIGHT, IN_DOWN | IN_LIGHT, toward | IN_HEAVY][Math.floor(Math.random() * 5)];
    else if (r < 0.42) current = IN_DODGE;
    else if (r < 0.5) current = IN_JUMP | toward;
    else current = 0;
    hold = 4 + Math.floor(Math.random() * 10);
    return current;
  };
}
