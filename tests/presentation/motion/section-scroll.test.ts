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

describe('paradas del recorrido', () => {
  it('bajando se pasa por todas y se entra en el tramo libre por arriba', () => {
    expect([0, 5000, 7000, 8000].map((position) => visit(position, 1))).toEqual([
      1000,
      7000,
      8000,
      null,
    ]);
  });

  it('subiendo se entra en el tramo libre por abajo', () => {
    expect([8000, 7000, 1000, 0].map((position) => visit(position, -1))).toEqual([
      7000,
      5000,
      0,
      null,
    ]);
  });

  it('desde un sitio cualquiera se va a la más cercana en esa dirección', () => {
    expect(visit(6000, 1)).toBe(7000);
    expect(visit(6000, -1)).toBe(5000);
  });

  it('no se detiene en la que ya se está viendo', () => {
    expect(visit(6900, 1)).toBe(8000);
    expect(visit(7100, -1)).toBe(5000);
  });

  it('un tramo libre no se salta aunque esté muy cerca', () => {
    expect(visit(990, 1)).toBe(1000);
  });

  it('dentro del tramo libre se baja con el scroll normal hasta su borde', () => {
    expect(freeStretch(RESTS, 3000, 1, EDGE)).toBe(RESTS[1]);
    expect(freeStretch(RESTS, 5000, 1, EDGE)).toBeNull();
    expect(freeStretch(RESTS, 5000, -1, EDGE)).toBe(RESTS[1]);
    expect(freeStretch(RESTS, 7000, 1, EDGE)).toBeNull();
  });

  it('casi en el borde del tramo libre, el gesto ya cambia de sección', () => {
    expect(freeStretch(RESTS, 4970, 1, EDGE)).toBeNull();
    expect(visit(4970, 1)).toBe(7000);
    expect(freeStretch(RESTS, 1030, -1, EDGE)).toBeNull();
    expect(visit(1030, -1)).toBe(0);
  });

  it('lo que no cabe se reparte en paradas, de principio a fin', () => {
    expect(restsToRead(2, 4, 0)).toEqual([restAt(2)]);
    expect(restsToRead(2, 4, 0.1)).toEqual([restAt(2), restAt(4)]);
    expect(restsToRead(2, 4, 1.5)).toEqual([restAt(2), restAt(3), restAt(4)]);
  });

  it('en cada parada de un texto hay algo puesto', () => {
    for (const { from } of [...restsOfPage(0, 0), ...restsOfPage(1, 1.5)]) {
      expect(readingAt(from, 2).isOpen).toBe(true);
    }
  });

  it.each([1, 2, 4, 7, 20])('con %i trabajos la cámara está quieta en cada parada', (count) => {
    for (let stop = 0; stop < count; stop++) {
      expect(stopAt(progressOfStop(stop, count), count)).toBe(stop);
      expect(progressOfStop(stop, count)).toBeLessThan(0.985);
    }
  });
});

/** Los avisos que manda un trackpad: suben con los dedos y bajan solos con la inercia. */
const flick = (peak: number, start: number): [delta: number, time: number][] =>
  Array.from({ length: 70 }, (_, index) => [
    Math.max(1, index < 6 ? (peak * (index + 1)) / 6 : peak * 0.93 ** (index - 5)),
    start + index * 14,
  ]);

const countGestures = (events: readonly [number, number][]): number => {
  const wheel = new WheelGesture();
  return events.filter(([delta, time]) => wheel.starts(delta, time)).length;
};

describe('gestos de la rueda', () => {
  it.each([4, 30, 120, 400])('un empujón de %i px por aviso es un solo gesto', (peak) => {
    expect(countGestures(flick(peak, 0))).toBe(1);
  });

  it('girar la rueda del ratón sin parar es un solo gesto', () => {
    expect(countGestures(Array.from({ length: 30 }, (_, index) => [100, index * 60]))).toBe(1);
  });

  it('una pausa separa dos gestos', () => {
    expect(countGestures([...flick(60, 0), ...flick(60, 1400)])).toBe(2);
  });

  it('otro empujón cuenta aunque el anterior siga con inercia', () => {
    expect(countGestures([...flick(120, 0).slice(0, 45), ...flick(120, 630)])).toBe(2);
  });

  it('cambiar de sentido es otro gesto, salvo el temblor al levantar los dedos', () => {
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
