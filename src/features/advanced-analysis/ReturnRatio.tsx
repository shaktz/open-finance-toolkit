import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { NumberField, SelectField } from '../../components/calculator/fields';
import { ResultNote, Split } from '../../components/calculator/results';
import { SeriesInput } from '../../components/calculator/SeriesInput';
import { useFields } from '../../components/calculator/useFields';
import { parseTable } from '../../lib/validation/parseTable';
import { oneSeries, periodOptions, sampleNote, type Periods } from './sampleReturns';

interface ReturnRatioProps {
  name: string;
  rateLabel: string;
  rateHint: string;
  riskLabel: string;
  calculate: (
    returns: readonly number[],
    yearlyRate: number,
    periodsPerYear: number,
  ) => { ratio: number; averageExcess: number; yearlyRisk: number };
}

/** Shared screen for ratios that take one return series and one yearly rate. */
export function ReturnRatio({ name, rateLabel, rateHint, riskLabel, calculate }: ReturnRatioProps) {
  const { number, percent } = useRegion();
  const [text, setText] = useState(oneSeries);
  const [periods, setPeriods] = useState<Periods>('12');
  const fields = useFields({
    rate: { label: rateLabel, hint: rateHint, initial: '3', unit: '%', min: -20, max: 100 },
  });
  const { result, error } = attempt(fields.read('rate'), ({ rate }) => {
    const { columns, skipped } = parseTable(text);
    const returns = columns[0] ?? [];
    if (columns.length !== 1) throw new RangeError('Use one column of returns.');
    return { ...calculate(returns, rate, Number(periods)), count: returns.length, skipped };
  });
  return (
    <Split
      inputs={
        <>
          <SeriesInput
            label="Portfolio returns, in %"
            hint="One return per line. A date before each return is fine, like 2025-01, 1.2."
            value={text}
            onChange={setText}
          />
          <SelectField
            label="Each return covers"
            value={periods}
            options={periodOptions}
            onChange={setPeriods}
          />
          <NumberField {...fields.field('rate')} />
        </>
      }
      results={
        <ResultNote
          label={`${name}, per year`}
          value={result && number(result.ratio, 2)}
          error={error}
          rows={
            result
              ? [
                  {
                    label: 'Average return above that rate, per period',
                    value: percent(result.averageExcess, 3),
                  },
                  { label: riskLabel, value: percent(result.yearlyRisk) },
                ]
              : []
          }
        >
          {result && <p className="mt-4 text-sm">{sampleNote(result.count, result.skipped)}</p>}
        </ResultNote>
      }
    />
  );
}
