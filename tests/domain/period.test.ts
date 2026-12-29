import { describe, expect, it } from 'vitest';
import { compareByMostRecent, createPeriod } from '@/domain/period';

describe('createPeriod', () => {
  it('without an end year, the job is ongoing', () => {
    expect(createPeriod(2024)).toEqual({ start: 2024 });
  });

  it('allows a job that starts and ends in the same year', () => {
    expect(createPeriod(2023, 2023)).toEqual({ start: 2023, end: 2023 });
  });

  it('rejects an end before the start', () => {
    expect(() => createPeriod(2024, 2023)).toThrow('ends in 2023, before it starts in 2024');
  });
});

describe('compareByMostRecent', () => {
  it('puts the latest start first and, on a tie, the ongoing one', () => {
    const periods = [{ start: 2016 }, { start: 2023, end: 2024 }, { start: 2023 }, { start: 2024 }];

    expect(periods.toSorted(compareByMostRecent)).toEqual([
      { start: 2024 },
      { start: 2023 },
      { start: 2023, end: 2024 },
      { start: 2016 },
    ]);
  });
});
