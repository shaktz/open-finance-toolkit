import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { indiaReviewed, indiaSources, sukanya } from '../../data/indiaSchemes';
import { yearlyCreditedBalances, type DepositTiming } from '../../lib/finance/india';
import { indiaTool } from './indiaTool';
import { timing, YearlyBalances } from './yearlyDeposits';

const Calculator = createCalculator({
  fields: {
    age: {
      label: 'Your daughter’s age now',
      hint: 'The account must be opened before she turns 10.',
      initial: '3',
      unit: 'years',
      min: 0,
      max: 9,
      whole: true,
    },
    deposit: {
      label: 'Deposit each financial year',
      hint: '₹250 to ₹1,50,000.',
      initial: '150000',
      unit: 'money',
      min: sukanya.minYearly,
      max: sukanya.maxYearly,
    },
    rate: {
      label: 'Interest rate per year',
      hint: '8.2% from October to December 2026. The government sets it every quarter.',
      initial: String(sukanya.ratePercent),
      unit: '%',
      min: 0,
      max: 20,
    },
  },
  choices: { timing },
  show: () => ['age', 'deposit', 'timing', 'rate'],
  calculate: (v, choice, format) => {
    const balances = yearlyCreditedBalances({
      yearlyDeposit: v.deposit,
      timing: choice.timing as DepositTiming,
      ratePercent: v.rate,
      depositYears: sukanya.depositYears,
      totalYears: sukanya.totalYears,
    });
    const paid = v.deposit * sukanya.depositYears;
    const value = balances.at(-1) ?? 0;
    return {
      label: `Value when she is ${v.age + sukanya.totalYears}`,
      value: format.money(value, 0),
      rows: [
        { label: 'You pay in over 15 years', value: format.money(paid, 0) },
        { label: 'Interest', value: format.money(value - paid, 0) },
        {
          label: 'Balance when deposits stop',
          value: format.money(balances[sukanya.depositYears - 1] ?? 0, 0),
        },
      ],
      note: 'You deposit for 15 years. The account then earns interest until 21 years after opening.',
      below: (
        <YearlyBalances
          balances={balances}
          paidIn={(year) => v.deposit * Math.min(year, sukanya.depositYears)}
          format={format}
        />
      ),
    };
  },
});

export default {
  Calculator: indiaTool(Calculator, 'One account for each girl, opened by a parent or guardian.'),
  method: (
    <p>
      Interest for a month = the lowest balance between the 5th and the end of the month × yearly
      rate ÷ 12. The months are added up and credited once a year, rounded to a rupee. Deposits stop
      after 15 years, and the account matures after 21.
    </p>
  ),
  assumptions: [
    'The rate stays the same for all years. The government can change it every quarter.',
    'The account is opened by 5 April and no money is taken out early.',
    'Part of the money can be taken out for her education after she turns 18 or passes class 10, and the account can be closed early for her marriage. Both lower the final amount.',
    'Deposits are in multiples of ₹50. A year with less than ₹250 leads to a small penalty.',
    'The tax deduction for deposits is only in the old tax regime.',
  ],
  example: (
    <p>
      ₹1,50,000 by 5 April every year for 15 years at 8.2% grows to ₹71,82,127 after 21 years. You
      pay in ₹22,50,000.
    </p>
  ),
  sources: indiaSources.sukanya,
  sourcesReviewed: indiaReviewed,
} satisfies ToolContent;
