import { describe, expect, test } from 'vitest';
import { compareRows, parseCompareQuery, type CompareData } from '../../src/lib/compare';
import { computeTripCost } from '../../src/lib/cost';
import { formatPKR, toPKR, type FX } from '../../src/lib/money';
import type { City, Country, Guide } from '../../src/lib/schemas';

const fx: FX = { checked_on: '2026-12-18', source: 'x', pkr_per: { GBP: 358, EUR: 300 } };
const fact = <T,>(value: T) => ({ value, source: 'https://gov.example', checked_on: '2026-12-18' });
const g = (country: string, purpose: string, extra: Partial<Guide> = {}) => ({
  country, purpose, visa_name: 'x', summary_en: 'x'.repeat(60), fee: fact({ amount: 135, currency: 'GBP' }),
  processing_days: fact({ min: 15, max: 45 }), apply_where: fact('Online'), apply_url: 'https://apply.example',
  documents: [], steps_en: [], refusal_tips_en: [], warnings_en: [], insurance_required: false, faq: [], official_links: [], ...extra,
}) as unknown as Guide;
const city = {
  slug: 'london', country: 'uk', name_en: 'London', name_ur: 'x',
  tiers: { budget: { hotel_night: { amount: 50, currency: 'GBP' }, food_day: { amount: 20, currency: 'GBP' }, transport_day: { amount: 8, currency: 'GBP' } },
    standard: { hotel_night: { amount: 100, currency: 'GBP' }, food_day: { amount: 40, currency: 'GBP' }, transport_day: { amount: 10, currency: 'GBP' } },
    comfort: { hotel_night: { amount: 200, currency: 'GBP' }, food_day: { amount: 80, currency: 'GBP' }, transport_day: { amount: 20, currency: 'GBP' } } },
  attractions_per_person: { amount: 60, currency: 'GBP' }, itinerary_en: [], flights: { LHE: { low: 200000, high: 300000 } },
  peak_months: [7], peak_multiplier: 1.2, source: 'x', checked_on: '2026-12-18', estimate: true,
} as unknown as City;
const data: CompareData = {
  countries: [{ slug: 'uk', name_en: 'United Kingdom' }, { slug: 'germany', name_en: 'Germany' }, { slug: 'qatar', name_en: 'Qatar' }] as Country[],
  guides: [
    g('uk', 'visit', { refusal_rate: fact({ year: 2025, rate: 0.44 }) } as Partial<Guide>),
    g('germany', 'visit', { fee: fact({ amount: 90, currency: 'EUR' }), processing_days: fact({ min: 21, max: 21 }) } as Partial<Guide>),
    g('uk', 'study', { funds_rule: fact({ kind: 'fixed', amount: { amount: 10000, currency: 'GBP' } }) } as Partial<Guide>),
  ],
  cities: [city],
};
const row = (rows: ReturnType<typeof compareRows>, key: string) => rows.find((r) => r.key === key)!;

describe('compareRows', () => {
  const rows = compareRows(['uk', 'germany'], 'visit', data, fx, 3);
  test('fee is the rupee amount with the original currency underneath', () => {
    expect(row(rows, 'fee').cells[0]).toMatchObject({ text: formatPKR(toPKR({ amount: 135, currency: 'GBP' }, fx)), sub: 'GBP 135' });
    expect(row(rows, 'fee').cells[1].text).toBe('Rs 27,000');
  });
  test('processing shows a range or a single figure', () => {
    expect(row(rows, 'processing').cells.map((c) => c.text)).toEqual(['15–45 days', '21 days']);
  });
  test('refusal rate shows the percentage and year, or says it is not published', () => {
    expect(row(rows, 'refusal').cells.map((c) => c.text)).toEqual(['44% (2025)', 'Not published']);
  });
  test('a 7-day trip cost appears for visit, from the planner maths', () => {
    const want = computeTripCost({ origin: 'LHE', city: 'london', days: 7, travellers: 1, style: 'standard', month: 3 }, city, data.guides[0], data.countries[0], fx).totalPKR;
    expect(row(rows, 'trip').cells[0].text).toBe(formatPKR(want));
    expect(row(rows, 'trip').cells[1].text).toBe('No estimate yet');
  });
  test('apply and guide cells link out', () => {
    expect(row(rows, 'apply').cells[0].href).toBe('https://apply.example');
    expect(row(rows, 'guide').cells[1].href).toBe('/visa/germany/visit/');
  });
  test('a country without the chosen purpose says so in every cell', () => {
    const r = compareRows(['uk', 'qatar'], 'study', data, fx, 3);
    for (const x of r) expect(x.cells[1].text, x.key).toBe('No guide yet');
    expect(row(r, 'funds').cells[0].text).toBe(formatPKR(toPKR({ amount: 10000, currency: 'GBP' }, fx)));
    expect(r.some((x) => x.key === 'trip')).toBe(false);
  });
});

describe('parseCompareQuery', () => {
  const slugs = ['uk', 'germany', 'usa', 'qatar'];
  test('defaults to UK, Germany and USA for a visit', () => {
    expect(parseCompareQuery('', slugs)).toEqual({ slugs: ['uk', 'germany', 'usa'], purpose: 'visit' });
  });
  test('keeps known, unique countries, at most three', () => {
    expect(parseCompareQuery('?c=uk,mars,uk,qatar,usa,germany&p=study', slugs)).toEqual({ slugs: ['uk', 'qatar', 'usa'], purpose: 'study' });
  });
  test('falls back when fewer than two remain or the purpose is unknown', () => {
    expect(parseCompareQuery('?c=uk&p=holiday', slugs)).toEqual({ slugs: ['uk', 'germany', 'usa'], purpose: 'visit' });
  });
});
