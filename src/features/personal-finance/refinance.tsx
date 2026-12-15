import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { refinance } from '../../lib/finance/borrowing';
import { formatMonths } from '../../lib/format/format';

const rate = { unit: '%', min: 0, max: 100 } as const;
const years = { unit: 'years', min: 1, max: 50, whole: true } as const;

const Calculator = createCalculator({
  fields: {
    balance: { label: 'Amount still owed', initial: '200000', unit: 'money', min: 1, max: 1e12 },
    currentRate: { label: 'Current interest rate per year', initial: '8', ...rate },
    currentYears: { label: 'Years left on your loan', initial: '15', ...years },
    newRate: { label: 'New interest rate per year', initial: '7', ...rate },
    newYears: { label: 'Length of the new loan', initial: '15', ...years },
    fees: {
      label: 'Total cost of switching',
      hint: 'New loan fees plus any charge for closing the old loan early.',
      initial: '3000',
      unit: 'money',
      min: 0,
      max: 1e11,
      optional: true,
    },
  },
  show: () => ['balance', 'currentRate', 'currentYears', 'newRate', 'newYears', 'fees'],
  calculate: (v, _choice, { money }) => {
    const result = refinance({
      balance: v.balance,
      currentRatePercent: v.currentRate,
      currentMonths: v.currentYears * 12,
      newRatePercent: v.newRate,
      newMonths: v.newYears * 12,
      fees: v.fees,
    });
    const saves = result.totalSaving >= 0;
    return {
      label: saves ? 'Switching saves you in total' : 'Switching costs you more in total by',
      value: money(Math.abs(result.totalSaving), 0),
      rows: [
        { label: 'Payment now', value: money(result.current.payment) },
        { label: 'New payment', value: money(result.next.payment) },
        {
          label: result.monthlySaving >= 0 ? 'Lower each month by' : 'Higher each month by',
          value: money(Math.abs(result.monthlySaving)),
        },
        { label: 'Left to pay if you stay', value: money(result.current.total, 0) },
        { label: 'Left to pay if you switch', value: money(result.next.total, 0) },
        ...(result.breakEvenMonths
          ? [
              {
                label: 'Lower payments cover the fees after',
                value: formatMonths(result.breakEvenMonths),
              },
            ]
          : []),
      ],
      note:
        !saves && result.monthlySaving > 0
          ? 'The payment falls only because you would pay for longer. You would pay more overall.'
          : 'If you may sell or clear the loan early, check that you stay long enough to cover the fees.',
    };
  },
});

export default {
  Calculator,
  method: (
    <p>
      Both loans use the same formula: payment = amount × i ÷ (1 − (1 + i)<sup>−n</sup>), where i is
      the yearly rate ÷ 12. Total saving = payments left now − payments on the new loan − fees. The
      fees are covered after fees ÷ monthly saving, rounded up.
    </p>
  ),
  assumptions: [
    'You pay the fees in cash and do not add them to the new loan.',
    'Both rates stay the same. For an introductory offer, use the rate that applies after it ends, or check both.',
    'Tax relief on interest is not included. It can change the answer in some countries.',
    'Ask your current lender for a better rate first. It can be cheaper than moving.',
  ],
  example: (
    <p>
      200,000 with 15 years left at 8% costs 1,911.30 a month. At 7% it is 1,797.66. After 3,000 of
      fees, switching saves 17,457 in total, and the fees are covered after 27 months.
    </p>
  ),
} satisfies ToolContent;
