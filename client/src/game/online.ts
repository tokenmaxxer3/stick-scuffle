import type { Controller } from '../app';
import type { NetDebug } from '../render/debug';
import { RollbackSession } from '../net/rollback';
import type { GameState, SimEvent } from '../sim/types';

/** Runs a match through a rollback session (real online, or one side of loopback). */
export class RollbackController implements Controller {
  pausable = false;
  private lastCancelled: string[] = [];
  constructor(
    public session: RollbackSession,
    public names: string[],
    public localSlot: number,
    private readInput: () => number,
    private pingsFn: () => (number | null)[] = () => names.map(() => null),
  ) {}

  get state(): GameState {
    return this.session.state;
  }

  tick(): SimEvent[] {
    const r = this.session.tick(this.readInput());
    this.lastCancelled = r.cancelled;
    return r.events;
  }

  cancelled() {
    return this.lastCancelled;
  }

  pings() {
    return this.pingsFn();
  }

  net(): NetDebug {
    const p = this.pingsFn().filter((x): x is number => x !== null);
    return {
      ...this.session.stats,
      confirmed: this.session.confirmed,
      desyncFrame: this.session.desyncFrame,
      delay: this.session.delay,
      ping: p.length ? Math.max(...p) : undefined,
    };
  }
}
