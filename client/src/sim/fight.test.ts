// What makes a fight more than who hits first: clashes, parries, ways out of a combo, and what the plain attacks are good for.
import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { BURST, DELAY, IN_ATTACK, IN_BLOCK, IN_DODGE, IN_DOWN, IN_GRAB, IN_JUMP, IN_LEFT, IN_MOVES, IN_RIGHT, PARRY_FRAMES, PHASE, SLIP_WINDOW, ST, WINDUP } from './constants';
import { ROSTER } from './characters';
import type { GameState, SimEvent } from './types';

const by = (id: string) => ROSTER.findIndex((c) => c.id === id);
function duel(char = 0, other = 0, gap = 30, rules: { ez?: boolean; breakouts?: number } = {}) {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, ...rules, seed: 1, players: [{ char, color: 0 }, { char: other, color: 1 }] });
  s.phase = PHASE.PLAY;
  const [a, v] = s.fighters;
  a.x = -100; v.x = a.x + gap; a.facing = 1; v.facing = -1;
  if (rules.breakouts === undefined) a.guts = v.guts = 1; // half of what there is
  return { s, a, v };
}
type Press = (t: number, s: GameState) => number;
function play(d: ReturnType<typeof duel>, one: Press, two: Press = () => 0, frames = 120) {
  const ev: SimEvent[] = [];
  for (let t = 0; t < frames; t++) step(d.s, [one(t, d.s), two(t, d.s)], ev);
  return { ...d, ev, kinds: ev.map((e) => e.kind), hits: ev.filter((e) => e.kind === 'hit') };
}
const at = (from: number, input: number, frames = 2): Press => (t) => (t >= from && t < from + frames ? input : 0);
const moveOf = (s: GameState, i: number) => (s.fighters[i].move < 0 ? '' : ROSTER[s.fighters[i].char].moveKeys[s.fighters[i].move]);

describe('clashes', () => {
  it('throw both back when two plain attacks meet, even one frame apart', () => {
    for (const late of [0, 1]) {
      const { a, v, kinds } = play(duel(), at(5, IN_ATTACK), at(5 + late, IN_ATTACK), 40);
      expect(kinds).toContain('clash');
      expect([a.percent, v.percent]).toEqual([0, 0]);
      expect(v.x - a.x).toBeGreaterThan(60);
    }
  });
  it('are won by a number', () => {
    const { v, kinds } = play(duel(by('kj'), 0, 60), at(5, IN_MOVES[3]), at(17, IN_ATTACK), 40);
    expect(kinds).toContain('clash');
    expect(v.percent).toBeGreaterThan(5);
  });
  it('cut a ball out of the air', () => {
    const d = duel(0, by('volt'), 260);
    const { a, ev } = play(d, (_t, s) => (s.projectiles[0] && s.projectiles[0].x < s.fighters[0].x + 62 && !s.fighters[0].prevInput ? IN_ATTACK : 0), at(3, IN_MOVES[2]));
    expect(ev.some((e) => e.kind === 'clash' && e.weapon === 0)).toBe(true);
    expect(a.percent).toBe(0);
  });
});

describe('blocking at the last moment', () => {
  const block = (early: number) => play(duel(), at(20, IN_ATTACK), at(24 - early, IN_BLOCK, 30), 34);
  it('parries: no posture lost, the attacker staggers, and it gives guts', () => {
    const { a, v, kinds } = block(1);
    expect(kinds).toContain('parry');
    expect([a.state, v.percent]).toEqual([ST.BREAK, 0]);
    expect(v.guts).toBeGreaterThan(1.2);
  });
  it('is an ordinary block when it comes sooner', () => {
    const { a, kinds } = block(PARRY_FRAMES + 3);
    expect(kinds).toContain('block');
    expect(a.state).not.toBe(ST.BREAK);
  });
  it('does not work by tapping it over and over', () => {
    const { kinds } = play(duel(), (t) => (t % 40 === 30 ? IN_ATTACK : 0), (t) => (t % 9 < 3 ? IN_BLOCK : 0), 400);
    expect(kinds.filter((k) => k === 'parry').length).toBeLessThan(6);
  });
  it('sends a ball back to whoever shot it', () => {
    const d = duel(0, by('volt'), 260);
    const { v } = play(d, (_t, s) => (s.projectiles[0] && s.projectiles[0].x < s.fighters[0].x + 55 ? IN_BLOCK : 0), at(3, IN_MOVES[2]), 160);
    expect(v.percent).toBeGreaterThan(5);
  });
});

/** The string into the finisher; `out` is what the victim presses, told how long it is until the blow lands. */
function finisher(out: (left: number, s: GameState) => number, guts = 0, hold = 3) {
  const d = duel();
  Object.assign(d.v, { guts, percent: 60 });
  let since = -1;
  return play(d, (_t, s) => {
    const a = s.fighters[0];
    if (since >= 0) return ++since < hold ? IN_MOVES[3] : 0;
    if (moveOf(s, 0) === 'a3' && a.moveHit) { since = 0; return IN_MOVES[3]; }
    return s.frame % 3 ? 0 : IN_ATTACK;
  }, (_t, s) => {
    const a = s.fighters[0];
    return out(moveOf(s, 0) === 'm4' && !a.moveHit ? a.moveHold + ROSTER[0].moves.m4.startup + 1 - a.moveFrame : -1, s);
  }, 170);
}

describe('a way out of a combo', () => {
  it('is dodging the finisher just before it lands', () => {
    expect(finisher(() => 0).hits.at(-1)!.move).toBe('m4');
    const { ev, hits, a, v } = finisher((left) => (left === SLIP_WINDOW - 2 ? IN_DODGE : 0));
    expect(ev.some((e) => e.kind === 'slip' && e.slot === 1)).toBe(true);
    expect(hits.some((h) => h.move === 'm4')).toBe(false);
    expect(v.percent).toBeLessThan(80);
    expect(a.doom).toBe(-1);
  });
  it('but there is only one try, and too early is too early', () => {
    const { ev, hits } = finisher((left) => (left === WINDUP - 4 || left === SLIP_WINDOW - 2 ? IN_DODGE : 0));
    expect(ev.some((e) => e.kind === 'slip')).toBe(false);
    expect(hits.at(-1)!.move).toBe('m4');
  });
  it('and holding 4 makes them guess', () => {
    const { ev } = finisher(() => 0, 0, 90);
    const start = ev.find((e) => e.kind === 'windup')!.frame, blow = ev.filter((e) => e.kind === 'hit').at(-1)!;
    expect([blow.move, blow.frame - start]).toEqual(['m4', WINDUP + DELAY]);
  });
  const early = (left: number, s: GameState) => (left < 0 && s.fighters[1].comboCount === 2 && !s.fighters[1].prevInput ? IN_DODGE : 0);
  it('costs guts before that, and throws back everyone close', () => {
    const { ev, a, v } = finisher(early, 1);
    expect(ev.some((e) => e.kind === 'burst' && e.slot === 1)).toBe(true);
    expect(a.percent).toBeGreaterThan(0);
    expect(v.guts).toBeLessThan(1);
    expect(finisher(early, 0.5).kinds).not.toContain('burst');
  });
  it('that somebody who saw it coming can block and answer', () => {
    const d = duel();
    Object.assign(d.v, { guts: 1 });
    const { a, v, ev } = play(d, (t, s) => {
      if (s.fighters[1].state === ST.BURST) return s.fighters[1].stateFrame < BURST.at + 6 ? IN_BLOCK : s.frame % 4 ? 0 : IN_ATTACK;
      return s.fighters[1].comboCount > 1 ? IN_BLOCK : t === 3 || t === 9 ? IN_ATTACK : 0;
    }, (_t, s) => (s.fighters[1].comboCount === 2 && s.fighters[1].hitstun === 5 ? IN_DODGE : 0), 90);
    expect(a.percent).toBe(0);
    expect(ev.some((e) => e.kind === 'hit' && e.slot === 0 && e.counter)).toBe(true);
    expect(v.percent).toBeGreaterThan(5);
  });
  it('is Grab, right after a grab out of nowhere, but not after a hit', () => {
    const raw = play(duel(0, 0, 60), at(5, IN_MOVES[1]), (_t, s) => (s.fighters[1].state === ST.GRABBED && !s.fighters[1].prevInput ? IN_GRAB : 0), 60);
    expect(raw.kinds).toContain('tech');
    expect(raw.v.percent).toBe(0);
    const linked = play(duel(), (t) => (t % 6 ? 0 : t < 12 ? IN_ATTACK : IN_MOVES[1]), (_t, s) => (s.fighters[1].state === ST.GRABBED && !s.fighters[1].prevInput ? IN_GRAB : 0), 90);
    expect(linked.kinds).toContain('grab');
    expect(linked.kinds).not.toContain('tech');
  });
});

describe('the numbers in a combo', () => {
  const mash = (char: number, guts: number) => {
    const d = duel(char);
    d.a.guts = guts;
    let i = 0;
    const keys = [0, 0, 0, 1, 2, 3].slice(0);
    const seen: string[] = [];
    const r = play(d, (_t, s) => {
      const f = s.fighters[0], now = moveOf(s, 0);
      if (now && now !== seen.at(-1) && s.fighters[1].comboCount > 0) seen.push(now);
      if (f.prevInput || f.queue.length || (i && !f.moveHit)) return 0;
      const k = keys[i++];
      return k === undefined ? 0 : k ? IN_MOVES[k - 1] : IN_ATTACK;
    }, undefined, 260);
    return { ...r, numbers: new Set(r.hits.map((h) => h.move!.slice(0, 2)).filter((k) => /m[123]/.test(k))).size };
  };
  it('are not all of them, unless you pay for it', () => {
    const free = mash(0, 0), paid = mash(0, 1);
    expect(free.numbers).toBe(ROSTER[0].flow);
    expect(paid.numbers).toBe(ROSTER[0].flow + 1);
    expect(paid.kinds).toContain('guts');
    expect(paid.a.guts).toBeLessThan(1);
  });
  it('lead somewhere else for everybody', () => {
    const maps = ROSTER.filter((c) => c.id !== 'sen').map((c) => JSON.stringify(c.links)); // Sen's are KJ's until he has moves of his own
    expect(new Set(maps).size).toBe(maps.length);
    for (const c of ROSTER) expect(Object.keys(c.links).sort().join('')).toBe('123DJSWX');
  });
});

describe('plain attacks', () => {
  it('S + attack goes under a punch', () => {
    for (const id of ['ace', 'zip', 'jun', 'shinji', 'comet']) {
      const { a, v } = play(duel(by(id), 0, 40), at(5, IN_DOWN | IN_ATTACK), at(8, IN_ATTACK), 30);
      expect([id, a.percent, v.percent > 0]).toEqual([id, 0, true]);
    }
  });
  it('out of a dash and in the air they are something else, and so is S in the air', () => {
    ROSTER.forEach((_c, i) => {
      const seen = (press: Press) => { const d = duel(i, 0, 400), out = new Set<string>(); for (let t = 0; t < 40; t++) { step(d.s, [press(t, d.s), 0], null); out.add(moveOf(d.s, 0)); } return out; };
      expect(seen((t) => (t === 2 || t === 5 ? IN_RIGHT : t === 9 ? IN_ATTACK : 0))).toContain('rush');
      expect(seen((t) => (t === 2 ? IN_JUMP : t === 14 ? IN_ATTACK : 0))).toContain('air');
      expect(seen((t) => (t === 2 ? IN_JUMP : t === 14 ? IN_ATTACK | IN_DOWN : 0))).toContain('dive');
    });
  });
  it('every one of them reaches somebody', () => {
    ROSTER.forEach((c, i) => {
      const land = (gap: number, up: number, press: Press) => { const d = duel(i, 0, gap); if (up) Object.assign(d.a, { y: -up, grounded: false, ground: -1, state: ST.AIR }); return new Set(play(d, press, undefined, 50).hits.map((h) => h.move)); };
      expect([c.id, land(40, 0, at(3, IN_DOWN | IN_ATTACK)).has('low')]).toEqual([c.id, true]);
      expect([c.id, [110, 200].some((gap) => land(gap, 0, (t) => (t === 2 || t === 5 ? IN_RIGHT : t === 8 ? IN_ATTACK : 0)).has('rush'))]).toEqual([c.id, true]);
      expect([c.id, land(26, 20, at(1, IN_ATTACK)).has('air')]).toEqual([c.id, true]);
      expect([c.id, land(c.id === 'zip' ? 90 : 14, 110, at(1, IN_DOWN | IN_ATTACK)).has('dive')]).toEqual([c.id, true]);
    });
  });
  it('every attack does the same facing left as facing right', () => {
    const land = (char: number, key: string, weapon: number, dir: number, gap: number) => {
      const d = duel(char, 0, gap);
      Object.assign(d.a, { x: 0, facing: dir, weapon, state: ST.ATTACK, move: ROSTER[char].moveKeys.indexOf(key), moveFrame: 0, stateFrame: 0, hitMask: 0 });
      Object.assign(d.v, { x: gap * dir, facing: -dir });
      for (let t = 0; t < 60; t++) { step(d.s, [0, 0], null); if (d.v.percent > 0) return `${t} ${d.v.percent.toFixed(2)}`; }
      return 'nothing';
    };
    ROSTER.forEach((c, i) => {
      for (const key of ['a1', 'up', 'low', 'rush', 'm1', 'm2', 'm3', 'm4']) for (const weapon of key[0] === 'm' ? [0] : [0, 1, 2]) for (const gap of [35, 60]) {
        expect([c.id, key, weapon, gap, land(i, key, weapon, -1, gap)]).toEqual([c.id, key, weapon, gap, land(i, key, weapon, 1, gap)]);
      }
    });
  });
  it('a dash attack does not run through somebody who stands close', () => {
    ROSTER.forEach((c, i) => {
      for (const gap of [60, 90, 120, 150]) {
        const { v } = play(duel(i, 0, gap), (t) => (t === 2 || t === 5 ? IN_RIGHT : t === 6 ? IN_ATTACK : 0), undefined, 50);
        expect([c.id, gap, v.percent > 0]).toEqual([c.id, gap, true]);
      }
    });
  });
  it('catch somebody in the middle of a move harder', () => {
    const hit = (press: Press) => play(duel(), at(12, IN_MOVES[0]), press, 40).hits.find((h) => h.slot === 0)!;
    const plain = hit(() => 0), caught = hit(at(4, IN_MOVES[3]));
    expect(caught.counter).toBe(true);
    expect(caught.dmg!).toBeGreaterThan(plain.dmg! * 1.2);
  });
});

it('guts come from hitting and from being hit, and never go past the top', () => {
  const d = duel();
  d.v.guts = d.s.breakouts - 0.05;
  const { a, v } = play(d, (t) => (t % 20 ? 0 : IN_ATTACK));
  expect(v.guts).toBe(d.s.breakouts);
  expect(a.guts).toBeGreaterThan(1.05);
});
it('holding a direction bends a launch', () => {
  const far = (held: number) => play(duel(), at(5, IN_MOVES[3]), () => held, 60).v.x;
  expect(far(IN_LEFT)).toBeLessThan(far(IN_RIGHT) - 30);
});

describe('the number of breakouts', () => {
  /** How often somebody who is hit forever gets out, when nothing is earned back. */
  const out = (breakouts: number, ez = false) => {
    const { s, a, v } = duel(0, 0, 30, { ez, breakouts });
    let n = 0;
    expect(v.guts).toBe(breakouts);
    for (let t = 0; t < 4000; t++) {
      if (v.state !== ST.HITSTUN && v.state !== ST.BURST) Object.assign(v, { x: a.x + 30, y: a.y, percent: 0, state: ST.IDLE, vx: 0, vy: 0, invuln: 0 });
      const ev: SimEvent[] = [], had = v.guts;
      step(s, [t % 6 ? 0 : IN_ATTACK, t % 9 ? 0 : IN_DODGE], ev);
      if (ev.some((e) => e.kind === 'burst')) n++;
      else v.guts = had;
    }
    return n;
  };
  it.each([0, 1, 2, 3, 5])('%i means that many ways out of a combo', (n) => { expect(out(n)).toBe(n); });
  it('counts in EZ Mode, too', () => { expect([out(0, true), out(3, true)]).toEqual([0, 3]); });
  it('every life starts with all of them', () => {
    const s = createGame({ stage: 1, stocks: 3, timer: false, weapons: false, breakouts: 4, seed: 1, players: [{ char: 0, color: 0 }, { char: 0, color: 1 }] });
    s.phase = PHASE.PLAY;
    Object.assign(s.fighters[1], { guts: 0, y: 5000, grounded: false, ground: -1, state: ST.AIR });
    for (let t = 0; t < 400 && s.fighters[1].stocks === 3; t++) step(s, [0, 0], null);
    for (let t = 0; t < 400 && s.fighters[1].guts === 0; t++) step(s, [0, 0], null);
    expect([s.fighters[1].stocks, s.fighters[1].guts]).toEqual([2, 4]);
  });
});

describe('EZ Mode', () => {
  const ez = { ez: true, breakouts: 0 };
  it('has no clashes, no parries, no counter hits and no wind-up before a finisher', () => {
    expect(play(duel(0, 0, 30, ez), at(5, IN_ATTACK), at(5, IN_ATTACK), 40).kinds).not.toContain('clash');
    expect(play(duel(0, 0, 30, ez), at(20, IN_ATTACK), at(23, IN_BLOCK, 30), 40).kinds).not.toContain('parry');
    expect(play(duel(0, by('brick'), 30, ez), at(8, IN_ATTACK), at(4, IN_MOVES[3])).hits[0].counter).toBeFalsy();
    const { kinds, v } = play(duel(0, 0, 30, ez), (t, s) => (t === 5 ? IN_ATTACK : s.fighters[0].moveHit && moveOf(s, 0) === 'a1' ? IN_MOVES[3] : 0));
    expect(kinds).not.toContain('windup');
    expect(v.percent).toBeGreaterThan(10);
  });
  it('keeps the low hit, the dash attack, the air attack and the dive', () => {
    const d = duel(0, 0, 30, ez), seen = new Set<string>();
    const press = [[IN_DOWN | IN_ATTACK, 1], [IN_JUMP, 60], [IN_JUMP, 61], [IN_JUMP, 62], [IN_DOWN | IN_ATTACK, 74], [IN_JUMP, 160], [IN_JUMP, 161], [IN_ATTACK, 172], [IN_RIGHT, 260], [IN_RIGHT, 263], [IN_RIGHT | IN_ATTACK, 268]];
    for (let t = 0; t < 330; t++) { step(d.s, [press.find(([, f]) => f === t)?.[0] ?? 0, 0], null); seen.add(moveOf(d.s, 0)); }
    for (const k of ['low', 'dive', 'air', 'rush']) expect(seen, k).toContain(k);
  });
});
