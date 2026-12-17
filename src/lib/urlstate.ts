import { ORIGINS, STYLES } from './constants';
import type { Origin, Style, TripInput } from './cost';

const DEFAULTS = { origin: 'LHE' as Origin, days: 5, travellers: 1, style: 'standard' as Style };

function intIn(raw: string | null, min: number, max: number, fallback: number): number {
  if (raw === null || raw.trim() === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

function intOrDefault(raw: string | null, min: number, max: number, fallback: number): number {
  const n = intIn(raw, -Infinity, Infinity, fallback);
  return n >= min && n <= max ? n : fallback;
}

function oneOf<T extends string>(raw: string | null, allowed: readonly T[], fallback: T): T {
  return raw !== null && (allowed as readonly string[]).includes(raw) ? (raw as T) : fallback;
}

export function encodeState(s: TripInput): string {
  return new URLSearchParams({
    o: s.origin, c: s.city, d: String(s.days), t: String(s.travellers), s: s.style, m: String(s.month),
  }).toString();
}

/** Read planner state from a query string; every value is validated, clamped or defaulted. */
export function decodeState(search: string, cities: string[], currentMonth: number, preferredCity?: string): TripInput {
  const q = new URLSearchParams(search);
  const fallbackCity = preferredCity && cities.includes(preferredCity) ? preferredCity : cities[0];
  return {
    origin: oneOf(q.get('o'), ORIGINS, DEFAULTS.origin),
    city: oneOf(q.get('c'), cities, fallbackCity),
    days: intIn(q.get('d'), 1, 60, DEFAULTS.days),
    travellers: intIn(q.get('t'), 1, 10, DEFAULTS.travellers),
    style: oneOf(q.get('s'), STYLES, DEFAULTS.style),
    month: intOrDefault(q.get('m'), 1, 12, currentMonth),
  };
}
