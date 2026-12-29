import { find, findAll } from '@/presentation/dom';
import { laptopBox } from '@/presentation/motion/framing';
import type { Quad, View } from '@/presentation/motion/geometry';
import { clamp } from '@/presentation/motion/math';
import { Surface } from '@/presentation/motion/surface';

const OVERSCAN = { width: 1.0215, height: 1.0542 };
const PARALLAX = 0.19;

export function resizeScreen(screen: Surface, view: View): void {
  const { width, height } = laptopBox(view, 1);
  screen.resize({ width: width * OVERSCAN.width, height: height * OVERSCAN.height });
}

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

  show(quad: Quad | null, travelled: number, opacity = 1): number {
    this.#screen.place(quad, opacity);
    this.#rail.style.transform = `translateX(${-this.#travel * travelled}px)`;
    return this.#parallax * travelled;
  }

  hide(): void {
    this.#screen.hide();
  }

  fade(visible: number): void {
    this.#view.style.opacity = visible < 1 ? String(visible) : '';
  }

  travelTo(item: HTMLElement): number {
    const center = item.offsetLeft + item.offsetWidth / 2;
    return clamp((center - this.#window.width / 2) / Math.max(1, this.#travel));
  }

  get travels(): boolean {
    return this.#travel > 0;
  }

  get lastItem(): HTMLElement | undefined {
    return this.#items.at(-1);
  }

  fits(height: number): boolean {
    return this.#items.every((item) => item.offsetHeight <= height);
  }

  release(): void {
    this.#screen.release();
    this.#rail.removeAttribute('style');
    this.#view.removeAttribute('style');
  }
}
