import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { createCalculator } from '../../components/calculator/createCalculator';
import { ChoiceField } from '../../components/calculator/fields';
import { ResultNote, Split } from '../../components/calculator/results';
import { SeriesInput } from '../../components/calculator/SeriesInput';
import type { ToolContent } from '../../components/calculator/types';
import { drawdown, maxDrawdown } from '../../lib/finance/trading';
import { parseTable } from '../../lib/validation/parseTable';

const Simple = createCalculator({
  fields: {
    peak: { label: 'Highest value', initial: '100000', unit: 'money', min: 0.01, max: 1e12 },
    current: { label: 'Value now', initial: '70000', unit: 'money', min: 0, max: 1e12 },
  },
  show: () => ['peak', 'current'],
  calculate: ({ peak, current }, _choice, { money, percent }) => {
    const result = drawdown(peak, current);
    return {
      label: 'Gain needed to recover',
      value: result.recoveryPercent === null ? 'Cannot recover' : percent(result.recoveryPercent),
      rows: [
        { label: 'Fall from the peak', value: percent(result.drawdownPercent) },
        { label: 'Amount lost', value: money(result.loss) },
      ],
    };
  },
});

function Series() {
  const { money, percent } = useRegion();
  const [text, setText] = useState('100000\n112000\n98000\n91000\n104000\n118000\n109000');
  const { result, error } = attempt(text, (raw) => {
    const { columns } = parseTable(raw);
    if (columns.length !== 1) throw new RangeError('Use one column of values.');
    return maxDrawdown(columns[0] ?? []);
  });
  return (
    <Split
      inputs={
        <SeriesInput
          label="Portfolio values, oldest first"
          hint="One value per line. A date before each value is fine, like 2025-01, 100000."
          value={text}
          onChange={setText}
        />
      }
      results={
        <ResultNote
          label="Largest fall"
          value={result && percent(result.drawdownPercent)}
          error={error}
          rows={
            result
              ? [
                  { label: 'From a high of', value: money(result.peak) },
                  { label: 'Down to', value: money(result.trough) },
                  {
                    label: 'Gain needed to recover',
                    value:
                      result.recoveryPercent === null
                        ? 'Cannot recover'
                        : percent(result.recoveryPercent),
                  },
                ]
              : []
          }
        />
      }
    />
  );
}

function Calculator() {
  const [mode, setMode] = useState<'simple' | 'series'>('simple');
  return (
    <div className="grid gap-5">
      <ChoiceField
        label="What do you have?"
        value={mode}
        options={[
          { value: 'simple', label: 'Peak and current value' },
          { value: 'series', label: 'A list of values' },
        ]}
        onChange={setMode}
      />
      {mode === 'simple' ? <Simple /> : <Series />}
    </div>
  );
}

export default {
  Calculator,
  method: (
    <ul>
      <li>Fall: (peak − value) ÷ peak × 100</li>
      <li>Gain needed: (peak ÷ value − 1) × 100</li>
      <li>
        In a list, each value is compared with the highest value before it. The largest fall is
        shown.
      </li>
    </ul>
  ),
  assumptions: [
    'Recovery always needs a bigger percentage than the fall, because it starts from a smaller amount. A 50% fall needs a 100% gain.',
    'Deposits and withdrawals are not adjusted for. They would distort the result.',
    'A list of month-end values misses falls that happened within a month.',
  ],
  example: (
    <p>
      A fall from 100,000 to 70,000 is 30%. Getting back needs 30,000 on 70,000, which is 42.86%.
    </p>
  ),
} satisfies ToolContent;
