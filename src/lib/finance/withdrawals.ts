import { monthlyRate } from './growth';
import { MAX_AMOUNT, requireRange, requireWholeNumber } from './numbers';
import { retirementNeed } from './planning';

const MAX_MONTHS = 720;

/**
 * Money taken out at the end of every month. The amount goes up once a year.
 * Returns are effective yearly rates.
 */
export function regularWithdrawals(input: {
  savings: number;
  monthlyWithdrawal: number;
  returnPercent: number;
  yearlyRisePercent: number;
  years: number;
}) {
  requireRange('Savings', input.savings, 0.01, MAX_AMOUNT);
  requireRange('Withdrawal', input.monthlyWithdrawal, 0, MAX_AMOUNT);
  requireRange('Yearly rise', input.yearlyRisePercent, 0, 50);
  requireWholeNumber('Years', input.years, 1, 60);
  const growth = 1 + monthlyRate(input.returnPercent, 1);
  const rise = 1 + input.yearlyRisePercent / 100;
  const chosenMonths = input.years * 12;

  let balance = input.savings;
  let withdrawn = 0;
  let lastsMonths: number | null = null;
  // The same withdrawals with 1 a month and no savings give the highest amount that lasts.
  let unit = 0;
  const balances = [balance];
  for (let month = 1; month <= MAX_MONTHS; month++) {
    const factor = rise ** Math.floor((month - 1) / 12);
    const wanted = input.monthlyWithdrawal * factor;
    if (lastsMonths === null) {
      balance *= growth;
      if (balance < wanted - 1e-6) {
        lastsMonths = month - 1;
        if (month <= chosenMonths) withdrawn += balance;
        balance = 0;
      } else {
        balance = Math.max(0, balance - wanted);
        if (month <= chosenMonths) withdrawn += wanted;
      }
    }
    if (month <= chosenMonths) {
      unit = unit * growth + factor;
      if (month % 12 === 0) balances.push(balance);
    }
  }
  const left = balances.at(-1) ?? 0;
  requireRange('The amount left', left, 0, MAX_AMOUNT);
  return {
    left,
    withdrawn,
    /** Full withdrawals paid before the money runs out, or null if it lasts 60 years. */
    lastsMonths,
    highestWithdrawal: (input.savings * growth ** chosenMonths) / unit,
    balances,
  };
}

/** Everything is in today's money, so the return is the part left after inflation. */
export function earlyRetirement(input: {
  age: number;
  yearlySpending: number;
  savings: number;
  monthlyInvestment: number;
  returnPercent: number;
  inflationPercent: number;
  withdrawalPercent: number;
}) {
  requireWholeNumber('Age', input.age, 0, 100);
  requireRange('Yearly spending', input.yearlySpending, 0.01, MAX_AMOUNT);
  requireRange('Savings', input.savings, 0, MAX_AMOUNT);
  requireRange('Monthly investment', input.monthlyInvestment, 0, MAX_AMOUNT);
  requireRange('Withdrawal rate', input.withdrawalPercent, 0.1, 100);
  const target = input.yearlySpending / (input.withdrawalPercent / 100);
  const realReturn = (1 + input.returnPercent / 100) / (1 + input.inflationPercent / 100) - 1;
  const growth = (1 + realReturn) ** (1 / 12);

  let value = input.savings;
  let months: number | null = value >= target ? 0 : null;
  const values = [value];
  for (let month = 1; month <= MAX_MONTHS; month++) {
    value = value * growth + input.monthlyInvestment;
    if (months === null && value >= target - 1e-6) months = month;
    if (month % 12 === 0) {
      values.push(value);
      if (months !== null) break;
    }
  }
  return {
    target,
    realReturnPercent: realReturn * 100,
    months,
    /** The target in the money of the day it is reached. */
    targetThen:
      months === null ? null : target * (1 + input.inflationPercent / 100) ** (months / 12),
    values,
  };
}

/** Cover that pays the family's costs, debts and goals after using what they already have. */
export function lifeCover(input: {
  monthlyNeed: number;
  years: number;
  inflationPercent: number;
  returnPercent: number;
  debts: number;
  goals: number;
  savings: number;
  existingCover: number;
}) {
  requireRange('Monthly need', input.monthlyNeed, 0, MAX_AMOUNT);
  requireWholeNumber('Years', input.years, 1, 60);
  for (const key of ['debts', 'goals', 'savings', 'existingCover'] as const) {
    requireRange('Amount', input[key], 0, MAX_AMOUNT);
  }
  const living = retirementNeed(
    input.monthlyNeed,
    input.inflationPercent,
    input.returnPercent,
    input.years * 12,
  );
  const need = living + input.debts + input.goals;
  const have = input.savings + input.existingCover;
  return { living, need, have, gap: need - have };
}
