// Sen's hands: when the sword is out, where it points on every frame, and the light it leaves. Only pictures. The rest of the time it
// sleeps at his hip (outfits.ts); sometimes he uses it with the sheath still on. What the water does is in stillwater.ts.
import { ST } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import type { Fighter } from '../sim/types';
import { heldIn, Rack, type Hold } from './arsen';
import type { Motion } from './motion';

/** A flat cut goes around him, not over him: seen from the side it is a circle this narrow. */
const FLAT = 0.2;
/** As in arsen.ts. The way back into the sheath is part of every move: he is never caught with it in his hand. */
export const CUTS: Record<string, Hold[]> = {
  a1: [{ arm: 'saya', keys: [[0, 196], [0.6, 206], [1, 184], [2.2, 184], [3, 204]], till: 2.6 }], // the end of the grip goes first
  a2: [{ arm: 'saya', keys: [[0, -120], [0.6, -148], [1, 14], [1.5, 46], [2.3, 58], [3, 20]], till: 2.6 }],
  a3: [{ arm: 'tachi', keys: [[0, -176], [0.84, -176], [1, -14], [1.5, 16], [2.2, 24], [2.6, -90], [3, -170]], tilt: FLAT, from: 0.8, till: 2.8 }],
  a4: [{ arm: 'tachi', keys: [[0, 20], [0.3, 60], [0.55, 164], [0.94, 172]], till: 0.95 }], // he takes his time with that one
  up: [{ arm: 'tachi', keys: [[0, -168], [0.84, -168], [1, 38], [1.4, 96], [2.2, 104], [2.7, 40]], from: 0.8, till: 2.7 }],
  low: [{ arm: 'tachi', keys: [[0, -176], [0.86, -176], [1, -8], [1.7, 8], [2.3, 12], [2.7, -90]], tilt: 0.13, from: 0.8, till: 2.7 }],
  rush: [{ arm: 'tachi', keys: [[0, -176], [0.84, -176], [1, -20], [1.45, 176], [2.4, 184], [2.8, 176]], tilt: 0.24, from: 0.8, till: 2.75 }],
  air: [{ arm: 'tachi', keys: [[0, -176], [0.8, -176], [1, -90], [2, 236], [2.4, 270], [2.8, 184]], tilt: 0.3, from: 0.7, till: 2.8 }],
  dive: [{ arm: 'tachi', keys: [[0, 60], [0.4, 92], [0.8, 92], [1, -90], [3, -90]], both: 8, from: 0.3, till: 2.7 }],
  m1: [{ arm: 'tachi', keys: [[0, -170], [0.84, -170], [1, -36], [1.2, 12], [1.5, 40], [1.8, 120], [2.1, 176]], from: 0.8, till: 2.1 }],
  m2: [{ arm: 'tachi', keys: [[0, 150], [0.7, 158], [0.93, 162], [1, -26], [1.6, -44], [2.3, -40], [2.7, -150]], both: -7, from: 0.62, till: 2.7 }],
  m3: [{ arm: 'saya', at: 4, keys: [[0, 60], [0.55, 96], [1, 2], [2, -4], [3, -50]] }],
  m3t: [{ arm: 'saya', at: 4, keys: [[0, 2], [0.18, 24], [0.34, -52], [0.5, -58], [1, -58]], till: 0.5 }, { arm: 'tachi', keys: [[0, -60], [0.52, 128], [0.72, 96], [0.95, 92], [1, -88], [2.3, -88], [2.8, -150]], from: 0.5, till: 2.7 }],
  m4: [{ arm: 'tachi', keys: [[0, -178], [0.93, -178], [1, -6], [1.6, 8], [2.35, 12], [2.62, -80], [2.8, -172]], tilt: 0.16, from: 0.86, till: 2.82, size: 1.06 }],
  ult: [{ arm: 'tachi', keys: [[0, -174], [0.96, -174], [1, 0], [3, 4]], tilt: 0.2, from: 0.955, till: 2.24 }],
  ult2: [{ arm: 'tachi', keys: [[0, 0], [1, 0]], till: 0.0129 }],
};

export class Iai extends Rack {
  /** Where the move he is in began. */
  origin: [number, number] = [0, 0];
  hold(f: Fighter, m: Motion) {
    if (f.state !== ST.ATTACK || f.moveFrame <= 1) this.origin = [f.x, f.y];
    this.held = f.weapon ? [] : m.at >= 0 ? heldIn(ROSTER[f.char].moveKeys[f.move], m.at, CUTS) : f.state === ST.BLOCK ? [{ arm: 'saya', at: 6, ang: -66 }] : [];
    this.since = !this.held.length ? 0 : this.held[0].arm === 'tachi' ? this.since + 1 : 99; // steel glints, a sheath doesn't
  }
  /** What is at his hip meanwhile (see Figure.blade): all of it, the sheath alone, or nothing. */
  get hip() { return !this.held.length ? 'sheathed' : this.held.some((h) => h.arm === 'saya') ? 'gone' : 'front'; }
  /** Nothing of his stays on anybody: that is Arsen's way. */
  protected stay() {}
}
