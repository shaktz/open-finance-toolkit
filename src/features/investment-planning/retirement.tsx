import { createCalculator } from '../../components/calculator/createCalculator';
import { GrowthResults } from '../../components/calculator/GrowthResults';
import type { ToolContent } from '../../components/calculator/types';
import { retirementPlan } from '../../lib/finance/planning';

const Calculator = createCalculator({
  fields: {
    age: { label: 'Your age now', initial: '30', unit: 'years', min: 0, max: 100, whole: true },
    retireAge: {
      label: 'Age when you retire',
      initial: '60',
      unit: 'years',
      min: 1,
      max: 110,
      whole: true,
    },
    duration: {
      label: 'Years your money must last after that',
      initial: '25',
      unit: 'years',
      min: 1,
      max: 60,
      whole: true,
    },
    corpus: {
      label: 'Retirement savings now',
      initial: '50000',
      unit: 'money',
      min: 0,
      max: 1e12,
      optional: true,
    },
    monthly: {
      label: 'You invest each month',
      initial: '1000',
      unit: 'money',
      min: 0,
      max: 1e10,
      optional: true,
    },
    expenses: {
      label: 'Monthly spending in retirement',
      hint: 'In today’s money. Leave out what a pension will cover.',
      initial: '3000',
      unit: 'money',
      min: 0,
      max: 1e10,
    },
    inflation: { label: 'Inflation per year', initial: '4', unit: '%', min: 0, max: 30 },
    before: {
      label: 'Return per year before retirement',
      initial: '8',
      unit: '%',
      min: 0,
      max: 30,
    },
    after: { label: 'Return per year after retirement', initial: '6', unit: '%', min: 0, max: 30 },
  },
  show: () => [
    'age',
    'retireAge',
    'duration',
    'corpus',
    'monthly',
    'expenses',
    'inflation',
    'before',
    'after',
  ],
  calculate: (v, _choice, { money }) => {
    if (v.retireAge <= v.age) {
      throw new RangeError('The retirement age must be higher than your age now.');
    }
    if (v.retireAge - v.age > 60) throw new RangeError('Plan for 60 years or less.');
    const plan = retirementPlan({
      currentAge: v.age,
      retirementAge: v.retireAge,
      yearsInRetirement: v.duration,
      corpus: v.corpus,
      monthlyInvestment: v.monthly,
      monthlyExpenses: v.expenses,
      inflationPercent: v.inflation,
      returnBeforePercent: v.before,
      returnAfterPercent: v.after,
    });
    const short = plan.gap > 0;
    return {
      label: short ? 'Estimated shortfall at retirement' : 'Estimated surplus at retirement',
      value: money(Math.abs(plan.gap), 0),
      rows: [
        { label: 'You would have', value: money(plan.projected, 0) },
        { label: 'You would need', value: money(plan.need, 0) },
        { label: 'First month’s spending by then', value: money(plan.firstMonthExpenses, 0) },
        ...(short
          ? [{ label: 'Extra to invest each month', value: money(plan.extraMonthly, 0) }]
          : []),
      ],
      note: 'A steady-return estimate, not a forecast. Small changes in the assumptions move it a lot.',
      below: (
        <GrowthResults
          result={{ points: plan.points, invested: 0, value: 0, gain: 0 }}
          gainName="Estimated gain"
        />
      ),
    };
  },
});

export default {
  Calculator,
  method: (
    <>
      <p>
        <strong>What you would have:</strong> your savings and monthly investments grow at the
        return before retirement. Each investment is made at the start of the month.
      </p>
      <p>
        <strong>What you would need:</strong> today’s spending is raised by inflation until
        retirement. The need is the amount that, on the first day of retirement, pays for every
        later month. Those months keep rising with inflation while the money left earns the return
        after retirement.
      </p>
    </>
  ),
  assumptions: [
    'All rates are true yearly rates and never change. The order of good and bad years matters in real life; the Monte Carlo tool shows that.',
    'The money runs down to zero at the end of the period.',
    'Tax, fees, pensions and large one-time costs are not included.',
    'Your monthly investment stays the same and does not rise with income.',
  ],
  example: (
    <p>
      Age 30, retiring at 60 for 25 years. Savings of 500,000, investing 10,000 a month, spending
      30,000 a month, 5% inflation, and returns of 10% before and 7% after. You would have
      29,517,628 and need 31,034,943. Investing 730 more each month would close the gap.
    </p>
  ),
} satisfies ToolContent;
