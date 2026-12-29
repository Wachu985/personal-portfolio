import { describe, expect, it } from 'vitest';
import { coverAlt } from '@/presentation/format/cover-alt';
import { formatList } from '@/presentation/format/list';
import { formatPeriod } from '@/presentation/format/period';
import { whatsappUrl } from '@/presentation/format/whatsapp';
import { aProject } from '../builders';

describe('formatPeriod', () => {
  it.each([
    [{ start: 2024 }, 'Since 2024'],
    [{ start: 2019, end: 2023 }, '2019–2023'],
    [{ start: 2023, end: 2023 }, '2023'],
  ])('%o se lee "%s"', (period, text) => {
    expect(formatPeriod(period)).toBe(text);
  });
});

describe('formatList', () => {
  it.each([
    [['Scala'], 'Scala'],
    [['Dart', 'Swift', 'Kotlin'], 'Dart, Swift and Kotlin'],
  ])('%o se lee "%s"', (items, text) => {
    expect(formatList(items)).toBe(text);
  });
});

describe('whatsappUrl', () => {
  it('deja el número solo con cifras', () => {
    expect(whatsappUrl('+44 20 7946 0958')).toBe('https://wa.me/442079460958');
  });
});

describe('coverAlt', () => {
  const { cover } = aProject();

  it('avisa si la imagen es provisional', () => {
    expect(coverAlt(cover)).toBe('Portada');
    expect(coverAlt({ ...cover, provisional: true })).toBe('Portada (placeholder image)');
  });
});
