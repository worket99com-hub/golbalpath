import { describe, expect, test } from 'vitest';
import { buildChecklist, type Profile } from '../../src/lib/checklist';
import type { DocRule, DocumentInfo } from '../../src/lib/schemas';

const lib: DocumentInfo[] = ['passport', 'noc-employer', 'salary-slips', 'ntn-certificate', 'sponsor-letter', 'sponsor-bank-statement', 'frc', 'parents-consent', 'old-passports', 'student-letter'].map((id) => ({
  id, title_en: id.toUpperCase(), title_ur: id, how_en: `how ${id}`,
}));

const docs: DocRule[] = [
  { id: 'passport' },
  { id: 'noc-employer', when: { employment: ['employed'] } },
  { id: 'salary-slips', when: { employment: ['employed'] }, note_en: 'Last 6 months.' },
  { id: 'ntn-certificate', when: { employment: ['business'] } },
  { id: 'student-letter', when: { employment: ['student'] } },
  { id: 'sponsor-letter', when: { sponsor: true } },
  { id: 'sponsor-bank-statement', when: { sponsor: true } },
  { id: 'frc', when: { minor: true } },
  { id: 'parents-consent', when: { minor: true } },
  { id: 'old-passports', when: { travelled: ['gcc_asia', 'schengen_uk_us'] } },
];

const employed: Profile = { employment: 'employed', sponsor: false, minor: false, travelled: 'none' };
const ids = (p: Profile) => buildChecklist(p, docs, lib).map((i) => i.id);

describe('buildChecklist', () => {
  test('employed profile gets NOC and salary slips, not NTN', () => {
    expect(ids(employed)).toEqual(['passport', 'noc-employer', 'salary-slips']);
  });
  test('business profile gets the NTN certificate', () => {
    expect(ids({ ...employed, employment: 'business' })).toEqual(['passport', 'ntn-certificate']);
  });
  test('sponsor adds sponsor letter and bank statement', () => {
    expect(ids({ ...employed, sponsor: true })).toEqual(['passport', 'noc-employer', 'salary-slips', 'sponsor-letter', 'sponsor-bank-statement']);
  });
  test('minor adds FRC and parents consent', () => {
    expect(ids({ ...employed, minor: true })).toContain('frc');
    expect(ids({ ...employed, minor: true })).toContain('parents-consent');
  });
  test('travel history rule matches listed values only', () => {
    expect(ids({ ...employed, travelled: 'gcc_asia' })).toContain('old-passports');
    expect(ids(employed)).not.toContain('old-passports');
  });
  test('a sponsor:false rule never matches a sponsored traveller wrongly', () => {
    const d: DocRule[] = [{ id: 'passport', when: { sponsor: false } }];
    expect(buildChecklist({ ...employed, sponsor: true }, d, lib)).toEqual([]);
    expect(buildChecklist(employed, d, lib).length).toBe(1);
  });
  test('guide note overrides the library how-to', () => {
    const item = buildChecklist(employed, docs, lib).find((i) => i.id === 'salary-slips')!;
    expect(item.note_en).toBe('Last 6 months.');
    expect(item.title_en).toBe('SALARY-SLIPS');
  });
  test('unknown document id throws', () => {
    expect(() => buildChecklist(employed, [{ id: 'nope' }], lib)).toThrow('Unknown document id nope');
  });
});
