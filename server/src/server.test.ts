import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { WebSocket } from 'ws';
import type { ServerMsg } from '@stick/shared';
import { createServer } from './server';
import { parseMessage, cleanName } from './validate';

let server: ReturnType<typeof createServer>;
let url = '';

beforeAll(async () => {
  server = createServer({ port: 0, graceMs: 1000, log: () => {} });
  const port = await server.listen();
  url = `ws://127.0.0.1:${port}`;
});
afterAll(() => server.close());

/** A test client that records everything the server sends. */
async function client() {
  const ws = new WebSocket(url);
  const msgs: ServerMsg[] = [];
  const waiters: (() => void)[] = [];
  ws.on('message', (d) => {
    msgs.push(JSON.parse(d.toString()));
    waiters.splice(0).forEach((w) => w());
  });
  await new Promise((r) => ws.once('open', r));
  const c = {
    ws,
    msgs,
    send: (m: unknown) => ws.send(typeof m === 'string' ? m : JSON.stringify(m)),
    /** Waits for (and consumes everything up to) the first message matching pred. */
    next: async <T extends ServerMsg['t']>(t: T, pred: (m: Extract<ServerMsg, { t: T }>) => boolean = () => true, ms = 2000): Promise<Extract<ServerMsg, { t: T }>> => {
      const end = Date.now() + ms;
      for (;;) {
        const i = msgs.findIndex((m) => m.t === t && pred(m as Extract<ServerMsg, { t: T }>));
        if (i >= 0) return msgs.splice(0, i + 1)[i] as Extract<ServerMsg, { t: T }>;
        if (Date.now() > end) throw new Error(`timed out waiting for ${t}; have ${JSON.stringify(msgs)}`);
        await new Promise<void>((r) => { waiters.push(r); setTimeout(r, 50); });
      }
    },
    quiet: async (ms = 150) => { await new Promise((r) => setTimeout(r, ms)); return msgs.splice(0); },
  };
  return c;
}

async function room() {
  const a = await client();
  a.send({ t: 'create', name: 'Alice' });
  const ja = await a.next('joined');
  const b = await client();
  b.send({ t: 'join', code: ja.code.toLowerCase(), name: '  Bob<script>  ' });
  const jb = await b.next('joined');
  await a.next('lobby', (m) => m.players.length === 2);
  await b.next('lobby', (m) => m.players.length === 2);
  return { a, b, code: ja.code, tokenA: ja.token, tokenB: jb.token };
}

describe('validation', () => {
  it('rejects malformed messages and rebuilds valid ones from known fields', () => {
    expect(parseMessage('not json')).toBeNull();
    expect(parseMessage('{"t":"in","f":0,"b":[262144],"fr":0,"d":[]}')).toBeNull();
    expect(parseMessage('{"t":"in","f":0,"b":[],"fr":0,"d":[]}')).toBeNull();
    expect(parseMessage(JSON.stringify({ t: 'in', f: 0, b: new Array(17).fill(1), fr: 0, d: [] }))).toBeNull();
    expect(parseMessage('{"t":"char","char":"nobody"}')).toBeNull();
    expect(parseMessage('{"t":"settings","settings":{"stage":"plateau","stocks":9,"timer":false,"weapons":true,"ez":false,"breakouts":2}}')).toBeNull();
    const settings = { stage: 'plateau', stocks: 3, timer: false, weapons: true, ez: true, breakouts: 5 };
    expect(parseMessage(JSON.stringify({ t: 'settings', settings: { ...settings, evil: 1 } }))).toEqual({ t: 'settings', settings });
    for (const bad of [{ ez: 1 }, { breakouts: 6 }, { breakouts: -1 }, { breakouts: 1.5 }]) expect(parseMessage(JSON.stringify({ t: 'settings', settings: { ...settings, ...bad } }))).toBeNull();
    expect(parseMessage('{"t":"join","code":"AAAAI","name":"x"}')).toBeNull(); // I is not in the alphabet
    expect(parseMessage('{"t":"in","f":3,"b":[1],"fr":2,"d":[0],"evil":1}')).toEqual({ t: 'in', f: 3, b: [1], fr: 2, d: [0] });
    expect(cleanName('<b>hi</b> there and a very long tail')).toBe('bhib there and a');
    expect(cleanName('')).toBe('Player');
  });
});

describe('server', () => {
  it('answers /health with 200', async () => {
    const res = await fetch(url.replace('ws', 'http') + '/health');
    expect(res.status).toBe(200);
  });

  it('creates rooms, joins by code, keeps colors unique and sanitizes names', async () => {
    const { a, b } = await room();
    b.send({ t: 'color', color: 0 }); // Alice has color 0
    b.send({ t: 'char', char: 'random' });
    const l = await a.next('lobby', (m) => m.players[1].char === 'random');
    expect(l.players.map((p) => p.color)).toEqual([0, 1]);
    expect(l.players[1].name).toBe('Bobscript');
    a.ws.close(); b.ws.close();
  });

  it('ignores game messages from clients that are not in a room', async () => {
    const c = await client();
    c.send({ t: 'in', f: 0, b: [1], fr: 0, d: [] });
    c.send({ t: 'start' });
    expect(await c.quiet()).toEqual([]);
    c.send({ t: 'join', code: 'ZZZZZ', name: 'x' });
    expect((await c.next('err')).msg).toMatch(/No room/);
    c.ws.close();
  });

  it('closes connections that send oversized messages', async () => {
    const c = await client();
    const closed = new Promise<number>((r) => c.ws.once('close', (code) => r(code)));
    c.send(JSON.stringify({ t: 'create', name: 'x'.repeat(2000) }));
    expect(await closed).toBe(1009);
  });

  it('starts only when everyone is ready, then relays inputs to the others', async () => {
    const { a, b } = await room();
    b.send({ t: 'start' }); // not the host
    a.send({ t: 'start' });
    expect((await a.next('err')).msg).toMatch(/ready/);
    b.send({ t: 'char', char: 'random' });
    a.send({ t: 'ready', ready: true });
    b.send({ t: 'ready', ready: true });
    await a.next('lobby', (m) => m.players.every((p) => p.ready));
    a.send({ t: 'start' });
    const sa = await a.next('start');
    const sb = await b.next('start');
    expect(sa).toEqual(sb);
    expect(['ace', 'brick', 'zip', 'volt', 'comet', 'twine', 'kj', 'jun', 'shinji', 'arsen']).toContain(sa.players[1].char);
    a.send({ t: 'in', f: 0, b: [1, 2], fr: 0, d: [0, 0] });
    b.send({ t: 'ck', f: 60, h: 123 });
    expect(await b.next('in')).toEqual({ t: 'in', p: 0, f: 0, b: [1, 2], fr: 0, d: [0, 0] });
    expect(await a.next('ck')).toEqual({ t: 'ck', p: 1, f: 60, h: 123 });
    expect((await a.quiet()).filter((m) => m.t === 'in')).toEqual([]); // nobody gets their own inputs back
    a.send({ t: 'over' });
    b.send({ t: 'over' });
    await a.next('lobby', (m) => !m.inMatch);
    a.ws.close(); b.ws.close();
  });

  it('lets a dropped player resume and get what they missed; otherwise ends the match with "left"', async () => {
    const { a, b, tokenB } = await room();
    a.send({ t: 'ready', ready: true });
    b.send({ t: 'ready', ready: true });
    await a.next('lobby', (m) => m.players.every((p) => p.ready));
    a.send({ t: 'start' });
    await b.next('start');
    b.ws.terminate();
    await a.next('lobby', (m) => m.players.some((p) => !p.connected));
    a.send({ t: 'in', f: 0, b: [5], fr: 0, d: [0, 0] });
    await a.quiet(50);
    const b2 = await client();
    b2.send({ t: 'resume', token: tokenB });
    expect((await b2.next('joined')).slot).toBe(1);
    expect(await b2.next('in')).toMatchObject({ p: 0, f: 0, b: [5] });
    // Now drop for good: after the grace period everyone hears who left.
    b2.ws.terminate();
    expect(await a.next('left', () => true, 3000)).toEqual({ t: 'left', slot: 1, name: 'Bobscript' });
    expect((await a.next('lobby', (m) => !m.inMatch)).players.length).toBe(1);
    a.ws.close();
  });
});
