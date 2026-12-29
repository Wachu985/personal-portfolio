// Inglés británico: sin coma antes de «and», como en el currículum
const english = new Intl.ListFormat('en-GB', { type: 'conjunction' });

/** «Dart, Swift and Kotlin». */
export const formatList = (items: readonly string[]): string => english.format(items);
