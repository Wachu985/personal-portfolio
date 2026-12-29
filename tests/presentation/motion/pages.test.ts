import { describe, expect, it } from 'vitest';
import { readingAt } from '@/presentation/motion/pages';

describe('lectura por paradas', () => {
  it('antes de la primera no hay ninguna puesta', () => {
    expect(readingAt(-0.01, 2)).toEqual({ page: -1, isOpen: false, progress: 0 });
  });

  it.each([1, 2, 3])('con %i páginas se detiene en todas, en orden y sin pisarse', (count) => {
    const steps = Array.from({ length: count * 100 }, (_, index) => readingAt(index / 100, count));
    const open = steps.filter(({ isOpen }) => isOpen).map(({ page }) => page);
    expect([...new Set(open)]).toEqual(Array.from({ length: count }, (_, page) => page));
    expect(open).toEqual([...open].sort((a, b) => a - b));
    for (let page = 0; page < count; page++) {
      expect(open.filter((value) => value === page).length).toBeGreaterThan(80);
    }
  });

  it('al acabar la última se retira y no vuelve', () => {
    expect(readingAt(1.95, 2)).toMatchObject({ page: 1, isOpen: false });
    expect(readingAt(7, 2)).toEqual({ page: 1, isOpen: false, progress: 1 });
  });

  it('lo que no cabe se lee de principio a fin mientras está puesta', () => {
    expect(readingAt(1, 2).progress).toBe(0);
    expect(readingAt(1.8, 2)).toMatchObject({ isOpen: true, progress: 1 });
  });
});
