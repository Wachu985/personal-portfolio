const english = new Intl.ListFormat('en-GB', { type: 'conjunction' });

export const formatList = (items: readonly string[]): string => english.format(items);
