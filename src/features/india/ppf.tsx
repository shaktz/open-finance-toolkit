import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { indiaReviewed, indiaSources, ppf } from '../../data/indiaSchemes';
import { yearlyCreditedBalances, type DepositTiming } from '../../lib/finance/india';
import { indiaTool } from './indiaTool';
import { timing, YearlyBalances } from './yearlyDeposits';

const FIRST_TERM = 16;

const Calculator = createCalculator({
  fields: {
    deposit: {
      label: 'Deposit each financial year',
      hint: '₹500 to ₹1,50,000 in all your PPF accounts together.',
      initial: '150000',
      unit: 'money',
      min: ppf.minYearly,
      max: ppf.maxYearly,
    },
    years: {
      label: 'Number of years you deposit',
      hint: 'The first term allows 16: the year you open the account and 15 more.',
      initial: '15',
      unit: 'years',
      min: 1,
      max: 50,
      whole: true,
    },
    rate: {
      label: 'Interest rate per year',
      hint: '7.1% from October to December 2026. The government sets it every quarter.',
      initial: String(ppf.ratePercent),
      unit: '%',
      min: 0,
      max: 20,
    },
  },
  choices: { timing },
  show: () => ['deposit', 'timing', 'years', 'rate'],
  calculate: (v, choice, format) => {
    const balances = yearlyCreditedBalances({
      yearlyDeposit: v.deposit,
      timing: choice.timing as DepositTiming,
      ratePercent: v.rate,
      depositYears: v.years,
      totalYears: Math.max(v.years, FIRST_TERM),
    });
    const paid = v.deposit * v.years;
    const value = balances[v.years - 1] ?? 0;
    return {
      label: `Value after ${v.years} years`,
      value: format.money(value, 0),
      rows: [
        { label: 'You pay in', value: format.money(paid, 0) },
        { label: 'Interest', value: format.money(value - paid, 0) },
        ...(v.years < FIRST_TERM
          ? [
              {
                label: 'At the end of year 16, with no more deposits',
                value: format.money(balances[FIRST_TERM - 1] ?? 0, 0),
              },
            ]
          : []),
      ],
      note:
        v.years > FIRST_TERM
          ? 'To deposit after the first term, you must extend the account in blocks of 5 years.'
          : 'You can close the account 15 years after the end of the financial year in which you opened it.',
      below: (
        <YearlyBalances
          balances={balances}
          paidIn={(year) => v.deposit * Math.min(year, v.years)}
          format={format}
        />
      ),
    };
  },
});

export default {
  Calculator: indiaTool(Calculator, 'Years run from 1 April to 31 March.'),
  method: (
    <p>
      Interest for a month = the lowest balance between the 5th and the end of the month × yearly
      rate ÷ 12. The months are added up and credited once a year, on 31 March, rounded to a rupee.
    </p>
  ),
  assumptions: [
    'The rate stays the same for all years. It has changed many times, so try a lower one too.',
    'The account is opened by 5 April. If you open it later in the year, the first year earns less.',
    'Deposits are in multiples of ₹50. A year with less than ₹500 makes the account inactive until you pay a penalty.',
    'Part withdrawals and loans before maturity are not included.',
    'The tax deduction for deposits is only in the old tax regime.',
  ],
  example: (
    <p>
      ₹1,50,000 by 5 April every year for 15 years at 7.1% grows to ₹40,68,208. Depositing late in
      March instead gives ₹37,98,514, which is ₹2,69,694 less.
    </p>
  ),
  sources: indiaSources.ppf,
  sourcesReviewed: indiaReviewed,
} satisfies ToolContent;
