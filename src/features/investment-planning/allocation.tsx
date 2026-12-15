import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { ResultNote, Split } from '../../components/calculator/results';
import { useRows } from '../../components/calculator/rows';
import type { ToolContent } from '../../components/calculator/types';
import { analysePortfolio, groupHoldings } from '../../lib/finance/portfolio';

function Calculator() {
  const { money, percent } = useRegion();
  const { editor, read } = useRows({
    item: 'Holding',
    text: { name: { label: 'Asset class or name' } },
    numbers: {
      value: { label: 'Value', unit: 'money', min: 0, max: 1e12 },
      target: { label: 'Target', unit: '%', min: 0, max: 100, optional: true },
    },
    initial: [
      { name: 'Equity', value: '60000', target: '50' },
      { name: 'Bonds', value: '25000', target: '35' },
      { name: 'Gold', value: '5000', target: '10' },
      { name: 'Cash', value: '10000', target: '5' },
    ],
  });
  const { result, error } = attempt(read(), (rows) =>
    analysePortfolio(
      groupHoldings(
        rows.map((row) => ({ name: row.name, value: row.value ?? 0, targetPercent: row.target })),
      ),
    ),
  );
  return (
    <Split
      inputs={
        <>
          <p>
            Rows with the same name are added together. Targets are optional, but fill in all or
            none.
          </p>
          {editor}
        </>
      }
      results={
        <ResultNote
          label="Total portfolio"
          value={result && money(result.total)}
          error={error}
          rows={
            result
              ? result.rows.map((row) => ({
                  label: row.name,
                  value:
                    percent(row.weight, 1) +
                    (row.drift === null
                      ? ''
                      : Math.abs(row.drift) < 0.05
                        ? ' (on target)'
                        : ` (${percent(Math.abs(row.drift), 1)} ${row.drift > 0 ? 'above' : 'below'})`),
                }))
              : []
          }
        >
          {result && (
            <div aria-hidden="true" className="mt-4 grid gap-2">
              {result.rows.map((row) => (
                <div key={row.name} className="relative h-3 rounded-sm bg-surface">
                  <div className="h-3 rounded-sm bg-series-a" style={{ width: `${row.weight}%` }} />
                  {row.targetPercent !== null && (
                    <div
                      className="absolute -top-0.5 h-4 w-0.5 bg-ink"
                      style={{ left: `min(${row.targetPercent}%, 100% - 2px)` }}
                    />
                  )}
                </div>
              ))}
              <p className="text-sm">
                Green bars show your mix in the same order. Black marks show targets.
              </p>
            </div>
          )}
        </ResultNote>
      }
    />
  );
}

export default {
  Calculator,
  method: (
    <ul>
      <li>Weight: value ÷ total × 100</li>
      <li>Above or below target: weight − target, in percentage points</li>
    </ul>
  ),
  assumptions: [
    'Values should be from the same day and in the same currency.',
    'The tool describes your mix. It does not say which mix is right for you or what to buy or sell.',
  ],
  example: (
    <p>
      60,000 in equity out of 100,000 is 60%. Against a 50% target, that is 10 percentage points
      above.
    </p>
  ),
} satisfies ToolContent;
