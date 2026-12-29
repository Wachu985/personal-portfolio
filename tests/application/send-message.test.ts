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
  it('delivers the trimmed message to the mailbox', async () => {
    const mailbox = aMailbox();
    await createSendMessage(mailbox)(aMessage({ name: ' Ada ' }));
    expect(mailbox.delivered).toEqual([aMessage()]);
  });

  it('does not deliver an incomplete message', async () => {
    const mailbox = aMailbox();
    await expect(createSendMessage(mailbox)(aMessage({ body: '' }))).rejects.toThrow('body');
    expect(mailbox.delivered).toEqual([]);
  });

  it('reports a mailbox failure', async () => {
    const mailbox = { deliver: () => Promise.reject(new Error('no connection')) };
    await expect(createSendMessage(mailbox)(aMessage())).rejects.toThrow('no connection');
  });
});
