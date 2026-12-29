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
  readonly whatsapp: string;
  readonly networks: readonly Link[];
}

export interface Profile {
  readonly name: string;
  readonly fullName: string;
  readonly role: string;
  readonly location: string;
  readonly description: string;
  readonly introduction: readonly string[];
  readonly projectsIntro: { readonly title: string; readonly paragraphs: readonly string[] };
  readonly skills: readonly SkillGroup[];
  readonly education: readonly TextBlock[];
  readonly contact: Contact;
  readonly resume: string;
}

export function createProfile(profile: Profile): Profile {
  const { contact, resume } = profile;
  if (!isEmail(contact.email)) throw new Error(`"${contact.email}" is not an email address.`);
  if (!isPhone(contact.whatsapp)) {
    throw new Error(`"${contact.whatsapp}" is not a phone number with a country code.`);
  }
  if (!/^\/.+\.pdf$/.test(resume)) throw new Error(`"${resume}" is not the path to a PDF.`);
  return { ...profile, contact: { ...contact, networks: contact.networks.map(createLink) } };
}
