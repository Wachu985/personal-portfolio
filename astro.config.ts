import { defineConfig, fontProviders } from 'astro/config';

const geist = (weight: 300 | 400 | 500) => ({
  src: [`./src/presentation/fonts/geist-latin-${weight}-normal.woff2`] as [string],
  weight,
  style: 'normal' as const,
});

export default defineConfig({
  site: 'https://wachu985.hopto.org',
  trailingSlash: 'always',
  image: { service: { entrypoint: './src/infrastructure/images/framed-image-service.ts' } },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Geist',
      cssVariable: '--font-geist',
      fallbacks: ['Helvetica Neue', 'Arial', 'sans-serif'],
      options: { variants: [geist(300), geist(400), geist(500)] },
    },
  ],
});
