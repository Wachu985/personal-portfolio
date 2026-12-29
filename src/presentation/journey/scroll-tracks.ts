import type { Rest } from '@/presentation/motion/rests';
import { restAt } from '@/presentation/motion/rests';

/** Algo que se recorre de parada en parada: la página o la ficha que hay encima. */
export interface Track {
  /** Posición del scroll. */
  top: number;
  /** Las paradas, en píxeles de scroll. */
  readonly rests: readonly Rest[];
  /** Altos de ventana de animación por cada uno de scroll. */
  readonly pace: number;
  /** Va a empezar un gesto. */
  prepare(): void;
  /** El gesto sale hacia otra parada. */
  depart(): void;
}

/** Lo que hace falta saber del recorrido para ir de parada en parada. */
export interface Stops {
  readonly running: boolean;
  readonly rests: readonly Rest[];
}

/** La portada. */
export class PageTrack implements Track {
  readonly pace = 1;
  readonly #stops: Stops;

  constructor(stops: Stops) {
    this.#stops = stops;
  }

  get top(): number {
    return scrollY;
  }

  set top(top: number) {
    scrollTo({ top, behavior: 'instant' });
  }

  get rests(): readonly Rest[] {
    return this.#stops.rests;
  }

  prepare(): void {
    // La portada siempre está lista
  }

  depart(): void {
    // La portada siempre está lista
  }
}

/**
 * La ficha de un proyecto: se lee con el scroll normal. Tras el último proyecto hay un final que baja hasta
 * la experiencia. Mientras se lee está recogido, y así la inercia del scroll no entra en él.
 */
export class ViewerTrack implements Track {
  readonly pace = 2.4;
  readonly #dialog: HTMLDialogElement;

  constructor(dialog: HTMLDialogElement) {
    this.#dialog = dialog;
    // Con el teclado se puede llegar al enlace del final
    dialog.addEventListener('focusin', ({ target }) => {
      if (target instanceof Node && this.#ending?.contains(target)) this.depart();
    });
  }

  get isOpen(): boolean {
    return this.#dialog.open;
  }

  get #ending(): HTMLElement | null {
    return this.#dialog.querySelector<HTMLElement>('[data-ending]');
  }

  get #bottom(): number {
    return this.#dialog.scrollHeight - this.#dialog.clientHeight;
  }

  get top(): number {
    return this.#dialog.scrollTop;
  }

  set top(top: number) {
    this.#dialog.scrollTo({ top, behavior: 'instant' });
  }

  get rests(): readonly Rest[] {
    const ending = this.#ending;
    const bottom = this.#bottom;
    if (!ending) return [{ from: 0, to: bottom }];
    const { offsetHeight } = ending;
    if (!offsetHeight) return [{ from: 0, to: bottom }, restAt(bottom + innerHeight)];
    return [{ from: 0, to: bottom - offsetHeight }, restAt(bottom)];
  }

  prepare(): void {
    const ending = this.#ending;
    if (!ending || this.top > this.#bottom - ending.offsetHeight + 1) return;
    ending.style.height = '0';
    ending.style.overflow = 'clip';
  }

  depart(): void {
    this.#ending?.removeAttribute('style');
  }
}
