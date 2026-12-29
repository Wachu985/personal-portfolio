import { find, findAll } from '@/presentation/dom';
import type { ClockStore } from '@/presentation/motion/drift-clock';
import { DriftClock } from '@/presentation/motion/drift-clock';
import { Dust } from '@/presentation/motion/dust';
import { laptopBox } from '@/presentation/motion/framing';
import type { View } from '@/presentation/motion/geometry';
import { Loop } from '@/presentation/motion/loop';
import { readingSpace } from '@/presentation/motion/stage';

export interface Director {
  resize(view: View): void;
  step(seconds: number): boolean;
}

const STORE_KEY = 'backdrop';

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
      return;
    }
  },
};

const stillStore: ClockStore = {
  read: () => JSON.stringify({ lost: 0, stoppedAt: 0 }),
  write: () => undefined,
};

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

  direct(director: Director | null): void {
    this.#director = director;
    this.measure(true);
  }

  wake(): void {
    this.#loop.wake();
  }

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
    this.#frame(0);
    this.wake();
  }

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

export function openBackdrop(): Backdrop {
  if (!backdrop) {
    const moving = document.documentElement.classList.contains('moving');
    backdrop = new Backdrop(find<HTMLCanvasElement>(document, '[data-dust]'), moving);
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () =>
      location.reload(),
    );
  }
  return backdrop;
}
