import { describe, expect, it } from 'vitest';
import { progressOfStop, stopAt } from '@/presentation/motion/board-tour';
import { readingAt, restsOfPage } from '@/presentation/motion/pages';
import type { Direction, Rest } from '@/presentation/motion/rests';
import { entryOf, freeStretch, nextRest, restAt, restsToRead } from '@/presentation/motion/rests';
import { WheelGesture } from '@/presentation/motion/wheel-gesture';

const RESTS: readonly Rest[] = [restAt(0), { from: 1000, to: 5000 }, restAt(7000), restAt(8000)];
const NEAR = 200;
const EDGE = 40;

function visit(position: number, direction: Direction): number | null {
  const index = nextRest(RESTS, position, direction, NEAR);
  const rest = index === null ? undefined : RESTS[index];
  return rest ? entryOf(rest, direction) : null;
}

describe('journey stops', () => {
  it('going down visits every stop and enters the free stretch from the top', () => {
    expect([0, 5000, 7000, 8000].map((position) => visit(position, 1))).toEqual([
      1000,
      7000,
      8000,
      null,
    ]);
  });

  it('going up enters the free stretch from the bottom', () => {
    expect([8000, 7000, 1000, 0].map((position) => visit(position, -1))).toEqual([
      7000,
      5000,
      0,
      null,
    ]);
  });

  it('from anywhere it goes to the nearest stop in that direction', () => {
    expect(visit(6000, 1)).toBe(7000);
    expect(visit(6000, -1)).toBe(5000);
  });

  it('does not stop at the one already in view', () => {
    expect(visit(6900, 1)).toBe(8000);
    expect(visit(7100, -1)).toBe(5000);
  });

  it('a free stretch is not skipped even when it is very close', () => {
    expect(visit(990, 1)).toBe(1000);
  });

  it('inside the free stretch normal scrolling runs up to its edge', () => {
    expect(freeStretch(RESTS, 3000, 1, EDGE)).toBe(RESTS[1]);
    expect(freeStretch(RESTS, 5000, 1, EDGE)).toBeNull();
    expect(freeStretch(RESTS, 5000, -1, EDGE)).toBe(RESTS[1]);
    expect(freeStretch(RESTS, 7000, 1, EDGE)).toBeNull();
  });

  it('close to the edge of the free stretch, the gesture already changes section', () => {
    expect(freeStretch(RESTS, 4970, 1, EDGE)).toBeNull();
    expect(visit(4970, 1)).toBe(7000);
    expect(freeStretch(RESTS, 1030, -1, EDGE)).toBeNull();
    expect(visit(1030, -1)).toBe(0);
  });

  it('content that does not fit is split into stops, from start to end', () => {
    expect(restsToRead(2, 4, 0)).toEqual([restAt(2)]);
    expect(restsToRead(2, 4, 0.1)).toEqual([restAt(2), restAt(4)]);
    expect(restsToRead(2, 4, 1.5)).toEqual([restAt(2), restAt(3), restAt(4)]);
  });

  it('every text stop shows something', () => {
    for (const { from } of [...restsOfPage(0, 0), ...restsOfPage(1, 1.5)]) {
      expect(readingAt(from, 2).isOpen).toBe(true);
    }
  });

  it.each([1, 2, 4, 7, 20])('with %i jobs the camera is still at every stop', (count) => {
    for (let stop = 0; stop < count; stop++) {
      expect(stopAt(progressOfStop(stop, count), count)).toBe(stop);
      expect(progressOfStop(stop, count)).toBeLessThan(0.985);
    }
  });
});

const flick = (peak: number, start: number): [delta: number, time: number][] =>
  Array.from({ length: 70 }, (_, index) => [
    Math.max(1, index < 6 ? (peak * (index + 1)) / 6 : peak * 0.93 ** (index - 5)),
    start + index * 14,
  ]);

const countGestures = (events: readonly [number, number][]): number => {
  const wheel = new WheelGesture();
  return events.filter(([delta, time]) => wheel.starts(delta, time)).length;
};

describe('wheel gestures', () => {
  it.each([4, 30, 120, 400])('a push of %i px per event is a single gesture', (peak) => {
    expect(countGestures(flick(peak, 0))).toBe(1);
  });

  it('spinning the mouse wheel without a break is a single gesture', () => {
    expect(countGestures(Array.from({ length: 30 }, (_, index) => [100, index * 60]))).toBe(1);
  });

  it('a pause separates two gestures', () => {
    expect(countGestures([...flick(60, 0), ...flick(60, 1400)])).toBe(2);
  });

  it('another push counts even while the previous one still has momentum', () => {
    expect(countGestures([...flick(120, 0).slice(0, 45), ...flick(120, 630)])).toBe(2);
  });

  it('changing direction is another gesture, except for the jitter when lifting the fingers', () => {
    expect(
      countGestures([
        [40, 0],
        [40, 16],
        [-40, 32],
      ]),
    ).toBe(2);
    expect(
      countGestures([
        [40, 0],
        [-1, 16],
        [30, 32],
      ]),
    ).toBe(1);
  });
});
