import type { View } from './geometry';
import { clamp } from './math';
import type { Rest } from './rests';

export interface Moment {
  /** Lo que se ha bajado desde el principio de la escena, en altos de ventana. */
  readonly screens: number;
  /** Lo que dura la escena, en altos de ventana. */
  readonly total: number;
  /** Lo mismo que `screens`, de 0 a 1. */
  readonly progress: number;
  readonly view: View;
  /** 1 cuando el scroll lleva un momento quieto: la imagen se posa en un fotograma limpio. */
  readonly calm: number;
}

/** Lo que se ve mientras una sección está arriba del todo. */
export interface Scene {
  readonly section: HTMLElement;
  paint(moment: Moment): void;
  /** Dónde se detiene quien va de parada en parada, en altos de ventana. `total` es lo que dura. */
  rests(total: number): readonly Rest[];
  /** Recoge lo suyo antes de que entre otra escena. */
  leave(): void;
}

interface Stretch {
  readonly scene: Scene;
  readonly start: number;
  readonly length: number;
}

const FOLLOW_SPEED = 9;
/** Un salto más largo viene de un enlace o de una tecla: se llega sin recorrerlo. */
const JUMP = 2.5;

/**
 * Une el scroll con las escenas, una por sección. El scroll es el del navegador; aquí solo se suaviza lo
 * que se dibuja.
 */
export class Timeline {
  readonly #scenes: readonly Scene[];
  #stretches: readonly Stretch[] = [];
  #current: Scene | null = null;
  #view: View = { width: 1, height: 1 };
  #position = 0;
  #calm = 0;

  constructor(scenes: readonly Scene[]) {
    this.#scenes = scenes;
  }

  /** Vuelve a medir las secciones. La última acaba al llegar al fondo; las demás, donde empieza otra. */
  measure(view: View): void {
    this.#view = view;
    this.#stretches = this.#scenes.map((scene, index) => {
      const { top, height } = scene.section.getBoundingClientRect();
      const isLast = index === this.#scenes.length - 1;
      return {
        scene,
        // Un enlace a una sección deja el scroll en píxeles enteros
        start: Math.floor(top + scrollY),
        length: Math.max(1, isLast ? height - view.height : height),
      };
    });
  }

  /** Avanza hacia donde está el scroll. Devuelve si le queda camino. */
  step(seconds: number): boolean {
    const gap = scrollY - this.#position;
    const jumps = Math.abs(gap) > this.#view.height * JUMP;
    this.#position = jumps
      ? scrollY
      : this.#position + gap * (1 - Math.exp(-seconds * FOLLOW_SPEED));
    if (Math.abs(scrollY - this.#position) < 0.4) this.#position = scrollY;
    const still = this.#position === scrollY;
    this.#calm = clamp(this.#calm + (still ? seconds / 0.22 : -seconds / 0.08));
    this.paint();
    return !still || this.#calm < 1;
  }

  paint(): void {
    const stretch =
      this.#stretches.findLast(({ start }) => start <= this.#position) ?? this.#stretches[0];
    if (!stretch) return;
    const { scene, start, length } = stretch;
    if (scene !== this.#current) {
      this.#current?.leave();
      this.#current = scene;
    }
    const offset = this.#position - start;
    scene.paint({
      screens: offset / this.#view.height,
      total: length / this.#view.height,
      progress: clamp(offset / length),
      view: this.#view,
      calm: this.#calm,
    });
  }

  /** Las paradas de todas las escenas, en píxeles de scroll y sin pasar del final de la página. */
  get rests(): readonly Rest[] {
    const { height } = this.#view;
    const bottom = document.documentElement.scrollHeight - innerHeight;
    const place = (start: number, screens: number): number =>
      Math.min(bottom, start + screens * height);
    return this.#stretches.flatMap(({ scene, start, length }) =>
      scene
        .rests(length / height)
        .map(({ from, to }) => ({ from: place(start, from), to: place(start, to) })),
    );
  }

  /** Punto del scroll en el que una escena lleva bajados tantos altos de ventana. */
  scrollAtScreens(scene: Scene, screens: number): number {
    return (this.#stretchOf(scene)?.start ?? 0) + screens * this.#view.height;
  }

  /** Punto del scroll en el que una escena va por un avance de 0 a 1. */
  scrollAt(scene: Scene, progress: number): number {
    const stretch = this.#stretchOf(scene);
    return stretch ? stretch.start + progress * stretch.length : 0;
  }

  /** Avance de una escena donde está ahora el scroll. Fuera de ella es menor que 0 o mayor que 1. */
  progressOf(scene: Scene): number {
    const stretch = this.#stretchOf(scene);
    return stretch ? (scrollY - stretch.start) / stretch.length : 0;
  }

  #stretchOf(scene: Scene): Stretch | undefined {
    return this.#stretches.find((stretch) => stretch.scene === scene);
  }

  /** Dónde está ahora el scroll, para volver después de medir otra vez. */
  bookmark(): { readonly scene: Scene; readonly progress: number } | null {
    const stretch = this.#stretches.findLast(({ start }) => start <= scrollY);
    return stretch ? { scene: stretch.scene, progress: this.progressOf(stretch.scene) } : null;
  }

  /** Sale de la escena actual. Al volver a pintar se entra otra vez. */
  stop(): void {
    this.#current?.leave();
    this.#current = null;
  }
}
