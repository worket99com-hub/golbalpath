import { describe, expect, test } from 'vitest';
import { COPY, fill } from '../../src/lib/checker-copy';

const keysDeep = (o: unknown, prefix = ''): string[] =>
  o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => [`${prefix}${k}`, ...keysDeep(v, `${prefix}${k}.`)]) : [];
const strings = (o: unknown): string[] => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : []);

describe('checker copy', () => {
  test('English and Roman Urdu have the same keys everywhere', () => {
    expect(keysDeep(COPY.ru).sort()).toEqual(keysDeep(COPY.en).sort());
  });

  test('every question option matches the answers the engine accepts', () => {
    const opts = (q: string) => Object.keys(COPY.en.questions[q as keyof typeof COPY.en.questions].options ?? {}).sort();
    expect(opts('purpose')).toEqual(['study', 'visit', 'work']);
    expect(opts('employment')).toEqual(['business', 'employed', 'retired', 'student', 'unemployed']);
    expect(opts('years')).toEqual(['1to3', '3plus', 'lt1']);
    expect(opts('income')).toEqual(['150to400k', '400kplus', '50to150k', 'lt50k']);
    expect(opts('seasoned')).toEqual(['no', 'yes']);
    expect(opts('days')).toEqual(['14', '30', '7']);
    expect(opts('travelled')).toEqual(['gcc_asia', 'none', 'schengen_uk_us']);
    expect(opts('refusals')).toEqual(['none', 'one', 'two_plus']);
    expect(opts('ties')).toEqual(['family', 'property']);
    expect(opts('payer')).toEqual(['family', 'other', 'self']);
    expect(opts('admission')).toEqual(['conditional', 'none', 'unconditional']);
    expect(opts('english')).toEqual(['no', 'not_needed', 'yes']);
    expect(opts('jobOffer')).toEqual(['no', 'yes']);
  });

  test('no promises anywhere', () => {
    for (const s of [...strings(COPY.en), ...strings(COPY.ru)]) {
      expect(s, s).not.toMatch(/guarantee|approved|100%|pakka|zaroor milega/i);
    }
  });

  test('disclaimer wording', () => {
    expect(COPY.en.ui.disclaimer).toBe('Self-check of your file, not a prediction.');
    expect(COPY.ru.ui.disclaimer).toBe('Yeh aap ki file ka self-check hai, prediction nahi.');
  });

  test('fill', () => {
    expect(fill('{a} / {b}', { a: '2', b: '9' })).toBe('2 / 9');
  });
});
