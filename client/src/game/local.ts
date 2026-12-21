import { createGame, step, type MatchConfig } from '../sim/sim';
import type { GameState, SimEvent } from '../sim/types';

/** Reads one player's input for the coming frame (human, CPU or training dummy). */
export type InputSource = (s: GameState, slot: number) => number;

/** Offline match: every input source runs on this machine, no rollback needed. */
export class LocalMatch {
  state: GameState;
  constructor(public cfg: MatchConfig, public sources: InputSource[]) {
    this.state = createGame(cfg);
  }

  tick(): SimEvent[] {
    const inputs = this.sources.map((src, i) => src(this.state, i));
    const events: SimEvent[] = [];
    step(this.state, inputs, events);
    return events;
  }
}
