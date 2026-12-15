import { requireRange } from './numbers';

export const mean = (values: readonly number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

function requireSeries(values: readonly number[], minimum: number) {
  if (values.length < minimum) throw new RangeError(`Enter at least ${minimum} returns.`);
  for (const value of values) requireRange('Return', value, -100, 100_000);
}

/** Sample covariance (divides by n - 1). */
export function covariance(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) throw new RangeError('Both series need the same number of returns.');
  const [meanA, meanB] = [mean(a), mean(b)];
  return (
    a.reduce((sum, value, i) => sum + (value - meanA) * ((b[i] ?? 0) - meanB), 0) / (a.length - 1)
  );
}

export const standardDeviation = (values: readonly number[]): number =>
  Math.sqrt(covariance(values, values));

/** True when differences are only floating-point noise, so a ratio would be meaningless. */
const isFlat = (values: readonly number[]) => standardDeviation(values) < 1e-10;

/** Pearson correlation. Null when either series never changes. */
export function correlation(a: readonly number[], b: readonly number[]): number | null {
  requireSeries(a, 3);
  requireSeries(b, 3);
  const shared = covariance(a, b);
  if (isFlat(a) || isFlat(b)) return null;
  return Math.max(-1, Math.min(1, shared / (standardDeviation(a) * standardDeviation(b))));
}

export function beta(asset: readonly number[], benchmark: readonly number[]) {
  requireSeries(asset, 3);
  requireSeries(benchmark, 3);
  const shared = covariance(asset, benchmark);
  if (isFlat(benchmark)) {
    throw new RangeError('The benchmark returns never change, so beta cannot be calculated.');
  }
  return {
    beta: shared / covariance(benchmark, benchmark),
    correlation: correlation(asset, benchmark),
    observations: asset.length,
  };
}

/** Converts an effective yearly percentage to one period. */
export const perPeriod = (yearlyPercent: number, periodsPerYear: number): number =>
  ((1 + yearlyPercent / 100) ** (1 / periodsPerYear) - 1) * 100;

export function sharpe(
  returns: readonly number[],
  riskFreeYearlyPercent: number,
  periodsPerYear: number,
) {
  requireSeries(returns, 3);
  requireRange('Risk-free rate', riskFreeYearlyPercent, -20, 100);
  const riskFree = perPeriod(riskFreeYearlyPercent, periodsPerYear);
  if (isFlat(returns)) {
    throw new RangeError('The returns never change, so there is no volatility to divide by.');
  }
  const deviation = standardDeviation(returns);
  const averageExcess = mean(returns) - riskFree;
  return {
    averageExcess,
    deviation,
    yearlyDeviation: deviation * Math.sqrt(periodsPerYear),
    ratio: (averageExcess / deviation) * Math.sqrt(periodsPerYear),
  };
}

/** Downside deviation uses every period: those at or above the target count as zero. */
export function sortino(
  returns: readonly number[],
  targetYearlyPercent: number,
  periodsPerYear: number,
) {
  requireSeries(returns, 3);
  requireRange('Target return', targetYearlyPercent, -20, 100);
  const target = perPeriod(targetYearlyPercent, periodsPerYear);
  const downside = Math.sqrt(mean(returns.map((value) => Math.min(0, value - target) ** 2)));
  if (downside < 1e-10) {
    throw new RangeError('No return fell below the target, so there is no downside to divide by.');
  }
  const averageExcess = mean(returns) - target;
  return {
    averageExcess,
    downside,
    yearlyDownside: downside * Math.sqrt(periodsPerYear),
    ratio: (averageExcess / downside) * Math.sqrt(periodsPerYear),
  };
}
