import { describe, expect, it } from 'vitest';
import { educationLoan, payOffDebts, type Debt } from './debt';
import { dividendIncome, fixedDeposit, recurringDeposit } from './income';
import { emergencyFund, inflation, retirementPlan, savingsGoal } from './planning';
import { rentVsBuy, type RentVsBuyInput } from './rentVsBuy';

// Reference values come from separate month-by-month ledgers and closed-form formulas in Python.

describe('emergency fund', () => {
  const base = { monthlyExpenses: 2000, monthsOfCover: 6, saved: 3000, deadlineMonths: 12 };
  it('finds the target, gap and monthly saving', () => {
    expect(emergencyFund(base)).toEqual({
      target: 12000,
      gap: 9000,
      monthlySaving: 750,
      monthsCovered: 1.5,
    });
  });
  it('needs nothing more once covered', () => {
    expect(emergencyFund({ ...base, saved: 20000 }).monthlySaving).toBe(0);
    expect(emergencyFund({ ...base, monthlyExpenses: 0 }).monthsCovered).toBeNull();
    expect(() => emergencyFund({ ...base, deadlineMonths: 0 })).toThrow(RangeError);
  });
});

describe('inflation', () => {
  it('moves money forward and back', () => {
    const result = inflation(1000, 6, 10);
    expect(result.futureCost).toBeCloseTo(1790.8477, 4);
    expect(result.purchasingPower).toBeCloseTo(558.3948, 4);
    expect(inflation(1000, 0, 10).powerLostPercent).toBe(0);
    expect(inflation(1000, -10, 1).futureCost).toBeCloseTo(900, 9);
    expect(() => inflation(1000, -100, 1)).toThrow(RangeError);
  });
});

describe('savings goal', () => {
  const base = {
    goal: 500000,
    saved: 50000,
    years: 5,
    returnPercent: 8,
    periodsPerYear: 12,
  } as const;
  it('finds the saving that lands exactly on the goal', () => {
    const result = savingsGoal(base);
    expect(result.contribution).toBeCloseTo(5847.3595, 4);
    expect(result.points.at(-1)?.value).toBeCloseTo(500000, 4);
    expect(savingsGoal({ ...base, periodsPerYear: 52 }).contribution).toBeCloseTo(1346.064, 4);
  });
  it('supports zero return and goals already met', () => {
    expect(savingsGoal({ ...base, returnPercent: 0 }).contribution).toBe(7500);
    expect(savingsGoal({ ...base, saved: 600000 }).contribution).toBe(0);
  });
});

describe('retirement', () => {
  const base = {
    currentAge: 30,
    retirementAge: 60,
    yearsInRetirement: 25,
    corpus: 500000,
    monthlyInvestment: 10000,
    monthlyExpenses: 30000,
    inflationPercent: 5,
    returnBeforePercent: 10,
    returnAfterPercent: 7,
  };
  it('compares the projected corpus with the need', () => {
    const plan = retirementPlan(base);
    expect(plan.projected).toBeCloseTo(29517628.2974, 2);
    expect(plan.need).toBeCloseTo(31034942.5179, 2);
    expect(plan.firstMonthExpenses).toBeCloseTo(129658.2713, 3);
    expect(plan.extraMonthly).toBeCloseTo(729.7261, 3);
  });
  it('closes the gap with the suggested extra saving', () => {
    const extra = retirementPlan(base).extraMonthly;
    const closed = retirementPlan({ ...base, monthlyInvestment: 10000 + extra });
    expect(Math.abs(closed.gap)).toBeLessThan(0.01);
  });
  it('handles equal inflation and return, and refuses past retirement ages', () => {
    const same = retirementPlan({ ...base, returnAfterPercent: 5 });
    expect(same.need).toBeCloseTo(same.firstMonthExpenses * 300, 3);
    expect(() => retirementPlan({ ...base, retirementAge: 30 })).toThrow(RangeError);
  });
});

describe('deposits and dividends', () => {
  it('calculates fixed and recurring deposits', () => {
    expect(fixedDeposit(100000, 7, 24, 4).maturity).toBeCloseTo(114888.1783, 4);
    expect(fixedDeposit(100000, 7, 24, null).interest).toBeCloseTo(14000, 9);
    expect(recurringDeposit(5000, 7, 24, 4).maturity).toBeCloseTo(129098.9048, 3);
    expect(fixedDeposit(100000, 0, 24, 4).interest).toBe(0);
    expect(() => fixedDeposit(1, 7, 0, 4)).toThrow(RangeError);
  });
  it('calculates dividend income and yield', () => {
    const base = {
      shares: 200,
      perShare: 1.5,
      paymentsPerYear: 4,
      taxPercent: 10,
      sharePrice: 120,
    };
    expect(dividendIncome(base)).toEqual({
      perPayment: 300,
      gross: 1200,
      tax: 120,
      net: 1080,
      yieldPercent: 5,
    });
    expect(dividendIncome({ ...base, sharePrice: 0 }).yieldPercent).toBeNull();
  });
});

describe('debt payoff', () => {
  const debts: Debt[] = [
    { name: 'Card', balance: 5000, ratePercent: 24, minimum: 150 },
    { name: 'Loan', balance: 2000, ratePercent: 12, minimum: 60 },
  ];
  it('matches a separate ledger for both strategies', () => {
    const avalanche = payOffDebts(debts, 200, 'avalanche');
    const snowball = payOffDebts(debts, 200, 'snowball');
    expect([avalanche.months, snowball.months]).toEqual([21, 21]);
    expect(avalanche.totalInterest).toBeCloseTo(1256.15, 2);
    expect(snowball.totalInterest).toBeCloseTo(1518.6, 2);
    expect(avalanche.order[0]?.name).toBe('Card');
    expect(snowball.order[0]?.name).toBe('Loan');
  });
  it('keeps debts with the same name apart and ignores empty ones', () => {
    const same = debts.map((debt) => ({ ...debt, name: 'Card' }));
    expect(payOffDebts(same, 200, 'avalanche').order).toHaveLength(2);
    const empty = { name: 'Old', balance: 0, ratePercent: 5, minimum: 10 };
    expect(payOffDebts([...debts, empty], 200, 'avalanche').budget).toBe(410);
  });
  it('refuses payments that never clear the debt', () => {
    expect(() =>
      payOffDebts([{ name: 'A', balance: 5000, ratePercent: 24, minimum: 100 }], 0, 'avalanche'),
    ).toThrow(/do not clear/);
    expect(() => payOffDebts([], 0, 'snowball')).toThrow(RangeError);
  });
});

describe('education loan', () => {
  const base = { principal: 1000000, ratePercent: 10, pauseMonths: 30, repaymentMonths: 120 };
  it('treats study-period interest three ways', () => {
    const simple = educationLoan({ ...base, pauseInterest: 'simple' });
    expect(simple.startingBalance).toBeCloseTo(1250000, 6);
    expect(simple.payment).toBeCloseTo(16518.8421, 3);
    const compound = educationLoan({ ...base, pauseInterest: 'compound' });
    expect(compound.startingBalance).toBeCloseTo(1282695.9635, 3);
    expect(compound.payment).toBeCloseTo(16950.9217, 3);
    const paid = educationLoan({ ...base, pauseInterest: 'paid' });
    expect(paid.payment).toBeCloseTo(13215.0737, 3);
    expect(paid.totalInterest).toBeCloseTo(250000 + 13215.07369 * 120 - 1000000, 1);
  });
  it('handles no pause and zero interest', () => {
    const plain = { ...base, pauseMonths: 0, ratePercent: 0, pauseInterest: 'simple' } as const;
    expect(educationLoan(plain).totalInterest).toBeCloseTo(0, 6);
  });
});

describe('rent vs buy', () => {
  const base: RentVsBuyInput = {
    monthlyRent: 1500,
    rentIncreasePercent: 3,
    price: 300000,
    downPayment: 60000,
    buyingCostPercent: 3,
    loanRatePercent: 6,
    loanYears: 30,
    ownerCostPercent: 2,
    homeGrowthPercent: 3,
    sellingCostPercent: 6,
    returnPercent: 7,
    years: 10,
  };
  it('matches a separate month-by-month ledger', () => {
    const result = rentVsBuy(base);
    expect(result.loanPayment).toBeCloseTo(1438.9213, 4);
    expect(result.buyer).toBeCloseTo(178138.6791, 2);
    expect(result.renter).toBeCloseTo(190270.4637, 2);
  });
  it('stops the loan payment once the loan is cleared', () => {
    const result = rentVsBuy({ ...base, loanYears: 5, years: 10 });
    expect(result.loanLeft).toBe(0);
  });
  it('is a tie when nothing costs or grows', () => {
    const flat = { ...base, downPayment: 300000, monthlyRent: 0 };
    const zero = rentVsBuy({
      ...flat,
      rentIncreasePercent: 0,
      buyingCostPercent: 0,
      ownerCostPercent: 0,
      homeGrowthPercent: 0,
      sellingCostPercent: 0,
      returnPercent: 0,
    });
    expect(zero.buyer).toBeCloseTo(zero.renter, 6);
    expect(() => rentVsBuy({ ...base, downPayment: 300001 })).toThrow(RangeError);
  });
});
