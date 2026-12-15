import { describe, expect, it } from 'vitest';
import { monthlyRate } from './growth';
import { calculateLoan, MAX_LOAN_MONTHS, type LoanInput, type Prepayment } from './loan';

// Expected values were calculated separately with 50-digit decimals and closed-form formulas.
const base: LoanInput = { principal: 200000, monthlyRate: monthlyRate(7, 12), months: 240 };
const prepayment: Prepayment = {
  amount: 20000,
  startMonth: 24,
  repeat: 'once',
  effect: 'shorten',
};

describe('loan', () => {
  it('calculates the level payment and total interest', () => {
    const result = calculateLoan(base);
    expect(result.firstPayment).toBeCloseTo(1550.6, 2);
    expect(result.totalInterest).toBeCloseTo(172143.49, 2);
    expect(result.months).toBe(240);
    expect(result.years).toHaveLength(20);
    expect(result.years.at(-1)?.balance).toBe(0);
  });

  it('supports half-yearly compounding', () => {
    const result = calculateLoan({
      principal: 300000,
      monthlyRate: monthlyRate(5, 2),
      months: 300,
    });
    expect(result.firstPayment).toBeCloseTo(1744.81, 2);
  });

  it('shortens the loan after a prepayment', () => {
    const result = calculateLoan({ ...base, prepayment });
    expect(result.months).toBe(200);
    expect(result.totalInterest).toBeCloseTo(129627.48, 2);
    expect(result.lastRegularPayment).toBe(result.firstPayment);
  });

  it('lowers the payment after a prepayment', () => {
    const result = calculateLoan({ ...base, prepayment: { ...prepayment, effect: 'lower' } });
    expect(result.months).toBe(240);
    expect(result.lastRegularPayment).toBeCloseTo(1387.5, 2);
    expect(result.totalInterest).toBeCloseTo(156913.8, 2);
  });

  it('repeats prepayments monthly or yearly', () => {
    const loan: LoanInput = { principal: 12000, monthlyRate: 0, months: 24 };
    const extra = { amount: 500, startMonth: 1, effect: 'shorten' } as const;
    // 500 regular + 500 extra clears 12,000 in 12 months.
    expect(calculateLoan({ ...loan, prepayment: { ...extra, repeat: 'monthly' } }).months).toBe(12);
    // Extra in months 1 and 13 removes two regular payments.
    expect(calculateLoan({ ...loan, prepayment: { ...extra, repeat: 'yearly' } }).months).toBe(22);
  });

  it('repays exactly the principal in every case', () => {
    for (const repeat of ['once', 'monthly', 'yearly'] as const) {
      for (const effect of ['shorten', 'lower'] as const) {
        const { years } = calculateLoan({
          ...base,
          prepayment: { amount: 900, startMonth: 5, repeat, effect },
        });
        expect(years.reduce((sum, year) => sum + year.principal, 0)).toBeCloseTo(200000, 3);
      }
    }
  });

  it('handles zero interest, one month and an oversized prepayment', () => {
    expect(calculateLoan({ principal: 1200, monthlyRate: 0, months: 12 }).firstPayment).toBe(100);
    expect(calculateLoan({ ...base, months: 1 }).months).toBe(1);
    const cleared = calculateLoan({ ...base, prepayment: { ...prepayment, amount: 1e9 } });
    expect(cleared.months).toBe(24);
    expect(cleared.totalPrepaid).toBeLessThan(200000);
  });

  it('refuses invalid input', () => {
    expect(() => calculateLoan({ ...base, principal: 0 })).toThrow(RangeError);
    expect(() => calculateLoan({ ...base, months: MAX_LOAN_MONTHS + 1 })).toThrow(RangeError);
    expect(() => calculateLoan({ ...base, monthlyRate: -0.01 })).toThrow(RangeError);
    expect(() =>
      calculateLoan({ ...base, prepayment: { ...prepayment, startMonth: 241 } }),
    ).toThrow(RangeError);
  });
});
