import type { Mailbox } from '@/application/ports';

/** Deja el mensaje escrito en el programa de correo de quien visita la web. */
export function createMailtoMailbox(to: string, open: (url: string) => void): Mailbox {
  return {
    async deliver({ name, email, body }) {
      const subject = encodeURIComponent(`Message from ${name} via your website`);
      // El estándar de los enlaces de correo pide saltos de línea CRLF (RFC 6068)
      const text = encodeURIComponent(`${body}\n\n${name}\n${email}`.replace(/\r?\n/g, '\r\n'));
      open(`mailto:${to}?subject=${subject}&body=${text}`);
    },
  };
}
