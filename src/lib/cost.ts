import type { City, Country, Guide } from './schemas';
import { ORIGINS, STYLES } from './constants';
import { toPKR, type FX } from './money';

export type Origin = (typeof ORIGINS)[number];
export type Style = (typeof STYLES)[number];
export type TripInput = { origin: Origin; city: string; days: number; travellers: number; style: Style; month: number };
export type CostKey = 'visa' | 'flights' | 'hotel' | 'food' | 'transport' | 'attractions' | 'insurance' | 'buffer';
export type CostLine = { key: CostKey; pkr: number; range?: [number, number]; missing?: boolean };
export type TripCost = {
  lines: CostLine[];
  subtotalPKR: number;
  totalPKR: number;
  perPersonPKR: number;
  fundsPKR: number | null;
  flightsMissing: boolean;
};

export const BUFFER_RATE = 0.1;

export function computeTripCost(input: TripInput, city: City, guide: Guide, country: Country, fx: FX): TripCost {
  const { days, travellers, style, origin, month } = input;
  const nights = Math.max(days - 1, 1);
  const rooms = Math.ceil(travellers / 2);
  const peak = city.peak_months.includes(month) ? city.peak_multiplier : 1;
  const tier = city.tiers[style];
  const pkr = (m: { amount: number; currency: string }) => toPKR(m, fx);

  const fare = city.flights[origin];
  const flights: CostLine = fare
    ? {
        key: 'flights',
        pkr: Math.round(((fare.low + fare.high) / 2) * travellers * peak),
        range: [Math.round(fare.low * travellers * peak), Math.round(fare.high * travellers * peak)],
      }
    : { key: 'flights', pkr: 0, missing: true };

  const insurance: CostLine = !guide.insurance_required
    ? { key: 'insurance', pkr: 0 }
    : country.insurance_per_day
      ? { key: 'insurance', pkr: pkr(country.insurance_per_day) * days * travellers }
      : { key: 'insurance', pkr: 0, missing: true };

  const lines: CostLine[] = [
    { key: 'visa', pkr: pkr(guide.fee.value) * travellers },
    flights,
    { key: 'hotel', pkr: Math.round(pkr(tier.hotel_night) * nights * rooms * peak) },
    { key: 'food', pkr: pkr(tier.food_day) * days * travellers },
    { key: 'transport', pkr: pkr(tier.transport_day) * days * travellers },
    { key: 'attractions', pkr: pkr(city.attractions_per_person) * travellers },
    insurance,
  ];
  const subtotalPKR = lines.reduce((s, l) => s + l.pkr, 0);
  const buffer = Math.round(subtotalPKR * BUFFER_RATE);
  lines.push({ key: 'buffer', pkr: buffer });
  const totalPKR = subtotalPKR + buffer;

  let fundsPKR: number | null = null;
  const rule = guide.funds_rule?.value;
  if (rule) fundsPKR = rule.kind === 'per_day' ? pkr(rule.amount) * days * travellers : pkr(rule.amount) * travellers;

  return { lines, subtotalPKR, totalPKR, perPersonPKR: Math.round(totalPKR / travellers), fundsPKR, flightsMissing: !fare };
}
