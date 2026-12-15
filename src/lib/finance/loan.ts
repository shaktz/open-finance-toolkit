import { MAX_AMOUNT, requireRange, requireWholeNumber } from './numbers';

export const MAX_LOAN_MONTHS = 600;

export interface Prepayment {
  amount: number;
  /** Paid just after this month's regular payment. */
  startMonth: number;
  repeat: 'once' | 'monthly' | 'yearly';
  /** `shorten` keeps the payment and ends sooner. `lower` keeps the end date. */
  effect: 'shorten' | 'lower';
}

export interface LoanInput {
  principal: number;
  /** Interest per month as a fraction. See `monthlyRate` in growth.ts. */
  monthlyRate: number;
  months: number;
  prepayment?: Prepayment;
}

export interface LoanYear {
  year: number;
  /** Regular principal and prepayments together. */
  principal: number;
  interest: number;
  balance: number;
}

export interface LoanResult {
  firstPayment: number;
  /** The regular payment in force after all recalculations. */
  lastRegularPayment: number;
  months: number;
  totalInterest: number;
  totalPaid: number;
  totalPrepaid: number;
  years: LoanYear[];
}

/** Level payment that clears `principal` in `months`. */
export function levelPayment(principal: number, monthlyRate: number, months: number): number {
  if (monthlyRate === 0) return principal / months;
  // expm1 and log1p keep precision when the rate is tiny.
  return (principal * monthlyRate) / -Math.expm1(-months * Math.log1p(monthlyRate));
}

function isPrepaymentMonth({ startMonth, repeat }: Prepayment, month: number): boolean {
  if (month < startMonth) return false;
  if (repeat === 'once') return month === startMonth;
  return repeat === 'monthly' || (month - startMonth) % 12 === 0;
}

/** Month-by-month schedule. Amounts are not rounded; lenders usually round each payment. */
export function calculateLoan({
  principal,
  monthlyRate,
  months,
  prepayment,
}: LoanInput): LoanResult {
  requireRange('Loan amount', principal, 0.01, MAX_AMOUNT);
  requireRange('Monthly rate', monthlyRate, 0, 1);
  requireWholeNumber('Months', months, 1, MAX_LOAN_MONTHS);
  if (prepayment) {
    requireRange('Prepayment', prepayment.amount, 0, MAX_AMOUNT);
    requireWholeNumber('Prepayment month', prepayment.startMonth, 1, months);
  }

  const firstPayment = levelPayment(principal, monthlyRate, months);
  const settled = principal * 1e-9;
  const years: LoanYear[] = [];
  let payment = firstPayment;
  let balance = principal;
  let totalInterest = 0;
  let totalPrepaid = 0;
  let month = 0;

  while (balance > settled) {
    month++;
    const interest = balance * monthlyRate;
    const regular = month === months ? balance : Math.min(balance, Math.max(0, payment - interest));
    balance -= regular;

    let extra = 0;
    if (prepayment && balance > settled && isPrepaymentMonth(prepayment, month)) {
      extra = Math.min(balance, prepayment.amount);
      balance -= extra;
      totalPrepaid += extra;
      if (prepayment.effect === 'lower' && balance > settled) {
        payment = levelPayment(balance, monthlyRate, months - month);
      }
    }

    totalInterest += interest;
    const year = Math.ceil(month / 12);
    const row = years[year - 1] ?? { year, principal: 0, interest: 0, balance };
    row.principal += regular + extra;
    row.interest += interest;
    row.balance = balance > settled ? balance : 0;
    years[year - 1] = row;
  }

  return {
    firstPayment,
    lastRegularPayment: payment,
    months: month,
    totalInterest,
    totalPaid: principal + totalInterest,
    totalPrepaid,
    years,
  };
}
