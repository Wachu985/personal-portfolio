export interface Rest {
  readonly from: number;
  readonly to: number;
}

export type Direction = 1 | -1;

export const restAt = (position: number): Rest => ({ from: position, to: position });

export function restsToRead(from: number, to: number, pages: number): readonly Rest[] {
  const steps = Math.ceil(pages);
  return Array.from({ length: steps + 1 }, (_, step) =>
    restAt(from + (steps && ((to - from) * step) / steps)),
  );
}

export function freeStretch(
  rests: readonly Rest[],
  position: number,
  direction: Direction,
  edge: number,
): Rest | null {
  const inside = rests.find(
    ({ from, to }) => to > from && position >= from - 1 && position <= to + 1,
  );
  if (!inside) return null;
  const room = direction > 0 ? inside.to - position : position - inside.from;
  return room > edge ? inside : null;
}

export function nextRest(
  rests: readonly Rest[],
  position: number,
  direction: Direction,
  near: number,
): number | null {
  const isAhead = ({ from, to }: Rest): boolean => {
    const distance = direction > 0 ? from - position : position - to;
    return distance > (to > from ? 1 : near);
  };
  const index = direction > 0 ? rests.findIndex(isAhead) : rests.findLastIndex(isAhead);
  return index < 0 ? null : index;
}

export const entryOf = ({ from, to }: Rest, direction: Direction): number =>
  direction > 0 ? from : to;
