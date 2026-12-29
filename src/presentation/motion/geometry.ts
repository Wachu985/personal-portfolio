import { mix } from './math';

export interface View {
  readonly width: number;
  readonly height: number;
}

export interface Box extends View {
  readonly x: number;
  readonly y: number;
}

export type Point = readonly [number, number];

/** Esquinas en el sentido del reloj, desde arriba a la izquierda. */
export type Quad = readonly [Point, Point, Point, Point];

export const isPortrait = ({ width, height }: View): boolean => width < height;

export const centered = (view: View, { width, height }: View): Box => ({
  x: (view.width - width) / 2,
  y: (view.height - height) / 2,
  width,
  height,
});

export const mixBox = (from: Box, to: Box, amount: number): Box => ({
  x: mix(from.x, to.x, amount),
  y: mix(from.y, to.y, amount),
  width: mix(from.width, to.width, amount),
  height: mix(from.height, to.height, amount),
});

/** `matrix3d` que coloca un rectángulo sobre cuatro esquinas, con su perspectiva. */
export function perspectiveMatrix({ width, height }: View, quad: Quad): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  const divisor = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / divisor;
  const h = (dx1 * sy - sx * dy1) / divisor;
  const columns = [
    [(x1 - x0 + g * x1) / width, (y1 - y0 + g * y1) / width, 0, g / width],
    [(x3 - x0 + h * x3) / height, (y3 - y0 + h * y3) / height, 0, h / height],
    [0, 0, 1, 0],
    [x0, y0, 0, 1],
  ];
  return `matrix3d(${columns
    .flat()
    .map((value) => Number(value.toFixed(8)))
    .join(',')})`;
}

/** Rodea una nube de puntos con el polígono convexo más pequeño. */
export function convexHull(points: readonly Point[]): Point[] {
  if (points.length < 3) return [];
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (ordered: readonly Point[]): Point[] => {
    const side: Point[] = [];
    for (const point of ordered) {
      for (;;) {
        const last = side.at(-1);
        const previous = side.at(-2);
        if (!last || !previous) break;
        const turn =
          (last[0] - previous[0]) * (point[1] - previous[1]) -
          (last[1] - previous[1]) * (point[0] - previous[0]);
        if (turn > 0) break;
        side.pop();
      }
      side.push(point);
    }
    side.pop();
    return side;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}
