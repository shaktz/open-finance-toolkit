import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { inflation } from '../../lib/finance/planning';

const Calculator = createCalculator({
  fields: {
    amount: { label: 'Amount today', initial: '1000', unit: 'money', min: 0, max: 1e12 },
    rate: {
      label: 'Inflation per year',
      hint: 'Your own assumption. Use a negative number if prices fall.',
      initial: '6',
      unit: '%',
      min: -20,
      max: 100,
    },
    years: { label: 'Years', initial: '10', unit: 'years', min: 0, max: 100 },
  },
  show: () => ['amount', 'rate', 'years'],
  calculate: ({ amount, rate, years }, _choice, { money, percent, number }) => {
    const result = inflation(amount, rate, years);
    return {
      label: `Cost of the same things in ${number(years)} years`,
      value: money(result.futureCost),
      rows: [
        {
          label: `What ${money(amount, 0)} kept as cash could buy then, in today’s money`,
          value: money(result.purchasingPower),
        },
        { label: 'Buying power lost', value: percent(result.powerLostPercent) },
      ],
    };
  },
});

export default {
  Calculator,
  method: (
    <ul>
      <li>
        Future cost: amount × (1 + inflation)<sup>years</sup>
      </li>
      <li>
        Buying power: amount ÷ (1 + inflation)<sup>years</sup>
      </li>
    </ul>
  ),
  assumptions: [
    'Inflation is the same every year. Real inflation changes.',
    'Nominal value is the number printed on the money. Real value is what it can buy.',
    'Your own costs, such as school fees or health care, can rise faster than average prices.',
  ],
  example: (
    <p>
      At 6% for 10 years, something that costs 1,000 today would cost 1,790.85. Cash of 1,000 kept
      for that time would buy only what 558.39 buys today.
    </p>
  ),
} satisfies ToolContent;
