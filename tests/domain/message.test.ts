import { describe, expect, it } from 'vitest';
import { createMessage, isValidField } from '@/domain/message';
import { aMessage } from '../builders';

describe('isValidField', () => {
  it.each([
    ['name', 'Ada'],
    ['email', ' ada@example.com '],
    ['body', 'Hello'],
  ] as const)('accepts %s with "%s"', (field, value) => {
    expect(isValidField(field, value)).toBe(true);
  });

  it.each([
    ['name', ''],
    ['name', '   '],
    ['email', ''],
    ['email', 'ada@'],
    ['body', '\n '],
  ] as const)('rejects %s with "%s"', (field, value) => {
    expect(isValidField(field, value)).toBe(false);
  });
});

describe('createMessage', () => {
  it('trims the surrounding spaces', () => {
    expect(createMessage(aMessage({ name: ' Ada ', body: '\nHello\n' }))).toEqual(
      aMessage({ body: 'Hello' }),
    );
  });

  it('does not create a partial message', () => {
    expect(() => createMessage(aMessage({ email: 'ada' }))).toThrow('Invalid message: email');
  });
});
