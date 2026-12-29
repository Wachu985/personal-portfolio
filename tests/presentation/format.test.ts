import { describe, expect, it } from 'vitest';
import { coverAlt } from '@/presentation/format/cover-alt';
import { formatList } from '@/presentation/format/list';
import { formatPeriod } from '@/presentation/format/period';
import {
  homePath,
  projectPath,
  publicPath,
  sectionPath,
  sections,
} from '@/presentation/format/routes';
import { whatsappUrl } from '@/presentation/format/whatsapp';
import { aProject } from '../builders';

describe('formatPeriod', () => {
  it.each([
    [{ start: 2024 }, 'Since 2024'],
    [{ start: 2019, end: 2023 }, '2019–2023'],
    [{ start: 2023, end: 2023 }, '2023'],
  ])('%o reads "%s"', (period, text) => {
    expect(formatPeriod(period)).toBe(text);
  });
});

describe('formatList', () => {
  it.each([
    [['Scala'], 'Scala'],
    [['Dart', 'Swift', 'Kotlin'], 'Dart, Swift and Kotlin'],
  ])('%o reads "%s"', (items, text) => {
    expect(formatList(items)).toBe(text);
  });
});

describe('whatsappUrl', () => {
  it('keeps only the digits of the number', () => {
    expect(whatsappUrl('+44 20 7946 0958')).toBe('https://wa.me/442079460958');
  });
});

describe('coverAlt', () => {
  const { cover } = aProject();

  it('says when the image is a placeholder', () => {
    expect(coverAlt(cover)).toBe('Cover');
    expect(coverAlt({ ...cover, provisional: true })).toBe('Cover (placeholder image)');
  });
});

describe('routes', () => {
  it.each([
    [homePath, '/site/'],
    [sectionPath(sections.contact), '/site/#contact'],
    [projectPath('a-project'), '/site/projects/a-project/'],
    [publicPath('/cv/ada.pdf'), '/site/cv/ada.pdf'],
  ])('%s stays inside the folder where the site is published', (path, expected) => {
    expect(path).toBe(expected);
  });
});
