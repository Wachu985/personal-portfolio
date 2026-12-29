import { describe, expect, it } from 'vitest';
import { createMailtoMailbox } from '@/infrastructure/mail/mailto-mailbox';
import { aMessage } from '../builders';

describe('createMailtoMailbox', () => {
  it('writes the whole email, with accents, symbols and line breaks', async () => {
    const opened: string[] = [];
    const mailbox = createMailtoMailbox('me@example.com', (url) => opened.push(url));
    await mailbox.deliver(aMessage({ body: 'Café, 50 % & more?\nYes' }));

    const url = new URL(opened[0] ?? '');
    expect(url.protocol + url.pathname).toBe('mailto:me@example.com');
    expect(url.searchParams.get('subject')).toBe('Message from Ada via your website');
    expect(url.searchParams.get('body')).toBe(
      'Café, 50 % & more?\r\nYes\r\n\r\nAda\r\nada@example.com',
    );
  });
});
