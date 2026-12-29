import type { Message } from '@/domain/message';
import { createMessage } from '@/domain/message';
import type { Mailbox } from './ports';

export type SendMessage = (draft: Message) => Promise<void>;

export const createSendMessage =
  (mailbox: Mailbox): SendMessage =>
  async (draft) =>
    mailbox.deliver(createMessage(draft));
