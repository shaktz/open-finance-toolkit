import { epf, gratuity, hra, nps } from '../../data/indiaSchemes';
import { monthlyRate } from './growth';
import { MAX_AMOUNT, requireRange, requireWholeNumber } from './numbers';

/** When the yearly amount goes in. A deposit counts for a month only if made by the 5th. */
export type DepositTiming = 'april' | 'monthly' | 'march';

/** Months of interest the year's deposits earn, as a share of the year. */
const firstYearShare: Record<DepositTiming, number> = {
  april: 1,
  // Twelve equal deposits earn 12, 11, ... 1 months.
  monthly: 78 / 144,
  // A deposit later in March than the 5th earns nothing until April.
  march: 0,
};

/**
 * PPF and Sukanya Samriddhi: interest on the lowest balance between the 5th and the month end,
 * credited once a year and rounded to a rupee. Returns the balance at the end of each year.
 */
export function yearlyCreditedBalances(input: {
  yearlyDeposit: number;
  timing: DepositTiming;
  ratePercent: number;
  depositYears: number;
  totalYears: number;
}): number[] {
  requireRange('Deposit', input.yearlyDeposit, 0, MAX_AMOUNT);
  requireRange('Rate', input.ratePercent, 0, 50);
  requireWholeNumber('Years', input.depositYears, 1, 60);
  requireWholeNumber('Years', input.totalYears, input.depositYears, 61);
  const balances: number[] = [];
  let balance = 0;
  for (let year = 1; year <= input.totalYears; year++) {
    const deposit = year <= input.depositYears ? input.yearlyDeposit : 0;
    const interest = ((balance + deposit * firstYearShare[input.timing]) * input.ratePercent) / 100;
    balance += deposit + Math.round(interest);
    balances.push(balance);
  }
  return balances;
}

export function epfMonth(input: {
  wages: number;
  /** Contributions on the full wages, or only up to the ceiling. */
  fullWages: boolean;
  pensionMember: boolean;
  extraPercent: number;
}) {
  requireRange('Wages', input.wages, 0, MAX_AMOUNT);
  requireRange('Extra share', input.extraPercent, 0, 100);
  const base = input.fullWages ? input.wages : Math.min(input.wages, epf.ceiling);
  const share = Math.round((base * epf.sharePercent) / 100);
  const pension = input.pensionMember
    ? Math.round((Math.min(base, epf.ceiling) * epf.pensionPercent) / 100)
    : 0;
  const extra = Math.round((input.wages * input.extraPercent) / 100);
  return { employee: share + extra, employer: share - pension, pension };
}

/** Each contribution earns interest from the next month. Interest is credited once a year. */
export function epfBalances(input: {
  wages: number;
  yearlyRisePercent: number;
  fullWages: boolean;
  pensionMember: boolean;
  extraPercent: number;
  openingBalance: number;
  ratePercent: number;
  years: number;
}) {
  requireRange('Opening balance', input.openingBalance, 0, MAX_AMOUNT);
  requireRange('Yearly rise', input.yearlyRisePercent, 0, 50);
  requireRange('Rate', input.ratePercent, 0, 50);
  requireWholeNumber('Years', input.years, 1, 50);
  let balance = input.openingBalance;
  let own = 0;
  let employer = 0;
  let pension = 0;
  const balances: number[] = [];
  for (let year = 0; year < input.years; year++) {
    const wages = input.wages * (1 + input.yearlyRisePercent / 100) ** year;
    const month = epfMonth({ ...input, wages });
    const monthly = month.employee + month.employer;
    // Contributions earn 11, 10, ... 0 months: 66 of 12 x 12.
    const interest = ((balance + monthly * 12 * (66 / 144)) * input.ratePercent) / 100;
    balance += monthly * 12 + Math.round(interest);
    own += month.employee * 12;
    employer += month.employer * 12;
    pension += month.pension * 12;
    balances.push(balance);
  }
  requireRange('The final balance', balance, 0, MAX_AMOUNT);
  return { balances, own, employer, pension };
}

export function npsAtExit(input: {
  years: number;
  opening: number;
  monthly: number;
  yearlyRisePercent: number;
  returnPercent: number;
  sector: 'private' | 'government';
  annuityPercent: number;
  annuityRatePercent: number;
}) {
  requireWholeNumber('Years', input.years, 1, 67);
  requireRange('Opening balance', input.opening, 0, MAX_AMOUNT);
  requireRange('Monthly amount', input.monthly, 0, MAX_AMOUNT);
  requireRange('Yearly rise', input.yearlyRisePercent, 0, 50);
  requireRange('Pension share', input.annuityPercent, 0, 100);
  const growth = 1 + monthlyRate(input.returnPercent, 1);
  let corpus = input.opening;
  let invested = input.opening;
  const values = [corpus];
  for (let month = 0; month < input.years * 12; month++) {
    const amount = input.monthly * (1 + input.yearlyRisePercent / 100) ** Math.floor(month / 12);
    corpus = corpus * growth + amount;
    invested += amount;
    if (month % 12 === 11) values.push(corpus);
  }
  requireRange('The final amount', corpus, 0, MAX_AMOUNT);
  const minimum = corpus <= nps.fullWithdrawalLimit ? 0 : nps.minAnnuityPercent[input.sector];
  if (input.annuityPercent < minimum) {
    throw new RangeError(`At least ${minimum}% of this amount must buy a pension.`);
  }
  const annuity = (corpus * input.annuityPercent) / 100;
  const lumpSum = corpus - annuity;
  return {
    values,
    invested,
    corpus,
    annuity,
    lumpSum,
    taxableLumpSum: Math.max(0, lumpSum - (corpus * nps.taxFreePercent) / 100),
    monthlyPension: (annuity * input.annuityRatePercent) / 1200,
  };
}

export type JobType = 'permanent' | 'fixed-term' | 'death';

/** Years of service needed. Death or disablement needs none. */
const minimumYears: Record<JobType, number> = { permanent: 5, 'fixed-term': 1, death: 0 };

export function gratuityAmount(input: {
  basic: number;
  /** All regular monthly pay, or 0 if not given. At least half of it counts as wages. */
  totalPay: number;
  years: number;
  months: number;
  job: JobType;
}) {
  requireRange('Basic pay', input.basic, 0, MAX_AMOUNT);
  requireRange('Total pay', input.totalPay, 0, MAX_AMOUNT);
  requireWholeNumber('Years', input.years, 0, 60);
  requireWholeNumber('Months', input.months, 0, 11);
  if (input.totalPay > 0 && input.totalPay < input.basic) {
    throw new RangeError('Total pay cannot be less than basic pay.');
  }
  const wages = Math.max(input.basic, input.totalPay / 2);
  const countedYears = input.years + (input.months > 6 ? 1 : 0);
  const eligible = input.years >= minimumYears[input.job];
  const full = (wages * gratuity.days * countedYears) / gratuity.monthDays;
  return {
    wages,
    countedYears,
    eligible,
    minimumYears: minimumYears[input.job],
    full,
    amount: eligible ? Math.min(full, gratuity.cap) : 0,
  };
}

export function hraExemption(input: {
  salary: number;
  allowance: number;
  rent: number;
  months: number;
  listedCity: boolean;
}) {
  for (const key of ['salary', 'allowance', 'rent'] as const) {
    requireRange('Amount', input[key], 0, MAX_AMOUNT);
  }
  requireWholeNumber('Months', input.months, 1, 12);
  const year = (amount: number) => amount * input.months;
  const salary = year(input.salary);
  const limits = {
    received: year(input.allowance),
    rent: Math.max(0, year(input.rent) - (salary * hra.rentLessPercent) / 100),
    city: (salary * (input.listedCity ? hra.listedCitiesPercent : hra.otherPercent)) / 100,
  };
  const exempt = Math.min(limits.received, limits.rent, limits.city);
  return { limits, exempt, taxable: limits.received - exempt };
}
