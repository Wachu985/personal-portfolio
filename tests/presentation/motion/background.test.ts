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

describe('reloj de las motas', () => {
  it('se para, no avanza parado y sigue donde se quedó', () => {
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

  it('en otra página sigue parado en el mismo momento', () => {
    const store = memory();
    new DriftClock(store, () => 5000).toggle();
    const next = new DriftClock(store, () => 90_000);
    expect(next.stopped).toBe(true);
    expect(next.seconds).toBe(5);
  });

  it.each([null, '', 'roto', '{}', '{"lost":"3"}', 'null'])('empieza de cero con %o', (saved) => {
    const clock = new DriftClock(memory(saved), () => 7000);
    expect(clock.stopped).toBe(false);
    expect(clock.seconds).toBe(7);
  });
});

describe('motas', () => {
  it('son las mismas en todas las páginas', () => {
    expect(createMotes(50)).toEqual(createMotes(50));
  });

  it('nunca salen de su cubo, pase el tiempo que pase', () => {
    for (const mote of createMotes(200)) {
      for (const seconds of [0, 1000, 1_798_000_000]) {
        for (const value of moteAt(mote, seconds, 3)) {
          expect(Math.abs(value)).toBeLessThanOrEqual(REACH);
        }
      }
    }
  });
});
