/** Largest amount shown. Beyond this, doubles cannot hold cents reliably. */
export const MAX_AMOUNT = 1e15;

/** Rounds half away from zero, ignoring binary noise (1.005 becomes 1.01). */
export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  const scaled = Number((Math.abs(value) * factor).toPrecision(15));
  return (Math.sign(value) * Math.round(scaled)) / factor || 0;
}

export function requireRange(name: string, value: number, min: number, max: number): void {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${name} must be between ${min} and ${max}.`);
  }
}

export function requireWholeNumber(name: string, value: number, min: number, max: number): void {
  requireRange(name, value, min, max);
  if (!Number.isInteger(value)) throw new RangeError(`${name} must be a whole number.`);
}
