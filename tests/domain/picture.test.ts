import { describe, expect, it } from 'vitest';
import { isLandscape } from '@/domain/picture';
import { aProject } from '../builders';

const { file } = aProject().cover;

describe('isLandscape', () => {
  it.each([
    [2200, 1464, true],
    [1080, 2337, false],
    [500, 500, false],
  ])('%i × %i → %s', (width, height, expected) => {
    expect(isLandscape({ ...file, width, height })).toBe(expected);
  });
});
