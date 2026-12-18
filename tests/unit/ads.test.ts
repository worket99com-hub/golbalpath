import { describe, expect, test } from 'vitest';
import { adState } from '../../src/lib/ads';

describe('adState', () => {
  test('live with a valid publisher id and slot', () => {
    expect(adState({ PUBLIC_ADSENSE_CLIENT: 'ca-pub-123456', PUBLIC_ADSENSE_SLOT_RESULT: '98765' }, 'result')).toEqual({ mode: 'live', client: 'ca-pub-123456', slot: '98765' });
  });
  test('off when nothing is set', () => {
    expect(adState({}, 'in-article')).toEqual({ mode: 'off' });
  });
  test('off with a malformed id, even with a slot', () => {
    expect(adState({ PUBLIC_ADSENSE_CLIENT: 'pub-123', PUBLIC_ADSENSE_SLOT_INARTICLE: '98765' }, 'in-article')).toEqual({ mode: 'off' });
  });
  test('preview boxes only when asked and not live', () => {
    expect(adState({ PUBLIC_ADS_PREVIEW: '1' }, 'in-article')).toEqual({ mode: 'preview' });
    expect(adState({ PUBLIC_ADS_PREVIEW: '1', PUBLIC_ADSENSE_CLIENT: 'ca-pub-1', PUBLIC_ADSENSE_SLOT_INARTICLE: '5555' }, 'in-article').mode).toBe('live');
  });
});
