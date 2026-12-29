import { describe, expect, it } from 'vitest';
import { compareByMostRecent, createPeriod } from '@/domain/period';

describe('createPeriod', () => {
  it('sin año final, el trabajo sigue en marcha', () => {
    expect(createPeriod(2024)).toEqual({ start: 2024 });
  });

  it('admite un trabajo que empieza y acaba el mismo año', () => {
    expect(createPeriod(2023, 2023)).toEqual({ start: 2023, end: 2023 });
  });

  it('rechaza un final anterior al principio', () => {
    expect(() => createPeriod(2024, 2023)).toThrow('acaba en 2023, antes de empezar en 2024');
  });
});

describe('compareByMostRecent', () => {
  it('pone primero lo que empezó más tarde y, si coincide, lo que sigue en marcha', () => {
    const periods = [{ start: 2016 }, { start: 2023, end: 2024 }, { start: 2023 }, { start: 2024 }];

    expect(periods.toSorted(compareByMostRecent)).toEqual([
      { start: 2024 },
      { start: 2023 },
      { start: 2023, end: 2024 },
      { start: 2016 },
    ]);
  });
});
