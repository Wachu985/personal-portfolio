/** Años que dura un trabajo. Sin `end`, sigue en marcha. */
export interface Period {
  readonly start: number;
  readonly end?: number;
}

export function createPeriod(start: number, end?: number): Period {
  if (end === undefined) return { start };
  if (end < start) throw new Error(`El periodo acaba en ${end}, antes de empezar en ${start}.`);
  return { start, end };
}

/** Para ordenar: primero lo que empezó más tarde y, si coincide, lo que acaba más tarde. */
export function compareByMostRecent(a: Period, b: Period): number {
  if (a.start !== b.start) return b.start - a.start;
  const [endA, endB] = [a.end ?? Infinity, b.end ?? Infinity];
  return endA === endB ? 0 : endB - endA;
}
