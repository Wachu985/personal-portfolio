import { find, findAll } from '@/presentation/dom';
import { laptopBox } from '@/presentation/motion/framing';
import type { Quad, View } from '@/presentation/motion/geometry';
import { clamp } from '@/presentation/motion/math';
import { Surface } from '@/presentation/motion/surface';

/** La pantalla asoma un poco por fuera de la ventana cuando la cámara está dentro. */
const OVERSCAN = { width: 1.0215, height: 1.0542 };
/** Metros que se corren las motas cuando el carril avanza un ancho de imagen: van más despacio que él. */
const PARALLAX = 0.19;

/** Una página de la web dentro de la pantalla del portátil. */
export function resizeScreen(screen: Surface, view: View): void {
  const { width, height } = laptopBox(view, 1);
  screen.resize({ width: width * OVERSCAN.width, height: height * OVERSCAN.height });
}

/** La lista de proyectos dentro de la pantalla: un carril que avanza de lado, tenga los que tenga. */
export class Gallery {
  readonly #screen: Surface;
  readonly #view: HTMLElement;
  readonly #rail: HTMLElement;
  readonly #items: readonly HTMLElement[];
  #travel = 0;
  #parallax = 0;
  #window: View = { width: 1, height: 1 };

  constructor(section: HTMLElement) {
    this.#screen = new Surface(find(section, '[data-screen]'));
    this.#view = find(section, '[data-view]');
    this.#rail = find(section, '[data-rail]');
    this.#items = findAll(this.#rail, 'li');
  }

  resize(view: View): void {
    this.#window = view;
    resizeScreen(this.#screen, view);
    this.#travel = Math.max(0, this.#rail.scrollWidth - view.width);
    this.#parallax = (this.#travel / laptopBox(view, 1).width) * PARALLAX;
  }

  /** Coloca la pantalla con el carril avanzado de 0 a 1. Devuelve cuánto se corren las motas. */
  show(quad: Quad | null, travelled: number, opacity = 1): number {
    this.#screen.place(quad, opacity);
    this.#rail.style.transform = `translateX(${-this.#travel * travelled}px)`;
    return this.#parallax * travelled;
  }

  hide(): void {
    this.#screen.hide();
  }

  /** Aparta la lista de 0 a 1 mientras se lee un proyecto encima. */
  fade(visible: number): void {
    this.#view.style.opacity = visible < 1 ? String(visible) : '';
  }

  /** Cuánto tiene que avanzar el carril, de 0 a 1, para dejar un proyecto en el centro. */
  travelTo(item: HTMLElement): number {
    const center = item.offsetLeft + item.offsetWidth / 2;
    return clamp((center - this.#window.width / 2) / Math.max(1, this.#travel));
  }

  /** Si hay más proyectos de los que caben a la vez. */
  get travels(): boolean {
    return this.#travel > 0;
  }

  get lastItem(): HTMLElement | undefined {
    return this.#items.at(-1);
  }

  /** Si todas las tarjetas caben en este alto. */
  fits(height: number): boolean {
    return this.#items.every((item) => item.offsetHeight <= height);
  }

  release(): void {
    this.#screen.release();
    this.#rail.removeAttribute('style');
    this.#view.removeAttribute('style');
  }
}
