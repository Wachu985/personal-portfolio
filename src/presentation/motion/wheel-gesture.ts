import { mix } from './math';

/** Milisegundos sin mover la rueda que separan un gesto del siguiente. */
const PAUSE = 160;
/** Un cambio de sentido más pequeño que esto es el dedo al levantarse. */
const SMALLEST_TURN = 4;
/** Un empujón: la rueda corre bastante más que justo antes, cuando la inercia ya se apagaba. */
const PUSH = { size: 12, growth: 2, fading: 0.4 };

/**
 * Agrupa los avisos de la rueda y del trackpad en gestos. Un solo gesto manda decenas de avisos, y los de la
 * inercia siguen llegando después de levantar los dedos.
 */
export class WheelGesture {
  #last = -Infinity;
  #direction = 0;
  #trend = 0;
  #peak = 0;

  /** Apunta un aviso. Devuelve si con él empieza otro gesto. */
  starts(delta: number, time: number): boolean {
    const size = Math.abs(delta);
    const direction = Math.sign(delta);
    const paused = time - this.#last > PAUSE;
    this.#last = time;
    const turned = direction !== this.#direction;
    if (turned && !paused && size < SMALLEST_TURN) return false;
    const pushed =
      size > Math.max(PUSH.size, this.#trend * PUSH.growth) &&
      this.#trend < this.#peak * PUSH.fading;
    if (paused || turned || pushed) {
      this.#direction = direction;
      this.#trend = size;
      this.#peak = size;
      return true;
    }
    this.#trend = mix(this.#trend, size, 0.3);
    this.#peak = Math.max(this.#peak, size);
    return false;
  }
}
