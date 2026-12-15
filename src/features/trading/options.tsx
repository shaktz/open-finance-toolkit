import { createCalculator } from '../../components/calculator/createCalculator';
import { LineChart } from '../../components/calculator/LineChart';
import { DataTable } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { analyseOption, optionPayoff, type OptionInput } from '../../lib/finance/trading';

const STEPS = 40;

const Calculator = createCalculator({
  fields: {
    strike: { label: 'Strike price', initial: '100', unit: 'money', min: 0.01, max: 1e9 },
    premium: { label: 'Premium per unit', initial: '5', unit: 'money', min: 0, max: 1e9 },
    price: {
      label: 'Underlying price at expiry',
      hint: 'A price you want to test.',
      initial: '112',
      unit: 'money',
      min: 0,
      max: 1e9,
    },
    lots: { label: 'Number of lots', initial: '1', min: 1, max: 1e6, whole: true },
    lotSize: { label: 'Units per lot', initial: '50', min: 0.000001, max: 1e8 },
  },
  choices: {
    type: {
      label: 'Option type',
      initial: 'call',
      options: [
        { value: 'call', label: 'Call' },
        { value: 'put', label: 'Put' },
      ],
    },
    side: {
      label: 'Your side',
      initial: 'buy',
      options: [
        { value: 'buy', label: 'Bought' },
        { value: 'sell', label: 'Sold' },
      ],
    },
  },
  show: () => ['type', 'side', 'strike', 'premium', 'price', 'lots', 'lotSize'],
  calculate: (v, { type, side }, { money }) => {
    const option: OptionInput = {
      type: type === 'put' ? 'put' : 'call',
      side: side === 'sell' ? 'sell' : 'buy',
      strike: v.strike,
      premium: v.premium,
      quantity: v.lots * v.lotSize,
    };
    const analysis = analyseOption(option);
    const payoff = optionPayoff(option, v.price);
    // Show enough of the price range to include the strike, break-even and tested price.
    const reach = Math.max(
      v.strike * 0.2,
      Math.abs(analysis.breakEven - v.strike) * 2,
      Math.abs(v.price - v.strike) * 1.2,
    );
    const low = Math.max(0, v.strike - reach);
    const prices = Array.from(
      { length: STEPS + 1 },
      (_, i) => low + ((v.strike + reach - low) * i) / STEPS,
    );
    const nearest = prices.reduce(
      (best, price, i) =>
        Math.abs(price - v.price) < Math.abs((prices[best] ?? 0) - v.price) ? i : best,
      0,
    );
    return {
      label: payoff >= 0 ? 'Profit at expiry' : 'Loss at expiry',
      value: money(Math.abs(payoff)),
      rows: [
        { label: 'Break-even price', value: money(analysis.breakEven) },
        {
          label: 'Most you can make',
          value: analysis.maxProfit === null ? 'No limit' : money(analysis.maxProfit),
        },
        {
          label: 'Most you can lose',
          value: analysis.maxLoss === null ? 'No limit' : money(analysis.maxLoss),
        },
      ],
      note:
        analysis.maxLoss === null
          ? 'A sold call has no limit on its loss. You can lose far more than the premium.'
          : 'At expiry only, before brokerage and taxes.',
      below: (
        <>
          <LineChart
            title="Profit or loss at expiry"
            labels={prices.map((price) => money(price))}
            series={[
              {
                name: 'Profit or loss',
                values: prices.map((price) => optionPayoff(option, price)),
              },
            ]}
            format={(value) => money(value, 0)}
            initial={nearest}
          />
          <DataTable
            summary="Show the figures as a table"
            headings={['Price at expiry', 'Profit or loss']}
            rows={prices
              .filter((_, i) => i % 4 === 0)
              .map((price) => [money(price), money(optionPayoff(option, price))])}
          />
        </>
      ),
    };
  },
});

export default {
  Calculator,
  method: (
    <ul>
      <li>Call value at expiry: price − strike, or zero if negative</li>
      <li>Put value at expiry: strike − price, or zero if negative</li>
      <li>Buyer’s result: (value − premium) × units. The seller’s result is the opposite.</li>
      <li>Break-even: strike + premium for a call, strike − premium for a put</li>
    </ul>
  ),
  assumptions: [
    'This is the result at expiry only. Before expiry, an option’s price also depends on time and volatility.',
    'Brokerage, taxes, margin, early exercise and assignment are not included.',
    'One option at a time. Strategies with several options are not covered.',
  ],
  example: (
    <p>
      Buying 50 units of a 100 call for 5 costs 250. At 112, each is worth 12, so the profit is (12
      − 5) × 50 = 350. The break-even is 105 and the most you can lose is 250.
    </p>
  ),
} satisfies ToolContent;
