import type { Cover } from '@/domain/picture';

export const coverAlt = ({ alt, provisional }: Cover): string =>
  provisional ? `${alt} (placeholder image)` : alt;
