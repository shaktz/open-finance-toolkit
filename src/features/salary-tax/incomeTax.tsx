import { useRegion } from '../../app/region';
import { createCalculator } from '../../components/calculator/createCalculator';
import { NotCovered, RegionNotice } from '../../components/calculator/RegionNotice';
import type { ToolContent } from '../../components/calculator/types';
import {
  incomeTaxReviewed,
  incomeTaxSources,
  taxYears,
  type TaxCountry,
} from '../../data/incomeTaxRates';
import {
  australiaTax,
  canadaTax,
  indiaTax,
  ukTax,
  usTax,
  type IndiaInput,
  type UsStatus,
} from '../../lib/finance/incomeTax';
import { choices, optionalYearly, taxOutput, yearly } from './taxParts';

const India = createCalculator({
  fields: {
    salary: yearly('Salary or pension for the year', '1500000', 'Before any deduction.'),
    other: optionalYearly(
      'Other income for the year',
      'Such as bank interest or rent. Leave out capital gains, which have their own rates.',
    ),
    deductions: optionalYearly(
      'Deductions you can claim',
      'Such as PF, insurance, home loan interest or HRA. The standard deduction is added for you.',
    ),
    professionalTax: optionalYearly('Professional tax paid'),
  },
  choices: { regime: choices.regime, age: choices.age },
  show: ({ regime }) =>
    regime === 'new'
      ? ['regime', 'salary', 'other']
      : ['regime', 'age', 'salary', 'other', 'deductions', 'professionalTax'],
  calculate: (v, { regime, age }, format) => {
    const input: IndiaInput = {
      salary: v.salary,
      otherIncome: v.other,
      regime: regime === 'old' ? 'old' : 'new',
      age: age as IndiaInput['age'],
      deductions: v.deductions,
      professionalTax: v.professionalTax,
    };
    const result = indiaTax(input);
    const output = taxOutput(result, v.salary + v.other, format);
    if (input.regime === 'new') {
      return { ...output, note: 'Switch to the old regime to enter deductions and compare.' };
    }
    const difference = result.tax - indiaTax({ ...input, regime: 'new' }).tax;
    return {
      ...output,
      note:
        difference === 0
          ? 'Both regimes give the same tax with these numbers.'
          : `With these numbers, the new regime is ${format.money(Math.abs(difference), 0)} ${difference > 0 ? 'lower' : 'higher'}.`,
    };
  },
});

const UnitedStates = createCalculator({
  fields: {
    income: yearly('Income for the year', '75000', 'Wages and other ordinary income.'),
    preTax: optionalYearly('Pre-tax contributions', 'Such as a traditional 401(k) or HSA.'),
    itemized: optionalYearly(
      'Itemized deductions',
      'Used only if they are more than your standard deduction.',
    ),
  },
  choices: { status: choices.status },
  show: () => ['status', 'income', 'preTax', 'itemized'],
  calculate: (v, { status }, format) => ({
    ...taxOutput(
      usTax(Math.max(0, v.income - v.preTax), status as UsStatus, v.itemized),
      v.income,
      format,
    ),
    label: 'Federal income tax for the year',
    note: 'Federal tax only. State and local tax, Social Security, Medicare and tax credits are not included.',
  }),
});

const UnitedKingdom = createCalculator({
  fields: {
    income: yearly('Income for the year', '40000', 'Salary, pension or self-employed profit.'),
    pension: optionalYearly('Pension contributions from pay before tax'),
  },
  choices: { region: choices.ukRegion },
  show: () => ['region', 'income', 'pension'],
  calculate: (v, { region }, format) => ({
    ...taxOutput(
      ukTax(Math.max(0, v.income - v.pension), region === 'scotland' ? 'scotland' : 'rest'),
      v.income,
      format,
    ),
    note: 'National Insurance is not included. Savings and dividends have their own rates.',
  }),
});

const Canada = createCalculator({
  fields: {
    income: yearly('Employment income for the year', '75000'),
    rrsp: optionalYearly('RRSP contributions'),
  },
  show: () => ['income', 'rrsp'],
  calculate: (v, _choice, format) => ({
    ...taxOutput(canadaTax(v.income, v.rrsp), v.income, format),
    label: 'Federal income tax for the year',
    note: 'Federal tax only, for employees outside Quebec. Every province and territory adds its own income tax.',
  }),
});

const Australia = createCalculator({
  fields: {
    income: yearly('Income for the year', '90000', 'Not counting employer super.'),
    deductions: optionalYearly('Deductions', 'Such as work expenses you can claim.'),
  },
  show: () => ['income', 'deductions'],
  calculate: (v, _choice, format) => ({
    ...taxOutput(australiaTax(Math.max(0, v.income - v.deductions)), v.income, format),
    label: 'Income tax and Medicare levy for the year',
    note: 'For Australian residents for the full year. The low-income Medicare thresholds used are from 2025–26, the latest we found.',
  }),
});

const forms: Record<TaxCountry, () => React.ReactNode> = {
  IN: India,
  US: UnitedStates,
  GB: UnitedKingdom,
  CA: Canada,
  AU: Australia,
};

function Calculator() {
  const { region } = useRegion();
  if (!(region in forms)) return <NotCovered tool="This calculator" />;
  const country = region as TaxCountry;
  const Form = forms[country];
  return (
    <>
      <RegionNotice detail={taxYears[country]} />
      <Form key={country} />
    </>
  );
}

export default {
  Calculator,
  method: (
    <>
      <p>
        Deductions come off your income first. What is left is taxable income, and each slice of it
        is taxed at the rate for its band. Credits, rebates and surcharges follow. Open the table
        above to see each band.
      </p>
      <ul>
        <li>
          <strong>India:</strong> standard deduction, slabs, rebate (with marginal relief in the new
          regime), surcharge with marginal relief, then 4% cess. Income and tax are rounded to the
          nearest ₹10, as the law says.
        </li>
        <li>
          <strong>United States:</strong> the standard deduction, or yours if it is larger, then the
          seven federal brackets.
        </li>
        <li>
          <strong>United Kingdom:</strong> the Personal Allowance, which shrinks by £1 for every £2
          above £100,000, then the bands for where you live.
        </li>
        <li>
          <strong>Canada:</strong> federal brackets, less credits for the basic personal amount,
          employment, CPP and EI. The extra CPP contributions are deducted from income.
        </li>
        <li>
          <strong>Australia:</strong> resident brackets, less the low income tax offset, plus the
          Medicare levy.
        </li>
      </ul>
    </>
  ),
  assumptions: [
    'You live in the country for tax purposes for the whole year, and the income is ordinary income.',
    'Capital gains, dividends with special rates, foreign income, business rules and alternative taxes are not covered.',
    'Family benefits, extra age or disability allowances, and most credits are not included.',
    'Tax law can change during the year. Use the official service in your country before you file or pay.',
  ],
  example: (
    <p>
      India, old regime: income of ₹51,00,000 has slab tax of ₹13,42,500. Marginal relief limits the
      surcharge to ₹70,000, and 4% cess brings the total to ₹14,69,000. This is the Income Tax
      Department’s own example.
    </p>
  ),
  sources: Object.values(incomeTaxSources).flat(),
  sourcesReviewed: incomeTaxReviewed,
} satisfies ToolContent;
