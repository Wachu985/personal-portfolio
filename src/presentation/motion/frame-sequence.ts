import type { Box } from './geometry';
import { clamp } from './math';

const PARALLEL_DOWNLOADS = 6;

/** Primero unos pocos repartidos y luego los de en medio: así se puede bajar enseguida. */
export function loadingOrder(total: number): number[] {
  const order = new Set([0, total - 1]);
  for (const gap of [8, 4, 2, 1]) {
    for (let index = 0; index < total; index += gap) order.add(index);
  }
  return [...order];
}

/** Fotogramas numerados de una toma. */
export class FrameSequence {
  readonly #urlOf: (index: number) => string;
  readonly #onFrame: () => void;
  readonly #frames: (HTMLImageElement | undefined)[];
  #queue: number[] | null = null;

  constructor(total: number, urlOf: (index: number) => string, onFrame: () => void) {
    this.#urlOf = urlOf;
    this.#onFrame = onFrame;
    this.#frames = Array.from({ length: total });
  }

  load(): void {
    if (this.#queue) return;
    this.#queue = loadingOrder(this.#frames.length);
    for (let index = 0; index < PARALLEL_DOWNLOADS; index++) void this.#loadNext();
  }

  async #loadNext(): Promise<void> {
    for (let index = this.#queue?.shift(); index !== undefined; index = this.#queue?.shift()) {
      const image = new Image();
      image.decoding = 'async';
      image.src = this.#urlOf(index);
      try {
        await image.decode();
        this.#frames[index] = image;
        this.#onFrame();
      } catch {
        // Si falta uno, se ve el más cercano
      }
    }
  }

  /** Dibuja un instante, con decimales entre dos fotogramas. Devuelve si había algo que dibujar. */
  draw(context: CanvasRenderingContext2D, position: number, box: Box): boolean {
    const last = this.#frames.length - 1;
    const exact = clamp(position, 0, last);
    const before = this.#nearest(Math.floor(exact), -1) ?? this.#nearest(Math.ceil(exact), 1);
    const after = this.#nearest(Math.ceil(exact), 1) ?? before;
    if (before === undefined || after === undefined) return false;
    this.#stamp(context, before, box, 1);
    const blend = after > before ? (exact - before) / (after - before) : 0;
    if (blend > 0.02) this.#stamp(context, after, box, blend);
    return true;
  }

  #nearest(from: number, direction: 1 | -1): number | undefined {
    for (let index = from; index >= 0 && index < this.#frames.length; index += direction) {
      if (this.#frames[index]) return index;
    }
    return undefined;
  }

  #stamp(context: CanvasRenderingContext2D, index: number, box: Box, alpha: number): void {
    const image = this.#frames[index];
    if (!image) return;
    context.globalAlpha = alpha;
    context.drawImage(image, box.x, box.y, box.width, box.height);
    context.globalAlpha = 1;
  }
}
