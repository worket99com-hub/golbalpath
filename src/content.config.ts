import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { countrySchema, guideSchema, citySchema, documentSchema, pakistanSchema, updateSchema, interviewSetSchema } from './lib/schemas';

const yaml = (dir: string) => glob({ pattern: '*.yaml', base: `./src/content/${dir}` });

export const collections = {
  countries: defineCollection({ loader: yaml('countries'), schema: countrySchema }),
  guides: defineCollection({ loader: yaml('guides'), schema: guideSchema }),
  cities: defineCollection({ loader: yaml('cities'), schema: citySchema }),
  pakistan: defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/pakistan' }), schema: pakistanSchema }),
  updates: defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/updates' }), schema: updateSchema }),
  documents: defineCollection({ loader: file('src/data/documents.yaml'), schema: documentSchema }),
  interview: defineCollection({ loader: file('src/data/interview.yaml'), schema: interviewSetSchema }),
};
