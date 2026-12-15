import { MAX_AMOUNT, requireRange } from './numbers';

const check = (...values: number[]) => {
  for (const value of values) requireRange('Value', value, -MAX_AMOUNT, MAX_AMOUNT);
};

const nonZero = (value: number, message: string) => {
  if (value === 0) throw new RangeError(message);
};

/** What is `percent`% of `value`? */
export function percentOf(percent: number, value: number): number {
  check(percent, value);
  return (value * percent) / 100;
}

/** `part` is what percent of `whole`? */
export function whatPercent(part: number, whole: number): number {
  check(part, whole);
  nonZero(whole, 'The whole cannot be zero.');
  return (part / whole) * 100;
}

/** Percentage change. Divides by |from| so a rise is positive even from a negative start. */
export function percentChange(from: number, to: number): number {
  check(from, to);
  nonZero(from, 'The starting value cannot be zero.');
  return ((to - from) / Math.abs(from)) * 100;
}

/** `part` is `percent`% of what? */
export function wholeFromPart(part: number, percent: number): number {
  check(part, percent);
  nonZero(percent, 'The percentage cannot be zero.');
  return (part * 100) / percent;
}

/** The value before it changed by `percent`% (negative for a decrease) to become `final`. */
export function originalBeforeChange(final: number, percent: number): number {
  check(final, percent);
  if (percent <= -100) throw new RangeError('The decrease must be less than 100%.');
  return (final * 100) / (100 + percent);
}
