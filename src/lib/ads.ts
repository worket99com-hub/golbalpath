export type AdKind = 'result' | 'in-article';
export type AdState = { mode: 'live'; client: string; slot: string } | { mode: 'preview' } | { mode: 'off' };

/**
 * What an ad space shows: a real AdSense unit once the publisher id and slot are set, a labelled
 * placeholder box when PUBLIC_ADS_PREVIEW=1 (for showing the owner where ads will go), otherwise nothing.
 */
export function adState(env: Record<string, string | undefined>, kind: AdKind): AdState {
  const client = env.PUBLIC_ADSENSE_CLIENT ?? '';
  const slot = (kind === 'result' ? env.PUBLIC_ADSENSE_SLOT_RESULT : env.PUBLIC_ADSENSE_SLOT_INARTICLE) ?? '';
  if (/^ca-pub-\d{1,20}$/.test(client) && /^\d{4,20}$/.test(slot)) return { mode: 'live', client, slot };
  return env.PUBLIC_ADS_PREVIEW === '1' ? { mode: 'preview' } : { mode: 'off' };
}
