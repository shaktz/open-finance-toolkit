import { describe, expect, it } from 'vitest';
import { buyOrLease, loanAffordability, refinance } from './borrowing';
import {
  breakEven,
  freelanceRate,
  invoiceTotals,
  marginFromPrice,
  priceFromMargin,
} from './business';
import { levelPayment } from './loan';
import { settleUp } from './sharing';
import { averagePrice, shareProfit, sharesForTarget } from './shares';
import { earlyRetirement, lifeCover, regularWithdrawals } from './withdrawals';

// Reference values come from separate month-by-month ledgers in Python with 50-digit decimals.

describe('loan affordability', () => {
  const base = {
    monthlyIncome: 5000,
    otherPayments: 300,
    sharePercent: 40,
    ratePercent: 7,
    months: 240,
    deposit: 30000,
  };
  it('finds the loan a payment can repay', () => {
    const result = loanAffordability(base);
    expect(result.payment).toBe(1700);
    expect(result.loan).toBeCloseTo(219270.261, 3);
    expect(result.budget).toBeCloseTo(249270.261, 3);
    expect(result.loanIfRateRises).toBeCloseTo(188946.4218, 3);
    expect(levelPayment(result.loan, 0.07 / 12, 240)).toBeCloseTo(1700, 8);
  });
  it('gives nothing when other payments use the whole share, and handles no interest', () => {
    expect(loanAffordability({ ...base, otherPayments: 2500 }).loan).toBe(0);
    expect(loanAffordability({ ...base, ratePercent: 0 }).loan).toBeCloseTo(408000, 6);
  });
});

describe('refinance', () => {
  const base = {
    balance: 200000,
    currentRatePercent: 8,
    currentMonths: 180,
    newRatePercent: 7,
    newMonths: 180,
    fees: 3000,
  };
  it('compares both loans and finds when the fees are covered', () => {
    const result = refinance(base);
    expect(result.current.payment).toBeCloseTo(1911.3042, 4);
    expect(result.next.payment).toBeCloseTo(1797.6565, 4);
    expect(result.totalSaving).toBeCloseTo(17456.5729, 3);
    expect(result.breakEvenMonths).toBe(27);
  });
  it('shows that a longer loan can lower the payment and still cost more', () => {
    const result = refinance({ ...base, newMonths: 300 });
    expect(result.monthlySaving).toBeGreaterThan(0);
    expect(result.totalSaving).toBeCloseTo(-83032.768, 3);
  });
  it('has no break-even when the payment does not fall', () => {
    expect(refinance({ ...base, newRatePercent: 9 }).breakEvenMonths).toBeNull();
    expect(refinance({ ...base, fees: 1e6 }).breakEvenMonths).toBeNull();
    expect(refinance({ ...base, fees: 0 }).breakEvenMonths).toBe(0);
  });
});

describe('buy or lease a car', () => {
  const base = {
    months: 36,
    price: 30000,
    deposit: 5000,
    ratePercent: 7,
    loanMonths: 60,
    resale: 16500,
    leaseUpfront: 2000,
    leaseMonthly: 400,
    leaseEnd: 300,
  };
  it('counts what is still owed and what the car is worth', () => {
    const result = buyOrLease(base);
    expect(result.payment).toBeCloseTo(495.03, 2);
    expect(result.owed).toBeCloseTo(11056.5434, 3);
    expect(result.buy).toBeCloseTo(17377.6221, 3);
    expect(result.lease).toBe(16700);
  });
  it('handles a loan that ends first, cash and a deposit that is too big', () => {
    const short = buyOrLease({ ...base, loanMonths: 24, ratePercent: 0 });
    expect(short.owed).toBe(0);
    expect(short.buy).toBeCloseTo(13500, 8);
    expect(buyOrLease({ ...base, deposit: 30000 }).buy).toBe(13500);
    expect(() => buyOrLease({ ...base, deposit: 30001 })).toThrow('down payment');
  });
});

describe('splitting costs', () => {
  it('settles a trip with few payments', () => {
    const result = settleUp(3, [
      { amount: 300, paidBy: 0, sharedBy: [0, 1, 2] },
      { amount: 90, paidBy: 1, sharedBy: [0, 1, 2] },
      { amount: 60, paidBy: 2, sharedBy: [1, 2] },
    ]);
    expect(result.total).toBe(450);
    expect(result.people.map((person) => person.share)).toEqual([130, 160, 160]);
    expect(result.payments).toEqual([
      { from: 2, to: 0, amount: 100 },
      { from: 1, to: 0, amount: 70 },
    ]);
  });
  it('never loses a cent, and everyone ends level', () => {
    const expenses = [
      { amount: 100, paidBy: 0, sharedBy: [0, 1, 2] },
      { amount: 0.05, paidBy: 3, sharedBy: [1, 2, 3] },
      { amount: 1.005, paidBy: 2, sharedBy: [0, 3] },
    ];
    const { people, payments, total } = settleUp(4, expenses);
    const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
    expect(sum(people.map((person) => person.share))).toBeCloseTo(total, 9);
    people.forEach((person, index) => {
      const sent = sum(payments.filter((p) => p.from === index).map((p) => p.amount));
      const received = sum(payments.filter((p) => p.to === index).map((p) => p.amount));
      expect(person.paid + sent - received).toBeCloseTo(person.share, 9);
    });
  });
  it('needs someone to share each cost, and nothing when level', () => {
    expect(() => settleUp(2, [{ amount: 5, paidBy: 0, sharedBy: [] }])).toThrow(RangeError);
    expect(settleUp(2, []).payments).toEqual([]);
  });
});

describe('regular withdrawals', () => {
  const base = {
    savings: 500000,
    monthlyWithdrawal: 3000,
    returnPercent: 7,
    yearlyRisePercent: 3,
    years: 25,
  };
  it('finds when the money runs out and the most that lasts', () => {
    const result = regularWithdrawals(base);
    expect(result.lastsMonths).toBe(243);
    expect(result.left).toBe(0);
    expect(result.withdrawn).toBeCloseTo(986345.5651, 3);
    expect(result.highestWithdrawal).toBeCloseTo(2630.10299, 4);
  });
  it('agrees with a ledger when money is left, and at the limit', () => {
    const result = regularWithdrawals({ ...base, monthlyWithdrawal: 2000 });
    expect(result.left).toBeCloseTo(650134.5253, 2);
    expect(result.withdrawn).toBeCloseTo(875022.3437, 3);
    const limit = regularWithdrawals({ ...base, monthlyWithdrawal: result.highestWithdrawal });
    expect(limit.left).toBeCloseTo(0, 3);
    expect(limit.lastsMonths).toBe(300);
    expect(regularWithdrawals({ ...base, monthlyWithdrawal: 0 }).lastsMonths).toBeNull();
  });
});

describe('early retirement', () => {
  const base = {
    age: 30,
    yearlySpending: 40000,
    savings: 50000,
    monthlyInvestment: 2000,
    returnPercent: 8,
    inflationPercent: 3,
    withdrawalPercent: 4,
  };
  it('works in today’s money', () => {
    const result = earlyRetirement(base);
    expect(result.target).toBe(1000000);
    expect(result.realReturnPercent).toBeCloseTo(4.854369, 6);
    expect(result.months).toBe(253);
    expect(result.targetThen).toBeCloseTo(1864882.56, 1);
  });
  it('handles already there, and never', () => {
    expect(earlyRetirement({ ...base, savings: 1e6 }).months).toBe(0);
    const never = earlyRetirement({ ...base, monthlyInvestment: 0, returnPercent: 1 });
    expect(never.months).toBeNull();
    expect(never.targetThen).toBeNull();
    expect(never.values).toHaveLength(61);
  });
});

it('life cover adds needs and takes away what the family has', () => {
  const result = lifeCover({
    monthlyNeed: 3000,
    years: 20,
    inflationPercent: 4,
    returnPercent: 6,
    debts: 150000,
    goals: 50000,
    savings: 60000,
    existingCover: 100000,
  });
  expect(result.living).toBeCloseTo(599204.3932, 3);
  expect(result.gap).toBeCloseTo(639204.3932, 3);
});

describe('share prices', () => {
  const held = averagePrice([
    { quantity: 100, price: 50, fees: 10 },
    { quantity: 50, price: 40, fees: 5 },
  ]);
  it('includes fees in the average and the profit', () => {
    expect(held).toEqual({ quantity: 150, cost: 7015, average: 7015 / 150 });
    expect(shareProfit(7015, 150, 55, 15)).toEqual({
      value: 8235,
      profit: 1220,
      percent: (1220 / 7015) * 100,
    });
    expect(() => averagePrice([{ quantity: 0, price: 5, fees: 0 }])).toThrow(RangeError);
  });
  it('finds the shares needed for a target average', () => {
    const { extra } = sharesForTarget(5000, 100, 30, 40);
    expect(extra).toBe(100);
    expect((5000 + extra * 30) / (100 + extra)).toBe(40);
    expect(() => sharesForTarget(5000, 100, 30, 30)).toThrow('between');
    expect(() => sharesForTarget(5000, 100, 60, 40)).toThrow('between');
    expect(sharesForTarget(5000, 100, 30, 50).extra).toBe(0);
  });
});

describe('work and business', () => {
  it('builds an hourly rate from take-home pay', () => {
    const result = freelanceRate({
      takeHome: 60000,
      costs: 6000,
      taxPercent: 25,
      weeksOff: 6,
      billableHours: 25,
    });
    expect(result.income).toBe(86000);
    expect(result.hours).toBe(1150);
    expect(result.hourly).toBeCloseTo(74.7826, 4);
    expect(result.tax).toBe(20000);
  });
  it('keeps margin and markup apart', () => {
    expect(marginFromPrice(60, 100)).toMatchObject({ profit: 40, marginPercent: 40 });
    expect(marginFromPrice(60, 100).markupPercent).toBeCloseTo(66.6667, 4);
    expect(priceFromMargin(60, 40).price).toBeCloseTo(100, 9);
    expect(marginFromPrice(0, 10).markupPercent).toBeNull();
    expect(marginFromPrice(120, 100).profit).toBe(-20);
  });
  it('rounds break-even sales up to whole units', () => {
    const base = { fixedCosts: 5000, price: 25, unitCost: 10, targetProfit: 3000 };
    expect(breakEven(base)).toMatchObject({ units: 334, targetUnits: 534, sales: 8350 });
    expect(breakEven({ ...base, price: 0.3, unitCost: 0.2, fixedCosts: 1 }).units).toBe(10);
    expect(() => breakEven({ ...base, unitCost: 25 })).toThrow('loses money');
  });
  it('adds up an invoice exactly', () => {
    const result = invoiceTotals(
      [
        { quantity: 10, price: 80, taxPercent: 18 },
        { quantity: 1, price: 200, taxPercent: 5 },
        { quantity: 3, price: 33.335, taxPercent: 0 },
      ],
      10,
    );
    expect(result.amounts).toEqual([800, 200, 100.01]);
    expect(result.subtotal).toBe(1100.01);
    expect(result.net).toBe(990.01);
    expect(result.discount).toBe(110);
    expect(result.taxes).toEqual([
      { ratePercent: 5, base: 180, tax: 9 },
      { ratePercent: 18, base: 720, tax: 129.6 },
    ]);
    expect(result.total).toBe(1128.61);
  });
});
