import { describe, expect, it } from 'vitest';
import { loadingOrder } from '@/presentation/motion/frame-sequence';
import type { Quad } from '@/presentation/motion/geometry';
import { convexHull, perspectiveMatrix } from '@/presentation/motion/geometry';
import { settle } from '@/presentation/motion/settle';

function project(matrix: string, x: number, y: number): [number, number] {
  const values = matrix.slice('matrix3d('.length, -1).split(',').map(Number);
  const at = (index: number): number => values[index] ?? NaN;
  const w = at(3) * x + at(7) * y + at(15);
  return [(at(0) * x + at(4) * y + at(12)) / w, (at(1) * x + at(5) * y + at(13)) / w];
}

describe('surfaces in perspective', () => {
  it.each<{ name: string; quad: Quad }>([
    {
      name: 'facing the viewer',
      quad: [
        [10, 20],
        [410, 20],
        [410, 320],
        [10, 320],
      ],
    },
    {
      name: 'tilted',
      quad: [
        [120, 60],
        [900, 90],
        [1010, 640],
        [40, 580],
      ],
    },
  ])('the four corners land in place: $name', ({ quad }) => {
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

  it('the outline wraps the points and leaves out the inner ones', () => {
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

describe('frames', () => {
  it.each([1, 2, 23, 71, 79])('out of %i, every frame is requested exactly once', (total) => {
    const order = loadingOrder(total);
    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: total }, (_, i) => i));
    expect(order[0]).toBe(0);
  });

  it('settles on a clean frame when the scroll stops', () => {
    for (const step of [0, 3.1, 7.26, 11.74]) {
      expect((settle({ shot: 'open', step }, 1).step * 2) % 1).toBe(0);
    }
  });

  it('never drifts more than half a frame while moving', () => {
    for (let step = 0; step < 5; step += 0.01) {
      expect(Math.abs(settle({ shot: 'open', step }, 0).step - step)).toBeLessThan(0.25);
    }
  });
});
