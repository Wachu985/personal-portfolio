export interface Link {
  readonly label: string;
  readonly url: string;
}

export function createLink(link: Link): Link {
  if (!URL.canParse(link.url) || new URL(link.url).protocol !== 'https:') {
    throw new Error(`The link "${link.label}" needs a full https:// address.`);
  }
  return link;
}
