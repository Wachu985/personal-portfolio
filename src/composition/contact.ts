import type { SendMessage } from '@/application/send-message';
import { createSendMessage } from '@/application/send-message';
import { createMailtoMailbox } from '@/infrastructure/mail/mailto-mailbox';

/** Aquí se decide a dónde llegan los mensajes. Se ejecuta en el navegador. */
export const createMessageSender = (to: string): SendMessage =>
  createSendMessage(
    createMailtoMailbox(to, (url) => {
      location.href = url;
    }),
  );
