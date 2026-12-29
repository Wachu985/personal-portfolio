import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Shot } from '@/presentation/motion/camera';
import { ABOVE_BOARD, poseAt, READING_POSE, SHOT_STEPS } from '@/presentation/motion/camera';
import { alignedBox, laptopBox } from '@/presentation/motion/framing';
import type { Quad } from '@/presentation/motion/geometry';
import { chipCenter, chipQuad, lidQuad, screenQuad } from '@/presentation/motion/laptop';
import { RENDERED_CHIPS, RENDERED_SCREENS } from './rendered-positions';

const IMAGE = { x: 0, y: 0, width: 1, height: 1 };
/** Media milésima de la imagen: menos de un píxel en una ventana de escritorio. */
const TOLERANCE = 0.0005;

function expectSamePlace(actual: Quad, expected: Quad): void {
  actual.flat().forEach((value, index) => {
    expect(Math.abs(value - (expected.flat()[index] ?? NaN))).toBeLessThan(TOLERANCE);
  });
}

describe('la cámara coincide con los fotogramas', () => {
  it.each(RENDERED_SCREENS)('en la pantalla, $take.shot $take.step', ({ take, quad }) => {
    expectSamePlace(screenQuad(poseAt(take), IMAGE), quad);
  });

  it.each(RENDERED_CHIPS)('en el chip $chip, $take.shot $take.step', ({ take, chip, quad }) => {
    expectSamePlace(chipQuad(chip, poseAt(take), IMAGE), quad);
  });

  it.each([1280, 960])('hay dos fotogramas por paso en la carpeta %i', (width) => {
    const files = readdirSync(`public/scene/${width}`);
    for (const shot of Object.keys(SHOT_STEPS) as Shot[]) {
      const frames = files.filter((file) => file.startsWith(`${shot}-`));
      expect(frames).toHaveLength(SHOT_STEPS[shot] * 2 + 1);
    }
  });
});

describe('encuadre', () => {
  it.each([
    { width: 1440, height: 900 },
    { width: 2560, height: 1080 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
  ])('dentro de la pantalla no se ve el marco en $width × $height', (view) => {
    const [[left, top], , [right, bottom]] = screenQuad(READING_POSE, laptopBox(view, 1));
    expect(left).toBeLessThanOrEqual(0.5);
    expect(top).toBeLessThanOrEqual(0.5);
    expect(right).toBeGreaterThanOrEqual(view.width - 0.5);
    expect(bottom).toBeGreaterThanOrEqual(view.height - 0.5);
  });

  it('la tapa deja de verse por fuera cuando se abre', () => {
    expect(lidQuad(poseAt({ shot: 'open', step: 0 }), IMAGE)).not.toBeNull();
    expect(lidQuad(READING_POSE, IMAGE)).toBeNull();
  });

  // Las dos tomas miran la placa desde un ángulo algo distinto: no pueden coincidir del todo
  it('al cambiar de toma la placa se mueve menos de tres píxeles', () => {
    const last = { shot: 'retreat', step: SHOT_STEPS.retreat } as const;
    const box = laptopBox({ width: 1440, height: 900 }, 0);
    const other = alignedBox(last, ABOVE_BOARD, box);
    for (const chip of [0, 3]) {
      const [x, y] = chipCenter(chip, poseAt(last), other);
      const [expectedX, expectedY] = chipCenter(chip, poseAt(ABOVE_BOARD), box);
      expect(Math.hypot(x - expectedX, y - expectedY)).toBeLessThan(3);
    }
  });
});
