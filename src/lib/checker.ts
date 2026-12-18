import type { EMPLOYMENT, TRAVELLED } from './constants';
import { computeTripCost } from './cost';
import { toPKR, type FX } from './money';
import type { City, Country, Guide } from './schemas';

export type Purpose = 'visit' | 'study' | 'work';
export type Band = 'weak' | 'fair' | 'strong';
type Employment = (typeof EMPLOYMENT)[number];
type Travelled = (typeof TRAVELLED)[number];

export type Answers = {
  country: string;
  purpose: Purpose;
  employment: Employment;
  years?: 'lt1' | '1to3' | '3plus';
  income: 'lt50k' | '50to150k' | '150to400k' | '400kplus';
  savingsPKR: number;
  seasoned: boolean;
  days?: 7 | 14 | 30;
  travelled: Travelled;
  refusals: 'none' | 'one' | 'two_plus';
  family: boolean;
  property: boolean;
  payer: 'self' | 'family' | 'other';
  admission?: 'unconditional' | 'conditional' | 'none';
  english?: 'yes' | 'no' | 'not_needed';
  jobOffer?: boolean;
};

export type FactorId = 'funds' | 'seasoned' | 'work' | 'income' | 'travel' | 'refusals' | 'ties' | 'admission' | 'english' | 'job_offer' | 'experience';
export type GapId =
  | 'funds_short' | 'funds_recent' | 'no_job' | 'short_job' | 'student_ties' | 'low_income' | 'no_travel'
  | 'past_refusal' | 'weak_ties' | 'admission' | 'english' | 'job_offer' | 'experience';
export type NoteId = 'sponsor_docs' | 'third_party' | 'no_fixed_amount';
export type Factor = { id: FactorId; points: number; max: number };
export type Gap = { id: GapId; factor: FactorId; lost: number; docs: string[] };
export type CheckerGuide = Pick<Guide, 'country' | 'purpose' | 'fee' | 'funds_rule' | 'refusal_rate' | 'main_city' | 'insurance_required'>;
export type CheckerContext = { guide: CheckerGuide; country: Country; city?: City };
export type Result = {
  factors: Factor[];
  score: number;
  band: Band;
  neededPKR: number | null;
  gaps: Gap[];
  notes: NoteId[];
  refusal?: { rate: number; year: number };
};

type Row = { max: number; values: Record<string, number> };

const FUNDS_FULL = { x1_5: 25, x1: 18, x0_6: 8, below: 0 };
const REFUSALS = { none: 10, one: 4, two_plus: 0 };
const TRAVEL_10 = { schengen_uk_us: 10, gcc_asia: 6, none: 3 };

/** The whole points table, one row per factor. The page prints this same table. */
export const POINTS: Record<Purpose, Partial<Record<FactorId, Row>>> = {
  visit: {
    funds: { max: 25, values: FUNDS_FULL },
    seasoned: { max: 10, values: { yes: 10, no: 0 } },
    work: { max: 20, values: { '3plus': 20, '1to3': 14, lt1: 7, retired: 20, student: 10, unemployed: 0 } },
    income: { max: 10, values: { '400kplus': 10, '150to400k': 8, '50to150k': 5, lt50k: 2 } },
    travel: { max: 15, values: { schengen_uk_us: 15, gcc_asia: 9, none: 3 } },
    refusals: { max: 10, values: REFUSALS },
    ties: { max: 10, values: { family: 5, property: 5 } },
  },
  study: {
    admission: { max: 25, values: { unconditional: 25, conditional: 12, none: 0 } },
    funds: { max: 25, values: FUNDS_FULL },
    seasoned: { max: 10, values: { yes: 10, no: 0 } },
    english: { max: 15, values: { yes: 15, not_needed: 15, no: 0 } },
    travel: { max: 10, values: TRAVEL_10 },
    refusals: { max: 10, values: REFUSALS },
    ties: { max: 5, values: { any: 5, none: 0 } },
  },
  work: {
    job_offer: { max: 35, values: { yes: 35, no: 0 } },
    experience: { max: 20, values: { '3plus': 20, '1to3': 12, lt1: 5, none: 0 } },
    funds: { max: 15, values: { x1_5: 15, x1: 10, x0_6: 5, below: 0 } },
    seasoned: { max: 5, values: { yes: 5, no: 0 } },
    refusals: { max: 10, values: REFUSALS },
    travel: { max: 10, values: TRAVEL_10 },
    ties: { max: 5, values: { any: 5, none: 0 } },
  },
};

/** Documents that have their own Pakistan guide on the site. */
export const PAKISTAN_GUIDE: Record<string, string> = {
  passport: '/pakistan/passport/',
  'police-certificate': '/pakistan/police-certificate/',
  'polio-certificate': '/pakistan/polio-certificate/',
  'protector-stamp': '/pakistan/protector/',
  'degree-attested': '/pakistan/hec-attestation/',
};

export function bandFor(score: number): Band {
  return score >= 70 ? 'strong' : score >= 45 ? 'fair' : 'weak';
}

const hasJob = (e: Employment) => e === 'employed' || e === 'business';

/** The questions that apply to the answers so far, in order. */
export function questionsFor(a: Partial<Answers>): string[] {
  const q = ['country', 'purpose'];
  if (a.purpose !== 'study') {
    q.push('employment');
    if (a.employment && hasJob(a.employment)) q.push('years');
  }
  if (a.purpose !== 'study' && a.purpose !== 'work') q.push('income');
  q.push('savings', 'seasoned');
  if (a.purpose === 'visit') q.push('days');
  q.push('travelled', 'refusals', 'ties', 'payer');
  if (a.purpose === 'study') q.push('admission', 'english');
  if (a.purpose === 'work') q.push('jobOffer');
  return q;
}

/** Rupees the applicant should be able to show; null when the site has no figure for this visa. */
export function neededFunds(a: Answers, ctx: CheckerContext, fx: FX, month: number): number | null {
  const rule = ctx.guide.funds_rule?.value;
  if (a.purpose === 'visit') {
    const days = a.days ?? 14;
    const trip = ctx.city
      ? computeTripCost({ origin: 'LHE', city: ctx.city.slug, days, travellers: 1, style: 'standard', month }, ctx.city, ctx.guide as Guide, ctx.country, fx).totalPKR
      : null;
    const ruled = rule ? toPKR(rule.amount, fx) * (rule.kind === 'per_day' ? days : 1) : null;
    if (trip === null && ruled === null) return null;
    return Math.max(trip ?? 0, ruled ?? 0);
  }
  if (!rule) return null;
  return toPKR(rule.amount, fx) * (rule.kind === 'per_day' ? 365 : 1);
}

function fundsKey(ratio: number) {
  return ratio >= 1.5 ? 'x1_5' : ratio >= 1 ? 'x1' : ratio >= 0.6 ? 'x0_6' : 'below';
}

function gapFor(id: FactorId, a: Answers): { id: GapId; docs: string[] } {
  switch (id) {
    case 'funds': return { id: 'funds_short', docs: a.purpose === 'visit' ? ['bank-statement', 'bank-certificate'] : ['bank-statement', 'bank-certificate', 'proof-of-funds'] };
    case 'seasoned': return { id: 'funds_recent', docs: ['bank-statement', 'cover-letter'] };
    case 'work':
      if (a.employment === 'unemployed') return { id: 'no_job', docs: ['sponsor-letter', 'sponsor-bank-statement'] };
      if (a.employment === 'student') return { id: 'student_ties', docs: ['student-letter'] };
      return { id: 'short_job', docs: a.employment === 'business' ? ['business-registration', 'ntn-certificate'] : ['noc-employer', 'salary-slips'] };
    case 'income': return { id: 'low_income', docs: a.employment === 'employed' ? ['salary-slips'] : a.employment === 'business' ? ['ntn-certificate'] : ['sponsor-letter'] };
    case 'travel': return { id: 'no_travel', docs: ['old-passports'] };
    case 'refusals': return { id: 'past_refusal', docs: ['cover-letter'] };
    case 'ties': return { id: 'weak_ties', docs: ['property-documents', 'frc', 'marriage-certificate'] };
    case 'admission': return { id: 'admission', docs: ['admission-letter'] };
    case 'english': return { id: 'english', docs: ['english-test'] };
    case 'job_offer': return { id: 'job_offer', docs: ['job-offer'] };
    case 'experience': return { id: 'experience', docs: ['noc-employer', 'degree-attested'] };
  }
}

/** File strength for these answers: points per factor, a 0–100 score scaled over the factors that apply, and the gaps. */
export function scoreFile(a: Answers, ctx: CheckerContext, fx: FX, month: number): Result {
  const table = POINTS[a.purpose];
  const neededPKR = neededFunds(a, ctx, fx, month);
  const notes: NoteId[] = [];
  const pick = (id: FactorId, key: string): Factor => ({ id, points: table[id]!.values[key] ?? 0, max: table[id]!.max });
  const anyTie = a.family || a.property ? 'any' : 'none';
  const factors: Factor[] = [];

  for (const id of Object.keys(table) as FactorId[]) {
    switch (id) {
      case 'funds':
        if (neededPKR === null || neededPKR <= 0) { notes.push('no_fixed_amount'); break; }
        factors.push(pick(id, fundsKey(Math.max(0, a.savingsPKR) / neededPKR)));
        break;
      case 'seasoned': factors.push(pick(id, a.seasoned ? 'yes' : 'no')); break;
      case 'work': factors.push(pick(id, hasJob(a.employment) ? (a.years ?? 'lt1') : a.employment)); break;
      case 'income': factors.push(pick(id, a.income)); break;
      case 'travel': factors.push(pick(id, a.travelled)); break;
      case 'refusals': factors.push(pick(id, a.refusals)); break;
      case 'ties':
        factors.push(a.purpose === 'visit'
          ? { id, points: (a.family ? 5 : 0) + (a.property ? 5 : 0), max: table.ties!.max }
          : pick(id, anyTie));
        break;
      case 'admission': factors.push(pick(id, a.admission ?? 'none')); break;
      case 'english': factors.push(pick(id, a.english ?? 'no')); break;
      case 'job_offer': factors.push(pick(id, a.jobOffer ? 'yes' : 'no')); break;
      case 'experience': factors.push(pick(id, hasJob(a.employment) ? (a.years ?? 'lt1') : 'none')); break;
    }
  }

  const got = factors.reduce((s, f) => s + f.points, 0);
  const max = factors.reduce((s, f) => s + f.max, 0);
  const score = max ? Math.round((got / max) * 100) : 0;
  const gaps: Gap[] = factors
    .filter((f) => f.points / f.max < 0.6)
    .map((f) => ({ ...gapFor(f.id, a), factor: f.id, lost: f.max - f.points }))
    .sort((x, y) => y.lost - x.lost);
  if (a.payer === 'family') notes.push('sponsor_docs');
  if (a.payer === 'other') notes.push('third_party');
  const rr = ctx.guide.refusal_rate?.value;
  return { factors, score, band: bandFor(score), neededPKR, gaps, notes, ...(rr ? { refusal: { rate: rr.rate, year: rr.year } } : {}) };
}
