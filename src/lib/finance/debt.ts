import { levelPayment } from './loan';
import { MAX_AMOUNT, requireRange, requireWholeNumber } from './numbers';

export interface Debt {
  name: string;
  balance: number;
  ratePercent: number;
  minimum: number;
}

export type Strategy = 'avalanche' | 'snowball';

const MAX_MONTHS = 600;

/**
 * Pays every minimum, then puts all spare money on one debt at a time. The monthly budget stays
 * the same, so a cleared debt's minimum moves to the next. Interest is added monthly (rate / 12).
 */
export function payOffDebts(debts: readonly Debt[], extraPerMonth: number, strategy: Strategy) {
  requireRange('Extra payment', extraPerMonth, 0, MAX_AMOUNT);
  const open = debts.map((debt, index) => {
    requireRange('Balance', debt.balance, 0, MAX_AMOUNT);
    requireRange('Rate', debt.ratePercent, 0, 200);
    requireRange('Minimum payment', debt.minimum, 0, MAX_AMOUNT);
    return { ...debt, index };
  });
  if (!open.some((debt) => debt.balance > 0)) throw new RangeError('Enter at least one balance.');
  const budget = open.reduce(
    (sum, debt) => sum + (debt.balance > 0 ? debt.minimum : 0),
    extraPerMonth,
  );
  const cleared = new Map<number, number>();
  let totalInterest = 0;
  let month = 0;

  while (open.some((debt) => debt.balance > 0)) {
    if (++month > MAX_MONTHS) {
      throw new RangeError('These payments do not clear the debts within 50 years. Increase them.');
    }
    let available = budget;
    for (const debt of open) {
      const interest = (debt.balance * debt.ratePercent) / 1200;
      debt.balance += interest;
      totalInterest += interest;
    }
    const pay = (debt: (typeof open)[number], amount: number) => {
      const paid = Math.min(debt.balance, amount, available);
      debt.balance -= paid;
      available -= paid;
    };
    for (const debt of open) pay(debt, debt.minimum);
    const targets = open
      .filter((debt) => debt.balance > 0)
      .sort((a, b) =>
        strategy === 'avalanche'
          ? b.ratePercent - a.ratePercent || a.balance - b.balance
          : a.balance - b.balance || b.ratePercent - a.ratePercent,
      );
    for (const debt of targets) pay(debt, available);
    for (const debt of open) {
      // Less than a thousandth of a cent is rounding noise.
      if (debt.balance < 1e-5) debt.balance = 0;
      if (debt.balance === 0 && !cleared.has(debt.index)) cleared.set(debt.index, month);
    }
  }
  return {
    months: month,
    totalInterest,
    budget,
    /** Debts in the order they are cleared. */
    order: [...cleared].flatMap(([index, clearedMonth]) => {
      const debt = debts[index];
      return debt && debt.balance > 0 ? [{ name: debt.name, month: clearedMonth }] : [];
    }),
  };
}

export interface EducationLoanInput {
  principal: number;
  ratePercent: number;
  /** Study period plus any grace period, before regular payments start. */
  pauseMonths: number;
  repaymentMonths: number;
  /** What happens to interest during the pause. */
  pauseInterest: 'paid' | 'simple' | 'compound';
}

export function educationLoan(input: EducationLoanInput) {
  requireRange('Loan amount', input.principal, 0.01, MAX_AMOUNT);
  requireRange('Rate', input.ratePercent, 0, 100);
  requireWholeNumber('Months before repayment', input.pauseMonths, 0, 180);
  requireWholeNumber('Repayment months', input.repaymentMonths, 1, 600);
  const rate = input.ratePercent / 1200;
  const simple = input.principal * rate * input.pauseMonths;
  const pauseInterest =
    input.pauseInterest === 'compound'
      ? input.principal * ((1 + rate) ** input.pauseMonths - 1)
      : simple;
  const startingBalance = input.principal + (input.pauseInterest === 'paid' ? 0 : pauseInterest);
  const payment = levelPayment(startingBalance, rate, input.repaymentMonths);
  const totalPaid =
    payment * input.repaymentMonths + (input.pauseInterest === 'paid' ? pauseInterest : 0);
  return {
    pauseInterest,
    monthlyDuringPause: input.pauseInterest === 'paid' ? input.principal * rate : 0,
    startingBalance,
    payment,
    totalPaid,
    totalInterest: totalPaid - input.principal,
  };
}
