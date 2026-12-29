import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import framedImageService from '@/infrastructure/images/framed-image-service';

type Transform = Parameters<typeof framedImageService.transform>;

const config = { service: { entrypoint: '', config: {} } } as unknown as Transform[2];
const logger = {} as Transform[3];
const canvas = { width: 1200, height: 630 };
const options = { src: '/cover.webp', format: 'jpg', ...canvas };

const whiteImage = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#fff' } })
    .webp()
    .toBuffer();

async function brightness(image: Uint8Array, left: number, top: number): Promise<number> {
  const { channels } = await sharp(image)
    .extract({ left, top, width: 1, height: 1 })
    .toBuffer()
    .then((pixel) => sharp(pixel).stats());
  return channels[0]?.mean ?? Number.NaN;
}

describe('framedImageService', () => {
  it.each([
    ['portrait', 1170, 2532],
    ['landscape', 2200, 1464],
    ['small', 300, 200],
  ])('centers a %s image on the background without cropping it', async (_, width, height) => {
    const { data } = await framedImageService.transform(
      await whiteImage(width, height),
      { ...options, fit: 'framed', background: '#000' },
      config,
      logger,
    );
    expect(await sharp(data).metadata()).toMatchObject({ ...canvas, format: 'jpeg' });
    expect(await brightness(data, 600, 315)).toBeGreaterThan(250);
    expect(await brightness(data, 600, 20)).toBeLessThan(5);
    expect(await brightness(data, 20, 315)).toBeLessThan(5);
  });

  it('leaves any other image to the default service', async () => {
    const { data } = await framedImageService.transform(
      await whiteImage(1200, 1200),
      { ...options, fit: 'cover' },
      config,
      logger,
    );
    expect(await sharp(data).metadata()).toMatchObject(canvas);
    expect(await brightness(data, 20, 20)).toBeGreaterThan(250);
  });

  it('asks for the size and the background it needs', async () => {
    const image = await whiteImage(10, 10);
    await expect(
      framedImageService.transform(image, { ...options, fit: 'framed' }, config, logger),
    ).rejects.toThrow('needs a width, a height and a background');
  });
});
