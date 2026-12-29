import { clamp, ramp } from './math';
import type { Rest } from './rests';
import { restsToRead } from './rests';

/** Por dónde va la lectura de varias páginas, una parada detrás de otra. */
export interface Reading {
  /** Página a la que se ha llegado. Antes de la primera es -1. */
  readonly page: number;
  /** Si está puesta. Entre una y otra hay un hueco para que no se pisen. */
  readonly isOpen: boolean;
  /** Lo leído de ella, de 0 a 1, para mover lo que no quepa. */
  readonly progress: number;
}

/** Parte de cada parada en la que la página está puesta. */
const OPEN = 0.9;
/** Parte de cada parada en la que se mueve lo que no cabe. */
const READING = [0.2, 0.75] as const;

/** `position` son las paradas recorridas, con decimales: 1,5 es media segunda página. */
export function readingAt(position: number, count: number): Reading {
  if (position < 0) return { page: -1, isOpen: false, progress: 0 };
  const page = clamp(Math.floor(position), 0, count - 1);
  const within = position - page;
  return { page, isOpen: within < OPEN, progress: ramp(within, ...READING) };
}

/** Dónde detenerse en una página, en paradas recorridas. `excess` es lo que no cabe, en pantallas. */
export const restsOfPage = (page: number, excess: number): readonly Rest[] =>
  restsToRead(page + READING[0], page + READING[1], excess);
