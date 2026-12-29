import { isEmail } from './email';

/** Lo que alguien escribe desde la web. */
export interface Message {
  readonly name: string;
  readonly email: string;
  readonly body: string;
}

export type MessageField = keyof Message;

const RULES: Record<MessageField, (value: string) => boolean> = {
  name: (value) => value !== '',
  email: isEmail,
  body: (value) => value !== '',
};

export const isValidField = (field: MessageField, value: string): boolean =>
  RULES[field](value.trim());

export function createMessage(draft: Message): Message {
  const message = {
    name: draft.name.trim(),
    email: draft.email.trim(),
    body: draft.body.trim(),
  };
  for (const field of ['name', 'email', 'body'] as const) {
    if (!isValidField(field, message[field])) throw new Error(`El mensaje no es válido: ${field}.`);
  }
  return message;
}
