import { describe, expect, it } from 'vitest';
import { sortByOrder } from '@/infrastructure/content/sort-by-order';

const entry = (id: string, order: number) => ({
  id,
  filePath: `content/${id}.yaml`,
  data: { order },
});

describe('sortByOrder', () => {
  it('ordena sin tocar la lista original y admite huecos entre números', () => {
    const entries = [entry('c', 20), entry('a', 5), entry('b', 10)];

    expect(sortByOrder(entries).map(({ id }) => id)).toEqual(['a', 'b', 'c']);
    expect(entries.map(({ id }) => id)).toEqual(['c', 'a', 'b']);
  });

  it('avisa si dos archivos tienen el mismo número', () => {
    expect(() => sortByOrder([entry('a', 10), entry('b', 10)])).toThrow(
      'content/b.yaml: el orden 10 ya lo usa "a"',
    );
  });
});
