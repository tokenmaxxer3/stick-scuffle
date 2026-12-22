import { expect, it } from 'vitest';
import { beats } from './intro';

it('gives every fighter an entrance and leaves time to read the screen', () => {
  for (const n of [2, 3, 4]) {
    const { slams, vs, leave } = beats(n);
    expect(slams).toHaveLength(n);
    expect([...slams, vs]).toEqual([...slams, vs].sort((a, b) => a - b));
    expect(leave - vs).toBeGreaterThan(45); // three quarters of a second with everything on it
  }
});
