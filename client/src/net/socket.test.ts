import { afterEach, describe, expect, it, vi } from 'vitest';

describe('connection', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('opens one socket when someone cancels and tries again while the server is still down', async () => {
    vi.useFakeTimers();
    const sockets: { onclose?: () => void; close(): void }[] = [];
    vi.stubGlobal('location', { hostname: 'localhost', protocol: 'http:' });
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('WebSocket', class { constructor() { sockets.push(this as never); } close() {} });
    const { Connection } = await import('./socket');
    const c = new Connection();
    c.start({ t: 'create', name: 'A' });
    sockets[0].onclose!(); // refused: tries again in 2 s
    c.stop();
    c.start({ t: 'create', name: 'A' });
    vi.advanceTimersByTime(5000);
    expect(sockets).toHaveLength(2);
    c.stop();
  });
});
