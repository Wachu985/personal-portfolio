import { find, findAll } from '@/presentation/dom';
import type { ClockStore } from '@/presentation/motion/drift-clock';
import { DriftClock } from '@/presentation/motion/drift-clock';
import { Dust } from '@/presentation/motion/dust';
import { laptopBox } from '@/presentation/motion/framing';
import type { View } from '@/presentation/motion/geometry';
import { Loop } from '@/presentation/motion/loop';
import { readingSpace } from '@/presentation/motion/stage';

/** Quien decide qué se ve detrás de la página en cada momento. */
export interface Director {
  resize(view: View): void;
  /** Prepara un fotograma. Devuelve si necesita otro después. */
  step(seconds: number): boolean;
}

const STORE_KEY = 'fondo';

/** La hora del fondo dura lo que la visita. Si el navegador no deja guardarla, empieza en cada página. */
const visitStore: ClockStore = {
  read: () => {
    try {
      return sessionStorage.getItem(STORE_KEY);
    } catch {
      return null;
    }
  },
  write: (value) => {
    try {
      sessionStorage.setItem(STORE_KEY, value);
    } catch {
      // Sin permiso para guardar, la pausa vale solo en esta página
    }
  },
};

/** Para quien prefiere que nada se mueva: las motas están, pero quietas. */
const stillStore: ClockStore = {
  read: () => JSON.stringify({ lost: 0, stoppedAt: 0 }),
  write: () => undefined,
};

/** El fondo de motas que hay detrás de todas las páginas, y el botón que lo para. */
export class Backdrop {
  readonly dust: Dust;
  readonly #canvas: HTMLCanvasElement;
  readonly #clock: DriftClock;
  readonly #loop = new Loop((seconds) => this.#frame(seconds));
  #director: Director | null = null;
  #view: View = { width: 0, height: 0 };

  constructor(canvas: HTMLCanvasElement, moving: boolean) {
    this.#canvas = canvas;
    this.#clock = new DriftClock(moving ? visitStore : stillStore);
    this.dust = new Dust(canvas, this.#clock);
    this.measure();
    new ResizeObserver(() => this.measure()).observe(canvas);
    document.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('[data-motion-toggle]')) {
        this.#clock.toggle();
        this.refreshToggles();
        this.wake();
      }
    });
    this.refreshToggles();
  }

  /** Cede el fondo a otro director, o con `null` lo deja en calma. */
  direct(director: Director | null): void {
    this.#director = director;
    this.measure(true);
  }

  wake(): void {
    this.#loop.wake();
  }

  /** Vuelve a medir la ventana. Con `force`, también si no ha cambiado: el contenido puede haberlo hecho. */
  measure(force = false): void {
    const { clientWidth: width, clientHeight: height } = this.#canvas;
    if (!force && width === this.#view.width && height === this.#view.height) return;
    this.#view = { width, height };
    this.dust.resize(this.#view, laptopBox(this.#view, 0));
    if (this.#director) this.#director.resize(this.#view);
    else {
      this.dust.shift(0);
      this.dust.place(readingSpace(this.#view));
    }
    // Cambiar de tamaño borra el lienzo: se vuelve a dibujar antes de que se vea
    this.#frame(0);
    this.wake();
  }

  /** Pone al día los botones de pausa, también los que acaban de llegar a la página. */
  refreshToggles(): void {
    for (const toggle of findAll(document, '[data-motion-toggle]')) {
      toggle.setAttribute('aria-pressed', String(this.#clock.stopped));
    }
  }

  #frame(seconds: number): boolean {
    const busy = this.#director?.step(seconds) ?? false;
    return this.dust.render() || busy;
  }
}

let backdrop: Backdrop | null = null;

/** El fondo de esta página: hay uno solo. */
export function openBackdrop(): Backdrop {
  if (!backdrop) {
    const moving = document.documentElement.classList.contains('moving');
    backdrop = new Backdrop(find<HTMLCanvasElement>(document, '[data-dust]'), moving);
    // Si se cambia la preferencia de movimiento con la página abierta, se carga la otra versión
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () =>
      location.reload(),
    );
  }
  return backdrop;
}
