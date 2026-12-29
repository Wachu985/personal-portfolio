import type { LocalImageService } from 'astro';
import sharpService from 'astro/assets/services/sharp';
import sharp from 'sharp';

const MARGIN = 40;
const EDGE_COLOR = '#4a4d54';

interface Canvas {
  readonly width: number;
  readonly height: number;
  readonly background: string;
}

const cornerRadius = (width: number, height: number): number =>
  width > height ? 12 : Math.round(width * 0.14);

const roundedShape = (width: number, height: number, paint: string): Buffer =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <rect x="1" y="1" width="${width - 2}" height="${height - 2}"
        rx="${cornerRadius(width, height)}" ${paint} />
    </svg>`,
  );

async function frame(image: Uint8Array, { width, height, background }: Canvas): Promise<Buffer> {
  const { data, info } = await sharp(image)
    .rotate()
    .resize({ width: width - 2 * MARGIN, height: height - 2 * MARGIN, fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  const device = await sharp(data)
    .composite([
      { input: roundedShape(info.width, info.height, 'fill="#000"'), blend: 'dest-in' },
      {
        input: roundedShape(
          info.width,
          info.height,
          `fill="none" stroke="${EDGE_COLOR}" stroke-width="2"`,
        ),
      },
    ])
    .png()
    .toBuffer();
  return sharp({ create: { width, height, channels: 3, background } })
    .composite([{ input: device }])
    .png()
    .toBuffer();
}

const framedImageService: LocalImageService = {
  ...sharpService,
  async transform(image, options, config, logger) {
    const { fit, width, height, background } = options;
    if (fit !== 'framed') return sharpService.transform(image, options, config, logger);
    if (!width || !height || !background) {
      throw new Error('A framed image needs a width, a height and a background.');
    }
    const framed = await frame(image, { width, height, background });
    return sharpService.transform(framed, { ...options, fit: 'cover' }, config, logger);
  },
};

export default framedImageService;
