import type { Cover } from '@/domain/picture';

/** Una portada provisional lo dice también a quien no la ve. */
export const coverAlt = ({ alt, provisional }: Cover): string =>
  provisional ? `${alt} (placeholder image)` : alt;
