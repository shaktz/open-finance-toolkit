import { MAX_AMOUNT, requireRange, requireWholeNumber } from './numbers';

export interface MonteCarloInput {
  corpus: number;
  monthlyContribution: number;
  yearsToRetirement: number;
  yearsInRetirement: number;
  /** In today's money. */
  monthlyWithdrawal: number;
  inflationPercent: number;
  /** Typical (median) yearly growth. */
  returnPercent: number;
  volatilityPercent: number;
  simulations: number;
  seed: number;
}

/** Small repeatable random generator (mulberry32). Not for security. */
export function randomGenerator(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normal random numbers (Box-Muller, both values used). */
export function normalGenerator(seed: number): () => number {
  const random = randomGenerator(seed);
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const value = spare;
      spare = null;
      return value;
    }
    const radius = Math.sqrt(-2 * Math.log(1 - random()));
    const angle = 2 * Math.PI * random();
    spare = radius * Math.sin(angle);
    return radius * Math.cos(angle);
  };
}

/** Percentile of sorted values with linear interpolation. */
export function percentile(sorted: ArrayLike<number>, percent: number): number {
  const position = ((sorted.length - 1) * percent) / 100;
  const low = Math.floor(position);
  const a = sorted[low] ?? 0;
  const b = sorted[Math.min(low + 1, sorted.length - 1)] ?? a;
  return a + (b - a) * (position - low);
}

/**
 * Each month's growth is lognormal and independent. Money is added or taken out at the start of
 * the month, in amounts that rise with inflation only for withdrawals.
 */
export function simulateRetirement(input: MonteCarloInput) {
  requireRange('Savings', input.corpus, 0, MAX_AMOUNT);
  requireRange('Contribution', input.monthlyContribution, 0, MAX_AMOUNT);
  requireRange('Withdrawal', input.monthlyWithdrawal, 0, MAX_AMOUNT);
  requireWholeNumber('Years to retirement', input.yearsToRetirement, 0, 60);
  requireWholeNumber('Years in retirement', input.yearsInRetirement, 1, 60);
  requireRange('Inflation', input.inflationPercent, 0, 50);
  requireRange('Return', input.returnPercent, -20, 50);
  requireRange('Volatility', input.volatilityPercent, 0, 100);
  requireWholeNumber('Simulations', input.simulations, 100, 10_000);

  const years = input.yearsToRetirement + input.yearsInRetirement;
  const retirementMonth = input.yearsToRetirement * 12;
  const drift = Math.log(1 + input.returnPercent / 100) / 12;
  const spread = input.volatilityPercent / 100 / Math.sqrt(12);
  const inflation = (1 + input.inflationPercent / 100) ** (1 / 12);
  const withdrawals = Array.from(
    { length: years * 12 },
    (_, month) => input.monthlyWithdrawal * inflation ** month,
  );
  const normal = normalGenerator(input.seed);
  const byYear = Array.from({ length: years }, () => new Float64Array(input.simulations));
  let lasted = 0;

  for (let run = 0; run < input.simulations; run++) {
    let value = input.corpus;
    let failed = false;
    for (let month = 0; month < years * 12; month++) {
      // Draw every month, even after failure, so runs stay comparable for a given seed.
      const growth = Math.exp(drift + spread * normal());
      if (month < retirementMonth) value += input.monthlyContribution;
      else {
        value -= withdrawals[month] ?? 0;
        if (value < 0) {
          failed = true;
          value = 0;
        }
      }
      value *= growth;
      if ((month + 1) % 12 === 0) {
        const row = byYear[(month + 1) / 12 - 1];
        if (row) row[run] = value;
      }
    }
    if (!failed) lasted++;
  }

  const points = byYear.map((values, index) => {
    const sorted = values.sort();
    return {
      year: index + 1,
      low: percentile(sorted, 10),
      middle: percentile(sorted, 50),
      high: percentile(sorted, 90),
    };
  });
  return { successPercent: (lasted / input.simulations) * 100, points };
}
