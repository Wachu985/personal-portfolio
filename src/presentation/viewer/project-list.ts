/** Lo que la ficha de un proyecto necesita de la lista de la que sale. Un proyecto se nombra por su dirección. */
export interface ProjectList {
  /** Si se puede abrir una ficha encima. Si no, se va a la página del proyecto. */
  readonly ready: boolean;
  /** La foto de un proyecto en la lista. */
  thumbnail(path: string): HTMLElement | null;
  /** Deja el foco en un proyecto, sin mover la lista. El marco solo hace falta con teclado. */
  focus(path: string, withOutline: boolean): void;
  /** Lleva la lista hasta un proyecto. */
  reveal(path: string): void;
  /** Si la lista se ha ido lejos de un proyecto, la devuelve a él. */
  hold(path: string): void;
  /** Cuánto se ve la lista detrás, de 0 a 1. */
  fade(visible: number): void;
  /** Baja desde el último proyecto (0) hasta la experiencia (1). */
  descend(progress: number): void;
  /** Acaba la bajada y deja el foco en la experiencia. */
  land(): void;
}
