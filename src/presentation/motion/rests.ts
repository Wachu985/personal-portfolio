/**
 * Un sitio en el que el recorrido se detiene, como posición del scroll. Casi todos son un punto. Si `from` y
 * `to` son distintos, entre los dos se baja con el scroll normal.
 */
export interface Rest {
  readonly from: number;
  readonly to: number;
}

/** Hacia dónde se mueve la página: 1 es bajar. */
export type Direction = 1 | -1;

export const restAt = (position: number): Rest => ({ from: position, to: position });

/** Paradas para leer algo que no cabe, repartidas entre dos puntos. `pages` es lo que sobra, en pantallas. */
export function restsToRead(from: number, to: number, pages: number): readonly Rest[] {
  const steps = Math.ceil(pages);
  return Array.from({ length: steps + 1 }, (_, step) =>
    restAt(from + (steps && ((to - from) * step) / steps)),
  );
}

/** El tramo de scroll normal en el que se está, si en esa dirección queda más sitio que `edge`. */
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

/**
 * La parada siguiente en esa dirección, o `null` si no hay más. Las que quedan a menos de `near` se saltan:
 * ya se está viendo lo mismo. Un tramo de scroll normal no se salta nunca.
 */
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

/** Por dónde se entra en una parada. */
export const entryOf = ({ from, to }: Rest, direction: Direction): number =>
  direction > 0 ? from : to;
