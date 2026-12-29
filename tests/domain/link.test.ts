import { describe, expect, it } from 'vitest';
import { createLink } from '@/domain/link';

describe('createLink', () => {
  it('acepta una dirección https completa', () => {
    const link = { label: 'Código', url: 'https://github.com/ada/motor' };
    expect(createLink(link)).toEqual(link);
  });

  it.each(['github.com/ada', 'http://ejemplo.com', 'javascript:alert(1)', '/projects/'])(
    'rechaza "%s"',
    (url) => {
      expect(() => createLink({ label: 'Código', url })).toThrow('"Código" necesita una dirección');
    },
  );
});
