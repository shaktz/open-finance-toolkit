import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { ChoiceField, NumberField } from '../../components/calculator/fields';
import { ResultNote, Split } from '../../components/calculator/results';
import { useRows } from '../../components/calculator/rows';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import { averagePrice, shareProfit, sharesForTarget } from '../../lib/finance/shares';

type Mode = 'profit' | 'target';

const price = { unit: 'money', min: 0, max: 1e9 } as const;

function Calculator() {
  const { money, number, percent } = useRegion();
  const [mode, setMode] = useState<Mode>('profit');
  const { editor, read } = useRows({
    item: 'Purchase',
    text: {},
    numbers: {
      quantity: { label: 'Quantity', min: 0, max: 1e9 },
      price: { label: 'Price each', ...price },
      fees: { label: 'Fees', ...price, optional: true },
    },
    initial: [
      { quantity: '100', price: '50', fees: '10' },
      { quantity: '50', price: '40', fees: '5' },
    ],
  });
  const fields = useFields({
    sell: { label: 'Selling price, or price now', initial: '55', ...price },
    sellFees: { label: 'Fees when selling', initial: '15', ...price, optional: true },
    next: { label: 'Price of the next purchase', initial: '35', ...price },
    target: { label: 'Average price you want', initial: '42', ...price },
  });

  const rows = read();
  const sale = fields.read('sell', 'sellFees');
  const plan = fields.read('next', 'target');
  const ready = rows && (mode === 'profit' ? sale : plan) ? { rows, sale, plan } : null;
  const { result, error } = attempt(ready, (input) => {
    const held = averagePrice(
      input.rows.map((row) => ({
        quantity: row.quantity ?? 0,
        price: row.price ?? 0,
        fees: row.fees ?? 0,
      })),
    );
    if (mode === 'profit' && input.sale) {
      const profit = shareProfit(held.cost, held.quantity, input.sale.sell, input.sale.sellFees);
      return { held, profit, more: null };
    }
    const more =
      input.plan && sharesForTarget(held.cost, held.quantity, input.plan.next, input.plan.target);
    return { held, profit: null, more };
  });

  const rowsShown = result
    ? [
        { label: 'Quantity', value: number(result.held.quantity) },
        { label: 'Total paid', value: money(result.held.cost) },
        ...(result.profit
          ? [
              { label: 'Value after selling fees', value: money(result.profit.value) },
              {
                label: result.profit.profit >= 0 ? 'Profit' : 'Loss',
                value: money(Math.abs(result.profit.profit)),
              },
              ...(result.profit.percent === null
                ? []
                : [{ label: 'Return', value: percent(result.profit.percent) }]),
            ]
          : []),
        ...(result.more
          ? [
              { label: 'Buy this many more', value: number(result.more.extra) },
              { label: 'Cost of buying them', value: money(result.more.spend) },
            ]
          : []),
      ]
    : [];

  return (
    <Split
      inputs={
        <>
          {editor}
          <ChoiceField
            label="What do you want to know?"
            value={mode}
            options={[
              { value: 'profit', label: 'Profit or loss' },
              { value: 'target', label: 'How many more to buy' },
            ]}
            onChange={setMode}
          />
          {mode === 'profit' ? (
            <>
              <NumberField {...fields.field('sell')} />
              <NumberField {...fields.field('sellFees')} />
            </>
          ) : (
            <>
              <NumberField {...fields.field('next')} />
              <NumberField {...fields.field('target')} />
            </>
          )}
        </>
      }
      results={
        <ResultNote
          label="Average price paid"
          value={result && money(result.held.average)}
          error={error}
          rows={rowsShown}
        >
          {mode === 'target' && (
            <p className="mt-4 text-sm">
              Buying more after a fall lowers your average, but it also puts more money at risk in
              one investment.
            </p>
          )}
        </ResultNote>
      }
    />
  );
}

export default {
  Calculator,
  method: (
    <>
      <p>Average price = (every quantity × price + fees) ÷ total quantity.</p>
      <p>
        Profit = quantity × selling price − selling fees − total paid. Quantity to reach a target
        average = (total paid − target × quantity held) ÷ (target − new price).
      </p>
    </>
  ),
  assumptions: [
    'Purchase fees are part of the average. Leave them blank to see the average price alone.',
    'All prices are in one currency. Dividends, share splits and tax are not included.',
    'Tax offices may use another method, such as first in, first out. Do not use this average for a tax return without checking.',
    'Fees on the extra purchase are not included. Some markets sell only whole shares, so round up.',
  ],
  example: (
    <p>
      100 at 50 with 10 in fees, and 50 at 40 with 5 in fees, cost 7,015. The average is 46.77.
      Selling all 150 at 55 with 15 in fees gives a profit of 1,220, or 17.39%.
    </p>
  ),
} satisfies ToolContent;
