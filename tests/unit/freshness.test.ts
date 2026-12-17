import { describe, expect, test } from 'vitest';
import { daysSince, isStale } from '../../src/lib/freshness';

const today = new Date('2026-12-18T10:00:00+05:00');

describe('freshness', () => {
  test('daysSince counts whole calendar days', () => {
    expect(daysSince('2026-09-19', today)).toBe(90);
    expect(daysSince('2026-12-18', today)).toBe(0);
  });
  test('a fact checked exactly 90 days ago is still fresh', () => {
    expect(isStale('2026-09-19', today)).toBe(false);
  });
  test('a fact checked 91 days ago is stale', () => {
    expect(isStale('2026-09-18', today)).toBe(true);
  });
  test('maxDays can be overridden', () => {
    expect(isStale('2026-12-01', today, 7)).toBe(true);
  });
});
