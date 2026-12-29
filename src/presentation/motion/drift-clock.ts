export interface ClockStore {
  read(): string | null;
  write(value: string): void;
}

interface ClockState {
  lost: number;
  stoppedAt: number | null;
}

const freshState = (): ClockState => ({ lost: 0, stoppedAt: null });

function parse(text: string | null): ClockState {
  try {
    const value = JSON.parse(text ?? '') as Partial<ClockState>;
    const { lost, stoppedAt } = value;
    if (typeof lost === 'number' && (stoppedAt === null || typeof stoppedAt === 'number')) {
      return { lost, stoppedAt };
    }
    return freshState();
  } catch {
    return freshState();
  }
}

export class DriftClock {
  readonly #store: ClockStore;
  readonly #now: () => number;
  readonly #state: ClockState;

  constructor(store: ClockStore, now: () => number = Date.now) {
    this.#store = store;
    this.#now = now;
    this.#state = parse(store.read());
  }

  get stopped(): boolean {
    return this.#state.stoppedAt !== null;
  }

  get seconds(): number {
    return ((this.#state.stoppedAt ?? this.#now()) - this.#state.lost) / 1000;
  }

  toggle(): void {
    const { stoppedAt } = this.#state;
    if (stoppedAt === null) this.#state.stoppedAt = this.#now();
    else {
      this.#state.lost += this.#now() - stoppedAt;
      this.#state.stoppedAt = null;
    }
    this.#store.write(JSON.stringify(this.#state));
  }
}
