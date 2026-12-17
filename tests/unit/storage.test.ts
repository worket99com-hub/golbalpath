import { afterEach, describe, expect, test } from 'vitest';
import { safeStorage } from '../../src/lib/storage';

const g = globalThis as any;
afterEach(() => { Object.defineProperty(g, 'localStorage', { value: undefined, configurable: true, writable: true }); delete g.localStorage; });

describe('safeStorage', () => {
  test('uses localStorage when it works', () => {
    const m = new Map<string, string>();
    g.localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    const s = safeStorage();
    s.set('a', '1');
    expect(m.get('a')).toBe('1');
    expect(s.get('a')).toBe('1');
  });
  test('safeStorage falls back to memory', () => {
    g.localStorage = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    const s = safeStorage();
    expect(() => s.set('a', '1')).not.toThrow();
    expect(s.get('a')).toBe('1');
  });
  test('works when localStorage is missing entirely', () => {
    const s = safeStorage();
    s.set('b', '2');
    expect(s.get('b')).toBe('2');
  });
  test('works when merely reading localStorage throws', () => {
    Object.defineProperty(g, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
    const s = safeStorage();
    s.set('c', '3');
    expect(s.get('c')).toBe('3');
  });
});
