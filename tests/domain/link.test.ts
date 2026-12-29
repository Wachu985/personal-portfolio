import { describe, expect, it } from 'vitest';
import { createLink } from '@/domain/link';

describe('createLink', () => {
  it('accepts a full https address', () => {
    const link = { label: 'Code', url: 'https://github.com/ada/engine' };
    expect(createLink(link)).toEqual(link);
  });

  it.each(['github.com/ada', 'http://example.com', 'javascript:alert(1)', '/projects/'])(
    'rejects "%s"',
    (url) => {
      expect(() => createLink({ label: 'Code', url })).toThrow(
        '"Code" needs a full https:// address',
      );
    },
  );
});
