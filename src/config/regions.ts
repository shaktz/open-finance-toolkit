/**
 * A region sets the currency symbol, number grouping and tax presets.
 * It is kept in memory only and never sent anywhere.
 */
export const regions = {
  IN: { name: 'India', locale: 'en-IN', currency: 'INR' },
  US: { name: 'United States', locale: 'en-US', currency: 'USD' },
  GB: { name: 'United Kingdom', locale: 'en-GB', currency: 'GBP' },
  CA: { name: 'Canada', locale: 'en-CA', currency: 'CAD' },
  AU: { name: 'Australia', locale: 'en-AU', currency: 'AUD' },
  EU: { name: 'Euro area', locale: 'en-IE', currency: 'EUR' },
  OTHER: { name: 'Other (no symbol)', locale: 'en-US', currency: null },
} as const;

export type RegionId = keyof typeof regions;

export const regionIds = Object.keys(regions) as RegionId[];

const timeZones: readonly [RegExp, RegionId][] = [
  [/^Asia\/(Kolkata|Calcutta)$/, 'IN'],
  [/^Australia\//, 'AU'],
  [/^Europe\/(London|Belfast)$/, 'GB'],
  [/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|Moncton|St_Johns)$/, 'CA'],
  [
    /^(America\/(New_York|Chicago|Denver|Phoenix|Los_Angeles|Detroit|Anchorage)|Pacific\/Honolulu)$/,
    'US',
  ],
  [
    /^Europe\/(Amsterdam|Athens|Berlin|Brussels|Dublin|Helsinki|Lisbon|Luxembourg|Madrid|Paris|Rome|Vienna)$/,
    'EU',
  ],
];

/** A starting guess from settings already in the browser. The user can change it. */
export function guessRegion(timeZone: string, language: string): RegionId {
  const match = timeZones.find(([pattern]) => pattern.test(timeZone));
  if (match) return match[1];
  const country = language.split('-').at(-1)?.toUpperCase() ?? '';
  return country === 'IN' || country === 'GB' || country === 'CA' || country === 'AU'
    ? country
    : 'OTHER';
}
