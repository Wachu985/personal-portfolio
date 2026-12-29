import { isEmail } from './email';
import type { Link } from './link';
import { createLink } from './link';
import { isPhone } from './phone';
import type { TextBlock } from './text-block';

export interface SkillGroup {
  readonly title: string;
  readonly items: readonly string[];
}

export interface Contact {
  readonly title: string;
  readonly body: string;
  readonly email: string;
  /** Teléfono en el que responde por WhatsApp. */
  readonly whatsapp: string;
  readonly networks: readonly Link[];
}

/** La persona de la que habla la web. */
export interface Profile {
  readonly name: string;
  readonly fullName: string;
  readonly role: string;
  readonly location: string;
  /** Lo que enseñan los buscadores bajo el título. */
  readonly description: string;
  readonly introduction: readonly string[];
  readonly projectsIntro: { readonly title: string; readonly paragraphs: readonly string[] };
  readonly skills: readonly SkillGroup[];
  readonly education: readonly TextBlock[];
  readonly contact: Contact;
  /** Dirección del currículum en la web. */
  readonly resume: string;
}

export function createProfile(profile: Profile): Profile {
  const { contact, resume } = profile;
  if (!isEmail(contact.email)) throw new Error(`"${contact.email}" no es un correo.`);
  if (!isPhone(contact.whatsapp)) {
    throw new Error(`"${contact.whatsapp}" no es un teléfono con el prefijo del país.`);
  }
  if (!/^\/.+\.pdf$/.test(resume)) throw new Error(`"${resume}" no es la dirección de un PDF.`);
  return { ...profile, contact: { ...contact, networks: contact.networks.map(createLink) } };
}
