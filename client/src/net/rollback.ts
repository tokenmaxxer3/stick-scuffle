// GGPO-style rollback: every client runs the same deterministic sim from inputs only.
// Missing remote inputs are predicted (repeat the last one); when the real input differs,
// restore the snapshot from that frame and re-simulate up to the present.
import { step } from '../sim/sim';
import { checksum } from '../sim/checksum';
import type { GameState, SimEvent } from '../sim/types';
import { MAX_INPUT, MAX_INPUTS_PER_MESSAGE } from '@stick/shared';

export const MAX_ROLLBACK = 8;
const RING = 16; // snapshots kept; must exceed MAX_ROLLBACK + 1
export const CHECK_EVERY = 60;

export type NetMsg =
  | { t: 'in'; f: number; b: number[]; fr: number; d: number[] }
  | { t: 'ck'; f: number; h: number };

export interface TickResult {
  events: SimEvent[]; // effects to play (deduped across rollbacks)
  cancelled: string[]; // effect ids from frames that a rollback undid
  advanced: boolean;
}

export class RollbackSession {
  state: GameState;
  frame = 0; // number of frames simulated == state.frame
  readonly inputs: number[][];
  readonly confirmedUpTo: number[];
  private used: number[][]; // input actually used per player for frame f (ring)
  private snaps: (GameState | null)[] = new Array(RING).fill(null);
  private snapFrame: number[] = new Array(RING).fill(-1);
  private pendingRollback = Infinity;
  private remoteFrame: number[];
  private remoteAdv: number[];
  private aheadAvg = 0;
  private skipCooldown = 0;
  private nextCheck = CHECK_EVERY;
  readonly localChecks = new Map<number, number>();
  private remoteChecks = new Map<number, Map<number, number>>();
  private played = new Map<string, number>(); // effect id -> frame
  stats = { rollbackLast: 0, rollbackMax: 0, stalls: 0, skips: 0 };
  desyncFrame: number | null = null;
  /** Called with the frame number when a checksum mismatch is found. */
  onDesync: ((frame: number, local: number, remote: number, from: number) => void) | null = null;

  constructor(
    initial: GameState,
    readonly players: number,
    readonly local: number,
    readonly delay: number,
    private send: (m: NetMsg) => void,
  ) {
    this.state = initial;
    this.inputs = Array.from({ length: players }, () => []);
    this.confirmedUpTo = new Array(players).fill(-1);
    this.used = Array.from({ length: players }, () => new Array(RING).fill(0));
    this.remoteFrame = new Array(players).fill(0);
    this.remoteAdv = new Array(players).fill(0);
    // The first `delay` local frames have no input; send them explicitly so peers needn't know our delay.
    for (let f = 0; f < delay; f++) this.inputs[local][f] = 0;
    this.confirmedUpTo[local] = delay - 1;
    if (delay > 0) this.send({ t: 'in', f: 0, b: new Array(delay).fill(0), fr: 0, d: this.advVector() });
  }

  /** Frame up to which every player's input is known. */
  get confirmed(): number {
    let m = Infinity;
    for (const c of this.confirmedUpTo) m = Math.min(m, c);
    return Math.min(m, this.frame - 1);
  }

  private advVector() {
    return this.remoteFrame.map((rf, p) => (p === this.local ? 0 : this.frame - rf));
  }

  receive(msg: NetMsg, from: number) {
    if (from === this.local || from < 0 || from >= this.players) return;
    if (msg.t === 'in') {
      const inp = this.inputs[from];
      for (let k = 0; k < msg.b.length; k++) {
        const f = msg.f + k;
        if (f > this.confirmedUpTo[from] && inp[f] === undefined) inp[f] = msg.b[k] & MAX_INPUT;
      }
      // Confirm in order, even if messages arrived out of order.
      while (inp[this.confirmedUpTo[from] + 1] !== undefined) {
        const f = ++this.confirmedUpTo[from];
        if (f < this.frame && this.used[from][f % RING] !== inp[f]) this.pendingRollback = Math.min(this.pendingRollback, f);
      }
      this.remoteFrame[from] = msg.fr;
      this.remoteAdv[from] = msg.d[this.local] ?? 0;
    } else if (msg.t === 'ck') {
      let m = this.remoteChecks.get(msg.f);
      if (!m) this.remoteChecks.set(msg.f, (m = new Map()));
      m.set(from, msg.h);
      this.compareChecks(msg.f);
    }
  }

  private compareChecks(f: number) {
    const mine = this.localChecks.get(f);
    const theirs = this.remoteChecks.get(f);
    if (mine === undefined || !theirs) return;
    for (const [p, h] of theirs) {
      if (h !== mine && this.desyncFrame === null) {
        this.desyncFrame = f;
        console.error(`DESYNC at frame ${f}: local ${mine.toString(16)} vs player ${p + 1} ${h.toString(16)}`);
        this.onDesync?.(f, mine, h, p);
      }
    }
  }

  /** Called once per 60 Hz tick with this machine's input. */
  tick(localInput: number): TickResult {
    const out: TickResult = { events: [], cancelled: [], advanced: false };
    const lf = this.frame + this.delay;
    if (this.inputs[this.local][lf] === undefined && lf === this.confirmedUpTo[this.local] + 1) {
      this.inputs[this.local][lf] = localInput;
      this.confirmedUpTo[this.local] = lf;
      this.send({ t: 'in', f: lf, b: [localInput], fr: this.frame, d: this.advVector() });
    }

    // Roll back if a real input contradicted a prediction.
    if (this.pendingRollback < this.frame) {
      const from = this.pendingRollback;
      const to = this.frame;
      this.restore(from);
      const emitted = new Set<string>();
      for (let f = from; f < to; f++) this.simulate(f, out.events, emitted);
      const n = to - from;
      this.stats.rollbackLast = n;
      this.stats.rollbackMax = Math.max(this.stats.rollbackMax, n);
      // Effects that happened in the old timeline but not the corrected one.
      for (const [id, fr] of this.played) {
        if (fr > from && fr <= to && !emitted.has(id)) {
          out.cancelled.push(id);
          this.played.delete(id);
        }
      }
    }
    this.pendingRollback = Infinity;

    // Never predict further than MAX_ROLLBACK frames past the slowest peer: stall instead.
    let minRemote = Infinity;
    for (let p = 0; p < this.players; p++) if (p !== this.local) minRemote = Math.min(minRemote, this.confirmedUpTo[p]);
    if (this.players > 1 && this.frame - minRemote > MAX_ROLLBACK) {
      this.stats.stalls++;
      return out;
    }

    // Time sync: if we run ahead of the others, drop a frame now and then.
    let ahead = -Infinity;
    for (let p = 0; p < this.players; p++) {
      if (p === this.local) continue;
      const mine = this.frame - this.remoteFrame[p];
      ahead = Math.max(ahead, (mine - this.remoteAdv[p]) / 2);
    }
    if (ahead > -Infinity) this.aheadAvg = this.aheadAvg * 0.95 + ahead * 0.05;
    if (this.skipCooldown > 0) this.skipCooldown--;
    else if (this.aheadAvg > 1.2) {
      this.skipCooldown = 12;
      this.stats.skips++;
      return out;
    }

    this.simulate(this.frame, out.events, null);
    out.advanced = true;
    this.exchangeChecksums();
    // Forget effect ids that can no longer be rolled back.
    const horizon = this.frame - RING;
    for (const [id, fr] of this.played) if (fr < horizon) this.played.delete(id);
    return out;
  }

  private simulate(f: number, events: SimEvent[], emitted: Set<string> | null) {
    const i = f % RING;
    this.snaps[i] = structuredClone(this.state);
    this.snapFrame[i] = f;
    const frameInputs: number[] = [];
    for (let p = 0; p < this.players; p++) {
      const real = f <= this.confirmedUpTo[p];
      const inp = real ? this.inputs[p][f] : (this.inputs[p][this.confirmedUpTo[p]] ?? 0);
      this.used[p][i] = inp;
      frameInputs.push(inp);
    }
    const ev: SimEvent[] = [];
    step(this.state, frameInputs, ev);
    this.frame = f + 1;
    for (const e of ev) {
      emitted?.add(e.id);
      if (this.played.has(e.id)) continue;
      this.played.set(e.id, e.frame);
      events.push(e);
    }
  }

  private restore(f: number) {
    const i = f % RING;
    if (this.snapFrame[i] !== f || !this.snaps[i]) throw new Error(`no snapshot for frame ${f}`);
    this.state = structuredClone(this.snaps[i]!);
    this.frame = f;
  }

  /** State at the start of frame f (f <= this.frame, within the snapshot window). */
  private stateAt(f: number): GameState | null {
    if (f === this.frame) return this.state;
    const i = f % RING;
    return this.snapFrame[i] === f ? this.snaps[i] : null;
  }

  private exchangeChecksums() {
    while (this.confirmed >= this.nextCheck && this.nextCheck + 1 <= this.frame) {
      const s = this.stateAt(this.nextCheck + 1);
      if (s) {
        const h = checksum(s);
        this.localChecks.set(this.nextCheck, h);
        this.send({ t: 'ck', f: this.nextCheck, h });
        this.compareChecks(this.nextCheck);
      }
      this.nextCheck += CHECK_EVERY;
    }
  }

  /** After a reconnect: send our recent inputs again (peers ignore the ones they already have). */
  resendRecent(frames = 64) {
    const mine = this.inputs[this.local];
    const end = this.confirmedUpTo[this.local];
    for (let f = Math.max(0, end - frames + 1); f <= end; f += MAX_INPUTS_PER_MESSAGE) {
      this.send({ t: 'in', f, b: mine.slice(f, Math.min(end + 1, f + MAX_INPUTS_PER_MESSAGE)), fr: this.frame, d: this.advVector() });
    }
  }

  /** Testing hook: pretend everything since `back` frames ago was mispredicted. */
  forceRollback(back: number) {
    this.pendingRollback = Math.min(this.pendingRollback, Math.max(0, this.frame - back));
  }

  latestChecksum(): { frame: number; hash: number } | null {
    const f = this.nextCheck - CHECK_EVERY;
    const h = this.localChecks.get(f);
    return h === undefined ? null : { frame: f, hash: h };
  }
}
