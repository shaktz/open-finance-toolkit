import { monthlyRate } from './growth';
import { levelPayment, MAX_LOAN_MONTHS } from './loan';
import { MAX_AMOUNT, requireRange, requireWholeNumber } from './numbers';

/** Amount a level monthly payment can repay. The reverse of `levelPayment`. */
const loanFor = (payment: number, ratePercent: number, months: number) =>
  payment / levelPayment(1, monthlyRate(ratePercent, 12), months);

export function loanAffordability(input: {
  monthlyIncome: number;
  otherPayments: number;
  /** Largest share of income that may go to all loan payments together. */
  sharePercent: number;
  ratePercent: number;
  months: number;
  deposit: number;
}) {
  requireRange('Income', input.monthlyIncome, 0, MAX_AMOUNT);
  requireRange('Other payments', input.otherPayments, 0, MAX_AMOUNT);
  requireRange('Share of income', input.sharePercent, 1, 100);
  requireRange('Rate', input.ratePercent, 0, 98);
  requireWholeNumber('Months', input.months, 1, MAX_LOAN_MONTHS);
  requireRange('Deposit', input.deposit, 0, MAX_AMOUNT);
  const payment = Math.max(
    0,
    (input.monthlyIncome * input.sharePercent) / 100 - input.otherPayments,
  );
  const loan = loanFor(payment, input.ratePercent, input.months);
  return {
    payment,
    loan,
    budget: loan + input.deposit,
    totalInterest: payment * input.months - loan,
    loanIfRateRises: loanFor(payment, input.ratePercent + 2, input.months),
  };
}

export function refinance(input: {
  balance: number;
  currentRatePercent: number;
  currentMonths: number;
  newRatePercent: number;
  newMonths: number;
  /** Paid in cash when switching. */
  fees: number;
}) {
  requireRange('Balance', input.balance, 0.01, MAX_AMOUNT);
  requireWholeNumber('Months left', input.currentMonths, 1, MAX_LOAN_MONTHS);
  requireWholeNumber('New months', input.newMonths, 1, MAX_LOAN_MONTHS);
  requireRange('Fees', input.fees, 0, MAX_AMOUNT);
  const side = (ratePercent: number, months: number) => {
    const payment = levelPayment(input.balance, monthlyRate(ratePercent, 12), months);
    return { payment, total: payment * months };
  };
  const current = side(input.currentRatePercent, input.currentMonths);
  const next = side(input.newRatePercent, input.newMonths);
  const monthlySaving = current.payment - next.payment;
  return {
    current,
    next: { ...next, total: next.total + input.fees },
    monthlySaving,
    totalSaving: current.total - next.total - input.fees,
    /** Null when the new payment is not lower, or the new loan ends before the fees are covered. */
    breakEvenMonths:
      monthlySaving > 1e-9 && input.fees / monthlySaving <= input.newMonths
        ? Math.max(0, Math.ceil(input.fees / monthlySaving - 1e-9))
        : null,
  };
}

export function buyOrLease(input: {
  /** Both choices are compared over the lease. */
  months: number;
  price: number;
  deposit: number;
  ratePercent: number;
  loanMonths: number;
  /** What the car could be sold for at the end of the lease. */
  resale: number;
  leaseUpfront: number;
  leaseMonthly: number;
  leaseEnd: number;
}) {
  requireWholeNumber('Lease months', input.months, 1, 120);
  requireWholeNumber('Loan months', input.loanMonths, 1, 120);
  requireRange('Price', input.price, 0.01, MAX_AMOUNT);
  requireRange('Resale value', input.resale, 0, MAX_AMOUNT);
  if (input.deposit > input.price) {
    throw new RangeError('The down payment cannot be more than the price.');
  }
  const rate = monthlyRate(input.ratePercent, 12);
  const borrowed = input.price - input.deposit;
  const payment = borrowed === 0 ? 0 : levelPayment(borrowed, rate, input.loanMonths);
  const monthsLeft = Math.max(0, input.loanMonths - input.months);
  const owed = monthsLeft === 0 ? 0 : payment / levelPayment(1, rate, monthsLeft);
  const paid = input.deposit + payment * Math.min(input.months, input.loanMonths);
  const buy = paid + owed - input.resale;
  const lease = input.leaseUpfront + input.leaseMonthly * input.months + input.leaseEnd;
  return { payment, paid, owed, buy, lease };
}
