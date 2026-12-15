import { useRegion } from '../../app/region';
import { createCalculator, type Output } from '../../components/calculator/createCalculator';
import { NotCovered, RegionNotice } from '../../components/calculator/RegionNotice';
import type { ToolContent } from '../../components/calculator/types';
import {
  incomeTaxReviewed,
  incomeTaxSources,
  payrollSources,
  taxYears,
  type TaxCountry,
} from '../../data/incomeTaxRates';
import {
  australiaTax,
  canadaContributions,
  canadaTax,
  ukNationalInsurance,
  ukStudentLoan,
  ukTax,
  usPayrollTax,
  usTax,
  type Line,
  type UkLoan,
  type UsStatus,
} from '../../lib/finance/incomeTax';
import { indiaTakeHome, type IndiaPayInput } from '../../lib/finance/takeHome';
import { choices, optionalYearly, yearly } from './taxParts';

function payOutput(
  gross: number,
  deductions: readonly Line[],
  { money, percent }: ReturnType<typeof useRegion>,
  fortnightly = false,
): Output {
  const taken = deductions.reduce((sum, line) => sum + line.amount, 0);
  const net = gross - taken;
  if (net < 0) throw new RangeError('The deductions are more than the pay. Check the amounts.');
  return {
    label: 'Take-home pay each month',
    value: money(net / 12),
    rows: [
      { label: 'Take-home pay for the year', value: money(net) },
      ...(fortnightly ? [{ label: 'Every two weeks (26 a year)', value: money(net / 26) }] : []),
      { label: 'Pay before deductions, for the year', value: money(gross) },
      ...deductions
        .filter((line) => line.amount >= 0.005)
        .map((line) => ({ label: line.label, value: money(-line.amount) })),
      { label: 'Share of pay you keep', value: percent(gross === 0 ? 0 : (net / gross) * 100, 1) },
    ],
  };
}

const percentOfPay = (label: string, hint: string) => ({
  label,
  hint,
  initial: '',
  unit: '%' as const,
  min: 0,
  max: 60,
  optional: true,
});

const India = createCalculator({
  fields: {
    ctc: yearly('Yearly CTC', '1200000', 'The full cost to company in your offer letter.'),
    variable: optionalYearly('Variable pay or bonus inside the CTC'),
    basic: {
      label: 'Basic pay, as a share of CTC',
      hint: 'Your offer letter or payslip shows it.',
      initial: '50',
      unit: '%',
      min: 1,
      max: 100,
    },
    professionalTax: optionalYearly(
      'Professional tax for the year',
      'Set by your state. Some states have none.',
    ),
    deductions: optionalYearly(
      'Deductions you can claim',
      'Such as PF, insurance, home loan interest or HRA. Type your own PF here too.',
    ),
  },
  choices: {
    pf: {
      label: 'Provident fund (EPF)',
      hint: '12% from you and 12% from your employer.',
      initial: 'full',
      select: true,
      options: [
        { value: 'full', label: '12% of full basic pay' },
        { value: 'ceiling', label: '12% of basic pay up to ₹25,000 a month' },
        { value: 'none', label: 'No PF' },
      ],
    },
    gratuity: {
      label: 'Is gratuity counted inside the CTC?',
      initial: 'yes',
      options: [
        { value: 'yes', label: 'Yes' },
        { value: 'no', label: 'No' },
      ],
    },
    regime: choices.regime,
    age: choices.age,
  },
  show: ({ regime }) => [
    'ctc',
    'variable',
    'basic',
    'pf',
    'gratuity',
    'professionalTax',
    'regime',
    ...(regime === 'old' ? (['age', 'deductions'] as const) : []),
  ],
  calculate: (v, { pf, gratuity, regime, age }, { money, percent }) => {
    if (v.variable > v.ctc) throw new RangeError('Variable pay cannot be more than the CTC.');
    const pay = indiaTakeHome({
      ctc: v.ctc,
      variable: v.variable,
      basicPercent: v.basic,
      pf: pf as IndiaPayInput['pf'],
      gratuityInCtc: gratuity === 'yes',
      professionalTax: v.professionalTax,
      regime: regime === 'old' ? 'old' : 'new',
      age: age as IndiaPayInput['age'],
      deductions: v.deductions,
    });
    if (pay.monthly < 0) throw new RangeError('The deductions are more than the pay.');
    return {
      label: 'In-hand pay in a normal month',
      value: money(pay.monthly, 0),
      rows: [
        ...(v.variable > 0
          ? [
              {
                label: 'Variable pay after tax, for the year',
                value: money(pay.variableAfterTax, 0),
              },
            ]
          : []),
        { label: 'In-hand for the year', value: money(pay.takeHome, 0) },
        { label: 'Yearly CTC', value: money(v.ctc, 0) },
        { label: 'Employer PF inside CTC', value: money(-pay.employerPf, 0) },
        { label: 'Gratuity inside CTC', value: money(-pay.gratuity, 0) },
        { label: 'Gross salary', value: money(pay.gross, 0) },
        { label: 'Your PF', value: money(-pay.employeePf, 0) },
        { label: 'Professional tax', value: money(-v.professionalTax, 0) },
        { label: 'Income tax', value: money(-pay.tax, 0) },
        {
          label: 'Share of CTC you get in hand',
          value: percent(v.ctc === 0 ? 0 : (pay.takeHome / v.ctc) * 100, 1),
        },
      ],
      note: 'PF is your own money, saved for later. Gratuity is usually paid only after a minimum length of service.',
    };
  },
});

const UnitedStates = createCalculator({
  fields: {
    pay: yearly('Yearly pay', '75000'),
    preTax: optionalYearly('Traditional 401(k) contributions'),
    state: percentOfPay(
      'State and local income tax',
      'Your own estimate, as a share of total pay. Leave blank if you pay none.',
    ),
    other: optionalYearly('Other deductions after tax', 'Such as insurance or a Roth 401(k).'),
  },
  choices: { status: choices.status },
  show: () => ['status', 'pay', 'preTax', 'state', 'other'],
  calculate: (v, { status }, format) => {
    const filing = status as UsStatus;
    return {
      ...payOutput(
        v.pay,
        [
          {
            label: 'Federal income tax',
            amount: usTax(Math.max(0, v.pay - v.preTax), filing, 0).tax,
          },
          ...usPayrollTax(v.pay, filing),
          { label: 'State and local tax (your estimate)', amount: (v.pay * v.state) / 100 },
          { label: '401(k) contributions', amount: v.preTax },
          { label: 'Other deductions', amount: v.other },
        ],
        format,
        true,
      ),
      note: 'Uses the standard deduction and this pay only. If you file jointly, your spouse’s pay changes the tax.',
    };
  },
});

const UnitedKingdom = createCalculator({
  fields: {
    pay: yearly('Yearly pay', '40000'),
    pension: percentOfPay(
      'Pension by salary sacrifice',
      'Taken from pay before tax and National Insurance.',
    ),
    other: optionalYearly('Other deductions after tax'),
  },
  choices: {
    region: choices.ukRegion,
    loan: {
      label: 'Student loan',
      initial: 'none',
      select: true,
      options: [
        { value: 'none', label: 'None' },
        { value: 'plan1', label: 'Plan 1' },
        { value: 'plan2', label: 'Plan 2' },
        { value: 'plan4', label: 'Plan 4' },
        { value: 'plan5', label: 'Plan 5' },
        { value: 'postgraduate', label: 'Postgraduate loan' },
      ],
    },
  },
  show: () => ['region', 'pay', 'pension', 'loan', 'other'],
  calculate: (v, { region, loan }, format) => {
    const pension = (v.pay * v.pension) / 100;
    const taxedPay = v.pay - pension;
    return {
      ...payOutput(
        v.pay,
        [
          {
            label: 'Income Tax',
            amount: ukTax(taxedPay, region === 'scotland' ? 'scotland' : 'rest').tax,
          },
          { label: 'National Insurance', amount: ukNationalInsurance(taxedPay) },
          { label: 'Student loan', amount: ukStudentLoan(taxedPay, loan as UkLoan) },
          { label: 'Pension', amount: pension },
          { label: 'Other deductions', amount: v.other },
        ],
        format,
      ),
      note: 'For an employee in National Insurance category A with the standard tax code and one job.',
    };
  },
});

const Canada = createCalculator({
  fields: {
    pay: yearly('Yearly pay', '75000'),
    rrsp: optionalYearly('RRSP contributions from pay'),
    province: percentOfPay(
      'Provincial or territorial income tax',
      'Your own estimate, as a share of total pay. Every province and territory charges it.',
    ),
    other: optionalYearly('Other deductions after tax'),
  },
  show: () => ['pay', 'rrsp', 'province', 'other'],
  calculate: (v, _choice, format) => {
    const paid = canadaContributions(v.pay);
    return {
      ...payOutput(
        v.pay,
        [
          { label: 'Federal income tax', amount: canadaTax(v.pay, v.rrsp).tax },
          { label: 'Provincial tax (your estimate)', amount: (v.pay * v.province) / 100 },
          { label: 'Canada Pension Plan (CPP)', amount: paid.cpp + paid.cpp2 },
          { label: 'Employment Insurance (EI)', amount: paid.ei },
          { label: 'RRSP contributions', amount: v.rrsp },
          { label: 'Other deductions', amount: v.other },
        ],
        format,
        true,
      ),
      note:
        v.province === 0
          ? 'Provincial tax is blank, so this is higher than your real take-home pay. Not for Quebec.'
          : 'Provincial tax is your estimate. Not for Quebec, which has its own rates.',
    };
  },
});

const Australia = createCalculator({
  fields: {
    pay: yearly('Yearly pay', '90000', 'Not counting employer super.'),
    sacrifice: optionalYearly('Salary sacrifice into super'),
    other: optionalYearly('Other deductions after tax', 'Such as study loan repayments.'),
  },
  show: () => ['pay', 'sacrifice', 'other'],
  calculate: (v, _choice, format) => {
    const result = australiaTax(Math.max(0, v.pay - v.sacrifice));
    const levy = result.lines.find((line) => line.label === 'Medicare levy')?.amount ?? 0;
    return {
      ...payOutput(
        v.pay,
        [
          { label: 'Income tax', amount: result.tax - levy },
          { label: 'Medicare levy', amount: levy },
          { label: 'Salary sacrifice into super', amount: v.sacrifice },
          { label: 'Other deductions', amount: v.other },
        ],
        format,
        true,
      ),
      note: 'For Australian residents with one job. Study loan repayments and the Medicare levy surcharge are not worked out here.',
    };
  },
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
        Take-home pay = pay before deductions − income tax − social contributions − anything else
        you enter. Everything is worked out for a full year, then divided by 12. Income tax follows
        the same steps as our Income Tax Calculator.
      </p>
      <ul>
        <li>
          <strong>India:</strong> gross salary = CTC − employer PF − gratuity. Gratuity is basic
          monthly pay × 15 ÷ 26 for each year. In-hand = gross − your PF − professional tax − income
          tax.
        </li>
        <li>
          <strong>United States:</strong> Social Security is 6.2% up to the yearly limit. Medicare
          is 1.45%, plus 0.9% above a limit.
        </li>
        <li>
          <strong>United Kingdom:</strong> National Insurance is 8% between its two limits and 2%
          above.
        </li>
        <li>
          <strong>Canada:</strong> CPP, the second CPP and EI up to their yearly limits.
        </li>
        <li>
          <strong>Australia:</strong> income tax and the Medicare levy.
        </li>
      </ul>
    </>
  ),
  assumptions: [
    'You have one job at the same pay for the whole tax year.',
    'Employers build pay differently, and payroll uses its own tables and rounding. Your payslip can differ, above all in the first and last months.',
    'India: the wage ceiling of ₹25,000 a month started on 17 September 2026. Your employer may use full basic pay instead. Meal cards, reimbursements and other perks are not included.',
    'US states, Canadian provinces, benefits, bonuses taxed differently and tax credits are not worked out for you.',
  ],
  example: (
    <p>
      India: a CTC of ₹12,00,000 with 50% basic pay. Employer PF is ₹72,000 and gratuity ₹28,846, so
      gross salary is ₹10,99,154. Your PF is another ₹72,000. In the new regime there is no income
      tax, so in-hand pay is about ₹85,596 a month before professional tax.
    </p>
  ),
  sources: [...Object.values(incomeTaxSources).flat(), ...payrollSources],
  sourcesReviewed: incomeTaxReviewed,
} satisfies ToolContent;
