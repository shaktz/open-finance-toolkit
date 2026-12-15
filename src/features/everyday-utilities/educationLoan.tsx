import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { educationLoan, type EducationLoanInput } from '../../lib/finance/debt';

const Calculator = createCalculator({
  fields: {
    principal: { label: 'Loan amount', initial: '50000', unit: 'money', min: 1, max: 1e10 },
    rate: { label: 'Interest rate per year', initial: '8', unit: '%', min: 0, max: 100 },
    pause: {
      label: 'Months before repayment starts',
      hint: 'Your course plus any grace period.',
      initial: '30',
      unit: 'months',
      min: 0,
      max: 180,
      whole: true,
    },
    years: { label: 'Repayment time', initial: '10', unit: 'years', min: 1, max: 50, whole: true },
  },
  choices: {
    interest: {
      label: 'Interest before repayment starts is',
      hint: 'Your loan agreement says which one applies.',
      initial: 'simple',
      select: true,
      options: [
        { value: 'simple', label: 'Simple interest, added to the loan at the end' },
        { value: 'compound', label: 'Added to the loan every month' },
        { value: 'paid', label: 'Paid by you every month' },
      ],
    },
  },
  show: () => ['principal', 'rate', 'pause', 'interest', 'years'],
  calculate: (v, { interest }, { money }) => {
    const result = educationLoan({
      principal: v.principal,
      ratePercent: v.rate,
      pauseMonths: v.pause,
      repaymentMonths: v.years * 12,
      pauseInterest: interest as EducationLoanInput['pauseInterest'],
    });
    return {
      label: 'Monthly payment (EMI) after the pause',
      value: money(result.payment),
      rows: [
        { label: 'Interest before repayment', value: money(result.pauseInterest) },
        ...(interest === 'paid' && v.pause > 0
          ? [
              {
                label: 'You pay each month while studying',
                value: money(result.monthlyDuringPause),
              },
            ]
          : []),
        { label: 'Loan when repayment starts', value: money(result.startingBalance) },
        { label: 'Total interest', value: money(result.totalInterest) },
        { label: 'Total you repay', value: money(result.totalPaid) },
      ],
    };
  },
});

export default {
  Calculator,
  method: (
    <ul>
      <li>Simple: loan × rate ÷ 12 × months is added once, when repayment starts</li>
      <li>
        Added every month: the loan grows to loan × (1 + rate ÷ 12)<sup>months</sup>
      </li>
      <li>Paid by you: the loan does not grow</li>
      <li>The monthly payment then follows the standard loan formula on that balance</li>
    </ul>
  ),
  assumptions: [
    'The whole loan is paid out on the first day. If yours is paid in parts, the interest before repayment will be lower.',
    'The rate is fixed. Government subsidies, tax relief, income-based repayment and fees are not included.',
    'Adding unpaid interest to the loan is called capitalisation. You then pay interest on that interest.',
  ],
  example: (
    <p>
      1,000,000 at 10%, with a 30-month pause and 10 years to repay. Simple interest takes the loan
      to 1,250,000 and the payment is 16,518.84. With monthly addition the payment is 16,950.92.
      Paying the interest while studying keeps it at 13,215.07.
    </p>
  ),
} satisfies ToolContent;
