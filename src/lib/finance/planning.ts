import { calculateGrowth, monthlyRate, type GrowthPoint } from './growth';
import { MAX_AMOUNT, requireRange, requireWholeNumber } from './numbers';

export function emergencyFund(input: {
  monthlyExpenses: number;
  monthsOfCover: number;
  saved: number;
  deadlineMonths: number;
}) {
  requireRange('Monthly expenses', input.monthlyExpenses, 0, MAX_AMOUNT);
  requireRange('Months of cover', input.monthsOfCover, 0, 120);
  requireRange('Savings', input.saved, 0, MAX_AMOUNT);
  requireWholeNumber('Deadline', input.deadlineMonths, 1, 600);
  const target = input.monthlyExpenses * input.monthsOfCover;
  const gap = Math.max(0, target - input.saved);
  return {
    target,
    gap,
    monthlySaving: gap / input.deadlineMonths,
    monthsCovered: input.monthlyExpenses === 0 ? null : input.saved / input.monthlyExpenses,
  };
}

export function inflation(amount: number, ratePercent: number, years: number) {
  requireRange('Amount', amount, 0, MAX_AMOUNT);
  requireRange('Inflation', ratePercent, -20, 100);
  requireRange('Years', years, 0, 100);
  const factor = (1 + ratePercent / 100) ** years;
  const futureCost = amount * factor;
  requireRange('Future cost', futureCost, 0, MAX_AMOUNT);
  return {
    futureCost,
    purchasingPower: amount / factor,
    powerLostPercent: (1 - 1 / factor) * 100,
  };
}

export interface SavingsGoalInput {
  goal: number;
  saved: number;
  years: number;
  /** Effective yearly return. */
  returnPercent: number;
  periodsPerYear: 1 | 4 | 12 | 52;
}

/** Equal saving at the end of each period that reaches the goal on time. */
export function savingsGoal({
  goal,
  saved,
  years,
  returnPercent,
  periodsPerYear,
}: SavingsGoalInput) {
  requireRange('Goal', goal, 0, MAX_AMOUNT);
  requireRange('Savings', saved, 0, MAX_AMOUNT);
  requireWholeNumber('Years', years, 1, 60);
  requireRange('Return', returnPercent, 0, 50);
  const rate = (1 + returnPercent / 100) ** (1 / periodsPerYear) - 1;
  const periods = years * periodsPerYear;
  const savedGrowsTo = saved * (1 + returnPercent / 100) ** years;
  const needed = Math.max(0, goal - savedGrowsTo);
  const contribution =
    rate === 0 ? needed / periods : (needed * rate) / ((1 + rate) ** periods - 1);

  const points: GrowthPoint[] = [];
  let value = saved;
  for (let period = 1; period <= periods; period++) {
    value = value * (1 + rate) + contribution;
    if (period % periodsPerYear === 0) {
      const year = period / periodsPerYear;
      points.push({ month: year * 12, invested: saved + contribution * period, value });
    }
  }
  return { contribution, savedGrowsTo, totalContributed: contribution * periods, points };
}

export interface RetirementInput {
  currentAge: number;
  retirementAge: number;
  yearsInRetirement: number;
  corpus: number;
  monthlyInvestment: number;
  /** In today's money. */
  monthlyExpenses: number;
  inflationPercent: number;
  returnBeforePercent: number;
  returnAfterPercent: number;
}

/**
 * Amount needed on the first day of retirement to pay monthly expenses in advance.
 * Expenses rise with inflation every month. All yearly rates are effective rates.
 */
export function retirementNeed(
  firstMonthExpenses: number,
  inflationPercent: number,
  returnPercent: number,
  months: number,
): number {
  const ratio = (1 + monthlyRate(inflationPercent, 1)) / (1 + monthlyRate(returnPercent, 1));
  const factor = Math.abs(ratio - 1) < 1e-12 ? months : (1 - ratio ** months) / (1 - ratio);
  return firstMonthExpenses * factor;
}

export function retirementPlan(input: RetirementInput) {
  requireWholeNumber('Current age', input.currentAge, 0, 120);
  requireWholeNumber('Retirement age', input.retirementAge, input.currentAge + 1, 121);
  requireWholeNumber('Years in retirement', input.yearsInRetirement, 1, 60);
  requireRange('Monthly expenses', input.monthlyExpenses, 0, MAX_AMOUNT);
  requireRange('Inflation', input.inflationPercent, 0, 50);
  const years = input.retirementAge - input.currentAge;
  const growthInput = {
    initial: input.corpus,
    monthlyContribution: input.monthlyInvestment,
    monthlyRate: monthlyRate(input.returnBeforePercent, 1),
    months: years * 12,
    timing: 'start' as const,
  };
  const growth = calculateGrowth(growthInput);
  const firstMonthExpenses = input.monthlyExpenses * (1 + input.inflationPercent / 100) ** years;
  const need = retirementNeed(
    firstMonthExpenses,
    input.inflationPercent,
    input.returnAfterPercent,
    input.yearsInRetirement * 12,
  );
  requireRange('Amount needed', need, 0, MAX_AMOUNT);
  const gap = need - growth.value;
  const perUnit = calculateGrowth({ ...growthInput, initial: 0, monthlyContribution: 1 }).value;
  return {
    projected: growth.value,
    need,
    gap,
    firstMonthExpenses,
    extraMonthly: Math.max(0, gap) / perUnit,
    points: growth.points,
  };
}
