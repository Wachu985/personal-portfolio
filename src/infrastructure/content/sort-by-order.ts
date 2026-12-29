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
        `${fileOf(entry)}: el orden ${entry.data.order} ya lo usa "${previous.id}". Pon otro número en "order".`,
      );
    }
  });
  return sorted;
}
