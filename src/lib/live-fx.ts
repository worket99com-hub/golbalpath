import type { FX } from './money';

export const RATE_URL = 'https://open.er-api.com/v6/latest/PKR';
const KEY = 'gp-fx-v1';
const DAY = 24 * 3600 * 1000;

type StorageLike = { getItem(k: string): string | null; setItem(k: string, v: string): void };

/** Today's rates from open.er-api.com (base PKR) as rupees per unit; null if anything is missing or odd. */
export function parseRates(json: unknown, currencies: string[]): FX | null {
  if (!json || typeof json !== 'object') return null;
  const j = json as { result?: string; base_code?: string; time_last_update_unix?: number; rates?: Record<string, number> };
  if (j.result !== 'success' || j.base_code !== 'PKR' || !j.rates || typeof j.time_last_update_unix !== 'number') return null;
  const pkr_per: Record<string, number> = {};
  for (const c of currencies) {
    const r = j.rates[c];
    if (typeof r !== 'number' || !(r > 0)) return null;
    pkr_per[c] = Math.round((1 / r) * 100) / 100;
  }
  const checked_on = new Date(j.time_last_update_unix * 1000).toISOString().slice(0, 10);
  return { checked_on, source: 'https://open.er-api.com', pkr_per };
}

/** Today's rates, cached for 24 hours; the checked build rates when the network or the service fails. */
export async function getLiveFX(fallback: FX, deps: { fetch: typeof fetch; storage: StorageLike; now: number }): Promise<{ fx: FX; live: boolean }> {
  const currencies = Object.keys(fallback.pkr_per);
  try {
    const cached = JSON.parse(deps.storage.getItem(KEY) ?? 'null') as { at: number; fx: FX } | null;
    if (cached && deps.now - cached.at < DAY && currencies.every((c) => cached.fx?.pkr_per?.[c] > 0)) return { fx: cached.fx, live: true };
  } catch { /* unreadable cache */ }
  try {
    const res = await deps.fetch(RATE_URL);
    if (!res.ok) return { fx: fallback, live: false };
    const fx = parseRates(await res.json(), currencies);
    if (!fx) return { fx: fallback, live: false };
    try { deps.storage.setItem(KEY, JSON.stringify({ at: deps.now, fx })); } catch { /* storage full or blocked */ }
    return { fx, live: true };
  } catch {
    return { fx: fallback, live: false };
  }
}

/** One short line saying which rate the rupee amounts use. */
export function rateNote(fx: FX, live: boolean): string {
  const d = new Date(`${fx.checked_on}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return live ? `Rupee amounts use today's exchange rate (${d}).` : `Rupee amounts use exchange rates checked on ${d}; today's rate could not be loaded.`;
}
