/** Dirección que abre una conversación de WhatsApp. Lleva el número solo con cifras. */
export const whatsappUrl = (phone: string): string => `https://wa.me/${phone.replace(/\D/g, '')}`;
