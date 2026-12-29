import { clamp, mix, smooth } from '@/presentation/motion/math';
import type { Direction, Rest } from '@/presentation/motion/rests';
import { entryOf, freeStretch, nextRest, restAt } from '@/presentation/motion/rests';
import { WheelGesture } from '@/presentation/motion/wheel-gesture';
import type { Stops, Track } from './scroll-tracks';
import { PageTrack, ViewerTrack } from './scroll-tracks';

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

const WHEEL_THRESHOLD = 8;
const TOUCH_THRESHOLD = 24;
const NEAR = 0.3;
const EDGE = 0.05;
const DURATION = { base: 0.55, perScreen: 0.38, min: 0.8, max: 2.2 };
const SILENCE = 250;
const LINE = 18;
const SMALLEST_KEYBOARD = 120;

const DOWN_KEYS = ['ArrowDown', 'PageDown', ' '];
const UP_KEYS = ['ArrowUp', 'PageUp'];
const JUMP_KEYS = ['Home', 'End'];

const directionOf = (delta: number): Direction => (delta > 0 ? 1 : -1);
const ease = (amount: number): number => smooth(amount ** 0.75);

function directionOfKey({ key, shiftKey }: KeyboardEvent): Direction | null {
  if (UP_KEYS.includes(key) || (key === ' ' && shiftKey)) return -1;
  return DOWN_KEYS.includes(key) ? 1 : null;
}

function belongsElsewhere(target: EventTarget | null, direction: Direction): boolean {
  const visible = visualViewport?.height ?? innerHeight;
  if (visualViewport?.scale === 1 && innerHeight - visible > SMALLEST_KEYBOARD) return true;
  const text = target instanceof Element ? target.closest('textarea') : null;
  if (!text) return false;
  const room =
    direction > 0 ? text.scrollHeight - text.clientHeight - text.scrollTop : text.scrollTop;
  return room > 1;
}

export class SectionScroll {
  readonly #stops: Stops;
  readonly #page: PageTrack;
  readonly #viewer: ViewerTrack;
  readonly #wheel = new WheelGesture();
  #mode: Mode = 'free';
  #flight: Flight | null = null;
  #moved = 0;
  #limits: Rest | null = null;
  #aliveUntil = 0;
  #touch: { readonly x: number; readonly y: number } | null = null;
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
    if (!event.repeat) this.#begin(direction);
    if (this.#mode === 'free') return;
    event.preventDefault();
    this.#commit(direction);
  }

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

  #stayInside(): void {
    const isAlive = performance.now() < this.#aliveUntil;
    if (!this.#limits || !isAlive || this.#flight || this.#viewer.isOpen) return;
    this.#keepAlive();
    const { from, to } = this.#limits;
    const { top } = this.#page;
    if (top < from - 1 || top > to + 1) this.#page.top = clamp(top, from, to);
  }
}
