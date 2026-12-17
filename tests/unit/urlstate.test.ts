import { describe, expect, test } from 'vitest';
import { encodeState, decodeState } from '../../src/lib/urlstate';
import type { TripInput } from '../../src/lib/cost';

const cities = ['istanbul', 'dubai'];

describe('urlstate', () => {
  test('round-trips a full state', () => {
    const s: TripInput = { origin: 'KHI', city: 'dubai', days: 7, travellers: 3, style: 'comfort', month: 11 };
    expect(decodeState('?' + encodeState(s), cities, 5)).toEqual(s);
  });
  test('uses keys o,c,d,t,s,m', () => {
    const q = encodeState({ origin: 'LHE', city: 'istanbul', days: 5, travellers: 1, style: 'standard', month: 3 });
    expect(new URLSearchParams(q).get('d')).toBe('5');
    expect([...new URLSearchParams(q).keys()].sort()).toEqual(['c', 'd', 'm', 'o', 's', 't']);
  });
  test('empty search gives defaults', () => {
    expect(decodeState('', cities, 5)).toEqual({ origin: 'LHE', city: 'istanbul', days: 5, travellers: 1, style: 'standard', month: 5 });
  });
  test('edited parameters clamp or fall back', () => {
    const r = decodeState('?d=-5&t=999&s=xyz&c=nowhere&m=13&o=XXX', cities, 5);
    expect(r).toEqual({ origin: 'LHE', city: 'istanbul', days: 1, travellers: 10, style: 'standard', month: 5 });
  });
  test('non-numeric numbers fall back to defaults', () => {
    const r = decodeState('?d=abc&t=&m=x', cities, 2);
    expect(r.days).toBe(5);
    expect(r.travellers).toBe(1);
    expect(r.month).toBe(2);
  });
  test('days above 60 clamp to 60 and decimals truncate', () => {
    expect(decodeState('?d=400', cities, 1).days).toBe(60);
    expect(decodeState('?d=6.7', cities, 1).days).toBe(6);
  });
  test('preferred city wins when the search has none', () => {
    expect(decodeState('', cities, 1, 'dubai').city).toBe('dubai');
  });
});
