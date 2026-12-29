import { describe, expect, it } from 'vitest';
import { chipOfStop, leaveBoard, stopAt, takeOfStop } from '@/presentation/motion/board-tour';
import { ABOVE_BOARD, poseAt, SHOT_STEPS } from '@/presentation/motion/camera';

const COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 12];

describe('board tour', () => {
  it('goes back and forth over the four chips', () => {
    expect(Array.from({ length: 9 }, (_, stop) => chipOfStop(stop))).toEqual([
      0, 1, 2, 3, 2, 1, 0, 1, 2,
    ]);
  });

  it.each(COUNTS)('with %i jobs it starts at the first and ends at the last', (count) => {
    expect(stopAt(0, count)).toBe(0);
    expect(stopAt(1, count)).toBe(count - 1);
  });

  it.each(COUNTS)('with %i jobs it stops at all of them and never goes back', (count) => {
    const stops = Array.from({ length: 1001 }, (_, index) => stopAt(index / 1000, count));
    for (let stop = 0; stop < count; stop++) {
      const still = stops.filter((value) => value === stop).length;
      expect(still / stops.length).toBeGreaterThan(0.4 / count);
    }
    expect(stops).toEqual([...stops].sort((a, b) => a - b));
  });

  it.each(COUNTS)('with %i jobs it leaves from the camera position, without jumps', (count) => {
    const before = poseAt(takeOfStop(count - 1)).position;
    const after = poseAt(leaveBoard(0, count).take).position;
    after.forEach((value, axis) => {
      expect(value).toBeCloseTo(before[axis] ?? NaN, 6);
    });
  });

  it.each(COUNTS)('with %i jobs it ends with the whole board in view', (count) => {
    const { take, away } = leaveBoard(1, count);
    expect(away).toBe(1);
    expect([ABOVE_BOARD, { shot: 'retreat', step: SHOT_STEPS.retreat }]).toContainEqual(take);
  });
});
