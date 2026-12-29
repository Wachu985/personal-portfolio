import type { Quad, View } from './geometry';
import { perspectiveMatrix } from './geometry';

/** Si se ve más pequeño que esto, está lejos: sus enlaces serían diminutos y no se pueden pulsar. */
const CLOSE_ENOUGH = 0.97;

/**
 * Un trozo de la página colocado sobre el portátil con la misma perspectiva que la imagen. Escondido
 * sigue en su sitio para el teclado y los lectores de pantalla: solo es transparente.
 */
export class Surface {
  readonly element: HTMLElement;
  #size: View = { width: 1, height: 1 };

  constructor(element: HTMLElement) {
    this.element = element;
    this.hide();
  }

  resize(size: View): void {
    this.#size = size;
    Object.assign(this.element.style, {
      position: 'fixed',
      inset: '0 auto auto 0',
      width: `${size.width}px`,
      height: `${size.height}px`,
      transformOrigin: '0 0',
    });
  }

  place(quad: Quad | null, opacity = 1): void {
    if (!quad || opacity <= 0) {
      this.hide();
      return;
    }
    const [[left], [right]] = quad;
    this.element.style.transform = perspectiveMatrix(this.#size, quad);
    this.element.style.opacity = String(opacity);
    this.element.toggleAttribute('data-away', right - left < this.#size.width * CLOSE_ENOUGH);
  }

  hide(): void {
    this.element.style.opacity = '0';
    this.element.setAttribute('data-away', '');
  }

  /** Quita todo lo que ha puesto. */
  release(): void {
    this.element.removeAttribute('style');
    this.element.removeAttribute('data-away');
  }
}
