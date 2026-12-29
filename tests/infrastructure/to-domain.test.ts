import { describe, expect, it } from 'vitest';
import { toDomain } from '@/infrastructure/content/to-domain';

const entry = { id: 'a', filePath: 'content/a.yaml' };
const fail = () => {
  throw new Error('a language is missing');
};

describe('toDomain', () => {
  it('returns the converted value', () => {
    expect(toDomain(entry, ({ id }) => id.toUpperCase())).toBe('A');
  });

  it('names the file that breaks a rule', () => {
    expect(() => toDomain(entry, fail)).toThrow('content/a.yaml: a language is missing');
  });
});
