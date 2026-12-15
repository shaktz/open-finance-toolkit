import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { NumberField } from '../../components/calculator/fields';
import { DataTable, ResultNote, Split } from '../../components/calculator/results';
import { useRows } from '../../components/calculator/rows';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import { analysePortfolio } from '../../lib/finance/portfolio';

function Calculator() {
  const { money, percent } = useRegion();
  const fields = useFields({
    cash: {
      label: 'Money to add or take out',
      hint: 'Use a minus sign to take money out.',
      initial: '',
      unit: 'money',
      min: -1e12,
      max: 1e12,
      optional: true,
    },
  });
  const { editor, read } = useRows({
    item: 'Holding',
    text: { name: { label: 'Name' } },
    numbers: {
      value: { label: 'Value now', unit: 'money', min: 0, max: 1e12 },
      target: { label: 'Target', unit: '%', min: 0, max: 100 },
    },
    initial: [
      { name: 'Equity', value: '70000', target: '60' },
      { name: 'Bonds', value: '22000', target: '30' },
      { name: 'Gold', value: '8000', target: '10' },
    ],
  });
  const rows = read();
  const cash = fields.read('cash');
  const { result, error } = attempt(rows && cash ? { rows, cash } : null, (input) =>
    analysePortfolio(
      input.rows.map((row) => ({
        name: row.name,
        value: row.value ?? 0,
        targetPercent: row.target,
      })),
      input.cash.cash,
    ),
  );
  const action = (trade: number) =>
    Math.abs(trade) < 0.005
      ? 'No change'
      : trade > 0
        ? `Add ${money(trade)}`
        : `Reduce by ${money(-trade)}`;

  return (
    <>
      <Split
        inputs={
          <>
            {editor}
            <NumberField {...fields.field('cash')} />
          </>
        }
        results={
          <ResultNote
            label="Portfolio after the change"
            value={result && money(result.newTotal)}
            error={error}
            rows={
              result
                ? result.rows.map((row) => ({ label: row.name, value: action(row.trade ?? 0) }))
                : []
            }
          >
            <p className="mt-4 text-sm">
              The amounts that would match the targets you set. This is arithmetic, not advice to
              buy or sell.
            </p>
          </ResultNote>
        }
      />
      {result && (
        <DataTable
          summary="Show weights and drift"
          headings={['Holding', 'Now', 'Target', 'Drift (points)', 'Value at target']}
          rows={result.rows.map((row, index) => [
            `${index + 1}. ${row.name}`,
            percent(row.weight),
            percent(row.targetPercent ?? 0),
            `${(row.drift ?? 0) > 0 ? '+' : ''}${percent(row.drift ?? 0).replace('%', '')}`,
            money(row.value + (row.trade ?? 0)),
          ])}
        />
      )}
    </>
  );
}

export default {
  Calculator,
  method: (
    <ul>
      <li>New total: value of all holdings + money added − money taken out</li>
      <li>Change for each holding: new total × target − value now</li>
      <li>Drift: weight now − target, in percentage points</li>
    </ul>
  ),
  assumptions: [
    'Targets must add up to 100%.',
    'Brokerage, tax on gains, exit charges and minimum lot sizes are not included. They can make small changes not worth it.',
    'Adding new money to the holdings below target can reduce how much you need to sell.',
  ],
  example: (
    <p>
      Holdings of 70,000, 22,000 and 8,000 with targets of 60%, 30% and 10% need 10,000 less in the
      first, 8,000 more in the second and 2,000 more in the third.
    </p>
  ),
} satisfies ToolContent;
