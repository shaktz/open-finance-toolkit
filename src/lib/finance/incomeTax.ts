import * as rates from '../../data/incomeTaxRates';
import type { Band } from '../../data/incomeTaxRates';
import { MAX_AMOUNT, requireRange } from './numbers';

export interface BandRow {
  from: number;
  upTo: number | null;
  percent: number;
  tax: number;
}

export interface Line {
  label: string;
  amount: number;
}

export interface TaxResult {
  taxableIncome: number;
  bands: BandRow[];
  /** From tax on the bands down to the final tax. */
  lines: Line[];
  tax: number;
}

const requireIncome = (...values: number[]) => {
  for (const value of values) requireRange('Income', value, 0, MAX_AMOUNT);
};

export function taxByBands(income: number, bands: readonly Band[]): BandRow[] {
  let from = 0;
  return bands.map(([upTo, percent]) => {
    const inBand = Math.max(0, Math.min(income, upTo ?? Infinity) - from);
    const row = { from, upTo, percent, tax: (inBand * percent) / 100 };
    from = upTo ?? from;
    return row;
  });
}

const total = (rows: readonly BandRow[]) => rows.reduce((sum, row) => sum + row.tax, 0);
const roundToTen = (value: number) => Math.round(value / 10) * 10;

export interface IndiaInput {
  salary: number;
  otherIncome: number;
  regime: 'new' | 'old';
  age: keyof typeof rates.india.oldSlabs;
  /** Old regime only, such as 80C and 80D. The standard deduction is added automatically. */
  deductions: number;
  /** Deductible in the old regime only. */
  professionalTax: number;
}

/** Resident individual with normal-rate income. Capital gains have their own rates. */
export function indiaTax(input: IndiaInput): TaxResult {
  requireIncome(input.salary, input.otherIncome, input.deductions, input.professionalTax);
  const { regime } = input;
  const slabs = regime === 'new' ? rates.india.newSlabs : rates.india.oldSlabs[input.age];
  const standard = Math.min(input.salary, rates.india.standardDeduction[regime]);
  const extra = regime === 'old' ? input.deductions + input.professionalTax : 0;
  const taxableIncome = roundToTen(
    Math.max(0, input.salary + input.otherIncome - standard - extra),
  );

  const bands = taxByBands(taxableIncome, slabs);
  const slabTax = total(bands);
  const rebateRule = rates.india.rebate[regime];
  let rebate = 0;
  if (taxableIncome <= rebateRule.limit) rebate = Math.min(slabTax, rebateRule.max);
  else if (regime === 'new') {
    // Marginal relief: tax cannot be more than the income above the limit.
    rebate = Math.max(0, slabTax - (taxableIncome - rebateRule.limit));
  }
  const afterRebate = slabTax - rebate;

  const steps = rates.india.surcharge[regime];
  const crossed = steps.findLastIndex(([above]) => taxableIncome > above);
  let surcharge = 0;
  const step = steps[crossed];
  if (step) {
    const [threshold, percent] = step;
    const previousPercent = steps[crossed - 1]?.[1] ?? 0;
    const atThreshold = total(taxByBands(threshold, slabs)) * (1 + previousPercent / 100);
    const highest = atThreshold + (taxableIncome - threshold);
    surcharge = Math.max(0, Math.min((afterRebate * percent) / 100, highest - afterRebate));
  }
  const cess = ((afterRebate + surcharge) * rates.india.cessPercent) / 100;
  return {
    taxableIncome,
    bands,
    lines: [
      { label: 'Tax on the slabs', amount: slabTax },
      { label: 'Rebate', amount: -rebate },
      { label: 'Surcharge', amount: surcharge },
      { label: 'Health and education cess (4%)', amount: cess },
    ],
    tax: roundToTen(afterRebate + surcharge + cess),
  };
}

export type UsStatus = keyof typeof rates.us;

export function usTax(income: number, status: UsStatus, deductions: number): TaxResult {
  requireIncome(income, deductions);
  const rule = rates.us[status];
  const taxableIncome = Math.max(0, income - Math.max(rule.standardDeduction, deductions));
  const bands = taxByBands(taxableIncome, rule.bands);
  const tax = total(bands);
  return { taxableIncome, bands, lines: [{ label: 'Federal income tax', amount: tax }], tax };
}

/** Social Security and Medicare from the employee's pay. */
export function usPayrollTax(wages: number, status: UsStatus): Line[] {
  requireIncome(wages);
  const rule = rates.usPayroll;
  const medicare =
    wages * rule.medicarePercent +
    Math.max(0, wages - rates.us[status].medicareThreshold) * rule.additionalMedicarePercent;
  return [
    {
      label: 'Social Security',
      amount: (Math.min(wages, rule.socialSecurityLimit) * rule.socialSecurityPercent) / 100,
    },
    { label: 'Medicare', amount: medicare / 100 },
  ];
}

export function ukTax(income: number, region: 'rest' | 'scotland'): TaxResult {
  requireIncome(income);
  const taper = Math.max(0, (income - rates.uk.allowanceTaperStart) / 2);
  const allowance = Math.max(0, rates.uk.personalAllowance - taper);
  const taxableIncome = Math.max(0, income - allowance);
  const bands = taxByBands(taxableIncome, rates.uk.bands[region]);
  const tax = total(bands);
  return { taxableIncome, bands, lines: [{ label: 'Income Tax', amount: tax }], tax };
}

export const ukNationalInsurance = (pay: number): number =>
  total(taxByBands(pay, rates.uk.nationalInsurance));

export type UkLoan = keyof typeof rates.uk.studentLoans;

export function ukStudentLoan(pay: number, plan: UkLoan): number {
  const { threshold, percent } = rates.uk.studentLoans[plan];
  return (Math.max(0, pay - threshold) * percent) / 100;
}

/** Employee CPP, second CPP and EI contributions outside Quebec. */
export function canadaContributions(pay: number) {
  requireIncome(pay);
  const { cpp, cpp2, ei } = rates.canada;
  const pensionable = Math.max(0, Math.min(pay, cpp.limit) - cpp.exemption);
  const base = (pensionable * cpp.basePercent) / 100;
  const firstAdditional = (pensionable * cpp.firstAdditionalPercent) / 100;
  const second = (Math.max(0, Math.min(pay, cpp2.limit) - cpp.limit) * cpp2.percent) / 100;
  return {
    base,
    cpp: base + firstAdditional,
    cpp2: second,
    ei: (Math.min(pay, ei.limit) * ei.percent) / 100,
    /** The additional parts are deducted from income. The base part earns a credit. */
    deductible: firstAdditional + second,
  };
}

/** Federal tax for an employee outside Quebec, with the basic and employment credits. */
export function canadaTax(pay: number, rrsp: number): TaxResult {
  requireIncome(pay, rrsp);
  const rule = rates.canada;
  const paid = canadaContributions(pay);
  const taxableIncome = Math.max(0, pay - rrsp - paid.deductible);
  const { max, min, taperStart, taperEnd } = rule.basicAmount;
  const taper = Math.min(1, Math.max(0, (taxableIncome - taperStart) / (taperEnd - taperStart)));
  const creditBase =
    max - (max - min) * taper + paid.base + paid.ei + Math.min(pay, rule.employmentAmount);
  const bands = taxByBands(taxableIncome, rule.bands);
  const bandTax = total(bands);
  const credits = Math.min(bandTax, (creditBase * rule.creditPercent) / 100);
  return {
    taxableIncome,
    bands,
    lines: [
      { label: 'Federal tax on the brackets', amount: bandTax },
      { label: 'Federal tax credits', amount: -credits },
    ],
    tax: bandTax - credits,
  };
}

export function australiaTax(taxableIncome: number): TaxResult {
  requireIncome(taxableIncome);
  const { lowIncomeOffset: rule, medicare } = rates.australia;
  const bands = taxByBands(taxableIncome, rates.australia.bands);
  const bandTax = total(bands);
  let offset = rule.max;
  if (taxableIncome > rule.secondLimit) {
    offset = rule.secondAmount - (taxableIncome - rule.secondLimit) * 0.015;
  } else if (taxableIncome > rule.firstLimit) {
    offset = rule.max - (taxableIncome - rule.firstLimit) * 0.05;
  }
  offset = Math.min(bandTax, Math.max(0, offset));
  const levy = Math.max(
    0,
    Math.min(
      (taxableIncome * medicare.percent) / 100,
      ((taxableIncome - medicare.lower) * medicare.phaseInPercent) / 100,
    ),
  );
  return {
    taxableIncome,
    bands,
    lines: [
      { label: 'Tax on the brackets', amount: bandTax },
      { label: 'Low income tax offset', amount: -offset },
      { label: 'Medicare levy', amount: levy },
    ],
    tax: bandTax - offset + levy,
  };
}
