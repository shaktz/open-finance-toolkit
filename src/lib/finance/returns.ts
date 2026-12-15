import { MAX_AMOUNT, requireRange } from './numbers';

/** Compound annual growth rate, in percent. */
export function cagr(begin: number, end: number, years: number): number {
  requireRange('Beginning value', begin, 0.01, MAX_AMOUNT);
  requireRange('Ending value', end, 0, MAX_AMOUNT);
  requireRange('Years', years, 1 / 365, 200);
  return ((end / begin) ** (1 / years) - 1) * 100;
}

export interface CashFlow {
  /** Days since any fixed date. */
  day: number;
  /** Negative for money you put in, positive for money you get back. */
  amount: number;
}

/** Days since 1970-01-01 for a YYYY-MM-DD date, or null if it is not a real date. */
export function dayNumber(isoDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const time = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== isoDate) return null;
  return time / 86_400_000;
}

const presentValue = (flows: readonly CashFlow[], logGrowth: number) =>
  flows.reduce((sum, { day, amount }) => sum + amount * Math.exp((-logGrowth * day) / 365), 0);

/**
 * Yearly return, in percent, that makes the flows' present value zero (actual/365, like Excel).
 * Scans growth factors from 0.0001 to 10,000 a year, then bisects. If the flows have several
 * valid answers, it refuses instead of picking one.
 */
export function xirr(flows: readonly CashFlow[]): number {
  if (!flows.some((flow) => flow.amount > 0) || !flows.some((flow) => flow.amount < 0)) {
    throw new RangeError(
      'Enter at least one amount paid in (negative) and one received (positive).',
    );
  }
  const first = Math.min(...flows.map((flow) => flow.day));
  const shifted = flows.map(({ day, amount }) => {
    requireRange('Amount', amount, -MAX_AMOUNT, MAX_AMOUNT);
    return { day: day - first, amount };
  });
  if (shifted.every((flow) => flow.day === 0)) {
    throw new RangeError('The dates must not all be the same.');
  }

  const limit = Math.log(10_000);
  const steps = 2000;
  const roots: number[] = [];
  let low = -limit;
  let lowValue = presentValue(shifted, low);
  for (let step = 1; step <= steps; step++) {
    const high = -limit + (2 * limit * step) / steps;
    const highValue = presentValue(shifted, high);
    if (highValue === 0) roots.push(high);
    else if (lowValue !== 0 && Math.sign(lowValue) !== Math.sign(highValue)) {
      let [a, b] = [low, high];
      for (let i = 0; i < 100; i++) {
        const middle = (a + b) / 2;
        if (Math.sign(presentValue(shifted, middle)) === Math.sign(lowValue)) a = middle;
        else b = middle;
      }
      roots.push((a + b) / 2);
    }
    low = high;
    lowValue = highValue;
  }
  const [root] = roots;
  if (root === undefined) {
    throw new RangeError('No yearly return fits these amounts and dates.');
  }
  if (roots.length > 1) {
    throw new RangeError(
      'These amounts have more than one valid return, so XIRR is not meaningful.',
    );
  }
  return Math.expm1(root) * 100;
}
