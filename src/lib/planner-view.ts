import type { CostKey, TripCost } from './cost';
import { formatPKR } from './money';

export const LINE_LABEL: Record<CostKey, string> = {
  visa: 'Visa fee',
  flights: 'Return flights',
  hotel: 'Hotel',
  food: 'Food',
  transport: 'Local transport',
  attractions: 'Sightseeing tickets',
  insurance: 'Travel insurance',
  buffer: 'Extra 10% for surprises',
};

export const ORIGIN_LABEL = { LHE: 'Lahore', KHI: 'Karachi', ISB: 'Islamabad', PEW: 'Peshawar', MUX: 'Multan', SKT: 'Sialkot' } as const;
export const STYLE_LABEL = { budget: 'Budget', standard: 'Standard', comfort: 'Comfort' } as const;
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type LineView = { key: CostKey; label: string; value: string; note?: string; estimate: boolean };

export function lineViews(cost: TripCost, opts: { estimateCity: boolean; estimateFee: boolean; originName: string }): LineView[] {
  return cost.lines
    .filter((l) => l.pkr > 0 || l.missing)
    .map((l) => {
      if (l.missing) {
        const note = l.key === 'insurance'
          ? 'Required for this visa; buy from an approved insurer. Not included in the total'
          : `No fare data from ${opts.originName} yet; not included in the total`;
        return { key: l.key, label: LINE_LABEL[l.key], value: '—', note, estimate: false };
      }
      const note = l.range ? `${formatPKR(l.range[0])} to ${formatPKR(l.range[1])}` : undefined;
      const estimate = l.key === 'visa' ? opts.estimateFee : l.key !== 'buffer' && (l.key === 'flights' || opts.estimateCity);
      return { key: l.key, label: LINE_LABEL[l.key], value: formatPKR(l.pkr), note, estimate };
    });
}

/** Share of the trip total for each priced line, for the 3D cost bar. Missing and zero lines are left out. */
export function barSegments(cost: TripCost): { key: CostKey; pct: number }[] {
  const priced = cost.lines.filter((l) => l.pkr > 0 && !l.missing);
  const sum = priced.reduce((n, l) => n + l.pkr, 0);
  return sum === 0 ? [] : priced.map((l) => ({ key: l.key, pct: (l.pkr / sum) * 100 }));
}

/** Colours for the cost bar and the matching swatches in the line list. */
export const BAR_COLORS: Record<CostKey, string> = {
  flights: '#F4B740', hotel: '#3DDC97', food: '#1E9E73', transport: '#8FD9F0',
  attractions: '#E8875B', visa: '#C9A2F2', insurance: '#F2D7A0', buffer: '#6E8E86',
};
