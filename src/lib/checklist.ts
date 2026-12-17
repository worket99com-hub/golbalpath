import type { DocRule, DocumentInfo } from './schemas';
import { EMPLOYMENT, TRAVELLED } from './constants';

export type Profile = {
  employment: (typeof EMPLOYMENT)[number];
  sponsor: boolean;
  minor: boolean;
  travelled: (typeof TRAVELLED)[number];
};
export type ChecklistItem = { id: string; title_en: string; title_ur: string; note_en: string };

function matches(p: Profile, when: DocRule['when']): boolean {
  if (!when) return true;
  if (when.employment && !when.employment.includes(p.employment)) return false;
  if (when.sponsor !== undefined && when.sponsor !== p.sponsor) return false;
  if (when.minor !== undefined && when.minor !== p.minor) return false;
  if (when.travelled && !when.travelled.includes(p.travelled)) return false;
  return true;
}

/** Documents this traveller needs, in the guide's order. Throws on ids missing from the library. */
export function buildChecklist(p: Profile, docs: DocRule[], lib: DocumentInfo[]): ChecklistItem[] {
  return docs.flatMap((d) => {
    const info = lib.find((x) => x.id === d.id);
    if (!info) throw new Error(`Unknown document id ${d.id}`);
    return matches(p, d.when) ? [{ id: d.id, title_en: info.title_en, title_ur: info.title_ur, note_en: d.note_en ?? info.how_en }] : [];
  });
}
