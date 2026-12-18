import { describe, expect, test } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { parse } from 'yaml';
import { interviewSetSchema } from '../../src/lib/schemas';

const sets = parse(readFileSync('src/data/interview.yaml', 'utf8')) as unknown[];

describe('interview practice', () => {
  test('has the seven planned sets', () => {
    expect(sets.map((s) => (s as { id: string }).id)).toEqual(['uk-visit', 'us-visit', 'schengen-visit', 'us-student', 'uk-student', 'canada-student', 'australia-student']);
  });
  test('each set passes the schema with 8 to 10 questions', () => {
    for (const s of sets) {
      const r = interviewSetSchema.safeParse(s);
      expect(r.success, JSON.stringify(r.error?.issues?.[0])).toBe(true);
    }
  });
  test('gives guidance, never guarantees or scripts', () => {
    const text = JSON.stringify(sets);
    expect(text).not.toMatch(/guarantee|100%|memori[sz]e this answer/i);
  });
  test('every set links to an existing guide', () => {
    for (const s of sets as { visa_link: string }[]) {
      const [, , country, purpose] = s.visa_link.split('/');
      expect(existsSync(`src/content/guides/${country}-${purpose}.yaml`), s.visa_link).toBe(true);
    }
  });
});
