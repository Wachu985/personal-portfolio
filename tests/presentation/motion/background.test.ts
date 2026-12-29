import { describe, expect, it } from 'vitest';
import type { ClockStore } from '@/presentation/motion/drift-clock';
import { DriftClock } from '@/presentation/motion/drift-clock';
import { createMotes, moteAt, REACH } from '@/presentation/motion/motes';

const memory = (initial: string | null = null): ClockStore => {
  let saved = initial;
  return {
    read: () => saved,
    write: (value) => {
      saved = value;
    },
  };
};

describe('dust clock', () => {
  it('pauses, stays still while paused and resumes where it stopped', () => {
    let now = 10_000;
    const clock = new DriftClock(memory(), () => now);
    expect(clock.seconds).toBe(10);
    clock.toggle();
    now = 60_000;
    expect(clock.stopped).toBe(true);
    expect(clock.seconds).toBe(10);
    clock.toggle();
    now = 61_000;
    expect(clock.stopped).toBe(false);
    expect(clock.seconds).toBe(11);
  });

  it('stays paused at the same moment on another page', () => {
    const store = memory();
    new DriftClock(store, () => 5000).toggle();
    const next = new DriftClock(store, () => 90_000);
    expect(next.stopped).toBe(true);
    expect(next.seconds).toBe(5);
  });

  it.each([null, '', 'broken', '{}', '{"lost":"3"}', 'null'])(
    'starts from zero with %o',
    (saved) => {
      const clock = new DriftClock(memory(saved), () => 7000);
      expect(clock.stopped).toBe(false);
      expect(clock.seconds).toBe(7);
    },
  );
});

describe('dust', () => {
  it('is the same on every page', () => {
    expect(createMotes(50)).toEqual(createMotes(50));
  });

  it('never leaves its cube, however long it runs', () => {
    for (const mote of createMotes(200)) {
      for (const seconds of [0, 1000, 1_798_000_000]) {
        for (const value of moteAt(mote, seconds, 3)) {
          expect(Math.abs(value)).toBeLessThanOrEqual(REACH);
        }
      }
    }
  });
});
