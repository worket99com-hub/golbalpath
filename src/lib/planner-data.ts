import { getCollection } from 'astro:content';
import type { City, Country, Guide } from './schemas';

export type PlannerData = { cities: City[]; guides: Guide[]; countries: Country[] };

/** Cities whose country has a visit guide; the planner needs that guide for the visa fee. */
export async function loadPlannerData(): Promise<PlannerData> {
  const guides = (await getCollection('guides')).map((g) => g.data).filter((g) => g.purpose === 'visit');
  const countries = (await getCollection('countries')).map((c) => c.data);
  const cities = (await getCollection('cities'))
    .map((c) => c.data)
    .filter((c) => guides.some((g) => g.country === c.country))
    .sort((a, b) => a.name_en.localeCompare(b.name_en));
  return {
    cities,
    guides: guides.filter((g) => cities.some((c) => c.country === g.country)),
    countries: countries.filter((c) => cities.some((ci) => ci.country === c.slug)),
  };
}
