import type { Money } from './schemas';

export type { Money };
export type FX = { checked_on: string; source: string; estimate?: boolean; pkr_per: Record<string, number> };

export function toPKR(m: Money, fx: FX): number {
  if (m.currency === 'PKR') return Math.round(m.amount);
  const rate = fx.pkr_per[m.currency];
  if (rate === undefined) throw new Error(`Unknown currency ${m.currency} in fx.json`);
  return Math.round(m.amount * rate);
}

const lakh = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

export function formatPKR(n: number): string {
  return `Rs ${lakh.format(Math.round(n))}`;
}
