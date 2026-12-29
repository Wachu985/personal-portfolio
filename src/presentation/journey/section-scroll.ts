import { clamp, mix, smooth } from '@/presentation/motion/math';
import type { Direction, Rest } from '@/presentation/motion/rests';
import { entryOf, freeStretch, nextRest, restAt } from '@/presentation/motion/rests';
import { WheelGesture } from '@/presentation/motion/wheel-gesture';
import type { Stops, Track } from './scroll-tracks';
import { PageTrack, ViewerTrack } from './scroll-tracks';

/**
 * Qué se hace con el gesto actual: `free`, el scroll normal; `ready`, cambiar de sección en cuanto se vea
 * que va en serio; `held`, nada más, porque ya la ha cambiado.
 */
type Mode = 'free' | 'ready' | 'held';

interface Flight {
  readonly track: Track;
  readonly index: number;
  readonly direction: Direction;
  readonly origin: number;
  readonly startedAt: number;
  readonly duration: number;
  readonly windowHeight: number;
}

/** Píxeles que hay que mover para que cuente como gesto. */
const WHEEL_THRESHOLD = 8;
const TOUCH_THRESHOLD = 24;
/** Una parada a menos de esto, en altos de ventana, es la que ya se está viendo. */
const NEAR = 0.3;
/** Con menos sitio que esto, en altos de ventana, un tramo libre ya se ha terminado. */
const EDGE = 0.05;
/** Segundos de una animación según los altos de ventana que recorre. */
const DURATION = { base: 0.55, perScreen: 0.38, min: 0.8, max: 2.2 };
/** Milisegundos sin noticias de un gesto para darlo por terminado, con su inercia. */
const SILENCE = 250;
/** Lo que mide una línea cuando la rueda cuenta en líneas. */
const LINE = 18;
/** Menos que esto, en píxeles, es una barra del navegador y no el teclado del móvil. */
const SMALLEST_KEYBOARD = 120;

const DOWN_KEYS = ['ArrowDown', 'PageDown', ' '];
const UP_KEYS = ['ArrowUp', 'PageUp'];
const JUMP_KEYS = ['Home', 'End'];

const directionOf = (delta: number): Direction => (delta > 0 ? 1 : -1);
/** Arranca con más decisión de la que frena. */
const ease = (amount: number): number => smooth(amount ** 0.75);

function directionOfKey({ key, shiftKey }: KeyboardEvent): Direction | null {
  if (UP_KEYS.includes(key) || (key === ' ' && shiftKey)) return -1;
  return DOWN_KEYS.includes(key) ? 1 : null;
}

/** Si el gesto es de otro: un texto largo a medio escribir o el teclado del móvil. */
function belongsElsewhere(target: EventTarget | null, direction: Direction): boolean {
  const visible = visualViewport?.height ?? innerHeight;
  if (visualViewport?.scale === 1 && innerHeight - visible > SMALLEST_KEYBOARD) return true;
  const text = target instanceof Element ? target.closest('textarea') : null;
  if (!text) return false;
  const room =
    direction > 0 ? text.scrollHeight - text.clientHeight - text.scrollTop : text.scrollTop;
  return room > 1;
}

/**
 * Un gesto de scroll, corto o largo, lleva hasta la parada siguiente con la animación entera. En los tramos
 * libres el scroll es el del navegador, y al llegar al borde se detiene hasta el gesto siguiente.
 */
export class SectionScroll {
  readonly #stops: Stops;
  readonly #page: PageTrack;
  readonly #viewer: ViewerTrack;
  readonly #wheel = new WheelGesture();
  #mode: Mode = 'free';
  #flight: Flight | null = null;
  #moved = 0;
  /** Tramo de la portada del que no se puede salir con el gesto actual. */
  #limits: Rest | null = null;
  /** Hasta cuándo dura el gesto actual si no llegan más noticias. */
  #aliveUntil = 0;
  /** El dedo recién apoyado, hasta que se sabe hacia dónde va. */
  #touch: { readonly x: number; readonly y: number } | null = null;
  /** Altura a la que se apoyó. */
  #touchedAt = 0;

  constructor(stops: Stops, viewer: HTMLDialogElement) {
    this.#stops = stops;
    this.#page = new PageTrack(stops);
    this.#viewer = new ViewerTrack(viewer);
    const active = { passive: false };
    addEventListener('wheel', (event) => this.#onWheel(event), active);
    addEventListener('touchstart', (event) => this.#onTouchStart(event), { passive: true });
    addEventListener('touchmove', (event) => this.#onTouchMove(event), active);
    addEventListener('keydown', (event) => this.#onKey(event));
    addEventListener('scroll', () => this.#stayInside(), { passive: true });
    addEventListener('resize', () => (this.#limits = null));
    // Un enlace, el foco o el historial llevan a donde quieran, también a mitad de una animación
    addEventListener('click', ({ target }) => {
      if (!(target instanceof Element) || !target.closest('a')) return;
      this.#limits = null;
      this.#giveWay();
    });
    for (const name of ['focusin', 'hashchange', 'popstate']) {
      addEventListener(name, () => this.#giveWay());
    }
  }

  get #track(): Track {
    return this.#viewer.isOpen ? this.#viewer : this.#page;
  }

  /** Otro mueve la portada. La bajada de la ficha sigue: al acabar es ella la que cambia el foco. */
  #giveWay(): void {
    if (this.#flight?.track === this.#page) this.#flight = null;
  }

  #keepAlive(): void {
    this.#aliveUntil = performance.now() + SILENCE;
  }

  #onWheel(event: WheelEvent): void {
    const { deltaX, deltaY, deltaMode, ctrlKey } = event;
    if (!this.#stops.running || ctrlKey || Math.abs(deltaX) >= Math.abs(deltaY)) return;
    const delta = deltaMode === WheelEvent.DOM_DELTA_PIXEL ? deltaY : deltaY * LINE;
    const direction = directionOf(delta);
    const starts = this.#wheel.starts(delta, event.timeStamp);
    this.#keepAlive();
    if (belongsElsewhere(event.target, direction)) {
      this.#ignore();
      return;
    }
    if (starts) this.#begin(direction);
    if (this.#mode === 'free') return;
    if (event.cancelable) event.preventDefault();
    this.#moved += Math.abs(delta);
    if (this.#moved >= WHEEL_THRESHOLD) this.#commit(direction);
  }

  #onTouchStart({ touches }: TouchEvent): void {
    const finger = touches[0];
    this.#touch = finger && touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
    this.#mode = 'held';
    this.#limits = null;
  }

  #onTouchMove(event: TouchEvent): void {
    const finger = event.touches[0];
    if (!this.#stops.running || !finger || event.touches.length > 1) return;
    // La ficha ya se ha quedado con él
    if (event.defaultPrevented) return;
    this.#keepAlive();
    if (this.#touch) {
      const across = Math.abs(finger.clientX - this.#touch.x);
      const along = this.#touch.y - finger.clientY;
      if (!along && !across) return;
      const direction = directionOf(along);
      if (belongsElsewhere(event.target, direction)) {
        this.#ignore();
        this.#mode = 'free';
      } else if (across > Math.abs(along)) this.#mode = 'free';
      else this.#begin(direction);
      this.#touchedAt = this.#touch.y;
      this.#touch = null;
    }
    if (this.#mode === 'free') return;
    if (event.cancelable) event.preventDefault();
    const along = this.#touchedAt - finger.clientY;
    if (Math.abs(along) >= TOUCH_THRESHOLD) this.#commit(directionOf(along));
  }

  #onKey(event: KeyboardEvent): void {
    const { key, target, altKey, ctrlKey, metaKey } = event;
    if (JUMP_KEYS.includes(key)) this.#giveWay();
    const direction = directionOfKey(event);
    if (!direction || altKey || ctrlKey || metaKey) return;
    if (!this.#stops.running || event.defaultPrevented) return;
    const isField = target instanceof Element && target.matches('input, textarea, select');
    const isPress = key === ' ' && target instanceof Element && target.matches('button');
    if (isField || isPress || belongsElsewhere(target, direction)) return;
    this.#keepAlive();
    // Con la tecla apretada llegan más avisos, que son del mismo gesto
    if (!event.repeat) this.#begin(direction);
    if (this.#mode === 'free') return;
    event.preventDefault();
    this.#commit(direction);
  }

  /** El gesto es de otro. Lo que le quede de inercia no debe mover la página. */
  #ignore(): void {
    this.#mode = 'held';
    this.#limits = null;
  }

  #begin(direction: Direction): void {
    this.#moved = 0;
    if (this.#flight) {
      this.#mode = 'held';
      return;
    }
    const track = this.#track;
    track.prepare();
    const { rests, top } = track;
    const stretch = freeStretch(rests, top, direction, EDGE * innerHeight);
    const next = nextRest(rests, top, direction, NEAR * innerHeight);
    this.#limits = track === this.#page ? stretch : null;
    this.#mode = stretch || next === null ? 'free' : 'ready';
  }

  #commit(direction: Direction): void {
    if (this.#mode !== 'ready') return;
    this.#mode = 'held';
    const track = this.#track;
    track.depart();
    const { rests, top, pace } = track;
    const index = nextRest(rests, top, direction, NEAR * innerHeight);
    const rest = index === null ? undefined : rests[index];
    if (index === null || !rest) return;
    const screens = (Math.abs(entryOf(rest, direction) - top) / innerHeight) * pace;
    const { base, perScreen, min, max } = DURATION;
    this.#flight = {
      track,
      index,
      direction,
      origin: top,
      startedAt: performance.now(),
      duration: clamp(base + perScreen * screens, min, max) * 1000,
      windowHeight: innerHeight,
    };
    requestAnimationFrame((now) => this.#fly(now));
  }

  #fly(now: number): void {
    const flight = this.#flight;
    if (!flight) return;
    const { track, index, direction, origin, startedAt, duration, windowHeight } = flight;
    const rest = track.rests[index];
    // La ficha se cierra sola al terminar la bajada, y puede abrirse a mitad de otra animación
    if (!rest || !this.#stops.running || track !== this.#track) {
      this.#arrive();
      return;
    }
    const isCut = innerHeight !== windowHeight;
    const progress = isCut ? 1 : clamp((now - startedAt) / duration);
    track.top = mix(origin, entryOf(rest, direction), ease(progress));
    if (progress < 1) requestAnimationFrame((next) => this.#fly(next));
    else this.#arrive();
  }

  #arrive(): void {
    this.#flight = null;
    this.#limits = this.#viewer.isOpen ? null : restAt(this.#page.top);
  }

  /** La inercia no saca de una parada ni de un tramo libre: para salir hace falta otro gesto. */
  #stayInside(): void {
    const isAlive = performance.now() < this.#aliveUntil;
    if (!this.#limits || !isAlive || this.#flight || this.#viewer.isOpen) return;
    this.#keepAlive();
    const { from, to } = this.#limits;
    const { top } = this.#page;
    if (top < from - 1 || top > to + 1) this.#page.top = clamp(top, from, to);
  }
}
