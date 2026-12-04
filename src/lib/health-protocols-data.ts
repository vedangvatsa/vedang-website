export const HEALTH_PROTOCOL_AUTHORS = [
  'Andrew Huberman',
  'Peter Attia',
  'Bryan Johnson',
] as const;

/** Display list for page copy, metadata, and OG. */
export const HEALTH_PROTOCOL_CREATORS_LABEL =
  'Andrew Huberman, Peter Attia, and Bryan Johnson' as const;

/** Legacy duplicate labels in source JSON map to one accordion/filter bucket. */
export const HEALTH_PROTOCOL_CATEGORY_ALIASES: Record<string, string> = {
  Breathwork: 'Breathing',
  'Heat Exposure': 'Cold/Heat Exposure',
};

export function normalizeHealthProtocolCategory(category: string): string {
  return HEALTH_PROTOCOL_CATEGORY_ALIASES[category] ?? category;
}

export const HEALTH_PROTOCOL_CATEGORIES = [
  'Biomarkers',
  'Breathing',
  'Caffeine',
  'Cold/Heat Exposure',
  'Exercise',
  'Eye Care',
  'Footwear',
  'General Health',
  'Hormones',
  'Hydration',
  'Hygiene',
  'Light/Circadian',
  'Longevity',
  'Mental Health',
  'Nutrition',
  'Recovery',
  'Sexual Health',
  'Sleep',
  'Supplements',
] as const;

/** Mirrors public/health-protocols-meta.json after sync; update via sync script. */
export const HEALTH_PROTOCOLS_STATS = {
  protocolCount: 2833,
  videoCount: 1876,
  categoryCount: 19,
} as const;