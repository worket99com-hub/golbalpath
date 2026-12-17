import { describe, expect, test } from 'vitest';
import en from '../../src/i18n/en.json';
import ur from '../../src/i18n/ur.json';
import { t, dir } from '../../src/lib/i18n';

describe('i18n', () => {
  test('ur.json has every key in en.json and no extras', () => {
    expect(Object.keys(ur).sort()).toEqual(Object.keys(en).sort());
  });
  test('no empty strings', () => {
    for (const v of [...Object.values(en), ...Object.values(ur)]) expect(String(v).trim()).not.toBe('');
  });
  test('t returns the string for the language', () => {
    expect(t('picker.go', 'en')).toBe(en['picker.go']);
    expect(t('picker.go', 'ur')).toBe(ur['picker.go']);
  });
  test('t throws on a missing key', () => {
    expect(() => t('nope.key', 'en')).toThrow('Missing i18n key nope.key');
  });
  test('dir', () => {
    expect(dir('ur')).toBe('rtl');
    expect(dir('en')).toBe('ltr');
  });
});
