import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { dividendIncome } from '../../lib/finance/income';

const Calculator = createCalculator({
  fields: {
    shares: { label: 'Shares you own', initial: '200', min: 0, max: 1e10 },
    perShare: {
      label: 'Dividend per share, each time',
      initial: '1.5',
      unit: 'money',
      min: 0,
      max: 1e8,
    },
    tax: {
      label: 'Tax on dividends',
      hint: 'Your own estimate. Leave blank to see income before tax.',
      initial: '',
      unit: '%',
      min: 0,
      max: 100,
      optional: true,
    },
    price: {
      label: 'Share price',
      hint: 'Only needed for the dividend yield.',
      initial: '120',
      unit: 'money',
      min: 0,
      max: 1e10,
      optional: true,
    },
  },
  choices: {
    frequency: {
      label: 'Dividends are paid',
      initial: '4',
      options: [
        { value: '1', label: 'Yearly' },
        { value: '2', label: 'Half-yearly' },
        { value: '4', label: 'Quarterly' },
        { value: '12', label: 'Monthly' },
      ],
    },
  },
  show: () => ['shares', 'perShare', 'frequency', 'tax', 'price'],
  calculate: (v, { frequency }, { money, percent }) => {
    const result = dividendIncome({
      shares: v.shares,
      perShare: v.perShare,
      paymentsPerYear: Number(frequency),
      taxPercent: v.tax,
      sharePrice: v.price,
    });
    return {
      label: v.tax > 0 ? 'Estimated yearly income after tax' : 'Yearly income before tax',
      value: money(result.net),
      rows: [
        { label: 'Each payment, before tax', value: money(result.perPayment) },
        { label: 'Yearly income before tax', value: money(result.gross) },
        ...(v.tax > 0 ? [{ label: 'Estimated tax', value: money(result.tax) }] : []),
        ...(result.yieldPercent === null
          ? []
          : [{ label: 'Dividend yield', value: percent(result.yieldPercent) }]),
      ],
    };
  },
});

export default {
  Calculator,
  method: (
    <ul>
      <li>Yearly income: shares × dividend per share × payments per year</li>
      <li>After tax: yearly income × (1 − tax rate)</li>
      <li>Dividend yield: yearly dividend per share ÷ share price</li>
    </ul>
  ),
  assumptions: [
    'Every payment in the year is the same. Companies can cut, raise or stop dividends at any time.',
    'This is not a forecast of future dividends.',
    'The tax figure uses the single rate you enter. Real dividend tax depends on your country and income.',
  ],
  example: (
    <p>
      200 shares paying 1.50 four times a year give 1,200 a year. At a share price of 120, the yield
      is 5%. With 10% tax, 1,080 is left.
    </p>
  ),
} satisfies ToolContent;
