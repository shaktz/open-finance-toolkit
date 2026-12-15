import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { lifeCover } from '../../lib/finance/withdrawals';

const money = { unit: 'money', min: 0, max: 1e12, optional: true } as const;

const Calculator = createCalculator({
  fields: {
    monthly: {
      label: 'Monthly amount your family would need',
      hint: 'Their living costs, less any income they would still have. Leave out loan payments.',
      initial: '3000',
      unit: 'money',
      min: 0,
      max: 1e10,
    },
    years: {
      label: 'For how many years',
      hint: 'For example, until your youngest child can earn.',
      initial: '20',
      unit: 'years',
      min: 1,
      max: 60,
      whole: true,
    },
    debts: { label: 'Loans to clear', initial: '150000', ...money },
    goals: {
      label: 'One-time costs, such as education',
      hint: 'In today’s prices.',
      initial: '50000',
      ...money,
    },
    savings: { label: 'Savings they could use', initial: '60000', ...money },
    cover: { label: 'Life cover you already have', initial: '100000', ...money },
    inflation: { label: 'Inflation per year', initial: '4', unit: '%', min: 0, max: 50 },
    returns: {
      label: 'Return on the payout per year',
      hint: 'After tax. Use a careful figure, because the family would depend on it.',
      initial: '6',
      unit: '%',
      min: 0,
      max: 50,
    },
  },
  show: () => ['monthly', 'years', 'debts', 'goals', 'savings', 'cover', 'inflation', 'returns'],
  calculate: (v, _choice, format) => {
    const result = lifeCover({
      monthlyNeed: v.monthly,
      years: v.years,
      inflationPercent: v.inflation,
      returnPercent: v.returns,
      debts: v.debts,
      goals: v.goals,
      savings: v.savings,
      existingCover: v.cover,
    });
    return {
      label: 'Extra life cover to consider',
      value: format.money(Math.max(0, result.gap), 0),
      rows: [
        { label: `Living costs for ${v.years} years`, value: format.money(result.living, 0) },
        { label: 'Loans and one-time costs', value: format.money(v.debts + v.goals, 0) },
        { label: 'Total need', value: format.money(result.need, 0) },
        { label: 'Savings and cover they have', value: format.money(result.have, 0) },
      ],
      note:
        result.gap <= 0
          ? 'With these numbers, what they have already covers the need.'
          : 'This estimates an amount only. It does not recommend a policy or an insurer.',
    };
  },
});

export default {
  Calculator,
  method: (
    <p>
      Living costs are paid at the start of each month and rise with inflation, while the money left
      earns the return you chose. The amount shown is what is needed today to pay all of them. Extra
      cover = living costs + loans + one-time costs − savings − existing cover.
    </p>
  ),
  assumptions: [
    'Inflation and returns stay the same every year. Real figures move, so try a lower return too.',
    'State benefits, employer benefits and tax on the payout are not included.',
    'Only count cover that would really be paid. Cover from an employer usually ends with the job.',
    'Review the amount after a birth, a new loan, a marriage or a pay change.',
  ],
  example: (
    <p>
      3,000 a month for 20 years, with 4% inflation and a 6% return, needs 599,204 today. Adding
      200,000 for loans and education and taking away 160,000 leaves 639,204.
    </p>
  ),
} satisfies ToolContent;
