import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { positionSize } from '../../lib/finance/trading';

const Calculator = createCalculator({
  fields: {
    equity: { label: 'Account value', initial: '100000', unit: 'money', min: 0.01, max: 1e12 },
    riskPercent: { label: 'Risk on this trade', initial: '1', unit: '%', min: 0, max: 100 },
    riskAmount: { label: 'Risk on this trade', initial: '1000', unit: 'money', min: 0, max: 1e12 },
    entry: { label: 'Entry price', initial: '500', unit: 'money', min: 0.000001, max: 1e10 },
    stop: { label: 'Stop-loss price', initial: '490', unit: 'money', min: 0, max: 1e10 },
    lot: {
      label: 'Lot size',
      hint: 'Use 1 for shares. Use the contract’s lot size for futures and options.',
      initial: '1',
      min: 0.000001,
      max: 1e9,
    },
  },
  choices: {
    riskType: {
      label: 'Set the risk as',
      initial: 'percent',
      options: [
        { value: 'percent', label: '% of account' },
        { value: 'amount', label: 'Amount' },
      ],
    },
  },
  show: ({ riskType }) => [
    'equity',
    'riskType',
    riskType === 'percent' ? 'riskPercent' : 'riskAmount',
    'entry',
    'stop',
    'lot',
  ],
  calculate: (v, { riskType }, { money, number, percent }) => {
    const riskAmount = riskType === 'percent' ? (v.equity * v.riskPercent) / 100 : v.riskAmount;
    if (riskAmount > v.equity) {
      throw new RangeError('The risk cannot be more than the account value.');
    }
    const result = positionSize({
      equity: v.equity,
      riskAmount,
      entry: v.entry,
      stop: v.stop,
      lotSize: v.lot,
    });
    return {
      label: 'Largest quantity',
      value: number(result.quantity),
      rows: [
        ...(v.lot === 1 ? [] : [{ label: 'Lots', value: number(result.lots) }]),
        { label: 'Direction', value: result.direction === 'long' ? 'Long (buy)' : 'Short (sell)' },
        { label: 'Risk per unit', value: money(result.riskPerUnit) },
        { label: 'Total risk', value: money(result.actualRisk) },
        { label: 'Trade value', value: money(result.exposure) },
        {
          label: 'Trade value compared with account',
          value: percent((result.exposure / v.equity) * 100, 1),
        },
      ],
      note:
        result.quantity === 0
          ? 'Even one lot would risk more than your limit.'
          : result.exposure > v.equity
            ? 'This trade is bigger than your account, so it would need borrowed money or margin.'
            : undefined,
    };
  },
});

export default {
  Calculator,
  method: (
    <ul>
      <li>Risk per unit: the difference between the entry and stop-loss prices</li>
      <li>Quantity: risk amount ÷ risk per unit, rounded down to whole lots</li>
      <li>Trade value: quantity × entry price</li>
    </ul>
  ),
  assumptions: [
    'A stop loss below the entry is treated as a long trade, and above it as a short trade.',
    'The trade is assumed to close exactly at the stop loss. In fast markets the loss can be bigger.',
    'Brokerage, taxes and margin rules are not included.',
  ],
  example: (
    <p>
      Risking 1% of 100,000 is 1,000. With an entry of 500 and a stop loss of 490, each unit risks
      10, so the limit is 100 units worth 50,000.
    </p>
  ),
} satisfies ToolContent;
