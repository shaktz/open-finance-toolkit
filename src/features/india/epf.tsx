import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { epf, indiaReviewed, indiaSources } from '../../data/indiaSchemes';
import { epfBalances, epfMonth } from '../../lib/finance/india';
import { indiaTool } from './indiaTool';
import { YearlyBalances } from './yearlyDeposits';

const Calculator = createCalculator({
  fields: {
    wages: {
      label: 'Monthly basic pay plus dearness allowance',
      hint: 'If this is less than half of your total pay, your PF wages may be higher.',
      initial: '40000',
      unit: 'money',
      min: 1,
      max: 1e8,
    },
    balance: {
      label: 'PF balance now',
      initial: '200000',
      unit: 'money',
      min: 0,
      max: 1e11,
      optional: true,
    },
    years: {
      label: 'Years until you retire',
      hint: 'PF members usually retire at 58.',
      initial: '25',
      unit: 'years',
      min: 1,
      max: 45,
      whole: true,
    },
    rise: { label: 'Yearly pay rise', initial: '5', unit: '%', min: 0, max: 50, optional: true },
    extra: {
      label: 'Extra you add (VPF)',
      hint: 'A share of basic pay, on top of the usual 12%.',
      initial: '',
      unit: '%',
      min: 0,
      max: 88,
      optional: true,
    },
    rate: {
      label: 'Interest rate per year',
      hint: '8.25% was paid for 2025-26. The 2026-27 rate is not declared yet.',
      initial: String(epf.ratePercent),
      unit: '%',
      min: 0,
      max: 20,
    },
  },
  choices: {
    base: {
      label: 'PF is taken on',
      select: true,
      initial: 'full',
      options: [
        { value: 'full', label: 'All of my basic pay' },
        { value: 'ceiling', label: 'Only the first ₹25,000' },
      ],
    },
    pension: {
      label: 'Does your employer pay into the pension scheme (EPS) for you?',
      hint: 'Your PF passbook shows a pension column if so.',
      initial: 'yes',
      options: [
        { value: 'yes', label: 'Yes' },
        { value: 'no', label: 'No' },
      ],
    },
  },
  show: () => ['wages', 'base', 'pension', 'balance', 'years', 'rise', 'extra', 'rate'],
  calculate: (v, choice, format) => {
    const common = {
      wages: v.wages,
      fullWages: choice.base === 'full',
      pensionMember: choice.pension === 'yes',
      extraPercent: v.extra,
    };
    const month = epfMonth(common);
    const result = epfBalances({
      ...common,
      yearlyRisePercent: v.rise,
      openingBalance: v.balance,
      ratePercent: v.rate,
      years: v.years,
    });
    const final = result.balances.at(-1) ?? 0;
    const paid = v.balance + result.own + result.employer;
    return {
      label: `PF balance after ${v.years} years`,
      value: format.money(final, 0),
      rows: [
        { label: 'You pay now, each month', value: format.money(month.employee, 0) },
        { label: 'Employer adds to PF, each month', value: format.money(month.employer, 0) },
        { label: 'Employer pays to pension, each month', value: format.money(month.pension, 0) },
        { label: 'You pay in total', value: format.money(result.own, 0) },
        { label: 'Employer adds in total', value: format.money(result.employer, 0) },
        { label: 'Interest', value: format.money(final - paid, 0) },
      ],
      note: 'The pension part is not in your PF balance. It pays a monthly pension later, under its own rules.',
      below: (
        <YearlyBalances
          balances={result.balances}
          paidIn={(year) => {
            const part = epfBalances({
              ...common,
              yearlyRisePercent: v.rise,
              openingBalance: v.balance,
              ratePercent: 0,
              years: year,
            });
            return part.balances.at(-1) ?? 0;
          }}
          format={format}
        />
      ),
    };
  },
});

export default {
  Calculator: indiaTool(
    Calculator,
    'Uses the ₹25,000 wage ceiling, in force since 17 September 2026.',
  ),
  method: (
    <>
      <p>
        You pay 12% of PF wages. Your employer also pays 12%. Of that, 8.33% of wages up to ₹25,000
        goes to the pension scheme and the rest to your PF. Each amount is rounded to a rupee.
      </p>
      <p>
        Each contribution earns interest from the next month at the yearly rate ÷ 12. The interest
        is credited once a year.
      </p>
    </>
  ),
  assumptions: [
    'The interest rate and the ₹25,000 ceiling stay the same. Both can change.',
    'Pay rises once a year, and you never withdraw or change how PF is taken.',
    'EPFO says the employer’s pension share is worked out on up to ₹25,000. Some payroll advisers read a notification of 15 October 2026 differently. If your payslip shows ₹1,250 for pension, a little more than shown goes to your PF.',
    'Interest on your own contributions above ₹2,50,000 a year is taxable. That tax is not included.',
    'Some small or struggling businesses pay 10% and not 12%. Those are not covered.',
  ],
  example: (
    <p>
      On ₹40,000 of basic pay you pay ₹4,800 a month. Your employer adds ₹2,717 to PF and ₹2,083 to
      pension. Starting with ₹2,00,000, a 5% yearly rise and 8.25% interest give ₹1,37,19,134 after
      25 years.
    </p>
  ),
  sources: indiaSources.epf,
  sourcesReviewed: indiaReviewed,
} satisfies ToolContent;
