import { MAX_AMOUNT, requireRange, requireWholeNumber } from './numbers';

export const MAX_GROWTH_MONTHS = 720;

export interface GrowthInput {
  initial: number;
  monthlyContribution: number;
  /** Growth per month as a fraction. See `monthlyRate`. */
  monthlyRate: number;
  months: number;
  /** Whether each contribution is made at the start or end of its month. */
  timing: 'start' | 'end';
}

export interface GrowthPoint {
  /** Months since the start. */
  month: number;
  invested: number;
  value: number;
}

export interface GrowthResult {
  invested: number;
  value: number;
  gain: number;
  /** One point per completed year, plus the final month. */
  points: GrowthPoint[];
}

/**
 * Converts a yearly rate compounded `periodsPerYear` times into the equal monthly rate.
 * With 1 period the yearly rate is the effective annual return. With 12 it is rate / 12.
 */
export function monthlyRate(annualPercent: number, periodsPerYear: number): number {
  requireRange('Annual rate', annualPercent, 0, 100);
  requireWholeNumber('Compounding periods', periodsPerYear, 1, 366);
  return (1 + annualPercent / 100 / periodsPerYear) ** (periodsPerYear / 12) - 1;
}

export function calculateGrowth(input: GrowthInput): GrowthResult {
  const { initial, monthlyContribution, months, timing } = input;
  requireRange('Initial amount', initial, 0, MAX_AMOUNT);
  requireRange('Monthly contribution', monthlyContribution, 0, MAX_AMOUNT);
  requireRange('Monthly rate', input.monthlyRate, 0, 1);
  requireWholeNumber('Months', months, 1, MAX_GROWTH_MONTHS);

  const growth = 1 + input.monthlyRate;
  const points: GrowthPoint[] = [];
  let value = initial;
  for (let month = 1; month <= months; month++) {
    value =
      timing === 'start'
        ? (value + monthlyContribution) * growth
        : value * growth + monthlyContribution;
    if (month % 12 === 0 || month === months) {
      points.push({ month, invested: initial + monthlyContribution * month, value });
    }
  }
  if (value > MAX_AMOUNT) {
    throw new RangeError('The result is too large to show accurately. Try smaller numbers.');
  }
  const invested = initial + monthlyContribution * months;
  return { invested, value, gain: value - invested, points };
}
