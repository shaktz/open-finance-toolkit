import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt, type Outcome } from '../../components/calculator/attempt';
import { NumberField, SelectField } from '../../components/calculator/fields';
import { LineChart } from '../../components/calculator/LineChart';
import { DataTable, ResultNote, Split } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import { simulateRetirement } from '../../lib/finance/monteCarlo';

type Result = ReturnType<typeof simulateRetirement>;
type Count = '1000' | '5000' | '10000';

function Calculator() {
  const { money, percent } = useRegion();
  const [count, setCount] = useState<Count>('1000');
  const fields = useFields({
    corpus: {
      label: 'Savings now',
      initial: '100000',
      unit: 'money',
      min: 0,
      max: 1e12,
      optional: true,
    },
    contribution: {
      label: 'You add each month until retirement',
      initial: '1000',
      unit: 'money',
      min: 0,
      max: 1e10,
      optional: true,
    },
    before: {
      label: 'Years until retirement',
      initial: '20',
      unit: 'years',
      min: 0,
      max: 60,
      whole: true,
    },
    during: {
      label: 'Years your money must last after that',
      initial: '25',
      unit: 'years',
      min: 1,
      max: 60,
      whole: true,
    },
    withdrawal: {
      label: 'You spend each month in retirement',
      hint: 'In today’s money. It rises with inflation.',
      initial: '2000',
      unit: 'money',
      min: 0,
      max: 1e10,
    },
    inflation: { label: 'Inflation per year', initial: '3', unit: '%', min: 0, max: 30 },
    returns: { label: 'Typical return per year', initial: '7', unit: '%', min: -20, max: 30 },
    volatility: {
      label: 'Ups and downs per year (volatility)',
      hint: 'Standard deviation. A higher number means wilder swings.',
      initial: '12',
      unit: '%',
      min: 0,
      max: 80,
    },
    seed: {
      label: 'Random seed',
      hint: 'The same seed repeats the same result. Change it to try other random paths.',
      initial: '1',
      min: 0,
      max: 4_000_000_000,
      whole: true,
    },
  });
  const values = fields.read(
    'corpus',
    'contribution',
    'before',
    'during',
    'withdrawal',
    'inflation',
    'returns',
    'volatility',
    'seed',
  );
  const key = JSON.stringify([values, count]);
  const [run, setRun] = useState<{ key: string; outcome: Outcome<Result> } | null>(null);
  const current = run?.key === key ? run.outcome : null;
  const result = current?.result ?? null;

  // Runs only on request, because 10,000 lifetimes is slow on a phone.
  const simulate = () =>
    setRun({
      key,
      outcome: attempt(values, (v) =>
        simulateRetirement({
          corpus: v.corpus,
          monthlyContribution: v.contribution,
          yearsToRetirement: v.before,
          yearsInRetirement: v.during,
          monthlyWithdrawal: v.withdrawal,
          inflationPercent: v.inflation,
          returnPercent: v.returns,
          volatilityPercent: v.volatility,
          simulations: Number(count),
          seed: v.seed,
        }),
      ),
    });
  const last = result?.points.at(-1);
  const waiting = values
    ? run
      ? 'The numbers changed. Run the simulation again.'
      : 'Run the simulation to see the result.'
    : null;

  return (
    <>
      <Split
        inputs={
          <>
            <NumberField {...fields.field('corpus')} />
            <NumberField {...fields.field('contribution')} />
            <NumberField {...fields.field('before')} />
            <NumberField {...fields.field('during')} />
            <NumberField {...fields.field('withdrawal')} />
            <NumberField {...fields.field('inflation')} />
            <NumberField {...fields.field('returns')} />
            <NumberField {...fields.field('volatility')} />
            <SelectField
              label="Number of simulations"
              hint="More is steadier but slower."
              value={count}
              options={[
                { value: '1000', label: '1,000' },
                { value: '5000', label: '5,000' },
                { value: '10000', label: '10,000' },
              ]}
              onChange={setCount}
            />
            <NumberField {...fields.field('seed')} />
            <button
              type="button"
              onClick={simulate}
              disabled={!values}
              className="min-h-12 rounded-full bg-forest px-6 text-lg font-semibold text-white hover:brightness-110 disabled:opacity-60"
            >
              Run simulation
            </button>
          </>
        }
        results={
          <ResultNote
            label="Simulations where the money lasted"
            value={result && percent(result.successPercent, 0)}
            error={current?.error ?? waiting}
            rows={
              last
                ? [
                    { label: 'Left at the end: poor case', value: money(last.low, 0) },
                    { label: 'Left at the end: middle case', value: money(last.middle, 0) },
                    { label: 'Left at the end: good case', value: money(last.high, 0) },
                  ]
                : []
            }
          >
            <p className="mt-4 text-sm">
              Poor is the result that 10% of simulations fell below, and good the one 10% beat.
              Amounts are in future money. This is not a forecast, and real markets can be worse
              than the model.
            </p>
          </ResultNote>
        }
      />
      {result && (
        <>
          <LineChart
            title="Range of outcomes"
            labels={result.points.map(({ year }) => `Year ${year}`)}
            series={[
              { name: 'Good', values: result.points.map((point) => point.high) },
              { name: 'Middle', values: result.points.map((point) => point.middle) },
              { name: 'Poor', values: result.points.map((point) => point.low) },
            ]}
            format={(value) => money(value, 0)}
          />
          <DataTable
            summary="Show the figures as a table"
            headings={['Time', 'Poor', 'Middle', 'Good']}
            rows={result.points.map((point) => [
              `Year ${point.year}`,
              money(point.low, 0),
              money(point.middle, 0),
              money(point.high, 0),
            ])}
          />
        </>
      )}
    </>
  );
}

export default {
  Calculator,
  method: (
    <>
      <p>
        Each simulation plays out your plan month by month with random returns. Money is added or
        spent at the start of each month, then the balance grows by a random amount. The tool counts
        how many simulations never ran out.
      </p>
      <p>
        Monthly growth is lognormal: e<sup>m + s × z</sup>, where m is ln(1 + typical return) ÷ 12,
        s is volatility ÷ √12, and z is a random draw from the normal curve (Box-Muller method). The
        random numbers come from a small repeatable generator called mulberry32.
      </p>
    </>
  ),
  assumptions: [
    'The typical return is the median: half of long simulations grow faster and half slower. Enter a compound yearly return, not a simple average.',
    'Months are independent and extreme months are rarer than in real markets, so real crashes can be worse.',
    'Return, volatility and inflation stay the same throughout. Tax, fees and pensions are not included.',
    'With 1,000 simulations, the percentage can shift by about 3 points with another seed.',
    'A high percentage depends on your assumptions being right. It is not a promise.',
  ],
  example: (
    <p>
      With volatility set to 0, every simulation is the same steady path: 100,000 plus 1,000 a month
      at 7% for 20 years. Our tests check that the simulation matches that path exactly.
    </p>
  ),
} satisfies ToolContent;
