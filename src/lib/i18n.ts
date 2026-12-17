import en from '../i18n/en.json';
import ur from '../i18n/ur.json';

export type Lang = 'en' | 'ur';
const dict: Record<Lang, Record<string, string>> = { en, ur };

export function t(key: string, lang: Lang): string {
  const v = dict[lang][key];
  if (v === undefined) throw new Error(`Missing i18n key ${key}`);
  return v;
}

export function dir(lang: Lang): 'ltr' | 'rtl' {
  return lang === 'ur' ? 'rtl' : 'ltr';
}
