import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { DataTable, ResultNote, Split } from '../../components/calculator/results';
import { SeriesInput } from '../../components/calculator/SeriesInput';
import type { ToolContent } from '../../components/calculator/types';
import { correlation } from '../../lib/finance/statistics';
import { parseTable } from '../../lib/validation/parseTable';
import { sampleNote } from './sampleReturns';

const example = `Month,Equity,Bonds,Gold
2025-01,2,0.5,-1
2025-02,-3,0.8,2
2025-03,4,0.2,-0.5
2025-04,1,0.4,0.3
2025-05,-2,0.6,1.5
2025-06,3,0.1,-1.2`;

const MAX_ASSETS = 15;

function Calculator() {
  const { number } = useRegion();
  const [text, setText] = useState(example);
  const { result, error } = attempt(text, (raw) => {
    const { names, columns, skipped } = parseTable(raw);
    if (columns.length < 2) throw new RangeError('Enter returns for at least two assets.');
    if (columns.length > MAX_ASSETS) throw new RangeError(`Use ${MAX_ASSETS} assets or fewer.`);
    const matrix = columns.map((a) => columns.map((b) => correlation(a, b)));
    const pairs = names.flatMap((name, i) =>
      names.slice(i + 1).map((other, j) => ({
        label: `${name} and ${other}`,
        value: matrix[i]?.[i + 1 + j] ?? null,
      })),
    );
    return { names, matrix, pairs, skipped, count: columns[0]?.length ?? 0 };
  });
  const show = (value: number | null) =>
    value === null ? 'None (never changes)' : number(value, 2);
  const only = result?.pairs.length === 1 ? result.pairs[0] : undefined;

  return (
    <>
      <Split
        inputs={
          <SeriesInput
            label="Returns for each asset, in %"
            hint="One row per period and one column per asset, separated by commas. Names in the first row and dates in the first column are optional."
            value={text}
            onChange={setText}
          />
        }
        results={
          <ResultNote
            label={only ? only.label : 'Pairs compared'}
            value={result && (only ? show(only.value) : String(result.pairs.length))}
            error={error}
            rows={
              result && !only && result.pairs.length <= 10
                ? result.pairs.map((pair) => ({ label: pair.label, value: show(pair.value) }))
                : []
            }
          >
            {result && (
              <p className="mt-4 text-sm">
                +1 means they moved together, 0 means no straight-line link, and −1 means they moved
                in opposite ways. {sampleNote(result.count, result.skipped)}
              </p>
            )}
          </ResultNote>
        }
      />
      {result && (
        <DataTable
          summary="Show the full table"
          headings={['Asset', ...result.names]}
          rows={result.names.map((name, i) => [name, ...(result.matrix[i] ?? []).map(show)])}
        />
      )}
    </>
  );
}

export default {
  Calculator,
  method: (
    <p>
      Pearson correlation = covariance of the two return series ÷ (standard deviation of one ×
      standard deviation of the other). It uses sample statistics, dividing by the number of returns
      minus 1.
    </p>
  ),
  assumptions: [
    'Enter returns, not prices. Prices that both rise over time look related even when they are not.',
    'Each row must cover the same period for every asset. At least 3 rows are needed, and 30 or more is better.',
    'A row with a blank value is left out for all assets, so the periods stay matched.',
    'Correlation changes over time and often rises in a market crash. It does not show that one asset causes the other to move.',
  ],
  example: (
    <p>
      Returns of 2, −1, 3, 4, −2, 1 and 1, −2, 2, 3, −1, 2 have a correlation of 0.90, so they moved
      closely together.
    </p>
  ),
} satisfies ToolContent;
