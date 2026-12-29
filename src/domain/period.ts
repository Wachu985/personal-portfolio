export interface Period {
  readonly start: number;
  readonly end?: number;
}

export function createPeriod(start: number, end?: number): Period {
  if (end === undefined) return { start };
  if (end < start) throw new Error(`The period ends in ${end}, before it starts in ${start}.`);
  return { start, end };
}

export function compareByMostRecent(a: Period, b: Period): number {
  if (a.start !== b.start) return b.start - a.start;
  const [endA, endB] = [a.end ?? Infinity, b.end ?? Infinity];
  return endA === endB ? 0 : endB - endA;
}
