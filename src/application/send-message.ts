import type { Message } from '@/domain/message';
import { createMessage } from '@/domain/message';
import type { Mailbox } from './ports';

export type SendMessage = (draft: Message) => Promise<void>;

/** Caso de uso: alguien escribe desde la web. */
export const createSendMessage =
  (mailbox: Mailbox): SendMessage =>
  async (draft) =>
    mailbox.deliver(createMessage(draft));
