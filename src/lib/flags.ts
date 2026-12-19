/** ISO 3166 code of the flag shown for each country slug. Schengen shows the EU flag. */
export const FLAG_CODE: Record<string, string> = {
  australia: 'au', canada: 'ca', germany: 'de', italy: 'it', qatar: 'qa', 'saudi-arabia': 'sa',
  schengen: 'eu', turkey: 'tr', uae: 'ae', uk: 'gb', usa: 'us',
};

export const flagSrc = (slug: string) => `/flags/${slug}.svg`;
export const mapSrc = (slug: string) => `/maps/${slug}.svg`;
