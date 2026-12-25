import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { PHASE, ST, IN_LEFT, IN_RIGHT, IN_DOWN, IN_JUMP, IN_MOVES, IN_UP, IN_ATTACK, IN_BLOCK, IN_GRAB, LATE, POSTURE } from './constants';
import { ROSTER } from './characters';
import { STAGES } from './stages';
import type { SimEvent } from './types';

/** Slot 0 next to slot 1; presses its input once, slot 1 holds `other`. Returns the events. */
function play(char: number, press: number, other: number, frames = 60, weapon = 0, gap = 30) {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const [a, v] = s.fighters;
  a.x = -100; v.x = a.x + gap; a.facing = 1; v.facing = -1; a.weapon = weapon;
  const ev: SimEvent[] = [];
  let top = 0, selfTop = 0;
  const states = new Set<number>();
  for (let t = 0; t < frames; t++) {
    step(s, [t >= 5 && t < 8 ? press : 0, other], ev);
    states.add(v.state);
    top = Math.min(top, v.y);
    selfTop = Math.min(selfTop, a.y);
  }
  return { s, a, v, ev, states, top, selfTop, kinds: ev.map((e) => e.kind) };
}

function duel(char: number, gap: number) {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const [a, v] = s.fighters;
  a.x = -100; v.x = a.x + gap; a.facing = 1; v.facing = -1;
  return { s, a, v };
}

describe('basic attack and uptilt', () => {
  ROSTER.forEach((ch, i) => {
    it(`${ch.name}: W + attack takes both into the air; W alone does nothing`, () => {
      const r = play(i, IN_UP | IN_ATTACK, 0);
      expect(r.top).toBeLessThan(-60);
      expect(r.selfTop).toBeLessThan(-60);
      expect(play(i, IN_UP, 0).selfTop).toBe(0);
    });
  });
});

describe('blocking', () => {
  it('stops hits but wears down posture, which comes back', () => {
    const r = play(0, IN_ATTACK, IN_BLOCK, 20);
    expect(r.kinds).toContain('block');
    expect(r.v.percent).toBe(0);
    expect(r.v.posture).toBeLessThan(POSTURE - 2.5);
    for (let t = 0; t < 400; t++) step(r.s, [0, 0], null);
    expect(r.v.posture).toBe(POSTURE);
  });

  it('breaks from one finisher, or from holding it too long', () => {
    expect(play(0, IN_MOVES[3], IN_BLOCK).states).toContain(ST.BREAK);
    expect(play(0, 0, IN_BLOCK, 240).states).toContain(ST.BREAK);
    expect(play(0, 0, IN_BLOCK, 120).states).not.toContain(ST.BREAK);
  });
});

describe('grabs', () => {
  ROSTER.forEach((ch, i) => {
    const grab = [1, 2, 3, 4].find((n) => ch.moves[`m${n}`].grab)!;
    it(`${ch.name} has a grab among 1-4 that goes through a block and lets go again`, () => {
      const r = play(i, IN_MOVES[grab - 1], IN_BLOCK, 120);
      expect(r.kinds).toContain('grab');
      expect(r.v.percent).toBeGreaterThan(5);
      expect(r.v.state).not.toBe(ST.GRABBED);
    });
  });

  it('a hit on the thrower frees the victim', () => {
    const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [0, 0, 0].map((char, color) => ({ char, color })) });
    s.phase = PHASE.PLAY;
    const [a, v, c] = s.fighters;
    a.x = 0; v.x = 30; c.x = -30; a.facing = c.facing = 1;
    let freed = false;
    for (let t = 0; t < 40; t++) {
      const held = v.state === ST.GRABBED;
      step(s, [t < 3 ? IN_MOVES[1] : 0, 0, held ? IN_ATTACK : 0], null);
      if (held && a.state === ST.HITSTUN) { step(s, [0, 0, 0], null); freed = v.state !== ST.GRABBED; break; }
    }
    expect(freed).toBe(true);
    expect(v.percent).toBe(0);
  });
});

describe('teleports', () => {
  const zip = ROSTER.findIndex((c) => c.id === 'zip');
  const volt = ROSTER.findIndex((c) => c.id === 'volt');

  it('Flash Step ends behind whoever is in range, and just ahead when nobody is', () => {
    const near = play(zip, IN_MOVES[1], 0, 13, 0, 80); // up to the moment it can hit
    expect(near.kinds).toContain('blink');
    expect(near.a.x).toBeGreaterThan(near.v.x);
    expect(near.a.facing).toBe(-1);
    const alone = play(zip, IN_MOVES[1], 0, 13, 0, 300);
    expect(alone.a.x).toBeGreaterThan(-40);
    expect(alone.a.x).toBeLessThan(alone.v.x);
  });

  it('Flash Step does not carry anyone off the edge or into the ground', () => {
    const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char: zip, color: 0 }, { char: 0, color: 1 }] });
    s.phase = PHASE.PLAY;
    const [a, v] = s.fighters;
    const p = STAGES[1].platforms[a.ground];
    a.x = p.x + 30; a.facing = -1; v.x = p.x + p.w - 20;
    for (let t = 0; t < 40; t++) step(s, [t < 3 ? IN_MOVES[1] : 0, 0], null);
    expect([a.grounded, a.x >= p.x]).toEqual([true, true]);
  });

  it('Shadow Dance hits from both sides', () => {
    const r = play(zip, IN_MOVES[2], 0, 120);
    const sides = r.ev.filter((e) => e.kind === 'hit').map((e) => Math.sign(e.dx!));
    expect(sides.length).toBe(5);
    expect(new Set(sides).size).toBe(2);
  });

  it('Mirage answers a shot from across the stage by appearing behind the shooter', () => {
    const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char: 0, color: 0 }, { char: volt, color: 1 }] });
    s.phase = PHASE.PLAY;
    const [a, v] = s.fighters;
    a.x = -150; v.x = 100; a.facing = 1; v.facing = -1;
    const ev: SimEvent[] = [];
    for (let t = 0; t < 90 && !ev.some((e) => e.kind === 'blink'); t++) {
      const incoming = s.projectiles.some((q) => q.x - a.x < 60);
      step(s, [incoming ? IN_MOVES[2] : 0, t < 3 ? IN_MOVES[2] : 0], ev);
    }
    expect(ev.map((e) => e.kind)).toContain('counter');
    expect(a.x).toBeGreaterThan(v.x);
  });
});

it.each(ROSTER.map((c, i) => [c.name, i]))("%s's grab from beside a cliff never drags anyone into the ground", (_, char) => {
  const grab = IN_MOVES[ROSTER[char as number].moves.m2.grab ? 1 : 2];
  const p = STAGES[1].platforms[0];
  let grabs = 0;
  for (let out = 12; out <= 60; out += 6) for (let below = -20; below <= 60; below += 10) {
    const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char: char as number, color: 0 }, { char: 0, color: 1 }] });
    s.phase = PHASE.PLAY;
    const [a, v] = s.fighters;
    v.x = p.x + p.w - 8;
    a.x = p.x + p.w + out; a.y = p.y + below; a.facing = -1; a.grounded = false; a.ground = -1; a.state = ST.AIR;
    for (let t = 0; t < 70; t++) {
      step(s, [t < 3 ? grab : 0, 0], null);
      if (v.state !== ST.GRABBED) continue;
      grabs++;
      expect(v.y <= p.y || v.x >= p.x + p.w, `${v.x},${v.y}`).toBe(true);
    }
  }
  expect(grabs).toBeGreaterThan(0);
});

describe('dash', () => {
  /** Feeds slot 0 a script of [input, frames] and returns the state and events. */
  function run(char: number, script: [number, number][], air = false) {
    const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char, color: 0 }, { char: 0, color: 1 }] });
    s.phase = PHASE.PLAY;
    const [a, v] = s.fighters;
    a.x = -200; v.x = 400;
    if (air) Object.assign(a, { y: -400, grounded: false, ground: -1, state: ST.AIR });
    const ev: SimEvent[] = [];
    for (const [input, n] of script) for (let t = 0; t < n; t++) step(s, [input, 0], ev);
    return { a, s, dashes: ev.filter((e) => e.kind === 'dash') };
  }
  const tap: [number, number][] = [[IN_RIGHT, 3], [0, 3]];

  ROSTER.forEach((ch, i) => {
    it(`${ch.name}: two quick taps cover more ground than running`, () => {
      const r = run(i, [...tap, [IN_RIGHT, 12]]);
      expect(r.dashes.length).toBe(1);
      expect(r.a.x).toBeGreaterThan(run(i, [[IN_RIGHT, 18]]).a.x + 30);
    });
  });

  it('needs the same direction twice, quickly, with nothing in between', () => {
    expect(run(0, [...tap, [IN_LEFT, 12]]).dashes.length).toBe(0);
    expect(run(0, [[IN_RIGHT, 3], [0, 20], [IN_RIGHT, 12]]).dashes.length).toBe(0);
    expect(run(0, [[IN_RIGHT, 3], [IN_ATTACK, 2], [IN_RIGHT, 40]]).dashes.length).toBe(0);
  });

  it('works once in the air, without falling, until landing', () => {
    const r = run(0, [...tap, [IN_RIGHT, 1]], true);
    const y = r.a.y;
    for (let t = 0; t < 5; t++) step(r.s, [IN_RIGHT, 0], null);
    expect(r.a.y).toBe(y);
    expect(run(0, [...tap, [IN_RIGHT, 40], [0, 2], ...tap, [IN_RIGHT, 3]], true).dashes.length).toBe(1);
  });

  it('turns into a jump or an attack at once, at running speed at most', () => {
    for (const [input, state] of [[IN_JUMP, ST.JUMPSQUAT], [IN_MOVES[2], ST.ATTACK], [IN_BLOCK, ST.BLOCK]]) {
      const { a } = run(0, [...tap, [IN_RIGHT, 3], [input, 2]]);
      expect(a.state).toBe(state);
      expect(Math.abs(a.vx)).toBeLessThanOrEqual(ROSTER[0].stats.runSpeed);
    }
  });
});

it("Brick's pillar hits someone standing right in front of him", () => {
  expect(play(1, IN_MOVES[0], 0, 60, 0, 40).kinds).toContain('hit');
});

describe('Comet and Twine', () => {
  const comet = ROSTER.findIndex((c) => c.id === 'comet');
  const twine = ROSTER.findIndex((c) => c.id === 'twine');

  it('Supernova held longer is stronger and reaches farther, and full it breaks a block', () => {
    const nova = (held: number, gap: number, other = 0) => {
      const { s, v } = duel(comet, gap);
      let broke = false;
      for (let t = 0; t < 120; t++) { step(s, [t < held ? IN_MOVES[3] : 0, t > 40 ? other : 0], null); broke ||= v.state === ST.BREAK; }
      return { dmg: v.percent, broke };
    };
    expect(nova(70, 60).dmg).toBeGreaterThan(nova(3, 60).dmg * 1.3);
    expect([nova(3, 135).dmg, nova(70, 135).dmg > 0]).toEqual([0, true]);
    expect(nova(80, 60, IN_BLOCK).broke).toBe(true);
  });

  it('Comet stamps on them again and again after the hammer', () => {
    const { s, a, v } = duel(comet, 40);
    const hits: string[] = [];
    for (let t = 0; t < 90; t++) {
      const ev: SimEvent[] = [];
      const hammered = ROSTER[comet].moveKeys[a.move] === 'm2t' && a.moveFrame >= 24;
      step(s, [t < 3 ? IN_MOVES[1] : (hammered || hits.includes('dive')) && t % 2 ? IN_DOWN | IN_ATTACK : 0, 0], ev);
      hits.push(...ev.filter((e) => e.kind === 'hit').map((e) => e.move!));
    }
    expect(hits.slice(0, 5)).toEqual(['m2t', 'm2t', 'dive', 'dive', 'dive']);
    expect(v.comboCount).toBe(hits.length); // one combo from start to finish
  });

  it('Puppet Show only reaches across the stage for someone on the thread', () => {
    const grabbed = (strung: boolean) => {
      const { s, a, v } = duel(twine, 330);
      if (strung) Object.assign(v, { lastHitBy: 0, lastHitFrame: s.frame });
      const ev: SimEvent[] = [];
      for (let t = 0; t < 80; t++) step(s, [t < 3 ? IN_MOVES[1] : 0, 0], ev);
      return ev.some((e) => e.kind === 'grab') && Math.abs(v.x - a.x) < 200;
    };
    expect([grabbed(false), grabbed(true)]).toEqual([false, true]);
  });

  it('a Tripwire hangs in the air until somebody walks into it, two at most', () => {
    const { s, a, v } = duel(twine, 420);
    for (let t = 0; t < 120; t++) step(s, [t < 3 ? IN_MOVES[2] : 0, 0], null);
    const [web] = s.projectiles;
    expect(Math.abs(web.vx)).toBeLessThan(0.1);
    v.x = web.x + 90;
    for (let t = 0; t < 40 && !v.percent; t++) step(s, [0, IN_LEFT], null);
    expect([v.percent > 0, s.projectiles.length, v.lastHitBy]).toEqual([true, 0, a.slot]);
    v.x = 500;
    let most = 0;
    for (let t = 0; t < 700; t++) { a.x = -300; step(s, [t % 4 ? IN_MOVES[2] : 0, 0], null); most = Math.max(most, s.projectiles.length); }
    expect(most).toBeLessThanOrEqual(2);
  });
});

describe("Jun's clones", () => {
  const jun = ROSTER.findIndex((c) => c.id === 'jun');
  it('come from every side, reach somebody running away or in the air, and are gone right after', () => {
    for (const [gap, y, run] of [[60, 0, 0], [190, 0, IN_RIGHT], [90, -150, 0]]) {
      const { s, a, v } = duel(jun, gap);
      if (y) Object.assign(v, { y, vy: -6, grounded: false, ground: -1, state: ST.AIR });
      const ev: SimEvent[] = [], from = new Set<number>();
      for (let t = 0; t < 50; t++) { step(s, [t < 3 ? IN_MOVES[2] : 0, run], ev); for (const p of s.projectiles) from.add(Math.sign(Math.round(p.vx))); }
      expect(from.size, `${gap}, ${y}`).toBe(3); // from the left, from the right and straight down
      expect(ev.filter((e) => e.kind === 'hit').length).toBeGreaterThanOrEqual(4);
      expect(ev.filter((e) => e.kind === 'puff').length).toBe(5);
      expect([s.projectiles.length, v.lastHitBy]).toEqual([0, a.slot]);
    }
  });

  it('meet a little way ahead of him when nobody is near', () => {
    const { s, a } = duel(jun, 600);
    for (let t = 0; t < 20; t++) step(s, [t < 3 ? IN_MOVES[2] : 0, 0], null);
    const at = s.projectiles.map((p) => p.x);
    expect(at.length).toBeGreaterThan(0);
    for (const x of at) expect(Math.abs(x - a.x - 120)).toBeLessThan(130);
  });
});

describe("Shinji's steps", () => {
  const SHINJI = ROSTER.findIndex((c) => c.id === 'shinji');
  /** The sides of `v` he was on, one after the other, for as long as the move lasts. */
  const sides = (press: number, gap = 60) => {
    const { s, a, v } = duel(SHINJI, gap), ev: SimEvent[] = [], seen: number[] = [];
    let last = 0; // their % when he is done walking through them
    for (let t = 0; t < 70; t++) {
      step(s, [t < 2 ? press : 0, 0], ev);
      const side = Math.sign(a.x - v.x);
      if (a.state === ST.ATTACK && side && side !== seen[seen.length - 1]) { seen.push(side); last = v.percent; }
    }
    return { seen, last, late: ev.filter((e) => e.kind === 'hit' && e.weapon === LATE).length };
  };
  it('Skybreak zigzags up through whoever is there', () => {
    const { s, a } = duel(SHINJI, 30), jumps: number[] = [];
    let was = a.x;
    for (let t = 0; t < 40; t++) { step(s, [t < 2 ? IN_MOVES[0] : 0, 0], []); if (Math.abs(a.x - was) > 30) jumps.push(Math.sign(a.x - was)); was = a.x; }
    expect(a.y).toBeLessThan(-180);
    expect(jumps).toEqual([1, -1, 1, -1]);
  });
  it('Before You Fall comes from another side each time', () => expect(sides(IN_MOVES[1]).seen.length).toBeGreaterThanOrEqual(4));
  it('Nothing Happened goes through them five times, and only then does it hurt', () => {
    const r = sides(IN_MOVES[2]);
    expect(r.seen).toEqual([-1, 1, -1, 1, -1, 1]);
    expect(r.last).toBeLessThan(4);
    expect(r.late).toBe(3);
  });
  it('Nothing Happened does not carry him off the stage', () => {
    const { s, a, v } = duel(SHINJI, 60), edge = Math.max(...STAGES[1].platforms.map((p) => p.x + p.w));
    a.x = edge - 50; v.x = edge - 10;
    for (let t = 0; t < 90; t++) step(s, [t < 2 ? IN_MOVES[2] : 0, 0], []);
    expect(a.state === ST.DEAD || a.y > 200).toBe(false);
  });
});

describe('Sen holds his breath', () => {
  const SEN = ROSTER.findIndex((c) => c.id === 'sen'), full = ROSTER[SEN].breath!;
  const after = (wait: number, press = IN_ATTACK, ez = false) => {
    const { s, a, v } = duel(SEN, 34), ev: SimEvent[] = [];
    s.ez = ez;
    for (let t = 0; t < wait + 14; t++) step(s, [t >= wait && t < wait + 2 ? press : 0, 0], ev);
    return { s, a, v, ev };
  };
  it('while he stands still, and the next hit lands as if they had walked into it', () => {
    const calm = after(full + 2), rash = after(4);
    expect(calm.v.percent).toBeCloseTo(rash.v.percent * 1.25);
    expect(calm.v.comboMult).toBeGreaterThan(rash.v.comboMult);
    expect(calm.a.breath).toBeLessThan(full);
    expect(calm.ev.filter((e) => e.kind === 'breath').map((e) => e.victim)).toEqual([undefined, 1]);
    expect(after(full + 2, IN_ATTACK, true).v.percent).toBeGreaterThan(after(4, IN_ATTACK, true).v.percent);
  });
  it('keeps it when he walks, loses it when he is hit, and nobody else has any', () => {
    const { s, a, v } = duel(SEN, 200);
    for (let t = 0; t < full + 2; t++) step(s, [0, 0], null);
    expect([a.breath, v.breath]).toEqual([full, 0]);
    for (let t = 0; t < 20; t++) step(s, [IN_LEFT, 0], null);
    expect(a.breath).toBe(full);
    v.x = a.x + 30;
    for (let t = 0; t < 12; t++) step(s, [0, t < 2 ? IN_ATTACK : 0], null);
    expect([a.percent > 0, a.breath < full]).toEqual([true, true]);
  });
  it('steps out of the way of a blow before he cuts', () => {
    const { s, a, v } = duel(SEN, 34);
    for (let t = 0; t < 40; t++) step(s, [t === 0 ? IN_MOVES[1] : 0, t === 0 ? IN_ATTACK : 0], null);
    expect([a.percent, v.percent > 5]).toEqual([0, true]);
  });
});

describe('Vesper breaks their stance', () => {
  const VESPER = ROSTER.findIndex((c) => c.id === 'vesper'), max = ROSTER[VESPER].stance!.max;
  /** He keeps pressing Attack for `t` frames, and they hold `held`. */
  const press = (t: number, held = 0, char = VESPER, ez = false) => {
    const { s, a, v } = duel(char, 34), ev: SimEvent[] = [];
    s.ez = ez;
    const go = (n: number, mine = (i: number) => (i % 8 === 0 ? IN_ATTACK : 0)) => { for (let i = 0; i < n; i++) step(s, [mine(i), held], ev); };
    go(20, () => 0); // a guard that has just gone up parries
    go(t);
    return { s, a, v, ev, go, has: (kind: string) => ev.filter((e) => e.kind === kind).length };
  };
  it('with hits close together, and one more press is Last Bell', () => {
    const { v, a, ev, go, has } = press(0);
    v.stance = max - 1;
    v.stanceBy = 0;
    go(12);
    expect([has('open'), v.state]).toEqual([1, ST.BREAK]);
    const before = v.percent;
    go(90);
    expect(ev.filter((e) => e.kind === 'hit' && e.move === 'm4t').length).toBe(1);
    expect(v.percent - before).toBeGreaterThan(14); // nothing takes the edge off it
    expect([v.stance, v.stanceRest > 0, a.percent]).toEqual([0, true, 0]);
  });
  it('and nobody shakes Last Bell off', () => {
    const { s, a, v } = duel(VESPER, 34);
    Object.assign(v, { stance: max, stanceBy: 0, state: ST.BREAK, timer: 40 });
    for (let t = 0; t < 90; t++) step(s, [t === 1 ? IN_MOVES[1] : 0, t % 2 ? IN_GRAB : 0], null);
    expect([v.percent > 14, a.percent]).toEqual([true, 0]);
  });
  it('through a block faster than without one, and a whole string of attacks is not enough', () => {
    const open = press(70), blocked = press(26, IN_BLOCK);
    expect([open.v.stance > 8, open.has('open')]).toEqual([true, 0]);
    expect(blocked.v.stance / blocked.has('block')).toBeGreaterThan(3);
  });
  it('but it comes back when he lets go of them, and they get up by themselves', () => {
    const { v, go } = press(30), worn = v.stance;
    go(300, () => 0);
    expect([worn > 0, v.stance]).toEqual([true, 0]);
    Object.assign(v, { stance: max, stanceBy: 0, state: ST.BREAK, timer: 20 });
    go(30, () => 0);
    expect([v.state, v.stance, v.stanceRest > 0]).toEqual([ST.IDLE, 0, true]);
  });
  it('catches a blow with Stand Fast, which takes a good part of it', () => {
    const { s, a, v } = duel(VESPER, 34);
    for (let t = 0; t < 40; t++) step(s, [t === 0 ? IN_MOVES[1] : 0, t === 0 ? IN_ATTACK : 0], null);
    expect([a.percent, v.stance > max / 2]).toEqual([0, true]);
  });
  it('in EZ Mode too, and nobody else can', () => {
    expect(press(30, 0, VESPER, true).v.stance).toBeGreaterThan(0);
    ROSTER.forEach((c, i) => { if (i !== VESPER) expect(press(60, 0, i).v.stance).toBe(0); });
  });
});

describe('weapon abilities', () => {
  it('5 does nothing without a weapon', () => expect(play(0, IN_MOVES[4], 0).kinds).not.toContain('attack'));

  it('sword: impales through a block, then pushes away', () => {
    const r = play(0, IN_MOVES[4], IN_BLOCK, 120, 1, 90);
    expect(r.kinds.filter((k) => k === 'grab').length).toBe(1);
    expect(r.kinds.filter((k) => k === 'hit').length).toBe(3);
    expect(r.v.x - r.a.x).toBeGreaterThan(80);
  });

  it('hammer: breaks a block outright', () => expect(play(0, IN_MOVES[4], IN_BLOCK, 60, 2).states).toContain(ST.BREAK));
});

it('dropping someone who was caught in a combo ends the combo', () => {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char: 0, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const v = s.fighters[1];
  v.state = ST.GRABBED; // and nobody is holding on
  v.comboCount = 3;
  step(s, [0, 0], []);
  expect([v.state, v.comboCount]).toEqual([ST.AIR, 0]);
});
