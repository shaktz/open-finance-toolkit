import { MAX_AMOUNT, requireRange, roundTo } from './numbers';

export interface SalesTaxInput {
  amount: number;
  ratePercent: number;
  /** `add`: the amount excludes tax. `remove`: the amount already includes it. */
  mode: 'add' | 'remove';
}

export interface SalesTaxResult {
  net: number;
  tax: number;
  total: number;
  /** Two equal halves, for taxes split between two governments (India's CGST and SGST). */
  halves: [number, number];
}

/** All amounts are rounded to two decimals, and net + tax always equals total. */
export function calculateSalesTax({ amount, ratePercent, mode }: SalesTaxInput): SalesTaxResult {
  requireRange('Amount', amount, 0, MAX_AMOUNT);
  requireRange('Tax rate', ratePercent, 0, 100);

  const rounded = roundTo(amount, 2);
  let net = rounded;
  let total = rounded;
  if (mode === 'add') total = roundTo(net + roundTo((net * ratePercent) / 100, 2), 2);
  else net = roundTo((total * 100) / (100 + ratePercent), 2);

  const tax = roundTo(total - net, 2);
  // An odd cent or paisa cannot be halved, so it goes to the first half.
  const firstHalf = roundTo(tax / 2, 2);
  return { net, tax, total, halves: [firstHalf, roundTo(tax - firstHalf, 2)] };
}
