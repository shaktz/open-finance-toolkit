import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { breakEven, marginFromPrice, priceFromMargin } from '../../lib/finance/business';

const money = { unit: 'money', min: 0, max: 1e11 } as const;

const Calculator = createCalculator({
  fields: {
    cost: { label: 'Cost of one unit', hint: 'What one sale costs you.', initial: '10', ...money },
    price: { label: 'Selling price, without tax', initial: '25', ...money },
    margin: { label: 'Profit margin you want', initial: '40', unit: '%', min: 0, max: 99 },
    fixed: {
      label: 'Fixed costs',
      hint: 'Rent, salaries and other costs you pay even with no sales, for the same period.',
      initial: '5000',
      ...money,
    },
    profit: { label: 'Profit you want on top', initial: '3000', ...money, optional: true },
  },
  choices: {
    mode: {
      label: 'What do you want to work out?',
      select: true,
      initial: 'break-even',
      options: [
        { value: 'break-even', label: 'How many sales cover my costs' },
        { value: 'margin', label: 'Margin from a cost and a price' },
        { value: 'price', label: 'Price for a margin I want' },
      ],
    },
  },
  show: ({ mode }) =>
    mode === 'break-even'
      ? ['mode', 'fixed', 'price', 'cost', 'profit']
      : mode === 'margin'
        ? ['mode', 'cost', 'price']
        : ['mode', 'cost', 'margin'],
  calculate: (v, { mode }, format) => {
    if (mode === 'break-even') {
      const result = breakEven({
        fixedCosts: v.fixed,
        price: v.price,
        unitCost: v.cost,
        targetProfit: v.profit,
      });
      return {
        label: 'Sales needed to cover your costs',
        value: format.number(result.units),
        rows: [
          { label: 'Worth', value: format.money(result.sales) },
          { label: 'Each sale adds', value: format.money(result.perUnit) },
          ...(v.profit > 0
            ? [
                {
                  label: 'Sales for the profit you want',
                  value: format.number(result.targetUnits),
                },
                { label: 'Worth in total', value: format.money(result.targetSales) },
              ]
            : []),
        ],
      };
    }
    const result =
      mode === 'margin' ? marginFromPrice(v.cost, v.price) : priceFromMargin(v.cost, v.margin);
    const markup = {
      label: 'Markup on cost',
      value: result.markupPercent === null ? 'No cost' : format.percent(result.markupPercent),
    };
    const profit = {
      label: result.profit >= 0 ? 'Profit on each sale' : 'Loss on each sale',
      value: format.money(Math.abs(result.profit)),
    };
    return mode === 'margin'
      ? {
          label: 'Profit margin',
          value: format.percent(result.marginPercent),
          rows: [profit, markup],
        }
      : { label: 'Price to charge', value: format.money(result.price), rows: [profit, markup] };
  },
});

export default {
  Calculator,
  method: (
    <ul>
      <li>Margin = (price − cost) ÷ price. Markup = (price − cost) ÷ cost.</li>
      <li>Price for a margin = cost ÷ (1 − margin).</li>
      <li>Sales to break even = fixed costs ÷ (price − cost of one unit), rounded up.</li>
    </ul>
  ),
  assumptions: [
    'Use prices and costs without VAT, GST or sales tax if you can claim it back.',
    'Every sale has the same price and cost. For a mix of products, use an average.',
    'Margin and markup are different. A 40% margin is a 66.67% markup.',
    'Income tax is not included.',
  ],
  example: (
    <p>
      With fixed costs of 5,000, a price of 25 and a unit cost of 10, each sale adds 15. You need
      334 sales to cover your costs, or 534 to also make 3,000.
    </p>
  ),
} satisfies ToolContent;
