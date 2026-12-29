import type { Take } from './camera';
import { ABOVE_BOARD, SHOT_STEPS } from './camera';
import { clamp, mix, ramp, smooth } from './math';
import { CHIPS } from './measures';

/*
 * Recorrido por la placa con cualquier número de paradas. Solo hay cuatro chips filmados: al llegar al
 * último, la cámara vuelve por donde vino (0, 1, 2, 3, 2, 1, 0, 1…).
 */

const LAST_CHIP = CHIPS.length - 1;
const LEG = SHOT_STEPS.board / LAST_CHIP;

/** Sitio en la fila de chips, con decimales mientras la cámara va de uno a otro. */
function chipPosition(stop: number): number {
  const cycle = stop % (LAST_CHIP * 2);
  return cycle > LAST_CHIP ? LAST_CHIP * 2 - cycle : cycle;
}

/** Chip en el que está grabada una parada. */
export const chipOfStop = (stop: number): number => Math.round(chipPosition(stop));

/** Punto de la película con la cámara sobre un chip. */
export const takeOfChip = (chip: number): Take => ({ shot: 'board', step: chip * LEG });

/** Punto de la película para una parada, entera o a medio camino. */
export const takeOfStop = (stop: number): Take => takeOfChip(chipPosition(stop));

/** Por qué parada va la cámara: se detiene en cada una y salta rápido a la siguiente. */
export function stopAt(progress: number, count: number): number {
  const last = count - 1;
  if (last <= 0) return 0;
  const position = progress * (count - 0.1) - 0.15;
  const current = clamp(Math.floor(position), 0, last - 1);
  return current + smooth(ramp(position - current, 0.55, 1));
}

/** Avance que deja la cámara parada en un trabajo. Es la vuelta de `stopAt`. */
export const progressOfStop = (stop: number, count: number): number =>
  (stop + 0.25) / (count - 0.1);

/** Cómo va la salida de la placa. */
export interface Leaving {
  readonly take: Take;
  /** Chip por el que se sale. */
  readonly exit: number;
  /** Camino hasta ese chip, de 0 a 1. */
  readonly approach: number;
  /** Alejamiento desde él, de 0 a 1. */
  readonly away: number;
}

/**
 * Cómo se aleja la cámara desde la última parada. Solo hay salida filmada desde el primer chip y desde
 * el último: si acaba en otro, antes va hasta el más cercano de los dos.
 */
export function leaveBoard(progress: number, count: number): Leaving {
  const from = chipPosition(Math.max(0, count - 1));
  const exit = from < LAST_CHIP / 2 ? 0 : LAST_CHIP;
  const detour = from === exit ? 0 : 0.4;
  const approach = detour ? ramp(progress, 0, detour) : 1;
  const away = ramp(progress, detour, 1);
  if (approach < 1) {
    const step = mix(from, exit, smooth(approach)) * LEG;
    return { take: { shot: 'board', step }, exit, approach, away };
  }
  const take: Take =
    exit === 0
      ? { shot: 'dive', step: mix(SHOT_STEPS.dive, ABOVE_BOARD.step, away) }
      : { shot: 'retreat', step: away * SHOT_STEPS.retreat };
  return { take, exit, approach, away };
}
