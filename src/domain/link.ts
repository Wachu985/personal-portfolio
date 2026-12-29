export interface Link {
  readonly label: string;
  readonly url: string;
}

export function createLink(link: Link): Link {
  if (!URL.canParse(link.url) || new URL(link.url).protocol !== 'https:') {
    throw new Error(`El enlace "${link.label}" necesita una dirección completa con https://.`);
  }
  return link;
}
