import { describe, expect, it } from 'vitest';
import { createProfile } from '@/domain/profile';
import { aProfile } from '../builders';

const { contact } = aProfile();

describe('createProfile', () => {
  it('accepts a complete profile', () => {
    expect(createProfile(aProfile())).toEqual(aProfile());
  });

  it.each(['ada', 'ada@', 'ada@example', 'ada @example.com'])('rejects the email "%s"', (email) => {
    expect(() => createProfile(aProfile({ contact: { ...contact, email } }))).toThrow(
      'is not an email address',
    );
  });

  it('rejects a WhatsApp number without a country code', () => {
    const whatsapp = '020 7946 0958';
    expect(() => createProfile(aProfile({ contact: { ...contact, whatsapp } }))).toThrow(
      'is not a phone number with a country code',
    );
  });

  it.each(['', 'cv.pdf', '/cv/ada', 'https://example.com/cv.docx'])(
    'rejects the resume "%s"',
    (resume) => {
      expect(() => createProfile(aProfile({ resume }))).toThrow('is not the path to a PDF');
    },
  );

  it('checks the social links', () => {
    const networks = [{ label: 'GitHub', url: 'github.com/ada' }];
    expect(() => createProfile(aProfile({ contact: { ...contact, networks } }))).toThrow(
      '"GitHub" needs a full https:// address',
    );
  });
});
