import { find } from '@/presentation/dom';
import { ABOVE_BOARD, poseAt } from '@/presentation/motion/camera';
import { laptopBox } from '@/presentation/motion/framing';
import type { View } from '@/presentation/motion/geometry';
import { screenQuad } from '@/presentation/motion/laptop';
import { clamp, mix, ramp, smooth } from '@/presentation/motion/math';
import type { Rest } from '@/presentation/motion/rests';
import { restAt, restsToRead } from '@/presentation/motion/rests';
import { settle } from '@/presentation/motion/settle';
import type { Stage } from '@/presentation/motion/stage';
import { Surface } from '@/presentation/motion/surface';
import type { Moment, Scene } from '@/presentation/motion/timeline';
import type { Bar } from './bar';
import { resizeScreen } from './gallery';
import type { Opening } from './opening';

/** Partes de la escena: la cámara entra en la pantalla, se lee y el portátil se cierra. */
const INSIDE = 0.3;
const CLOSING = 0.66;
/** Mientras se lee, si el contacto no cabe entero, el scroll lo mueve. */
const READING = [INSIDE + 0.06, CLOSING - 0.04] as const;
const BAR_HEIGHT = 84;
const MARGIN = 24;
/** Lo que avanza la lectura de una parada a otra: queda algo de lo anterior a la vista. */
const PAGE_SHARE = 0.7;

/** De vuelta a la pantalla para el contacto. Al final, el portátil se cierra. */
export class ContactScene implements Scene {
  readonly section: HTMLElement;
  readonly #stage: Stage;
  readonly #opening: Opening;
  readonly #bar: Bar;
  readonly #screen: Surface;
  readonly #view: HTMLElement;
  readonly #sheet: HTMLElement;
  /** Lo que no cabe, en píxeles. */
  #excess = 0;

  constructor(section: HTMLElement, stage: Stage, opening: Opening, bar: Bar) {
    this.section = section;
    this.#stage = stage;
    this.#opening = opening;
    this.#bar = bar;
    this.#screen = new Surface(find(section, '[data-screen]'));
    this.#view = find(section, '[data-view]');
    this.#sheet = find(section, '[data-sheet]');
  }

  resize(view: View): void {
    resizeScreen(this.#screen, view);
    this.#excess = Math.max(0, this.#sheet.offsetHeight - this.#view.offsetHeight);
  }

  paint({ progress, view, calm }: Moment): void {
    this.#sheet.style.transform = `translateY(${-this.#excess * ramp(progress, ...READING)}px)`;
    const reading = this.#excess > 0 && progress > READING[0] && progress < CLOSING + 0.02;
    if (progress < INSIDE) {
      const step = ABOVE_BOARD.step * (1 - smooth(progress / INSIDE));
      const take = settle({ shot: 'dive', step }, calm);
      const box = laptopBox(view, 1 - smooth(ramp(take.step, 0, 9)));
      this.#stage.show(take, box);
      this.#opening.hide();
      this.#screen.place(take.step < 25 ? screenQuad(poseAt(take), box) : null);
      this.#bar.set(take.step >= 3 ? 'aside' : 'clear');
      return;
    }
    const open = 1 - ramp(progress, CLOSING, 0.97);
    const step = this.#opening.show(open, view, calm, (quad, opacity) =>
      this.#screen.place(quad, opacity),
    );
    this.#bar.set(step > 3 && step < 33.5 ? 'aside' : reading ? 'solid' : 'clear');
  }

  /** El contacto, con más de una parada si no cabe, y el final de la página, con el pie. */
  rests(total: number): readonly Rest[] {
    const pages = this.#excess / (this.#view.offsetHeight * PAGE_SHARE);
    return [...restsToRead(READING[0] * total, READING[1] * total, pages), restAt(total + 1)];
  }

  /** Avance que deja a la vista un campo o un aviso, o `null` si ya se ve. `progress` es el actual. */
  progressToSee(element: HTMLElement, progress: number, view: View): number | null {
    const { top, bottom } = this.#placeInSheet(element);
    const from = ramp(progress, ...READING) * this.#excess;
    const wanted = clamp(from, bottom + MARGIN - view.height, top - BAR_HEIGHT);
    const to = clamp(wanted, 0, this.#excess);
    const inside = progress > INSIDE && progress < CLOSING;
    if (inside && to === from) return null;
    return mix(...READING, this.#excess && to / this.#excess);
  }

  /** Sitio de un elemento dentro de la hoja, sin contar cómo se ve ahora. */
  #placeInSheet(element: HTMLElement): { top: number; bottom: number } {
    let top = 0;
    let node: HTMLElement | null = element;
    while (node && node !== this.#sheet) {
      top += node.offsetTop;
      node = node.offsetParent instanceof HTMLElement ? node.offsetParent : null;
    }
    return { top, bottom: top + element.offsetHeight };
  }

  leave(): void {
    this.#opening.hide();
    this.#screen.hide();
  }

  release(): void {
    this.#screen.release();
    this.#sheet.removeAttribute('style');
  }
}
