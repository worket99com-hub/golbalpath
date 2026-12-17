import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { countrySchema, guideSchema, citySchema } from './lib/schemas';

const yaml = (dir: string) => glob({ pattern: '*.yaml', base: `./src/content/${dir}` });

export const collections = {
  countries: defineCollection({ loader: yaml('countries'), schema: countrySchema }),
  guides: defineCollection({ loader: yaml('guides'), schema: guideSchema }),
  cities: defineCollection({ loader: yaml('cities'), schema: citySchema }),
};
