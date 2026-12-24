import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROSTER } from '../sim/characters';
import type { SimEvent } from '../sim/types';
import { CUTS } from './cuts';
import { Sound } from './sound';
import { RECIPES, type SoundName } from './synth';

/** Stands in for any audio node or parameter: whatever is asked of it, it is there. */
const node = (): any => new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : node()), apply: () => node(), set: () => true });

let played: string[], made: string[], maker: { onmessage?: (e: { data: unknown }) => void; onerror?: () => void };
const wave = (n = 1) => new Float32Array(n);
const deliver = (...ids: string[]) => ids.forEach((id) => maker.onmessage!({ data: [id, wave(id.length)] }));

beforeEach(() => {
  played = [];
  made = [];
  for (const name of Object.keys(RECIPES) as SoundName[]) vi.spyOn(RECIPES, name).mockImplementation(() => { made.push(name); return wave(); });
  vi.stubGlobal('Worker', class { constructor() { maker = this as typeof maker; } });
  vi.stubGlobal('AudioBuffer', class { copyToChannel() {} getChannelData() { return wave(); } });
  vi.stubGlobal('fetch', () => new Promise(() => {}));
  vi.stubGlobal('window', { AudioContext: class {
    state = 'running'; currentTime = 0; destination = node();
    decodeAudioData = async () => ({}); createGain = node; createDynamicsCompressor = node; createStereoPanner = node;
    createBuffer = () => new AudioBuffer({ length: 1, sampleRate: 44100 });
    createBufferSource = () => Object.assign(node(), {}) && { playbackRate: {}, connect: () => node(), start: (_: number, from?: number) => { played.push(from === undefined ? 'made' : `from ${from}`); }, stop() {} };
  } });
  vi.useFakeTimers();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('sounds', () => {
  it('are never made on the main thread, where the picture would wait for them', () => {
    const s = new Sound();
    s.unlock();
    s.menu('click');
    s.ambience('rain');
    vi.advanceTimersByTime(20000);
    expect(made).toEqual([]);
    expect(played).toEqual([]); // not there yet: better silent than late
  });

  it('play as soon as one take of them has arrived', () => {
    const s = new Sound();
    s.unlock();
    deliver('click0');
    for (let i = 0; i < 20; i++) s.menu('click');
    expect(played.length).toBe(20);
  });

  it('let the rain in once there is a side for each ear', () => {
    const s = new Sound();
    s.unlock();
    s.ambience('rain');
    deliver('rain0');
    s.ambience('rain');
    expect(played.length).toBe(0);
    deliver('rain1');
    s.ambience('rain');
    s.ambience('rain');
    expect(played.length).toBe(1);
  });

  it('are still made if the browser has no thread to spare', () => {
    const s = new Sound();
    s.unlock();
    maker.onerror!();
    vi.advanceTimersByTime(20000);
    expect(new Set(made).size).toBe(Object.keys(RECIPES).length);
    s.menu('click');
    expect(played.length).toBe(1);
  });

  it('play Arsen\'s moves from the recording, with the made sound under it, and the made one alone until it has arrived', async () => {
    const char = ROSTER.findIndex((c) => c.id === 'arsen');
    for (const arrived of [false, true]) {
      if (arrived) vi.stubGlobal('fetch', async () => ({ arrayBuffer: async () => new ArrayBuffer(1) }));
      const s = new Sound();
      s.unlock();
      deliver(...Object.keys(RECIPES).map((name) => `${name}0`));
      await vi.advanceTimersByTimeAsync(0);
      for (const [what, [from]] of Object.entries(CUTS)) {
        const [kind, move] = what.split(' ');
        if (move) expect(ROSTER[char].moves[move], what).toBeDefined();
        played = [];
        s.play({ id: what, kind, move, char, frame: 0, slot: 0, x: 0, y: 0 } as SimEvent);
        expect(played.includes(`from ${from}`), what).toBe(arrived);
        expect(played, what).toContain('made');
      }
    }
  });
});
