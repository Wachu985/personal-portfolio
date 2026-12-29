export const clamp = (value: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, value));

export const mix = (from: number, to: number, amount: number): number =>
  from + (to - from) * amount;

/** Arranca y frena despacio. */
export const smooth = (amount: number): number => amount * amount * (3 - 2 * amount);

/** Como `smooth`, pero más quieto en los extremos: es la curva de la cámara. */
export const smoother = (amount: number): number =>
  amount * amount * amount * (amount * (amount * 6 - 15) + 10);

/** Avance de 0 a 1 entre dos puntos. */
export const ramp = (value: number, from: number, to: number): number =>
  clamp((value - from) / (to - from));
