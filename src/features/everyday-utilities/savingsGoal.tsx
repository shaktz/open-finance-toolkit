import { createCalculator } from '../../components/calculator/createCalculator';
import { GrowthResults } from '../../components/calculator/GrowthResults';
import type { ToolContent } from '../../components/calculator/types';
import { savingsGoal, type SavingsGoalInput } from '../../lib/finance/planning';

const periods = { '52': 'week', '12': 'month', '4': 'quarter', '1': 'year' } as const;

const Calculator = createCalculator({
  fields: {
    goal: { label: 'Goal amount', initial: '50000', unit: 'money', min: 0, max: 1e12 },
    saved: {
      label: 'Saved so far',
      initial: '5000',
      unit: 'money',
      min: 0,
      max: 1e12,
      optional: true,
    },
    years: { label: 'Time to reach it', initial: '5', unit: 'years', min: 1, max: 60, whole: true },
    rate: {
      label: 'Assumed return per year',
      hint: 'Use 0 for cash that earns nothing.',
      initial: '5',
      unit: '%',
      min: 0,
      max: 50,
    },
  },
  choices: {
    frequency: {
      label: 'How often will you save?',
      initial: '12',
      options: [
        { value: '52', label: 'Weekly' },
        { value: '12', label: 'Monthly' },
        { value: '4', label: 'Quarterly' },
        { value: '1', label: 'Yearly' },
      ],
    },
  },
  show: () => ['goal', 'saved', 'years', 'rate', 'frequency'],
  calculate: (v, { frequency }, { money }) => {
    const result = savingsGoal({
      goal: v.goal,
      saved: v.saved,
      years: v.years,
      returnPercent: v.rate,
      periodsPerYear: Number(frequency) as SavingsGoalInput['periodsPerYear'],
    });
    return {
      label: `Save each ${periods[frequency as keyof typeof periods]}`,
      value: money(result.contribution),
      rows: [
        { label: 'Total you add', value: money(result.totalContributed) },
        { label: 'Today’s savings grow to', value: money(result.savedGrowsTo) },
      ],
      note:
        result.contribution === 0
          ? 'At this return, what you have already saved is enough.'
          : undefined,
      below: (
        <GrowthResults
          result={{ points: result.points, invested: 0, value: 0, gain: 0 }}
          gainName="Return"
        />
      ),
    };
  },
});

export default {
  Calculator,
  method: (
    <p>
      Your current savings grow first: saved × (1 + r)<sup>years</sup>. The rest of the goal is
      divided by the growth of equal savings: needed × i ÷ ((1 + i)<sup>n</sup> − 1). Here i is the
      return per saving period, (1 + r)<sup>1 ÷ periods per year</sup> − 1, and n the number of
      savings.
    </p>
  ),
  assumptions: [
    'Savings are added at the end of each week, month, quarter or year. A year has 52 weeks.',
    'The return is steady and is a true yearly rate. Real returns change and can be negative.',
    'Tax, fees and inflation are not included. A goal years away may cost more by then.',
  ],
  example: (
    <p>
      A goal of 500,000 in 5 years, with 50,000 saved and an 8% return, needs 5,847.36 a month. With
      no return it would be 450,000 ÷ 60 = 7,500 a month.
    </p>
  ),
} satisfies ToolContent;
