import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { ChoiceField, NumberField } from '../../components/calculator/fields';
import { GrowthResults } from '../../components/calculator/GrowthResults';
import { ResultNote, Split } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import { calculateGrowth, monthlyRate } from '../../lib/finance/growth';

function Calculator() {
  const { money } = useRegion();
  const [timing, setTiming] = useState<'start' | 'end'>('start');
  const [convention, setConvention] = useState<'effective' | 'simple'>('effective');
  const fields = useFields({
    monthly: {
      label: 'Monthly investment (SIP)',
      initial: '1000',
      unit: 'money',
      min: 0,
      max: 1e10,
      optional: true,
    },
    lumpsum: {
      label: 'One-time investment (lumpsum)',
      initial: '',
      unit: 'money',
      min: 0,
      max: 1e12,
      optional: true,
    },
    rate: {
      label: 'Assumed return per year',
      hint: 'Your own assumption. Real returns go up and down.',
      initial: '12',
      unit: '%',
      min: 0,
      max: 50,
    },
    years: { label: 'Years', initial: '10', unit: 'years', min: 1, max: 60, whole: true },
  });

  const { result, error } = attempt(fields.read('monthly', 'lumpsum', 'rate', 'years'), (v) => {
    if (v.monthly === 0 && v.lumpsum === 0) {
      throw new RangeError('Enter a monthly or one-time investment.');
    }
    return calculateGrowth({
      initial: v.lumpsum,
      monthlyContribution: v.monthly,
      monthlyRate: monthlyRate(v.rate, convention === 'effective' ? 1 : 12),
      months: v.years * 12,
      timing,
    });
  });

  return (
    <>
      <Split
        inputs={
          <>
            <NumberField {...fields.field('monthly')} />
            <NumberField {...fields.field('lumpsum')} />
            <NumberField {...fields.field('rate')} />
            <NumberField {...fields.field('years')} />
            <ChoiceField
              label="Monthly investment is made at"
              value={timing}
              options={[
                { value: 'start', label: 'Start of month' },
                { value: 'end', label: 'End of month' },
              ]}
              onChange={setTiming}
            />
            <ChoiceField
              label="How the yearly return is applied"
              hint="Many SIP calculators use rate ÷ 12, which shows a higher result."
              value={convention}
              options={[
                { value: 'effective', label: 'True yearly return' },
                { value: 'simple', label: 'Rate ÷ 12 each month' },
              ]}
              onChange={setConvention}
            />
          </>
        }
        results={
          <ResultNote
            label="Estimated value"
            value={result && money(result.value, 0)}
            error={error}
            rows={
              result
                ? [
                    { label: 'You invest', value: money(result.invested, 0) },
                    { label: 'Estimated gain', value: money(result.gain, 0) },
                  ]
                : []
            }
          >
            <p className="mt-4 text-sm">
              This is what would happen at a steady assumed return. It is not a forecast.
            </p>
          </ResultNote>
        }
      />
      {result && <GrowthResults result={result} gainName="Estimated gain" />}
    </>
  );
}

export default {
  Calculator,
  method: (
    <>
      <p>
        The balance is worked out month by month: the month’s investment is added, then the balance
        grows by the monthly rate. With “End of month”, it grows first.
      </p>
      <p>
        <strong>True yearly return</strong> uses a monthly rate of (1 + r)<sup>1 ÷ 12</sup> − 1, so
        12% a year really grows 100 to 112. <strong>Rate ÷ 12</strong> uses 1% a month, which is
        12.68% a year.
      </p>
    </>
  ),
  assumptions: [
    'The return is the same every month. Real investments rise and fall, and can lose money.',
    'Tax, fund charges, exit loads and inflation are not included.',
    'The monthly amount stays the same throughout.',
    'Amounts are rounded to whole units for display only.',
  ],
  example: (
    <p>
      1,000 a month for 10 years at 12%, invested at the start of each month: you invest 120,000.
      The value is 224,036 with the true yearly return, or 232,339 with rate ÷ 12.
    </p>
  ),
} satisfies ToolContent;
