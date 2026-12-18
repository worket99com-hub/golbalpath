import buildFx from '../data/fx.json';
import { getLiveFX } from '../lib/live-fx';
import { safeStorage } from '../lib/storage';
import type { FX } from '../lib/money';

let pending: Promise<{ fx: FX; live: boolean }> | undefined;

/** Today's rates once per page (shared by every tool on it). */
export function liveFX(): Promise<{ fx: FX; live: boolean }> {
  if (!pending) {
    const s = safeStorage();
    pending = getLiveFX(buildFx as FX, {
      fetch: (input, init) => fetch(input, init),
      storage: { getItem: (k) => s.get(k), setItem: (k, v) => s.set(k, v) },
      now: Date.now(),
    });
  }
  return pending;
}
