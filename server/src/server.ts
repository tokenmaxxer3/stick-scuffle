// Rooms, lobby state and input relay. The server never simulates the game: clients run the same
// deterministic sim and the server only passes inputs and checksums between them.
import http from 'node:http';
import { randomBytes, randomInt } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import {
  CHARACTER_IDS, COLORS, DEFAULT_SETTINGS, MAX_PLAYERS, MAX_MESSAGE_BYTES, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH,
  ROOM_IDLE_MS, RECONNECT_GRACE_MS, type ClientMsg, type ServerMsg, type CharacterPick, type MatchSettings, type LobbyPlayer, type StartPlayer,
} from '@stick/shared';
import { parseMessage } from './validate';

const RATE_PER_SEC = 120; // 60 inputs/s plus checksums, pings and lobby clicks
const RATE_BURST = 240;
const MAX_MISSED = 4000; // messages kept for a player who is reconnecting

interface Player {
  slot: number;
  name: string;
  char: CharacterPick;
  color: number;
  ready: boolean;
  ping: number;
  token: string;
  conn: Conn | null;
  grace: NodeJS.Timeout | null;
  missed: string[];
}

interface Room {
  code: string;
  host: number;
  players: (Player | null)[];
  settings: MatchSettings;
  inMatch: boolean;
  matchSlots: number[];
  overVotes: Set<number>;
  lastActive: number;
  lobbyDirty: boolean;
}

interface Conn {
  ws: WebSocket;
  room: Room | null;
  slot: number;
  tokens: number;
  refilled: number;
  dropped: number;
  alive: boolean;
}

export interface ServerOptions {
  port: number;
  /** If set, only pages from these origins may connect. */
  allowedOrigins?: string[];
  log?: (msg: string) => void;
  /** How long a dropped player keeps their seat (tests shorten it). */
  graceMs?: number;
}

export function createServer(opts: ServerOptions) {
  const log = opts.log ?? ((m: string) => console.log(m));
  const rooms = new Map<string, Room>();
  const tokens = new Map<string, { room: Room; slot: number }>();

  const httpServer = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'content-type': 'text/plain' });
      res.end('ok');
      return;
    }
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Stick Scuffle game server');
  });

  const wss = new WebSocketServer({
    server: httpServer,
    maxPayload: MAX_MESSAGE_BYTES,
    verifyClient: (info: { origin: string }) => !opts.allowedOrigins?.length || opts.allowedOrigins.includes(info.origin),
  });

  const conns = new Set<Conn>();

  const send = (c: Conn | null, m: ServerMsg) => {
    if (c && c.ws.readyState === WebSocket.OPEN) c.ws.send(JSON.stringify(m));
  };

  const toPlayer = (p: Player, m: ServerMsg) => {
    if (p.conn) send(p.conn, m);
    else if (p.missed.length < MAX_MISSED) p.missed.push(JSON.stringify(m));
  };

  const lobbyMsg = (r: Room): ServerMsg => ({
    t: 'lobby',
    code: r.code,
    host: r.host,
    settings: r.settings,
    inMatch: r.inMatch,
    players: r.players.filter((p): p is Player => !!p).map<LobbyPlayer>((p) => ({ slot: p.slot, name: p.name, char: p.char, color: p.color, ready: p.ready, ping: p.ping, connected: !!p.conn })),
  });

  const broadcastLobby = (r: Room) => {
    r.lobbyDirty = false;
    const m = lobbyMsg(r);
    for (const p of r.players) if (p?.conn) send(p.conn, m);
  };

  const newCode = () => {
    for (;;) {
      let c = '';
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) c += ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)];
      if (!rooms.has(c)) return c;
    }
  };

  const freeColor = (r: Room) => {
    for (let c = 0; c < COLORS.length; c++) if (!r.players.some((p) => p?.color === c)) return c;
    return 0;
  };

  const addPlayer = (r: Room, c: Conn, name: string) => {
    const slot = r.players.findIndex((p) => !p);
    const p: Player = { slot, name, char: 'ace', color: freeColor(r), ready: false, ping: 0, token: randomBytes(16).toString('hex'), conn: c, grace: null, missed: [] };
    r.players[slot] = p;
    tokens.set(p.token, { room: r, slot });
    c.room = r;
    c.slot = slot;
    send(c, { t: 'joined', code: r.code, slot, token: p.token });
    broadcastLobby(r);
  };

  const endMatch = (r: Room) => {
    r.inMatch = false;
    r.matchSlots = [];
    r.overVotes.clear();
    for (const p of r.players) if (p) { p.ready = false; p.missed = []; }
  };

  /** Removes a player for good (left, or did not come back in time). */
  const removePlayer = (r: Room, slot: number) => {
    const p = r.players[slot];
    if (!p) return;
    if (p.grace) clearTimeout(p.grace);
    tokens.delete(p.token);
    r.players[slot] = null;
    if (p.conn) {
      p.conn.room = null;
      p.conn.slot = -1;
    }
    if (r.inMatch && r.matchSlots.includes(slot)) {
      for (const o of r.players) if (o?.conn) send(o.conn, { t: 'left', slot, name: p.name });
      endMatch(r);
    }
    if (r.players.every((x) => !x)) {
      rooms.delete(r.code);
      log(`room ${r.code} closed (empty), ${rooms.size} open`);
      return;
    }
    if (r.host === slot) r.host = r.players.findIndex((x) => !!x);
    broadcastLobby(r);
  };

  const handle = (c: Conn, m: ClientMsg) => {
    if (m.t === 'ping') return send(c, { t: 'pong', ts: m.ts });
    if (m.t === 'create') {
      if (c.room) removePlayer(c.room, c.slot);
      const r: Room = { code: newCode(), host: 0, players: new Array(MAX_PLAYERS).fill(null), settings: { ...DEFAULT_SETTINGS }, inMatch: false, matchSlots: [], overVotes: new Set(), lastActive: Date.now(), lobbyDirty: false };
      rooms.set(r.code, r);
      log(`room ${r.code} created, ${rooms.size} open`);
      return addPlayer(r, c, m.name);
    }
    if (m.t === 'join') {
      if (c.room) removePlayer(c.room, c.slot);
      const r = rooms.get(m.code);
      if (!r) return send(c, { t: 'err', msg: `No room with code ${m.code}.` });
      if (r.inMatch) return send(c, { t: 'err', msg: 'That room is in a match. Try again when it ends.' });
      if (r.players.every((p) => p)) return send(c, { t: 'err', msg: 'That room is full.' });
      r.lastActive = Date.now();
      return addPlayer(r, c, m.name);
    }
    if (m.t === 'resume') {
      const t = tokens.get(m.token);
      const p = t?.room.players[t.slot];
      if (!t || !p) return send(c, { t: 'err', msg: 'Your seat in the room is gone.' });
      if (p.conn && p.conn !== c) {
        p.conn.room = null;
        p.conn.ws.close(4000, 'replaced');
      }
      if (p.grace) clearTimeout(p.grace);
      p.grace = null;
      p.conn = c;
      c.room = t.room;
      c.slot = t.slot;
      send(c, { t: 'joined', code: t.room.code, slot: t.slot, token: p.token });
      for (const raw of p.missed) c.ws.send(raw);
      p.missed = [];
      return broadcastLobby(t.room);
    }

    // Everything else needs a seat in a room; messages from anyone else are ignored.
    const r = c.room;
    const me = r?.players[c.slot];
    if (!r || !me) return;
    r.lastActive = Date.now();

    switch (m.t) {
      case 'leave':
        return removePlayer(r, c.slot);
      case 'in':
      case 'ck': {
        if (!r.inMatch || !r.matchSlots.includes(c.slot)) return;
        const out: ServerMsg = m.t === 'in' ? { t: 'in', p: c.slot, f: m.f, b: m.b, fr: m.fr, d: m.d } : { t: 'ck', p: c.slot, f: m.f, h: m.h };
        for (const s of r.matchSlots) {
          const o = r.players[s];
          if (o && s !== c.slot) toPlayer(o, out);
        }
        return;
      }
      case 'rtt':
        if (Math.abs(me.ping - m.ms) > 5) r.lobbyDirty = true;
        me.ping = m.ms;
        return;
      case 'over':
        if (!r.inMatch) return;
        r.overVotes.add(c.slot);
        // The match is over once every seated player in it says so (each client sees the same ending).
        if (r.matchSlots.every((s) => !r.players[s]?.conn || r.overVotes.has(s))) {
          endMatch(r);
          broadcastLobby(r);
        }
        return;
    }

    if (r.inMatch) return; // lobby changes wait until the match ends
    switch (m.t) {
      case 'char':
        me.char = m.char;
        break;
      case 'color':
        if (r.players.some((p) => p && p !== me && p.color === m.color)) return;
        me.color = m.color;
        break;
      case 'ready':
        me.ready = m.ready;
        break;
      case 'settings':
        if (c.slot !== r.host) return;
        r.settings = m.settings;
        break;
      case 'start': {
        const seated = r.players.filter((p): p is Player => !!p);
        if (c.slot !== r.host) return;
        if (seated.length < 2) return send(c, { t: 'err', msg: 'You need at least 2 players.' });
        if (seated.some((p) => !p.ready || !p.conn)) return send(c, { t: 'err', msg: 'Everyone has to be ready first.' });
        const players: StartPlayer[] = seated.map((p) => ({
          slot: p.slot,
          name: p.name,
          color: p.color,
          char: p.char === 'random' ? CHARACTER_IDS[randomInt(CHARACTER_IDS.length)] : p.char,
        }));
        r.inMatch = true;
        r.matchSlots = players.map((p) => p.slot);
        r.overVotes.clear();
        const msg: ServerMsg = { t: 'start', seed: randomInt(2 ** 31), players, settings: r.settings };
        for (const p of seated) send(p.conn, msg);
        log(`room ${r.code} match started with ${players.length} players`);
        break;
      }
    }
    broadcastLobby(r);
  };

  wss.on('connection', (ws) => {
    const c: Conn = { ws, room: null, slot: -1, tokens: RATE_BURST, refilled: Date.now(), dropped: 0, alive: true };
    conns.add(c);
    ws.on('pong', () => { c.alive = true; });
    ws.on('message', (data, isBinary) => {
      const now = Date.now();
      c.tokens = Math.min(RATE_BURST, c.tokens + ((now - c.refilled) / 1000) * RATE_PER_SEC);
      c.refilled = now;
      if (c.tokens < 1) {
        if (++c.dropped > 600) ws.close(1008, 'too many messages');
        return;
      }
      c.tokens--;
      if (isBinary) return;
      const m = parseMessage(data.toString());
      if (m) handle(c, m);
    });
    ws.on('close', () => {
      conns.delete(c);
      const r = c.room;
      const p = r?.players[c.slot];
      if (!r || !p || p.conn !== c) return;
      // Keep the seat for a while so a dropped connection can come back.
      p.conn = null;
      p.grace = setTimeout(() => removePlayer(r, p.slot), opts.graceMs ?? RECONNECT_GRACE_MS);
      broadcastLobby(r);
    });
    ws.on('error', () => {});
  });

  const timers: NodeJS.Timeout[] = [];
  timers.push(
    // Lobby ping numbers, at most every 2 s.
    setInterval(() => {
      for (const r of rooms.values()) if (r.lobbyDirty) broadcastLobby(r);
    }, 2000),
    // Drop connections that stopped answering (closing them starts the reconnect grace).
    setInterval(() => {
      for (const c of conns) {
        if (!c.alive) c.ws.terminate();
        else {
          c.alive = false;
          c.ws.ping();
        }
      }
    }, 15_000),
    setInterval(() => {
      const now = Date.now();
      for (const r of rooms.values()) {
        if (now - r.lastActive < ROOM_IDLE_MS) continue;
        for (const p of r.players) {
          if (!p) continue;
          tokens.delete(p.token);
          if (p.grace) clearTimeout(p.grace);
          if (p.conn) {
            send(p.conn, { t: 'err', msg: 'The room closed after 30 idle minutes.' });
            p.conn.room = null;
          }
        }
        rooms.delete(r.code);
        log(`room ${r.code} closed (idle), ${rooms.size} open`);
      }
    }, 60_000),
  );

  return {
    httpServer,
    rooms,
    listen: () => new Promise<number>((resolve) => httpServer.listen(opts.port, () => resolve((httpServer.address() as { port: number }).port))),
    close: () =>
      new Promise<void>((resolve) => {
        for (const t of timers) clearInterval(t);
        for (const r of rooms.values()) for (const p of r.players) if (p?.grace) clearTimeout(p.grace);
        for (const ws of wss.clients) ws.terminate();
        wss.close();
        httpServer.close(() => resolve());
      }),
  };
}
