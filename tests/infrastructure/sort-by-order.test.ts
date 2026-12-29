import { describe, expect, it } from 'vitest';
import { sortByOrder } from '@/infrastructure/content/sort-by-order';

const entry = (id: string, order: number) => ({
  id,
  filePath: `content/${id}.yaml`,
  data: { order },
});

describe('sortByOrder', () => {
  it('sorts without touching the original list and allows gaps between numbers', () => {
    const entries = [entry('c', 20), entry('a', 5), entry('b', 10)];

    expect(sortByOrder(entries).map(({ id }) => id)).toEqual(['a', 'b', 'c']);
    expect(entries.map(({ id }) => id)).toEqual(['c', 'a', 'b']);
  });

  it('reports two files with the same number', () => {
    expect(() => sortByOrder([entry('a', 10), entry('b', 10)])).toThrow(
      'content/b.yaml: order 10 is already used by "a"',
    );
  });
});
