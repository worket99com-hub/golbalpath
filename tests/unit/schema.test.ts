import { describe, expect, test } from 'vitest';
import { guideSchema, moneySchema, citySchema } from '../../src/lib/schemas';

const fact = (value: unknown) => ({ value, source: 'https://example.gov/page', checked_on: '2026-12-18' });

export const validGuide = {
  country: 'turkey',
  purpose: 'visit',
  visa_name: 'Tourist e-Visa',
  summary_en: 'A summary long enough to serve as a meta description for search.',
  fee: fact({ amount: 60, currency: 'USD' }),
  processing_days: fact({ min: 1, max: 3 }),
  apply_where: fact('Online'),
  apply_url: 'https://example.gov/apply',
  documents: [{ id: 'passport' }],
  steps_en: ['Apply online'],
  refusal_tips_en: [],
  warnings_en: [],
  insurance_required: false,
  faq: [],
  official_links: [{ label_en: 'Official site', url: 'https://example.gov' }],
};

describe('schemas', () => {
  test('a complete guide parses', () => {
    expect(guideSchema.safeParse(validGuide).success).toBe(true);
  });
  test('a fee without a source is rejected at fee.source', () => {
    const bad = structuredClone(validGuide) as any;
    delete bad.fee.source;
    const r = guideSchema.safeParse(bad);
    expect(r.success).toBe(false);
    expect(r.error!.issues.map((i) => i.path.join('.'))).toContain('fee.source');
  });
  test('a fact without checked_on is rejected', () => {
    const bad = structuredClone(validGuide) as any;
    delete bad.processing_days.checked_on;
    expect(guideSchema.safeParse(bad).success).toBe(false);
  });
  test('summaries must fit a meta description (50-160 chars)', () => {
    expect(guideSchema.safeParse({ ...validGuide, summary_en: 'x'.repeat(161) }).success).toBe(false);
    expect(guideSchema.safeParse({ ...validGuide, summary_en: 'too short' }).success).toBe(false);
  });
  test('currency must be three upper-case letters', () => {
    expect(moneySchema.safeParse({ amount: 1, currency: 'eur' }).success).toBe(false);
    expect(moneySchema.safeParse({ amount: 1, currency: 'EUR' }).success).toBe(true);
  });
  test('negative money is rejected', () => {
    expect(moneySchema.safeParse({ amount: -1, currency: 'EUR' }).success).toBe(false);
  });
  test('city peak_multiplier defaults to 1.2', () => {
    const tier = { hotel_night: { amount: 1, currency: 'EUR' }, food_day: { amount: 1, currency: 'EUR' }, transport_day: { amount: 1, currency: 'EUR' } };
    const r = citySchema.parse({
      slug: 'x', country: 'turkey', name_en: 'X', name_ur: 'ایکس',
      tiers: { budget: tier, standard: tier, comfort: tier },
      attractions_per_person: { amount: 0, currency: 'EUR' },
      itinerary_en: [], flights: {}, peak_months: [],
      source: 'https://example.com', checked_on: '2026-12-18',
    });
    expect(r.peak_multiplier).toBe(1.2);
  });
});
