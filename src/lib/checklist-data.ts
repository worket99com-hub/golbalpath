import { getCollection } from 'astro:content';
import type { DocRule, DocumentInfo } from './schemas';
import { PURPOSE_LABEL } from './labels';

export type ChecklistGuide = { id: string; label: string; documents: DocRule[] };
export type ChecklistData = { guides: ChecklistGuide[]; lib: DocumentInfo[] };

export async function loadChecklistData(): Promise<ChecklistData> {
  const countries = (await getCollection('countries')).map((c) => c.data);
  const guides = (await getCollection('guides'))
    .map((g) => g.data)
    .filter((g) => countries.find((c) => c.slug === g.country)?.purposes.includes(g.purpose))
    .map((g) => ({
      id: `${g.country}-${g.purpose}`,
      label: `${countries.find((c) => c.slug === g.country)!.name_en}: ${PURPOSE_LABEL[g.purpose].en}`,
      documents: g.documents,
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const lib = (await getCollection('documents')).map((d) => d.data);
  return { guides, lib };
}
