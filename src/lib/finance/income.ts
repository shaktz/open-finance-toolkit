import { calculateGrowth, monthlyRate } from './growth';
import { MAX_AMOUNT, requireRange, requireWholeNumber } from './numbers';

/** Fixed deposit. `periodsPerYear` of null pays simple interest out instead of adding it. */
export function fixedDeposit(
  amount: number,
  ratePercent: number,
  months: number,
  periodsPerYear: number | null,
) {
  requireRange('Deposit', amount, 0, MAX_AMOUNT);
  requireRange('Rate', ratePercent, 0, 100);
  requireWholeNumber('Months', months, 1, 720);
  const interest =
    periodsPerYear === null
      ? (amount * ratePercent * months) / 1200
      : amount * ((1 + monthlyRate(ratePercent, periodsPerYear)) ** months - 1);
  return { deposited: amount, interest, maturity: amount + interest };
}

/** Recurring deposit: each monthly instalment is paid at the start of its month. */
export function recurringDeposit(
  instalment: number,
  ratePercent: number,
  months: number,
  periodsPerYear: number,
) {
  const result = calculateGrowth({
    initial: 0,
    monthlyContribution: instalment,
    monthlyRate: monthlyRate(ratePercent, periodsPerYear),
    months,
    timing: 'start',
  });
  return { deposited: result.invested, interest: result.gain, maturity: result.value };
}

export function dividendIncome(input: {
  shares: number;
  perShare: number;
  paymentsPerYear: number;
  taxPercent: number;
  sharePrice: number;
}) {
  requireRange('Shares', input.shares, 0, MAX_AMOUNT);
  requireRange('Dividend', input.perShare, 0, MAX_AMOUNT);
  requireWholeNumber('Payments', input.paymentsPerYear, 1, 12);
  requireRange('Tax', input.taxPercent, 0, 100);
  requireRange('Share price', input.sharePrice, 0, MAX_AMOUNT);
  const perPayment = input.shares * input.perShare;
  const gross = perPayment * input.paymentsPerYear;
  const tax = (gross * input.taxPercent) / 100;
  return {
    perPayment,
    gross,
    tax,
    net: gross - tax,
    yieldPercent:
      input.sharePrice === 0
        ? null
        : ((input.perShare * input.paymentsPerYear) / input.sharePrice) * 100,
  };
}
