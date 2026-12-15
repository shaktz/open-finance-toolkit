import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { riskReward } from '../../lib/finance/trading';

const Calculator = createCalculator({
  fields: {
    entry: { label: 'Entry price', initial: '100', unit: 'money', min: 0.000001, max: 1e10 },
    stop: { label: 'Stop-loss price', initial: '95', unit: 'money', min: 0, max: 1e10 },
    target: { label: 'Target price', initial: '115', unit: 'money', min: 0, max: 1e10 },
    quantity: { label: 'Quantity', initial: '10', min: 0, max: 1e10, optional: true },
  },
  choices: {
    direction: {
      label: 'Direction',
      initial: 'long',
      options: [
        { value: 'long', label: 'Long (buy first)' },
        { value: 'short', label: 'Short (sell first)' },
      ],
    },
  },
  show: () => ['direction', 'entry', 'stop', 'target', 'quantity'],
  calculate: (v, { direction }, { money, number, percent }) => {
    const result = riskReward({
      direction: direction === 'short' ? 'short' : 'long',
      entry: v.entry,
      stop: v.stop,
      target: v.target,
      quantity: v.quantity,
    });
    return {
      label: 'Risk to reward',
      value: `1 : ${number(result.ratio, 2)}`,
      rows: [
        { label: 'Risk per unit', value: money(result.risk) },
        { label: 'Reward per unit', value: money(result.reward) },
        ...(v.quantity > 0
          ? [
              { label: 'Total risk', value: money(result.totalRisk) },
              { label: 'Total reward', value: money(result.totalReward) },
            ]
          : []),
        { label: 'Wins needed to break even', value: percent(result.breakEvenWinPercent, 1) },
      ],
    };
  },
});

export default {
  Calculator,
  method: (
    <ul>
      <li>Long: risk = entry − stop loss, reward = target − entry</li>
      <li>Short: risk = stop loss − entry, reward = entry − target</li>
      <li>Wins needed to break even: risk ÷ (risk + reward)</li>
    </ul>
  ),
  assumptions: [
    'A good ratio does not make a trade likely to win. It says nothing about the chance of reaching the target.',
    'Break-even assumes every trade has the same size and ratio, and ignores costs.',
    'Prices can jump past a stop loss, so the real loss can be bigger.',
  ],
  example: (
    <p>
      Buying at 100 with a stop loss at 95 and a target of 115 risks 5 to make 15, a ratio of 1 : 3.
      One win in four would break even before costs.
    </p>
  ),
} satisfies ToolContent;
