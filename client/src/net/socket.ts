// One WebSocket to the game server, with a slow first connect (free hosts sleep) and a 10 s resume window.
import { RECONNECT_GRACE_MS, type ClientMsg, type ServerMsg } from '@stick/shared';

function serverUrl(): string {
  const env = import.meta.env.VITE_SERVER_URL as string | undefined;
  let u = env || `ws://${location.hostname}:8080`;
  u = u.replace(/^http/, 'ws');
  // A page served over https may only open wss:// sockets.
  if (location.protocol === 'https:') u = u.replace(/^ws:/, 'wss:');
  return u;
}

export const SERVER_URL = serverUrl();
const WAKE_TIMEOUT_MS = 90_000;
const PING_EVERY_MS = 2000;

export type Status = 'connecting' | 'waking' | 'open' | 'reconnecting' | 'failed' | 'closed';

export class Connection {
  onMessage: (m: ServerMsg) => void = () => {};
  onStatus: (s: Status, detail?: string) => void = () => {};
  status: Status = 'closed';
  rtt: number | null = null;
  token: string | null = null;
  private ws: WebSocket | null = null;
  private hello: ClientMsg | null = null;
  private outbox: string[] = [];
  private firstAt = 0;
  private lostAt = 0;
  private stopped = true;
  private timers: number[] = [];

  /** Connects and sends `hello` (create or join). Later drops are resumed with the token. */
  start(hello: ClientMsg) {
    this.stop();
    this.stopped = false;
    this.hello = hello;
    this.token = null;
    this.firstAt = performance.now();
    this.dial();
    this.timers.push(window.setInterval(() => this.status === 'open' && this.raw({ t: 'ping', ts: performance.now() }), PING_EVERY_MS));
  }

  /** Leaves the room and closes for good. */
  stop() {
    if (this.ws && this.status === 'open') this.raw({ t: 'leave' });
    this.stopped = true;
    for (const t of this.timers) clearInterval(t);
    this.timers = [];
    this.ws?.close();
    this.ws = null;
    this.outbox = [];
    this.token = null;
    this.setStatus('closed');
  }

  /** Sends now, or once reconnected. */
  send(m: ClientMsg) {
    if (this.status === 'open') this.raw(m);
    else if (this.outbox.length < 2000) this.outbox.push(JSON.stringify(m));
  }

  private raw(m: ClientMsg) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }

  private setStatus(s: Status, detail?: string) {
    this.status = s;
    this.onStatus(s, detail);
  }

  private dial() {
    if (this.stopped) return;
    const resuming = !!this.token;
    this.setStatus(resuming ? 'reconnecting' : performance.now() - this.firstAt > 2500 ? 'waking' : 'connecting');
    const ws = new WebSocket(SERVER_URL);
    this.ws = ws;
    let joined = false;
    // If the server doesn't answer quickly it is probably asleep; say so.
    const wake = window.setTimeout(() => !resuming && this.status === 'connecting' && this.setStatus('waking'), 2500);
    ws.onopen = () => ws.send(JSON.stringify(this.token ? { t: 'resume', token: this.token } : this.hello));
    ws.onmessage = (e) => {
      let m: ServerMsg;
      try {
        m = JSON.parse(String(e.data));
      } catch {
        return;
      }
      if (m.t === 'joined') {
        joined = true;
        this.token = m.token;
        this.lostAt = 0;
        this.setStatus('open');
        for (const s of this.outbox.splice(0)) ws.send(s);
      } else if (m.t === 'pong') {
        this.rtt = Math.round(performance.now() - m.ts);
        this.raw({ t: 'rtt', ms: this.rtt });
      } else if (m.t === 'err' && resuming && !joined) {
        // The seat is gone (we were away too long).
        this.fail(m.msg);
        return;
      }
      this.onMessage(m);
    };
    ws.onclose = () => {
      clearTimeout(wake);
      if (this.ws !== ws || this.stopped) return;
      this.ws = null;
      this.retry();
    };
  }

  private retry() {
    const now = performance.now();
    if (this.token) {
      if (!this.lostAt) this.lostAt = now;
      if (now - this.lostAt > RECONNECT_GRACE_MS) return this.fail('Lost the connection to the server.');
      this.setStatus('reconnecting');
      this.timers.push(window.setTimeout(() => this.dial(), 1000));
    } else {
      if (now - this.firstAt > WAKE_TIMEOUT_MS) return this.fail('Could not reach the game server. Try again in a minute.');
      this.timers.push(window.setTimeout(() => this.dial(), 2000));
    }
  }

  private fail(msg: string) {
    this.stop();
    this.setStatus('failed', msg);
  }
}
