import { describe, expect, it } from 'vitest';
import { createMessage, isValidField } from '@/domain/message';
import { aMessage } from '../builders';

describe('isValidField', () => {
  it.each([
    ['name', 'Ada'],
    ['email', ' ada@ejemplo.com '],
    ['body', 'Hola'],
  ] as const)('acepta %s con "%s"', (field, value) => {
    expect(isValidField(field, value)).toBe(true);
  });

  it.each([
    ['name', ''],
    ['name', '   '],
    ['email', ''],
    ['email', 'ada@'],
    ['body', '\n '],
  ] as const)('rechaza %s con "%s"', (field, value) => {
    expect(isValidField(field, value)).toBe(false);
  });
});

describe('createMessage', () => {
  it('quita los espacios de los extremos', () => {
    expect(createMessage(aMessage({ name: ' Ada ', body: '\nHola\n' }))).toEqual(
      aMessage({ body: 'Hola' }),
    );
  });

  it('no crea un mensaje a medias', () => {
    expect(() => createMessage(aMessage({ email: 'ada' }))).toThrow('no es válido: email');
  });
});
