import { describe, expect, it } from 'vitest';
import { createGame, starOf, step } from './sim';
import { ROSTER } from './characters';
import { STAGES } from './stages';
import { IN_ATTACK, IN_BLOCK, IN_GRAB, IN_JUMP, IN_MOVES, ORB, PHASE, SKIP, ST } from './constants';
import type { SimEvent } from './types';

/** Whoever these catch is out, whatever their %. */
const FINAL = ['kj', 'jun', 'shinji', 'arsen', 'sen', 'vesper'];

function game(char = 0, weapons = false) {
  const s = createGame({ stage: 1, stocks: 3, timer: false, weapons, seed: 5, players: [{ char, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const [a, v] = s.fighters;
  a.x = -60; v.x = 60; a.facing = 1;
  return { s, a, v };
}
const orbAt = (x: number, y: number) => ({ id: 99, x, y, vx: 0, vy: 0, tx: x, ty: y, life: 600 });

describe('the orb', () => {
  it('appears, stays over the stage where fighters can reach it, and leaves if nobody wants it', () => {
    const { s } = game(0, true);
    const { crateMin, crateMax } = STAGES[1];
    const ev: SimEvent[] = [];
    let low = 0, frames = 0;
    for (let f = 0; f < ORB.first + ORB.life + 600; f++) {
      step(s, [0, 0], ev);
      if (!s.orb) continue;
      frames++;
      if (s.orb.y > -200) low++;
      expect(s.orb.x).toBeGreaterThan(crateMin - 200);
      expect(s.orb.x).toBeLessThan(crateMax + 200);
      expect(s.orb.y).toBeLessThan(20);
    }
    expect(ev.filter((e) => e.kind === 'orb').length).toBe(1);
    expect(low / frames).toBeGreaterThan(0.25);
    expect(s.orb).toBeNull();
    expect(game().s.orb).toBeNull();
  });

  it('is caught with Grab or by hitting it, not by touching it', () => {
    for (const [press, at] of [[IN_GRAB, 0], [IN_ATTACK, 40]] as const) {
      const { s, a, v } = game();
      v.x = 500;
      s.orb = orbAt(a.x + at, a.y - 40);
      for (let f = 0; f < 5; f++) step(s, [0, 0], null);
      expect(a.ult).toBe(false);
      for (let f = 0; f < 20; f++) step(s, [f ? 0 : press, 0], null);
      expect(a.ult).toBe(true);
      expect(s.orb).toBeNull();
    }
  });

  it('5 does nothing without it, and the charge is gone once used or once its owner is out', () => {
    const { s, a } = game();
    step(s, [IN_MOVES[4], 0], null);
    expect(a.state).not.toBe(ST.ATTACK);
    step(s, [0, 0], null);
    a.ult = true;
    step(s, [IN_MOVES[4], 0], null);
    expect(ROSTER[a.char].moveKeys[a.move]).toBe('ult');
    expect(a.ult).toBe(false);
    const b = game();
    b.a.ult = true;
    b.a.x = 5000;
    step(b.s, [0, 0], null);
    expect(b.a.ult).toBe(false);
  });
});

describe.each(ROSTER.map((c, i) => [c.moves.ult.name, c.id, i] as const))('%s', (_, id, char) => {
  const { cutscene } = ROSTER[char].moves.ult2;
  /** Uses it from the middle of the stage on somebody `gap` away. */
  const use = (gap: number, percent: number, held = 0) => {
    const { s, a, v } = game(char);
    Object.assign(a, { ult: true, x: -30, weapon: 1 }); // the weapon doesn't get in the way
    Object.assign(v, { x: -30 + gap, percent });
    const ev: SimEvent[] = [];
    let far = 0, dmg = 0;
    for (let t = 0; t < cutscene! + 260 && !ev.some((e) => e.kind === 'ko'); t++) {
      step(s, [t ? 0 : IN_MOVES[4], held], ev);
      dmg = Math.max(dmg, v.percent - percent);
      far = Math.max(far, a.percent);
    }
    return { a, v, ev, dmg, hurt: far };
  };

  it('catches somebody close, or as far away as the CPU thinks, through a block, and hits hard once', () => {
    for (const gap of [40, ROSTER[char].cpu.ult - 10]) {
      const { ev, dmg, hurt } = use(gap, 0, IN_BLOCK);
      for (const kind of ['ult', 'grab', 'scene', 'hit', 'blast']) expect(ev.filter((e) => e.kind === kind).length, `${kind} at ${gap}`).toBe(1);
      if (!FINAL.includes(id)) expect(dmg).toBe(45);
      expect(hurt).toBe(0);
    }
  });

  it('knocks out somebody at 100%, but only those of KJ, Jun, Shinji and Arsen do it at 0%', () => {
    expect(use(60, 100).ev.some((e) => e.kind === 'ko')).toBe(true);
    expect(use(60, 0).ev.some((e) => e.kind === 'ko')).toBe(FINAL.includes(id));
  });

  it('is gone if it catches nobody', () => {
    const { a, v, ev } = use(1200, 0);
    expect(ev.some((e) => e.kind === 'scene' || e.kind === 'grab')).toBe(false);
    expect([a.ult, v.percent]).toEqual([false, 0]);
  });
});

describe('skipping a cutscene', () => {
  /** The first frame of `char`'s cutscene that takes votes. Three more are there: who of the four is a CPU is up to `cpus`. */
  const film = (char: number, cpus: number[] = []) => {
    const s = createGame({ stage: 1, stocks: 3, timer: true, weapons: true, seed: 5, players: [char, 0, 1, 2].map((c, i) => ({ char: c, color: i, cpu: cpus.includes(i) })) });
    s.phase = PHASE.PLAY;
    const [a, v, c, d] = s.fighters;
    Object.assign(a, { x: -60, facing: 1, ult: true });
    v.x = 60; c.x = 420; d.x = -420;
    for (let t = 0; t < 200 && !starOf(s); t++) step(s, [t ? 0 : IN_MOVES[4], 0, 0, 0], null);
    while (a.moveFrame < ROSTER[char].moves.ult2.lead! + SKIP.from) step(s, [0, 0, 0, 0], null);
    return { s, a, v };
  };
  const J = IN_JUMP;

  it.each(ROSTER.map((c, i) => [c.id, i] as const).filter(([, i]) => ROSTER[i].moves.ult2.cutscene! > ROSTER[i].moves.ult2.lead!))('%s: the match goes on exactly as if everybody had watched it', (_, char) => {
    const { s, a } = film(char as number), watched = structuredClone(s), { cutscene } = ROSTER[char as number].moves.ult2, first = s.frame, ev: SimEvent[] = [];
    step(s, [J, J, J, J], ev);
    expect(a.moveFrame).toBe(cutscene! - SKIP.last + 1);
    while (watched.fighters[0].moveFrame < a.moveFrame) step(watched, [0, 0, 0, 0], null);
    const late = watched.frame - s.frame;
    expect(late).toBeGreaterThan(500);
    for (let t = 0; t < 200; t++) { step(s, [0, 0, 0, 0], ev); step(watched, [0, 0, 0, 0], null); }
    expect([s.frame - first, ev.filter((e) => e.kind === 'blast').length, ev.filter((e) => e.kind === 'jump').length]).toEqual([201, 1, 0]);
    const seen = (g: typeof s, by: number) => ({ ...g, frame: g.frame - by, nextOrb: g.nextOrb - by, nextCrate: g.nextCrate && g.nextCrate - by, fighters: g.fighters.map((f) => ({ ...f, lastHitFrame: f.lastHitFrame - by })) });
    expect(seen(s, 0)).toEqual(seen(watched, late));
  });

  it('takes a vote from every player, also from one who is out of the match, but from no CPU', () => {
    const { s, a } = film(0, [2]), from = a.moveFrame;
    s.fighters[3].state = ST.OUT;
    step(s, [J, 0, J, 0], null);
    step(s, [0, J, 0, 0], null);
    step(s, [J, J, 0, 0], null); // the same two again
    expect([s.votes, a.moveFrame]).toEqual([0b0011, from + 3]);
    step(s, [0, 0, 0, J], null);
    expect(a.moveFrame).toBeGreaterThan(from + 500);
  });

  it('counts no key that was held all along or pressed too early, and never happens with CPUs alone', () => {
    const { s, a } = film(0, [1, 2, 3]), from = a.moveFrame;
    a.prevInput = J;
    for (let t = 0; t < 20; t++) step(s, [J, 0, 0, 0], null);
    a.moveFrame = ROSTER[0].moves.ult2.lead! + 2;
    step(s, [0, 0, 0, 0], null);
    step(s, [J, 0, 0, 0], null);
    expect(s.votes).toBe(0);
    const all = film(0, [0, 1, 2, 3]);
    step(all.s, [J, J, J, J], null);
    expect([all.s.votes, all.a.moveFrame]).toEqual([0, from + 1]);
  });

  it('forgets the votes when the cutscene is over', () => {
    const { s, a } = film(0);
    step(s, [J, 0, 0, 0], null);
    expect(s.votes).toBe(1);
    a.moveFrame = ROSTER[0].moves.ult2.cutscene!;
    for (let t = 0; t < 3; t++) step(s, [0, 0, 0, 0], null);
    expect(s.votes).toBe(0);
  });
});

it('Evenfall has no cutscene: nobody can skip it, and it is over within three seconds', () => {
  const char = ROSTER.findIndex((c) => c.id === 'vesper'), { s, a, v } = game(char), ev: SimEvent[] = [];
  a.ult = true;
  let t = 0;
  for (; t < 400 && !ev.some((e) => e.kind === 'blast'); t++) { step(s, [t ? (t % 2 ? IN_JUMP : 0) : IN_MOVES[4], t % 2 ? IN_JUMP : 0], ev); expect(starOf(s)).toBeUndefined(); }
  expect([v.percent > 99, t < 220, a.x]).toEqual([true, true, -60]);
});

describe("KJ's 21 Series", () => {
  const kj = ROSTER.findIndex((c) => c.id === 'kj');
  const { cutscene } = ROSTER[kj].moves.ult2;
  const start = (stage: number, x: number, gap: number, y = 0, others = 0) => {
    const s = createGame({ stage, stocks: 3, timer: true, weapons: true, seed: 5, players: [{ char: kj, color: 0 }, ...Array(1 + others).fill({ char: 1, color: 1 })] });
    s.phase = PHASE.PLAY;
    const [a, v] = s.fighters;
    Object.assign(a, { x, y, facing: Math.sign(gap), ult: true });
    Object.assign(v, { x: x + gap, y });
    if (y) for (const f of [a, v]) Object.assign(f, { grounded: false, ground: -1, state: ST.AIR });
    return { s, a, v };
  };

  it('stops the whole match for the cutscene once it catches someone, through a block', () => {
    const { s, v } = start(1, -200, 300, 0, 2);
    const [, , c, d] = s.fighters;
    c.x = 400;
    d.state = ST.DEAD; d.timer = 200;
    s.projectiles.push({ id: 7, owner: 2, kind: 0, x: 300, y: -200, vx: 3, vy: 0, r: 5, dmg: 1, base: 1, growth: 0, angle: 0, life: 90, move: 0 });
    const ev: SimEvent[] = [];
    let t = 0;
    while (!ev.some((e) => e.kind === 'scene') && t < 120) step(s, [t++ ? 0 : IN_MOVES[4], IN_BLOCK, 0, 0], ev);
    expect(v.state).toBe(ST.GRABBED);
    const still = () => [s.timeLeft, s.projectiles[0].x, s.nextOrb - s.frame, c.x, c.y, d.timer, v.percent];
    const before = still();
    for (let f = 0; f < cutscene! - 2; f++) step(s, [0, IN_BLOCK, IN_ATTACK, 0], ev);
    expect(still()).toEqual(before);
    expect(ev.filter((e) => e.kind === 'hit' || e.kind === 'ko').length).toBe(0);
    for (let f = 0; f < 120; f++) step(s, [0, 0, 0, 0], ev);
    expect(ev.filter((e) => e.kind === 'ko').map((e) => e.slot)).toEqual([1]);
    expect(ev.filter((e) => e.kind === 'blast').length).toBe(1);
    expect([s.fighters[0].kos, v.stocks, c.stocks, d.stocks]).toEqual([1, 2, 3, 3]);
    expect(s.timeLeft).toBeLessThan(before[0]);
  });

  it('knocks out a heavyweight at 0% from anywhere on any stage, either way', () => {
    STAGES.forEach((st, stage) => {
      const main = st.platforms[0];
      for (const x of [main.x + 40, main.x + main.w / 2, main.x + main.w - 40, main.x - 90, main.x + main.w + 90]) for (const side of [-1, 1]) for (const y of [0, -200, 60]) {
        if (y >= 0 && (y > 0) === (x > main.x && x < main.x + main.w)) continue; // inside the ground, or standing on nothing
        const { s, a, v } = start(stage, x, side * 40, y);
        const ev: SimEvent[] = [];
        // Straight to the punch: what comes before it is the same everywhere.
        for (let t = 0; t < 110 && v.state !== ST.GRABBED; t++) step(s, [t ? 0 : IN_MOVES[4], 0], ev);
        if (v.state !== ST.GRABBED) continue; // the ground was in the way
        a.moveFrame = cutscene! - 30;
        for (let t = 0; t < 130; t++) step(s, [0, 0], ev);
        expect(ev.filter((e) => e.kind === 'ko' && e.slot === 1).length, `${st.id} ${x} ${side} ${y}`).toBe(1);
      }
    });
  });
});
