/** Cómo se ve la barra de arriba: sin fondo, con fondo para leer debajo o apartada. */
export type BarState = 'clear' | 'solid' | 'aside';

export interface Bar {
  set(state: BarState): void;
  release(): void;
}

export const createBar = (element: HTMLElement): Bar => ({
  set: (state) => {
    if (element.dataset['bar'] !== state) element.dataset['bar'] = state;
  },
  release: () => {
    delete element.dataset['bar'];
  },
});
