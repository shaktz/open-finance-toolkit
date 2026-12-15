import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { emergencyFund } from '../../lib/finance/planning';

const Calculator = createCalculator({
  fields: {
    expenses: {
      label: 'Essential spending per month',
      hint: 'Rent, food, bills, insurance and loan payments.',
      initial: '2000',
      unit: 'money',
      min: 0,
      max: 1e10,
    },
    cover: { label: 'Months to cover', initial: '6', unit: 'months', min: 0, max: 120 },
    saved: {
      label: 'Emergency savings now',
      initial: '3000',
      unit: 'money',
      min: 0,
      max: 1e12,
      optional: true,
    },
    deadline: {
      label: 'Reach the target in',
      initial: '12',
      unit: 'months',
      min: 1,
      max: 600,
      whole: true,
    },
  },
  show: () => ['expenses', 'cover', 'saved', 'deadline'],
  calculate: (v, _choice, { money, number }) => {
    const result = emergencyFund({
      monthlyExpenses: v.expenses,
      monthsOfCover: v.cover,
      saved: v.saved,
      deadlineMonths: v.deadline,
    });
    return {
      label: 'Target emergency fund',
      value: money(result.target),
      rows: [
        { label: 'Still to save', value: money(result.gap) },
        { label: 'Save each month', value: money(result.monthlySaving) },
        ...(result.monthsCovered === null
          ? []
          : [{ label: 'Covered today', value: `${number(result.monthsCovered, 1)} months` }]),
      ],
      note: result.gap === 0 ? 'You already have enough for this target.' : undefined,
    };
  },
});

export default {
  Calculator,
  method: (
    <ul>
      <li>Target: essential monthly spending × months to cover</li>
      <li>Still to save: target − savings now, never below zero</li>
      <li>Save each month: amount still to save ÷ months until your deadline</li>
    </ul>
  ),
  assumptions: [
    'Interest on your savings is not included, so you may get there slightly sooner.',
    'Your spending stays the same. Check the target again when it changes.',
    'The right number of months depends on your job, family and insurance. This tool does not choose it for you.',
  ],
  example: (
    <p>
      Spending 2,000 a month with 6 months of cover gives a target of 12,000. With 3,000 saved,
      9,000 is left, which is 750 a month for a year.
    </p>
  ),
} satisfies ToolContent;
