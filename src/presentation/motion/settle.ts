import type { Take } from './camera';
import { mix, ramp, smooth } from './math';

/**
 * Punto de la película que se dibuja. Entre dos fotogramas casi siempre se ve uno solo, con un fundido breve, y
 * con el scroll quieto se queda en uno limpio.
 */
export function settle({ shot, step }: Take, calm: number): Take {
  const frame = step * 2;
  const whole = Math.floor(frame);
  const moving = whole + smooth(ramp(frame - whole, 0.3, 0.7));
  return { shot, step: mix(moving, Math.round(frame), smooth(calm)) / 2 };
}
