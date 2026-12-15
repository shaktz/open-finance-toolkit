import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { createCalculator } from '../../components/calculator/createCalculator';
import { ChoiceField } from '../../components/calculator/fields';
import { ResultNote, Split } from '../../components/calculator/results';
import { useRows } from '../../components/calculator/rows';
import type { ToolContent } from '../../components/calculator/types';
import { cagr, dayNumber, xirr } from '../../lib/finance/returns';

const Cagr = createCalculator({
  fields: {
    begin: { label: 'Value at the start', initial: '100000', unit: 'money', min: 0.01, max: 1e12 },
    end: { label: 'Value at the end', initial: '250000', unit: 'money', min: 0, max: 1e12 },
    years: {
      label: 'Time between them',
      hint: 'Decimals are fine, like 2.5.',
      initial: '7',
      unit: 'years',
      min: 0.01,
      max: 200,
    },
  },
  show: () => ['begin', 'end', 'years'],
  calculate: ({ begin, end, years }, _choice, { money, percent }) => ({
    label: 'Yearly growth (CAGR)',
    value: percent(cagr(begin, end, years)),
    rows: [
      { label: 'Total change', value: percent((end / begin - 1) * 100) },
      { label: 'Gain or loss', value: money(end - begin) },
    ],
    note:
      years < 1
        ? 'Under one year, this stretches a short result over a full year and can mislead.'
        : undefined,
  }),
});

function Xirr() {
  const { percent, money } = useRegion();
  const { editor, read } = useRows({
    item: 'Cash flow',
    text: { date: { label: 'Date', type: 'date' } },
    numbers: { amount: { label: 'Amount', unit: 'money', min: -1e12, max: 1e12 } },
    initial: [
      { date: '2023-01-01', amount: '-10000' },
      { date: '2023-07-01', amount: '-5000' },
      { date: '2024-07-01', amount: '2000' },
      { date: '2025-12-31', amount: '17500' },
    ],
    minimum: 2,
  });
  const rows = read();
  const { result, error } = attempt(rows, (items) => {
    const flows = items.map((row) => ({ day: dayNumber(row.date) ?? 0, amount: row.amount ?? 0 }));
    return {
      rate: xirr(flows),
      paid: flows.reduce((sum, { amount }) => sum - Math.min(0, amount), 0),
      received: flows.reduce((sum, { amount }) => sum + Math.max(0, amount), 0),
    };
  });
  return (
    <Split
      inputs={
        <>
          <p>
            Use a <strong>minus sign for money you put in</strong>. Money you got back is positive.
            Add today’s value as the last positive amount if you still own the investment.
          </p>
          {editor}
        </>
      }
      results={
        <ResultNote
          label="Yearly return (XIRR)"
          value={result && percent(result.rate)}
          error={error}
          rows={
            result
              ? [
                  { label: 'You put in', value: money(result.paid) },
                  { label: 'You got back', value: money(result.received) },
                  { label: 'Gain or loss', value: money(result.received - result.paid) },
                ]
              : []
          }
        />
      }
    />
  );
}

function Calculator() {
  const [mode, setMode] = useState<'cagr' | 'xirr'>('cagr');
  return (
    <div className="grid gap-5">
      <ChoiceField
        label="What do you have?"
        value={mode}
        options={[
          { value: 'cagr', label: 'One start and one end value' },
          { value: 'xirr', label: 'Several dated amounts' },
        ]}
        onChange={setMode}
      />
      {mode === 'cagr' ? <Cagr /> : <Xirr />}
    </div>
  );
}

export default {
  Calculator,
  method: (
    <>
      <p>
        CAGR = (end ÷ start)<sup>1 ÷ years</sup> − 1. It is the steady yearly growth between two
        values.
      </p>
      <p>
        XIRR is the yearly rate that makes all cash flows cancel out once each is adjusted for its
        date: the sum of amount ÷ (1 + rate)<sup>days ÷ 365</sup> equals zero. The tool scans the
        possible rates and then narrows in on the answer.
      </p>
    </>
  ),
  assumptions: [
    'Use XIRR when money went in or out at different times, as with a SIP. CAGR would be wrong there.',
    'XIRR counts actual days and a 365-day year, as common spreadsheets do.',
    'Some patterns of amounts have no valid rate or more than one. The tool says so instead of choosing one.',
    'Past growth does not predict future growth.',
  ],
  example: (
    <p>
      100,000 growing to 250,000 in 7 years is 13.99% a year. For XIRR, paying 10,000 on 1 January
      2008 and getting back 2,750 on 1 March 2008, 4,250 on 30 October 2008, 3,250 on 15 February
      2009 and 2,750 on 1 April 2009 gives 37.34%.
    </p>
  ),
} satisfies ToolContent;
