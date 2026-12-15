import { MAX_AMOUNT, requireRange } from './numbers';

export interface Holding {
  name: string;
  value: number;
  /** Null when no target was given. */
  targetPercent: number | null;
}

/** Adds up rows with the same name, ignoring case and outer spaces. */
export function groupHoldings(rows: readonly Holding[]): Holding[] {
  const groups = new Map<string, Holding>();
  for (const row of rows) {
    const key = row.name.trim().toLowerCase();
    const group = groups.get(key);
    if (!group) groups.set(key, { ...row, name: row.name.trim() });
    else {
      group.value += row.value;
      if (row.targetPercent !== null) {
        group.targetPercent = (group.targetPercent ?? 0) + row.targetPercent;
      }
    }
  }
  return [...groups.values()];
}

/** Weights, drift and the trade that would reach each target. `cash` is added (or withdrawn). */
export function analysePortfolio(rows: readonly Holding[], cash = 0) {
  requireRange('Cash', cash, -MAX_AMOUNT, MAX_AMOUNT);
  for (const row of rows) requireRange('Value', row.value, 0, MAX_AMOUNT);
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const newTotal = total + cash;
  if (total <= 0) throw new RangeError('Enter at least one value above zero.');
  if (newTotal <= 0) throw new RangeError('You cannot withdraw the whole portfolio or more.');

  const withTarget = rows.filter((row) => row.targetPercent !== null);
  const targetTotal = withTarget.reduce((sum, row) => sum + (row.targetPercent ?? 0), 0);
  const hasTargets = withTarget.length > 0;
  if (hasTargets && (withTarget.length < rows.length || Math.abs(targetTotal - 100) > 0.01)) {
    throw new RangeError(
      `Targets must be filled in for every row and add up to 100%. They add up to ${Number(targetTotal.toFixed(2))}%.`,
    );
  }
  return {
    total,
    newTotal,
    hasTargets,
    rows: rows.map((row) => {
      const weight = (row.value / total) * 100;
      const target = row.targetPercent;
      return {
        ...row,
        weight,
        drift: target === null ? null : weight - target,
        trade: target === null ? null : (newTotal * target) / 100 - row.value,
      };
    }),
  };
}
