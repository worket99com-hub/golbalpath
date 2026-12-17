export type SafeStorage = { get(k: string): string | null; set(k: string, v: string): void };

/** localStorage that never throws: in-app browsers often block it, so fall back to memory. */
export function safeStorage(): SafeStorage {
  const memory = new Map<string, string>();
  let ls: Storage | undefined;
  try {
    ls = (globalThis as { localStorage?: Storage }).localStorage;
  } catch {
    ls = undefined;
  }
  return {
    get(k) {
      try {
        const v = ls?.getItem(k);
        if (v !== undefined && v !== null) return v;
      } catch {
        /* blocked */
      }
      return memory.get(k) ?? null;
    },
    set(k, v) {
      memory.set(k, v);
      try {
        ls?.setItem(k, v);
      } catch {
        /* blocked: memory copy is enough for this visit */
      }
    },
  };
}
