import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { POINTS, bandFor, neededFunds, scoreFile, questionsFor, type Answers, type CheckerContext, type CheckerGuide } from '../../src/lib/checker';
import { computeTripCost } from '../../src/lib/cost';
import { toPKR, type FX } from '../../src/lib/money';
import type { City, Country, Guide } from '../../src/lib/schemas';

const fx: FX = { checked_on: '2026-12-18', source: 'x', pkr_per: { GBP: 358, EUR: 300 } };
const fact = <T,>(value: T) => ({ value, source: 'https://gov.example', checked_on: '2026-12-18' });
const guide = (extra: Partial<CheckerGuide> = {}): CheckerGuide => ({
  country: 'uk', purpose: 'visit', fee: fact({ amount: 135, currency: 'GBP' }), insurance_required: false, main_city: 'london', ...extra,
}) as CheckerGuide;
const city = {
  slug: 'london', country: 'uk', name_en: 'London', name_ur: 'x',
  tiers: { budget: { hotel_night: { amount: 50, currency: 'GBP' }, food_day: { amount: 20, currency: 'GBP' }, transport_day: { amount: 8, currency: 'GBP' } },
    standard: { hotel_night: { amount: 100, currency: 'GBP' }, food_day: { amount: 40, currency: 'GBP' }, transport_day: { amount: 10, currency: 'GBP' } },
    comfort: { hotel_night: { amount: 200, currency: 'GBP' }, food_day: { amount: 80, currency: 'GBP' }, transport_day: { amount: 20, currency: 'GBP' } } },
  attractions_per_person: { amount: 60, currency: 'GBP' }, itinerary_en: [], flights: { LHE: { low: 200000, high: 300000 } },
  peak_months: [7], peak_multiplier: 1.2, source: 'x', checked_on: '2026-12-18', estimate: true,
} as unknown as City;
const country = { slug: 'uk', name_en: 'United Kingdom' } as Country;
const ctx = (g = guide(), c: City | null = city): CheckerContext => ({ guide: g, country, city: c ?? undefined });

const strong: Answers = {
  country: 'uk', purpose: 'visit', employment: 'employed', years: '3plus', income: '400kplus', savingsPKR: 5_000_000, seasoned: true,
  days: 14, travelled: 'schengen_uk_us', refusals: 'none', family: true, property: true, payer: 'self',
};
const weak: Answers = {
  country: 'uk', purpose: 'visit', employment: 'unemployed', income: 'lt50k', savingsPKR: 50_000, seasoned: false,
  days: 14, travelled: 'none', refusals: 'two_plus', family: false, property: false, payer: 'self',
};
const tripNeed = () => computeTripCost({ origin: 'LHE', city: 'london', days: 14, travellers: 1, style: 'standard', month: 3 }, city, guide() as Guide, country, fx).totalPKR;

describe('points table', () => {
  test.each(['visit', 'study', 'work'] as const)('%s totals 100', (p) => {
    expect(Object.values(POINTS[p]).reduce((s, f) => s + f.max, 0)).toBe(100);
  });
  test('bands', () => {
    expect([bandFor(70), bandFor(69), bandFor(45), bandFor(44)]).toEqual(['strong', 'fair', 'fair', 'weak']);
  });
});

describe('money needed', () => {
  test('visit uses the trip cost for the main city', () => {
    expect(neededFunds(strong, ctx(), fx, 3)).toBe(tripNeed());
  });
  test('visit is raised to a per-day funds rule', () => {
    const g = guide({ funds_rule: fact({ kind: 'per_day' as const, amount: { amount: 1000, currency: 'EUR' } }) });
    expect(neededFunds(strong, ctx(g), fx, 3)).toBe(Math.max(tripNeed(), 1000 * 300 * 14));
  });
  test('study uses the fixed funds rule', () => {
    const g = guide({ purpose: 'study', funds_rule: fact({ kind: 'fixed' as const, amount: { amount: 11904, currency: 'EUR' } }) });
    expect(neededFunds({ ...strong, purpose: 'study' }, ctx(g), fx, 3)).toBe(toPKR({ amount: 11904, currency: 'EUR' }, fx));
  });
  test('no rule and no city gives null', () => {
    expect(neededFunds(strong, ctx(guide(), null), fx, 3)).toBeNull();
  });
});

describe('scoreFile', () => {
  test('strong visit profile', () => {
    const r = scoreFile(strong, ctx(), fx, 3);
    expect(r.band).toBe('strong');
    expect(r.gaps).toEqual([]);
    expect(r.score).toBe(100);
  });
  test('weak visit profile leads with money', () => {
    const r = scoreFile(weak, ctx(), fx, 3);
    expect(r.band).toBe('weak');
    expect(r.gaps[0].id).toBe('funds_short');
    expect(r.gaps.map((g) => g.id)).toEqual(expect.arrayContaining(['no_job', 'funds_recent', 'past_refusal', 'weak_ties', 'no_travel']));
  });
  test('savings exactly equal to the need scores 18', () => {
    const r = scoreFile({ ...strong, savingsPKR: tripNeed() }, ctx(), fx, 3);
    expect(r.factors.find((f) => f.id === 'funds')).toEqual({ id: 'funds', points: 18, max: 25 });
  });
  test('without a money figure the factor is left out and the score scales', () => {
    const r = scoreFile(strong, ctx(guide(), null), fx, 3);
    expect(r.factors.some((f) => f.id === 'funds')).toBe(false);
    expect(r.notes).toContain('no_fixed_amount');
    expect(r.score).toBe(100);
    expect(r.neededPKR).toBeNull();
  });
  test('a stale years answer is ignored for retired people', () => {
    const r = scoreFile({ ...strong, employment: 'retired', years: 'lt1' }, ctx(), fx, 3);
    expect(r.factors.find((f) => f.id === 'work')?.points).toBe(20);
  });
  test('study without admission', () => {
    const g = guide({ purpose: 'study', funds_rule: fact({ kind: 'fixed' as const, amount: { amount: 11904, currency: 'EUR' } }) });
    const r = scoreFile({ ...strong, purpose: 'study', admission: 'none', english: 'yes' }, ctx(g), fx, 3);
    const gap = r.gaps.find((x) => x.id === 'admission');
    expect(gap?.docs).toContain('admission-letter');
  });
  test('work without a job offer leads with the job offer', () => {
    const g = guide({ purpose: 'work' });
    const r = scoreFile({ ...strong, purpose: 'work', jobOffer: false }, ctx(g, null), fx, 3);
    expect(r.gaps[0].id).toBe('job_offer');
  });
  test('family paying adds the sponsor note', () => {
    expect(scoreFile({ ...strong, payer: 'family' }, ctx(), fx, 3).notes).toContain('sponsor_docs');
  });
  test('refusal context comes from the guide', () => {
    const g = guide({ refusal_rate: fact({ year: 2025, rate: 0.44 }) });
    expect(scoreFile(strong, ctx(g), fx, 3).refusal).toEqual({ year: 2025, rate: 0.44 });
  });
  test('every gap document exists in the library', () => {
    const ids = new Set((parse(readFileSync('src/data/documents.yaml', 'utf8')) as { id: string }[]).map((d) => d.id));
    const all = [weak, { ...weak, employment: 'employed' as const, years: 'lt1' as const }, { ...weak, employment: 'business' as const, years: 'lt1' as const }, { ...weak, employment: 'student' as const }];
    const purposes = [['visit', guide()], ['study', guide({ purpose: 'study', funds_rule: fact({ kind: 'fixed' as const, amount: { amount: 9000, currency: 'EUR' } }) })], ['work', guide({ purpose: 'work', funds_rule: fact({ kind: 'fixed' as const, amount: { amount: 1270, currency: 'GBP' } }) })]] as const;
    for (const a of all) for (const [p, g] of purposes) {
      const r = scoreFile({ ...a, purpose: p, admission: 'none', english: 'no', jobOffer: false }, ctx(g), fx, 3);
      for (const gap of r.gaps) for (const d of gap.docs) expect(ids.has(d), d).toBe(true);
    }
  });
});

describe('questionsFor', () => {
  test('visit for an unemployed person skips years and asks days', () => {
    const q = questionsFor({ purpose: 'visit', employment: 'unemployed' });
    expect(q).not.toContain('years');
    expect(q).toContain('days');
  });
  test('study asks admission and English, not days', () => {
    const q = questionsFor({ purpose: 'study', employment: 'student' });
    expect(q).toEqual(expect.arrayContaining(['admission', 'english']));
    expect(q).not.toContain('days');
    expect(q).not.toContain('employment');
    expect(q).not.toContain('income');
  });
  test('work does not ask income, which it does not score', () => {
    expect(questionsFor({ purpose: 'work', employment: 'employed' })).not.toContain('income');
  });
  test('employed person is asked years; work asks job offer', () => {
    const q = questionsFor({ purpose: 'work', employment: 'employed' });
    expect(q).toEqual(expect.arrayContaining(['years', 'jobOffer']));
    expect(q[0]).toBe('country');
  });
});
