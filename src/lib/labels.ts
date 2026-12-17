export const PURPOSE_LABEL = {
  visit: { en: 'Visit visa', ur: 'وزٹ ویزا' },
  study: { en: 'Study visa', ur: 'اسٹڈی ویزا' },
  work: { en: 'Work visa', ur: 'ورک ویزا' },
} as const;

export const WHEN_LABEL: Record<string, string> = {
  employed: 'if employed',
  business: 'if you run a business',
  student: 'if a student',
  unemployed: 'if not working',
  retired: 'if retired',
};

export function whenText(when?: { employment?: string[]; sponsor?: boolean; minor?: boolean; travelled?: string[] }): string {
  if (!when) return '';
  const parts: string[] = [];
  if (when.employment) parts.push(when.employment.map((e) => WHEN_LABEL[e] ?? e).join(' or '));
  if (when.sponsor) parts.push('if someone else pays');
  if (when.minor) parts.push('for travellers under 18');
  if (when.travelled) parts.push('depending on travel history');
  return parts.join(', ');
}

export function oldestDate(dates: string[]): string {
  return [...dates].sort()[0];
}
