import { clamp } from './math';

/** Una sola animación para toda la página: nada se dibuja dos veces en el mismo fotograma. */
export class Loop {
  /** Trabajo de un fotograma. Devuelve si necesita otro después. */
  readonly #task: (seconds: number) => boolean;
  #pending = 0;
  #last = 0;

  constructor(task: (seconds: number) => boolean) {
    this.#task = task;
  }

  /** Pide un fotograma. Sin nada que mover, el bucle se para solo. */
  wake(): void {
    if (this.#pending) return;
    this.#last = performance.now();
    this.#request();
  }

  #request(): void {
    this.#pending = requestAnimationFrame((now) => this.#run(now));
  }

  #run(now: number): void {
    this.#pending = 0;
    const seconds = clamp((now - this.#last) / 1000, 0.001, 0.05);
    this.#last = now;
    if (this.#task(seconds) && !this.#pending) this.#request();
  }
}
