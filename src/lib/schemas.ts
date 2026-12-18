import { z } from 'astro/zod';

/** YAML loaders may hand dates over as Date objects; normalise to YYYY-MM-DD. */
export const isoDate = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD'),
);

import { PURPOSES, ORIGINS, STYLES, EMPLOYMENT, TRAVELLED } from './constants';
export { PURPOSES, ORIGINS, STYLES, EMPLOYMENT, TRAVELLED };

export const moneySchema = z.object({
  amount: z.number().nonnegative(),
  currency: z.string().regex(/^[A-Z]{3}$/, 'currency must be a 3-letter upper-case code'),
});

export const fact = <T extends z.ZodType>(inner: T) =>
  z.object({
    value: inner,
    source: z.url(),
    checked_on: isoDate,
    estimate: z.boolean().optional(),
  });

const link = z.object({ label_en: z.string(), url: z.url() });

export const countrySchema = z.object({
  slug: z.string(),
  name_en: z.string(),
  name_ur: z.string(),
  iso2: z.string().length(2),
  currency: z.string().regex(/^[A-Z]{3}$/),
  region: z.string(),
  schengen: z.boolean(),
  purposes: z.array(z.enum(PURPOSES)).min(1),
  summary_en: z.string(),
  insurance_per_day: moneySchema.optional(),
  official_links: z.array(link),
});

export const docRuleSchema = z.object({
  id: z.string(),
  when: z
    .object({
      employment: z.array(z.enum(EMPLOYMENT)).optional(),
      sponsor: z.boolean().optional(),
      minor: z.boolean().optional(),
      travelled: z.array(z.enum(TRAVELLED)).optional(),
    })
    .optional(),
  note_en: z.string().optional(),
});

export const guideSchema = z.object({
  country: z.string(),
  purpose: z.enum(PURPOSES),
  visa_name: z.string(),
  summary_en: z.string().min(50).max(160),
  fee: fact(moneySchema),
  processing_days: fact(z.object({ min: z.number().nonnegative(), max: z.number().nonnegative() })),
  apply_where: fact(z.string()),
  apply_url: z.url(),
  documents: z.array(docRuleSchema),
  steps_en: z.array(z.string()),
  refusal_tips_en: z.array(z.string()),
  warnings_en: z.array(z.string()),
  funds_rule: fact(z.object({ kind: z.enum(['per_day', 'fixed']), amount: moneySchema })).optional(),
  insurance_required: z.boolean(),
  refusal_rate: fact(z.object({ year: z.number().int(), rate: z.number().min(0).max(1) })).optional(),
  main_city: z.string().optional(),
  faq: z.array(z.object({ q_en: z.string(), a_en: z.string() })),
  official_links: z.array(link),
});

const tier = z.object({ hotel_night: moneySchema, food_day: moneySchema, transport_day: moneySchema });
const fareRange = z.object({ low: z.number().nonnegative(), high: z.number().nonnegative() });

export const citySchema = z.object({
  slug: z.string(),
  country: z.string(),
  name_en: z.string(),
  name_ur: z.string(),
  tiers: z.object({ budget: tier, standard: tier, comfort: tier }),
  attractions_per_person: moneySchema,
  itinerary_en: z.array(z.object({ day: z.number().int().positive(), items: z.array(z.string()) })),
  flights: z
    .object({ LHE: fareRange, KHI: fareRange, ISB: fareRange, PEW: fareRange, MUX: fareRange, SKT: fareRange })
    .partial()
    .strict(),
  peak_months: z.array(z.number().int().min(1).max(12)),
  peak_multiplier: z.number().positive().default(1.2),
  source: z.url(),
  checked_on: isoDate,
  estimate: z.boolean().optional(),
});

export type Money = z.infer<typeof moneySchema>;
export const interviewSetSchema = z.object({
  id: z.string().regex(/^[a-z-]+$/),
  title_en: z.string().min(10),
  intro_en: z.string().min(50),
  visa_link: z.string().regex(/^\/visa\/[a-z-]+\/(visit|study|work)\/$/),
  questions: z.array(z.object({ q_en: z.string().min(5), checks_en: z.string().min(10), how_en: z.string().min(10), avoid_en: z.string().min(5) })).min(8).max(10),
});
export type InterviewSet = z.infer<typeof interviewSetSchema>;

export type Country = z.infer<typeof countrySchema>;
export type Guide = z.infer<typeof guideSchema>;
export type City = z.infer<typeof citySchema>;
export type DocRule = z.infer<typeof docRuleSchema>;
export type Fact<T> = { value: T; source: string; checked_on: string; estimate?: boolean };

export const documentSchema = z.object({
  id: z.string(),
  title_en: z.string(),
  title_ur: z.string(),
  how_en: z.string(),
});
export type DocumentInfo = z.infer<typeof documentSchema>;

export const pakistanSchema = z.object({
  title_en: z.string(),
  summary_en: z.string().min(50).max(160),
  order: z.number().int().default(100),
  fee: fact(moneySchema).optional(),
  time: fact(z.string()).optional(),
  apply_url: z.url(),
  steps_en: z.array(z.string()).min(1),
  source: z.url(),
  checked_on: isoDate,
});

export const updateSchema = z.object({
  title_en: z.string(),
  date: isoDate,
  country: z.string().optional(),
  summary_en: z.string().min(50).max(160),
  source: z.url(),
  source_name: z.string(),
});
