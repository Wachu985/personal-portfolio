import type { Entry } from './entry';
import { fileOf } from './entry';

interface OrderedEntry extends Entry {
  readonly data: { readonly order: number };
}

export function sortByOrder<E extends OrderedEntry>(entries: readonly E[]): E[] {
  const sorted = entries.toSorted((a, b) => a.data.order - b.data.order);
  sorted.forEach((entry, index) => {
    const previous = sorted[index - 1];
    if (previous?.data.order === entry.data.order) {
      throw new Error(
        `${fileOf(entry)}: order ${entry.data.order} is already used by "${previous.id}". Choose another number for "order".`,
      );
    }
  });
  return sorted;
}
