import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { ResultNote, Split } from '../../components/calculator/results';
import { SeriesInput } from '../../components/calculator/SeriesInput';
import type { ToolContent } from '../../components/calculator/types';
import { beta } from '../../lib/finance/statistics';
import { parseTable } from '../../lib/validation/parseTable';
import { sampleNote, twoSeries } from './sampleReturns';

function Calculator() {
  const { number } = useRegion();
  const [text, setText] = useState(twoSeries);
  const { result, error } = attempt(text, (raw) => {
    const { columns, skipped } = parseTable(raw);
    const [asset, benchmark] = columns;
    if (columns.length !== 2 || !asset || !benchmark) {
      throw new RangeError('Use two columns: your asset first, then the benchmark.');
    }
    return { ...beta(asset, benchmark), skipped };
  });
  return (
    <Split
      inputs={
        <SeriesInput
          label="Returns in %: your asset, then the benchmark"
          hint="One row per period, separated by a comma. Names in the first row and dates in the first column are optional."
          value={text}
          onChange={setText}
        />
      }
      results={
        <ResultNote
          label="Beta"
          value={result && number(result.beta, 2)}
          error={error}
          rows={
            result && result.correlation !== null
              ? [
                  { label: 'Correlation with benchmark', value: number(result.correlation, 2) },
                  {
                    label: 'Movement explained by benchmark (R²)',
                    value: number(result.correlation ** 2, 2),
                  },
                ]
              : []
          }
        >
          {result && (
            <p className="mt-4 text-sm">
              When the benchmark moved 1%, the asset moved about {number(result.beta, 2)}% on
              average. {sampleNote(result.observations, result.skipped)}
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
    <p>
      Beta = covariance of the asset’s and benchmark’s returns ÷ variance of the benchmark’s
      returns, using sample statistics.
    </p>
  ),
  assumptions: [
    'Both columns must cover the same periods and use the same frequency, such as all monthly.',
    'The answer depends on the benchmark. Pick one that suits the asset, such as a broad index from the same market.',
    'Plain returns are used, without taking off a risk-free rate.',
    'A low R² means the benchmark explains little of the movement, so beta tells you less.',
    'Beta describes the past and can change.',
  ],
  example: (
    <p>
      Asset returns of 2, −1, 3, 4, −2, 1 against benchmark returns of 1, −2, 2, 3, −1, 2 give a
      beta of 1.07.
    </p>
  ),
} satisfies ToolContent;
