// Plain constants shared by schemas and browser code. No zod import here, so client bundles stay small.
export const PURPOSES = ['visit', 'study', 'work'] as const;
export const ORIGINS = ['LHE', 'KHI', 'ISB', 'PEW', 'MUX', 'SKT'] as const;
export const STYLES = ['budget', 'standard', 'comfort'] as const;
export const EMPLOYMENT = ['employed', 'business', 'student', 'unemployed', 'retired'] as const;
export const TRAVELLED = ['none', 'gcc_asia', 'schengen_uk_us'] as const;
