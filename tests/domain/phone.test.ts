import { describe, expect, it } from 'vitest';
import { isPhone } from '@/domain/phone';

describe('isPhone', () => {
  it.each(['+44 20 7946 0958', '+442079460958'])('acepta "%s"', (phone) => {
    expect(isPhone(phone)).toBe(true);
  });

  it.each(['', '020 7946 0958', '+44', '+44 20-7946-0958', '+44 20 7946 0958 ext'])(
    'rechaza "%s"',
    (phone) => {
      expect(isPhone(phone)).toBe(false);
    },
  );
});
