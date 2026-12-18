import { describe, expect, test } from 'vitest';
import { parseRates, getLiveFX } from '../../src/lib/live-fx';
import type { FX } from '../../src/lib/money';

const CUR = ['USD', 'EUR'];
const api = (over: Record<string, unknown> = {}) => ({
  result: 'success', base_code: 'PKR', time_last_update_unix: 1797552000, // 2026-12-18 00:00 UTC
  rates: { PKR: 1, USD: 0.0036, EUR: 0.00334 }, ...over,
});
const fallback: FX = { checked_on: '2026-12-15', source: 'fx.json', estimate: true, pkr_per: { USD: 276.8, EUR: 299.35 } };

function memory(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

describe('parseRates', () => {
  test('turns PKR-based rates into rupees per unit', () => {
    const fx = parseRates(api(), CUR)!;
    expect(fx.pkr_per.USD).toBe(277.78);
    expect(fx.pkr_per.EUR).toBe(299.4);
    expect(fx.checked_on).toBe('2026-12-18');
    expect(fx.source).toBe('https://open.er-api.com');
  });
  test('rejects missing currencies, a wrong base and error results', () => {
    expect(parseRates(api({ rates: { USD: 0.0036 } }), CUR)).toBeNull();
    expect(parseRates(api({ base_code: 'USD' }), CUR)).toBeNull();
    expect(parseRates(api({ result: 'error' }), CUR)).toBeNull();
    expect(parseRates('junk', CUR)).toBeNull();
    expect(parseRates(api({ rates: { USD: 0, EUR: 0.003 } }), CUR)).toBeNull();
  });
});

describe('getLiveFX', () => {
  const NOW = 1797600000000;
  const ok = async () => ({ ok: true, json: async () => api() }) as unknown as Response;

  test('uses a fresh cached rate without calling the network', async () => {
    const cached = parseRates(api(), CUR)!;
    const storage = memory({ 'gp-fx-v1': JSON.stringify({ at: NOW - 3600_000, fx: cached }) });
    let calls = 0;
    const r = await getLiveFX(fallback, { fetch: (async () => { calls++; return ok(); }) as typeof fetch, storage, now: NOW });
    expect(calls).toBe(0);
    expect(r).toEqual({ fx: cached, live: true });
  });
  test('fetches again when the cache is older than 24 hours, and saves it', async () => {
    const storage = memory({ 'gp-fx-v1': JSON.stringify({ at: NOW - 25 * 3600_000, fx: fallback }) });
    let calls = 0;
    const r = await getLiveFX(fallback, { fetch: (async () => { calls++; return ok(); }) as typeof fetch, storage, now: NOW });
    expect(calls).toBe(1);
    expect(r.live).toBe(true);
    expect(r.fx.pkr_per.USD).toBe(277.78);
    expect(JSON.parse(storage.getItem('gp-fx-v1')!).at).toBe(NOW);
  });
  test('falls back to the checked rates when the call fails or returns junk', async () => {
    const reject = (async () => { throw new Error('offline'); }) as typeof fetch;
    expect(await getLiveFX(fallback, { fetch: reject, storage: memory(), now: NOW })).toEqual({ fx: fallback, live: false });
    const junk = (async () => ({ ok: true, json: async () => ({ nope: 1 }) })) as unknown as typeof fetch;
    expect(await getLiveFX(fallback, { fetch: junk, storage: memory(), now: NOW })).toEqual({ fx: fallback, live: false });
  });
});
