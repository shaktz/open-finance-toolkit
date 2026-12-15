import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { loanAffordability } from '../../lib/finance/borrowing';

const Calculator = createCalculator({
  fields: {
    income: {
      label: 'Monthly income after tax',
      hint: 'Add a partner’s income if you would borrow together.',
      initial: '5000',
      unit: 'money',
      min: 0,
      max: 1e10,
    },
    other: {
      label: 'Other loan and card payments per month',
      initial: '300',
      unit: 'money',
      min: 0,
      max: 1e10,
      optional: true,
    },
    share: {
      label: 'Share of income for all loan payments',
      hint: '40% is only an example. Lenders set their own limit, so ask yours.',
      initial: '40',
      unit: '%',
      min: 1,
      max: 100,
    },
    rate: { label: 'Interest rate per year', initial: '7', unit: '%', min: 0, max: 50 },
    years: { label: 'Loan length', initial: '20', unit: 'years', min: 1, max: 50, whole: true },
    deposit: {
      label: 'Down payment you have',
      initial: '30000',
      unit: 'money',
      min: 0,
      max: 1e12,
      optional: true,
    },
  },
  show: () => ['income', 'other', 'share', 'rate', 'years', 'deposit'],
  calculate: (v, _choice, { money }) => {
    const result = loanAffordability({
      monthlyIncome: v.income,
      otherPayments: v.other,
      sharePercent: v.share,
      ratePercent: v.rate,
      months: v.years * 12,
      deposit: v.deposit,
    });
    return {
      label: 'Loan you could repay',
      value: money(result.loan, 0),
      rows: [
        { label: 'Monthly payment', value: money(result.payment) },
        { label: 'Loan plus down payment', value: money(result.budget, 0) },
        { label: 'Total interest', value: money(result.totalInterest, 0) },
        { label: 'Loan if the rate were 2 points higher', value: money(result.loanIfRateRises, 0) },
      ],
      note:
        result.payment === 0
          ? 'Your other payments already use the whole share you chose.'
          : 'This is what the payment could repay, not an offer. Check that you could still save and handle a surprise cost.',
    };
  },
});

export default {
  Calculator,
  method: (
    <p>
      Payment you can make = income × share − other payments. Loan = payment × (1 − (1 + i)
      <sup>−n</sup>) ÷ i, where i is the yearly rate ÷ 12 and n the number of months. This is the
      usual loan payment formula turned around.
    </p>
  ),
  assumptions: [
    'The rate stays the same and interest is added monthly.',
    'Lenders also look at your credit history, job, age, the property and their own rules. Some use income before tax.',
    'Buying costs, insurance, property tax and repairs are not included. Leave room for them.',
  ],
  example: (
    <p>
      With 5,000 a month, 300 of other payments and a 40% share, you could pay 1,700 a month. At 7%
      for 20 years that repays a loan of 219,270. At 9% it would be 188,946.
    </p>
  ),
} satisfies ToolContent;
