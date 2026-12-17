import { describe, expect, test } from 'vitest';
import { toPKR, formatPKR, type FX } from '../../src/lib/money';

const fx: FX = { checked_on: '2026-12-18', source: 'https://example.com', pkr_per: { EUR: 300 } };

describe('toPKR', () => {
  test('converts with the pkr_per rate', () => {
    expect(toPKR({ amount: 90, currency: 'EUR' }, fx)).toBe(27000);
  });
  test('PKR passes through', () => {
    expect(toPKR({ amount: 1234, currency: 'PKR' }, fx)).toBe(1234);
  });
  test('rounds to whole rupees', () => {
    expect(toPKR({ amount: 1.0047, currency: 'EUR' }, fx)).toBe(301);
    expect(toPKR({ amount: 1.009, currency: 'EUR' }, fx)).toBe(303);
  });
  test('unknown currency throws', () => {
    expect(() => toPKR({ amount: 1, currency: 'JPY' }, fx)).toThrow('Unknown currency JPY in fx.json');
  });
});

describe('formatPKR', () => {
  test('uses lakh grouping', () => {
    expect(formatPKR(627000)).toBe('Rs 6,27,000');
    expect(formatPKR(1234567)).toBe('Rs 12,34,567');
  });
  test('formats zero and small numbers', () => {
    expect(formatPKR(0)).toBe('Rs 0');
    expect(formatPKR(950)).toBe('Rs 950');
  });
});
