import { describe, expect, it } from 'vitest';
import { readingAt } from '@/presentation/motion/pages';

describe('reading by stops', () => {
  it('nothing is shown before the first one', () => {
    expect(readingAt(-0.01, 2)).toEqual({ page: -1, isOpen: false, progress: 0 });
  });

  it.each([1, 2, 3])(
    'with %i pages it stops at all of them, in order and without overlap',
    (count) => {
      const steps = Array.from({ length: count * 100 }, (_, index) =>
        readingAt(index / 100, count),
      );
      const open = steps.filter(({ isOpen }) => isOpen).map(({ page }) => page);
      expect([...new Set(open)]).toEqual(Array.from({ length: count }, (_, page) => page));
      expect(open).toEqual([...open].sort((a, b) => a - b));
      for (let page = 0; page < count; page++) {
        expect(open.filter((value) => value === page).length).toBeGreaterThan(80);
      }
    },
  );

  it('the last one leaves at the end and does not come back', () => {
    expect(readingAt(1.95, 2)).toMatchObject({ page: 1, isOpen: false });
    expect(readingAt(7, 2)).toEqual({ page: 1, isOpen: false, progress: 1 });
  });

  it('content that does not fit is read from start to end while shown', () => {
    expect(readingAt(1, 2).progress).toBe(0);
    expect(readingAt(1.8, 2)).toMatchObject({ isOpen: true, progress: 1 });
  });
});
