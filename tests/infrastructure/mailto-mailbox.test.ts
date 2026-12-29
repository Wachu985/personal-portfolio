import { describe, expect, it } from 'vitest';
import { createMailtoMailbox } from '@/infrastructure/mail/mailto-mailbox';
import { aMessage } from '../builders';

describe('createMailtoMailbox', () => {
  it('escribe el correo entero, con acentos, símbolos y saltos de línea', async () => {
    const opened: string[] = [];
    const mailbox = createMailtoMailbox('yo@ejemplo.com', (url) => opened.push(url));
    await mailbox.deliver(aMessage({ body: '¿50 % & más?\nSí' }));

    const url = new URL(opened[0] ?? '');
    expect(url.protocol + url.pathname).toBe('mailto:yo@ejemplo.com');
    expect(url.searchParams.get('subject')).toBe('Message from Ada via your website');
    expect(url.searchParams.get('body')).toBe('¿50 % & más?\r\nSí\r\n\r\nAda\r\nada@ejemplo.com');
  });
});
