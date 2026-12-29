import { describe, expect, it } from 'vitest';
import { createProfile } from '@/domain/profile';
import { aProfile } from '../builders';

const { contact } = aProfile();

describe('createProfile', () => {
  it('acepta un perfil completo', () => {
    expect(createProfile(aProfile())).toEqual(aProfile());
  });

  it.each(['ada', 'ada@', 'ada@ejemplo', 'ada @ejemplo.com'])('rechaza el correo "%s"', (email) => {
    expect(() => createProfile(aProfile({ contact: { ...contact, email } }))).toThrow(
      'no es un correo',
    );
  });

  it('rechaza un WhatsApp sin el prefijo del país', () => {
    const whatsapp = '020 7946 0958';
    expect(() => createProfile(aProfile({ contact: { ...contact, whatsapp } }))).toThrow(
      'no es un teléfono con el prefijo del país',
    );
  });

  it.each(['', 'cv.pdf', '/cv/ada', 'https://ejemplo.com/cv.docx'])(
    'rechaza el currículum "%s"',
    (resume) => {
      expect(() => createProfile(aProfile({ resume }))).toThrow('no es la dirección de un PDF');
    },
  );

  it('revisa los enlaces a las redes', () => {
    const networks = [{ label: 'GitHub', url: 'github.com/ada' }];
    expect(() => createProfile(aProfile({ contact: { ...contact, networks } }))).toThrow(
      '"GitHub" necesita una dirección',
    );
  });
});
