import type { Entry } from './entry';
import { fileOf } from './entry';

export function toDomain<E extends Entry, T>(entry: E, convert: (entry: E) => T): T {
  try {
    return convert(entry);
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw new Error(`${fileOf(entry)}: ${reason}`, { cause });
  }
}
