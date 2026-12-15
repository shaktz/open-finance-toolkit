import { regions, type RegionId } from '../../config/regions';
import { roundTo } from '../finance/numbers';

/** Money with the region's symbol and grouping. Rounds only here, at display. */
export function formatMoney(value: number, region: RegionId, decimals: 0 | 2 = 2): string {
  const { locale, currency } = regions[region];
  return new Intl.NumberFormat(locale, {
    ...(currency ? { style: 'currency', currency, currencyDisplay: 'narrowSymbol' } : {}),
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(roundTo(value, decimals));
}

export function currencySymbol(region: RegionId): string | undefined {
  const { locale, currency } = regions[region];
  if (!currency) return undefined;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  })
    .formatToParts(0)
    .find((part) => part.type === 'currency')?.value;
}

export function formatNumber(value: number, region: RegionId, maxDecimals = 4): string {
  return new Intl.NumberFormat(regions[region].locale, {
    maximumFractionDigits: maxDecimals,
  }).format(roundTo(value, maxDecimals));
}

export const formatPercent = (value: number, region: RegionId, maxDecimals = 2): string =>
  `${formatNumber(value, region, maxDecimals)}%`;

/** 126 becomes "10 years 6 months". */
export function formatMonths(months: number): string {
  const part = (count: number, unit: string) =>
    count === 0 ? [] : [`${count} ${unit}${count === 1 ? '' : 's'}`];
  const text = [...part(Math.floor(months / 12), 'year'), ...part(months % 12, 'month')].join(' ');
  return text || '0 months';
}
