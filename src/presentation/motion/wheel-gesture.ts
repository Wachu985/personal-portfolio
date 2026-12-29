import { mix } from './math';

const PAUSE = 160;
const SMALLEST_TURN = 4;
const PUSH = { size: 12, growth: 2, fading: 0.4 };

export class WheelGesture {
  #last = -Infinity;
  #direction = 0;
  #trend = 0;
  #peak = 0;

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
