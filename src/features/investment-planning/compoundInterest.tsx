import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { ChoiceField, NumberField, SelectField } from '../../components/calculator/fields';
import { GrowthResults } from '../../components/calculator/GrowthResults';
import { ResultNote, Split } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import { calculateGrowth, monthlyRate } from '../../lib/finance/growth';

const frequencies = [
  { value: '1', label: 'Yearly' },
  { value: '2', label: 'Half-yearly' },
  { value: '4', label: 'Quarterly' },
  { value: '12', label: 'Monthly' },
  { value: '365', label: 'Daily' },
] as const;

type Frequency = (typeof frequencies)[number]['value'];

function Calculator() {
  const { money, percent } = useRegion();
  const [frequency, setFrequency] = useState<Frequency>('4');
  const [timing, setTiming] = useState<'start' | 'end'>('end');
  const fields = useFields({
    principal: { label: 'Starting amount', initial: '100000', unit: 'money', min: 0, max: 1e12 },
    monthly: {
      label: 'Added every month',
      initial: '',
      unit: 'money',
      min: 0,
      max: 1e10,
      optional: true,
    },
    rate: { label: 'Interest rate per year', initial: '8', unit: '%', min: 0, max: 100 },
    years: { label: 'Years', initial: '10', unit: 'years', min: 0, max: 60, whole: true },
    months: {
      label: 'Extra months',
      initial: '',
      unit: 'months',
      min: 0,
      max: 11,
      whole: true,
      optional: true,
    },
  });

  const values = fields.read('principal', 'monthly', 'rate', 'years', 'months');
  const { result, error } = attempt(values, (v) => {
    const months = v.years * 12 + v.months;
    if (months === 0) throw new RangeError('Enter at least 1 month.');
    if (months > 720) throw new RangeError('Enter 60 years or less.');
    const rate = monthlyRate(v.rate, Number(frequency));
    return {
      ...calculateGrowth({
        initial: v.principal,
        monthlyContribution: v.monthly,
        monthlyRate: rate,
        months,
        timing,
      }),
      effectiveRate: ((1 + rate) ** 12 - 1) * 100,
    };
  });

  return (
    <>
      <Split
        inputs={
          <>
            <NumberField {...fields.field('principal')} />
            <NumberField {...fields.field('monthly')} />
            <NumberField {...fields.field('rate')} />
            <SelectField
              label="Interest is added"
              value={frequency}
              options={frequencies}
              onChange={setFrequency}
            />
            <div className="grid grid-cols-2 gap-4">
              <NumberField {...fields.field('years')} />
              <NumberField {...fields.field('months')} />
            </div>
            {values !== null && values.monthly > 0 && (
              <ChoiceField
                label="Monthly amount is added at"
                value={timing}
                options={[
                  { value: 'start', label: 'Start of month' },
                  { value: 'end', label: 'End of month' },
                ]}
                onChange={setTiming}
              />
            )}
          </>
        }
        results={
          <ResultNote
            label="Final amount"
            value={result && money(result.value)}
            error={error}
            rows={
              result
                ? [
                    { label: 'You put in', value: money(result.invested) },
                    { label: 'Interest earned', value: money(result.gain) },
                    { label: 'Effective yearly rate', value: percent(result.effectiveRate) },
                  ]
                : []
            }
          />
        }
      />
      {result && <GrowthResults result={result} gainName="Interest" />}
    </>
  );
}

export default {
  Calculator,
  method: (
    <>
      <p>
        Without monthly additions: final amount = P × (1 + r ÷ n)<sup>n × t</sup>. P is the starting
        amount, r the yearly rate, n how many times a year interest is added, and t the years.
      </p>
      <p>
        With monthly additions, the same rate is converted to an equal monthly rate, (1 + r ÷ n)
        <sup>n ÷ 12</sup> − 1, and the balance is worked out month by month.
      </p>
    </>
  ),
  assumptions: [
    'The rate stays the same for the whole period.',
    'Between interest dates, growth is spread evenly. A bank may pay less for a part period.',
    'Daily means 365 days a year.',
    'Tax, fees and inflation are not included.',
    'Amounts are rounded for display only.',
  ],
  example: (
    <p>
      100,000 at 8% a year, added quarterly for 10 years: 100,000 × 1.02<sup>40</sup> = 220,803.97.
      The interest is 120,803.97.
    </p>
  ),
} satisfies ToolContent;
