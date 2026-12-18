import { PURPOSES } from './constants';
import { computeTripCost } from './cost';
import { formatPKR, toPKR, type FX } from './money';
import type { City, Country, Guide } from './schemas';

export type Purpose = (typeof PURPOSES)[number];
export type CompareData = { countries: Country[]; guides: Guide[]; cities: City[] };
export type Cell = { text: string; sub?: string; href?: string };
export type CompareRow = { key: string; label: string; cells: Cell[] };

const DEFAULTS = ['uk', 'germany', 'usa'];

function days(g: Guide): string {
  const { min, max } = g.processing_days.value;
  return min === max ? `${max} days` : `${min}–${max} days`;
}

/** One row per fact, one cell per chosen country; countries without a guide for the purpose say so. */
export function compareRows(slugs: string[], purpose: Purpose, data: CompareData, fx: FX, month: number): CompareRow[] {
  const guides = slugs.map((s) => data.guides.find((g) => g.country === s && g.purpose === purpose));
  const none: Cell = { text: 'No guide yet' };
  const per = (f: (g: Guide, slug: string) => Cell): Cell[] => guides.map((g, i) => (g ? f(g, slugs[i]) : none));
  const rows: CompareRow[] = [
    { key: 'fee', label: 'Visa fee', cells: per((g) => g.fee.value.amount === 0 ? { text: 'No visa fee' } : { text: formatPKR(toPKR(g.fee.value, fx)), sub: `${g.fee.value.currency} ${g.fee.value.amount.toLocaleString('en-GB')}` }) },
    { key: 'processing', label: 'Processing time', cells: per((g) => ({ text: days(g) })) },
    { key: 'refusal', label: 'Pakistani applicants refused', cells: per((g) => g.refusal_rate ? { text: `${Math.round(g.refusal_rate.value.rate * 100)}% (${g.refusal_rate.value.year})` } : { text: 'Not published' }) },
    { key: 'funds', label: 'Money to show', cells: per((g) => g.funds_rule
      ? { text: formatPKR(toPKR(g.funds_rule.value.amount, fx)), sub: g.funds_rule.value.kind === 'per_day' ? 'per day of stay' : `${g.funds_rule.value.amount.currency} ${g.funds_rule.value.amount.amount.toLocaleString('en-GB')}` }
      : { text: '—' }) },
  ];
  if (purpose === 'visit') {
    rows.push({ key: 'trip', label: '7-day trip from Lahore', cells: per((g, slug) => {
      const city = data.cities.find((c) => c.slug === g.main_city) ?? data.cities.find((c) => c.country === slug);
      const country = data.countries.find((c) => c.slug === slug);
      if (!city || !country) return { text: 'No estimate yet' };
      const cost = computeTripCost({ origin: 'LHE', city: city.slug, days: 7, travellers: 1, style: 'standard', month }, city, g, country, fx);
      return { text: formatPKR(cost.totalPKR), sub: `${city.name_en}, standard style`, href: `/tools/kharcha-planner/?c=${city.slug}&d=7&t=1` };
    }) });
  }
  rows.push(
    { key: 'apply', label: 'Where to apply', cells: per((g) => ({ text: g.apply_where.value, href: g.apply_url })) },
    { key: 'guide', label: 'Full guide', cells: per((g, slug) => ({ text: 'Read the guide', href: `/visa/${slug}/${purpose}/` })) },
  );
  return rows;
}

/** Countries and purpose from ?c=uk,germany&p=visit: 2 or 3 known, unique countries, otherwise the defaults. */
export function parseCompareQuery(search: string, slugs: string[]): { slugs: string[]; purpose: Purpose } {
  const q = new URLSearchParams(search);
  const p = q.get('p') as Purpose | null;
  const purpose = p && (PURPOSES as readonly string[]).includes(p) ? p : 'visit';
  const chosen = [...new Set((q.get('c') ?? '').split(',').map((s) => s.trim()).filter((s) => slugs.includes(s)))].slice(0, 3);
  return { slugs: chosen.length >= 2 ? chosen : DEFAULTS.filter((s) => slugs.includes(s)), purpose };
}
