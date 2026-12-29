import { describe, expect, it } from 'vitest';
import { createSendMessage } from '@/application/send-message';
import type { Message } from '@/domain/message';
import { aMessage } from '../builders';

function aMailbox() {
  const delivered: Message[] = [];
  return {
    delivered,
    deliver: async (message: Message) => {
      delivered.push(message);
    },
  };
}

describe('createSendMessage', () => {
  it('entrega el mensaje limpio al buzón', async () => {
    const mailbox = aMailbox();
    await createSendMessage(mailbox)(aMessage({ name: ' Ada ' }));
    expect(mailbox.delivered).toEqual([aMessage()]);
  });

  it('no entrega un mensaje incompleto', async () => {
    const mailbox = aMailbox();
    await expect(createSendMessage(mailbox)(aMessage({ body: '' }))).rejects.toThrow('body');
    expect(mailbox.delivered).toEqual([]);
  });

  it('avisa si el buzón falla', async () => {
    const mailbox = { deliver: () => Promise.reject(new Error('sin conexión')) };
    await expect(createSendMessage(mailbox)(aMessage())).rejects.toThrow('sin conexión');
  });
});
