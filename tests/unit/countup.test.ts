import { describe, expect, test } from 'vitest';
import { easeOut, tweenValue } from '../../src/lib/countup';

describe('easeOut', () => {
  test('starts at 0 and ends at 1', () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
  });
  test('never goes backwards and clamps outside 0..1', () => {
    let prev = -1;
    for (let i = 0; i <= 20; i++) {
      const v = easeOut(i / 20);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
    expect(easeOut(-1)).toBe(0);
    expect(easeOut(2)).toBe(1);
  });
});

describe('tweenValue', () => {
  test('hits both ends and rounds to whole rupees', () => {
    expect(tweenValue(100, 900, 0)).toBe(100);
    expect(tweenValue(100, 900, 1)).toBe(900);
    expect(Number.isInteger(tweenValue(100, 901, 0.37))).toBe(true);
  });
  test('works downwards', () => {
    expect(tweenValue(900, 100, 1)).toBe(100);
    expect(tweenValue(900, 100, 0.5)).toBeLessThan(900);
  });
});
