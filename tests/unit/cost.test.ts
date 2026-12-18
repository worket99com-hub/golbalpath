import { describe, expect, test } from 'vitest';
import { computeTripCost, type TripInput } from '../../src/lib/cost';
import type { City, Guide, Country } from '../../src/lib/schemas';
import type { FX } from '../../src/lib/money';

const fx: FX = { checked_on: '2026-12-18', source: 'https://example.com', pkr_per: { EUR: 300 } };
const eur = (amount: number) => ({ amount, currency: 'EUR' });
const f = <T>(value: T) => ({ value, source: 'https://example.gov', checked_on: '2026-12-18' });

const city: City = {
  slug: 'testcity', country: 'testland', name_en: 'Test City', name_ur: 'ٹیسٹ',
  tiers: {
    budget: { hotel_night: eur(25), food_day: eur(10), transport_day: eur(3) },
    standard: { hotel_night: eur(50), food_day: eur(20), transport_day: eur(5) },
    comfort: { hotel_night: eur(120), food_day: eur(45), transport_day: eur(15) },
  },
  attractions_per_person: eur(30),
  itinerary_en: [],
  flights: { LHE: { low: 150000, high: 210000 } },
  peak_months: [7],
  peak_multiplier: 1.2,
  source: 'https://example.com', checked_on: '2026-12-18',
};
const guide = {
  country: 'testland', purpose: 'visit', visa_name: 'Visit', summary_en: '',
  fee: f(eur(90)), processing_days: f({ min: 1, max: 2 }), apply_where: f('Online'), apply_url: 'https://example.gov',
  documents: [], steps_en: [], refusal_tips_en: [], warnings_en: [], insurance_required: true, faq: [], official_links: [],
} as Guide;
const country = { slug: 'testland', insurance_per_day: eur(1) } as Country;
const base: TripInput = { origin: 'LHE', city: 'testcity', days: 5, travellers: 2, style: 'standard', month: 3 };

const line = (r: ReturnType<typeof computeTripCost>, key: string) => r.lines.find((l) => l.key === key)!;

describe('computeTripCost', () => {
  test('standard trip', () => {
    const r = computeTripCost(base, city, guide, country, fx);
    expect(line(r, 'visa').pkr).toBe(54000);
    expect(line(r, 'flights').pkr).toBe(360000);
    expect(line(r, 'flights').range).toEqual([300000, 420000]);
    expect(line(r, 'hotel').pkr).toBe(60000);
    expect(line(r, 'food').pkr).toBe(60000);
    expect(line(r, 'transport').pkr).toBe(15000);
    expect(line(r, 'attractions').pkr).toBe(18000);
    expect(line(r, 'insurance').pkr).toBe(3000);
    expect(r.subtotalPKR).toBe(570000);
    expect(line(r, 'buffer').pkr).toBe(57000);
    expect(r.totalPKR).toBe(627000);
    expect(r.perPersonPKR).toBe(313500);
    expect(r.flightsMissing).toBe(false);
    expect(r.fundsPKR).toBeNull();
  });

  test('peak month raises hotel and flights', () => {
    const r = computeTripCost({ ...base, month: 7 }, city, guide, country, fx);
    expect(line(r, 'hotel').pkr).toBe(72000);
    expect(line(r, 'flights').pkr).toBe(432000);
  });

  test('flights missing for origin', () => {
    const r = computeTripCost({ ...base, origin: 'PEW' }, city, guide, country, fx);
    expect(line(r, 'flights')).toMatchObject({ pkr: 0, missing: true });
    expect(r.flightsMissing).toBe(true);
    expect(r.subtotalPKR).toBe(210000);
    expect(r.totalPKR).toBe(231000);
    for (const l of r.lines) expect(Number.isFinite(l.pkr)).toBe(true);
  });

  test('three travellers need two rooms', () => {
    const r = computeTripCost({ ...base, travellers: 3 }, city, guide, country, fx);
    expect(line(r, 'hotel').pkr).toBe(120000);
  });

  test('a single night minimum for day trips', () => {
    const r = computeTripCost({ ...base, days: 1 }, city, guide, country, fx);
    expect(line(r, 'hotel').pkr).toBe(15000);
  });

  test('insurance only when the guide requires it', () => {
    const r = computeTripCost(base, city, { ...guide, insurance_required: false }, country, fx);
    expect(line(r, 'insurance').pkr).toBe(0);
  });

  test('funds rule per_day 100 EUR', () => {
    const g = { ...guide, funds_rule: f({ kind: 'per_day' as const, amount: eur(100) }) };
    expect(computeTripCost(base, city, g, country, fx).fundsPKR).toBe(300000);
  });

  test('funds rule fixed is per traveller', () => {
    const g = { ...guide, funds_rule: f({ kind: 'fixed' as const, amount: eur(1000) }) };
    expect(computeTripCost(base, city, g, country, fx).fundsPKR).toBe(600000);
  });
});

describe('required insurance with no known price', () => {
  test('is flagged missing instead of silently dropped', () => {
    const r = computeTripCost(base, city, guide, { slug: 'testland' } as Country, fx);
    const ins = r.lines.find((l) => l.key === 'insurance')!;
    expect(ins.missing).toBe(true);
    expect(ins.pkr).toBe(0);
    expect(r.flightsMissing).toBe(false);
  });

  test('view tells the traveller it is required but not in the total', async () => {
    const { lineViews } = await import('../../src/lib/planner-view');
    const r = computeTripCost(base, city, guide, { slug: 'testland' } as Country, fx);
    const v = lineViews(r, { estimateCity: true, estimateFee: false, originName: 'Lahore' }).find((l) => l.key === 'insurance')!;
    expect(v.value).toBe('—');
    expect(v.note).toBe('Required for this visa; buy from an approved insurer. Not included in the total');
  });
});

describe('barSegments', () => {
  test('one segment per priced line, summing to 100%', async () => {
    const { barSegments } = await import('../../src/lib/planner-view');
    const r = computeTripCost(base, city, guide, country, fx);
    const segs = barSegments(r);
    expect(segs.map((s) => s.key)).toEqual(r.lines.filter((l) => l.pkr > 0 && !l.missing).map((l) => l.key));
    expect(Math.abs(segs.reduce((n, s) => n + s.pct, 0) - 100)).toBeLessThan(0.5);
  });
  test('leaves out required insurance with no price', async () => {
    const { barSegments } = await import('../../src/lib/planner-view');
    const r = computeTripCost(base, city, guide, { slug: 'testland' } as Country, fx);
    expect(barSegments(r).some((s) => s.key === 'insurance')).toBe(false);
  });
});
