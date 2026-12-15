import { india } from '../../data/incomeTaxRates';
import { indiaTax, type IndiaInput } from './incomeTax';
import { MAX_AMOUNT, requireRange } from './numbers';

export interface IndiaPayInput {
  /** Yearly cost to company, including variable pay. */
  ctc: number;
  variable: number;
  basicPercent: number;
  pf: 'full' | 'ceiling' | 'none';
  /** Whether the employer counts gratuity inside the CTC. */
  gratuityInCtc: boolean;
  professionalTax: number;
  regime: IndiaInput['regime'];
  age: IndiaInput['age'];
  deductions: number;
}

/** Yearly figures. Employer provident fund is assumed to be inside the CTC. */
export function indiaTakeHome(input: IndiaPayInput) {
  requireRange('CTC', input.ctc, 0, MAX_AMOUNT);
  requireRange('Variable pay', input.variable, 0, input.ctc);
  requireRange('Basic pay', input.basicPercent, 0, 100);
  const basic = (input.ctc * input.basicPercent) / 100;
  const pfWages = {
    full: basic,
    ceiling: Math.min(basic, india.pfMonthlyCeiling * 12),
    none: 0,
  }[input.pf];
  const pf = (pfWages * india.pfPercent) / 100;
  // 15 days' basic pay for each year, counting 26 working days in a month.
  const gratuity = input.gratuityInCtc ? ((basic / 12) * 15) / 26 : 0;
  const gross = input.ctc - pf - gratuity;
  const fixedGross = gross - input.variable;
  if (fixedGross < basic - 1e-6) {
    throw new RangeError(
      'Variable pay, PF and gratuity leave less than the basic pay. Check them.',
    );
  }
  const taxOn = (salary: number) =>
    indiaTax({
      salary,
      otherIncome: 0,
      regime: input.regime,
      age: input.age,
      deductions: input.deductions,
      professionalTax: input.professionalTax,
    }).tax;
  const tax = taxOn(gross);
  const fixedTax = taxOn(fixedGross);
  return {
    employerPf: pf,
    gratuity,
    gross,
    employeePf: pf,
    tax,
    takeHome: gross - pf - input.professionalTax - tax,
    /** An ordinary month, before any variable pay. */
    monthly: (fixedGross - pf - input.professionalTax - fixedTax) / 12,
    variableAfterTax: input.variable - (tax - fixedTax),
  };
}
