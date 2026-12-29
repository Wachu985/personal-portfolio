import { describe, expect, it } from 'vitest';
import { toDomain } from '@/infrastructure/content/to-domain';

const entry = { id: 'a', filePath: 'content/a.yaml' };
const fail = () => {
  throw new Error('falta un lenguaje');
};

describe('toDomain', () => {
  it('devuelve lo convertido', () => {
    expect(toDomain(entry, ({ id }) => id.toUpperCase())).toBe('A');
  });

  it('dice en qué archivo se incumple una regla', () => {
    expect(() => toDomain(entry, fail)).toThrow('content/a.yaml: falta un lenguaje');
  });
});
