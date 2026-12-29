export interface ProjectList {
  readonly ready: boolean;
  thumbnail(path: string): HTMLElement | null;
  focus(path: string, withOutline: boolean): void;
  reveal(path: string): void;
  hold(path: string): void;
  fade(visible: number): void;
  descend(progress: number): void;
  land(): void;
}
