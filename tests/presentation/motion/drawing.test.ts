import { describe, expect, it } from 'vitest';
import { loadingOrder } from '@/presentation/motion/frame-sequence';
import type { Quad } from '@/presentation/motion/geometry';
import { convexHull, perspectiveMatrix } from '@/presentation/motion/geometry';
import { settle } from '@/presentation/motion/settle';

/** Aplica una `matrix3d` a un punto del plano, como hace el navegador. */
function project(matrix: string, x: number, y: number): [number, number] {
  const values = matrix.slice('matrix3d('.length, -1).split(',').map(Number);
  const at = (index: number): number => values[index] ?? NaN;
  const w = at(3) * x + at(7) * y + at(15);
  return [(at(0) * x + at(4) * y + at(12)) / w, (at(1) * x + at(5) * y + at(13)) / w];
}

describe('superficies en perspectiva', () => {
  it.each<{ name: string; quad: Quad }>([
    {
      name: 'de frente',
      quad: [
        [10, 20],
        [410, 20],
        [410, 320],
        [10, 320],
      ],
    },
    {
      name: 'inclinada',
      quad: [
        [120, 60],
        [900, 90],
        [1010, 640],
        [40, 580],
      ],
    },
  ])('las cuatro esquinas caen en su sitio: $name', ({ quad }) => {
    const matrix = perspectiveMatrix({ width: 1440, height: 900 }, quad);
    const corners = [
      [0, 0],
      [1440, 0],
      [1440, 900],
      [0, 900],
    ] as const;
    corners.forEach(([x, y], index) => {
      const [left, top] = project(matrix, x, y);
      expect(left).toBeCloseTo(quad[index]?.[0] ?? NaN, 0);
      expect(top).toBeCloseTo(quad[index]?.[1] ?? NaN, 0);
    });
  });

  it('la silueta rodea los puntos y deja fuera los de dentro', () => {
    const hull = convexHull([
      [0, 0],
      [4, 0],
      [2, 1],
      [4, 4],
      [0, 4],
      [1, 2],
    ]);
    expect(hull).toHaveLength(4);
    expect(hull).not.toContainEqual([2, 1]);
  });
});

describe('fotogramas', () => {
  it.each([1, 2, 23, 71, 79])('de %i, se piden todos y cada uno una vez', (total) => {
    const order = loadingOrder(total);
    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: total }, (_, i) => i));
    expect(order[0]).toBe(0);
  });

  it('con el scroll quieto se queda en un fotograma limpio', () => {
    for (const step of [0, 3.1, 7.26, 11.74]) {
      expect((settle({ shot: 'open', step }, 1).step * 2) % 1).toBe(0);
    }
  });

  it('en movimiento nunca se aparta más de medio fotograma', () => {
    for (let step = 0; step < 5; step += 0.01) {
      expect(Math.abs(settle({ shot: 'open', step }, 0).step - step)).toBeLessThan(0.25);
    }
  });
});
