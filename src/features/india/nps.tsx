import { createCalculator } from '../../components/calculator/createCalculator';
import { LineChart } from '../../components/calculator/LineChart';
import { DataTable } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { indiaReviewed, indiaSources, nps } from '../../data/indiaSchemes';
import { npsAtExit } from '../../lib/finance/india';
import { indiaTool } from './indiaTool';

const Calculator = createCalculator({
  fields: {
    age: { label: 'Your age now', initial: '30', unit: 'years', min: 18, max: 84, whole: true },
    exit: {
      label: 'Age when you take the money',
      initial: '60',
      unit: 'years',
      min: 60,
      max: 85,
      whole: true,
    },
    opening: {
      label: 'NPS balance now',
      initial: '',
      unit: 'money',
      min: 0,
      max: 1e11,
      optional: true,
    },
    monthly: {
      label: 'Paid in every month',
      hint: 'Yours plus your employer’s.',
      initial: '5000',
      unit: 'money',
      min: 0,
      max: 1e8,
    },
    rise: {
      label: 'Yearly increase in that amount',
      initial: '5',
      unit: '%',
      min: 0,
      max: 50,
      optional: true,
    },
    returns: {
      label: 'Return per year',
      hint: 'An assumption. NPS is invested in markets and has no fixed rate.',
      initial: '10',
      unit: '%',
      min: 0,
      max: 30,
    },
    annuity: {
      label: 'Share used to buy a pension',
      hint: 'At least 20%, or 40% for government staff.',
      initial: '40',
      unit: '%',
      min: 0,
      max: 100,
    },
    annuityRate: {
      label: 'Yearly pension rate',
      hint: 'Insurers quote this when you buy. It depends on your age and the type of pension.',
      initial: '6',
      unit: '%',
      min: 0,
      max: 20,
    },
  },
  choices: {
    sector: {
      label: 'Your NPS account',
      initial: 'private',
      options: [
        { value: 'private', label: 'Private or individual' },
        { value: 'government', label: 'Government' },
      ],
    },
  },
  show: () => [
    'sector',
    'age',
    'exit',
    'opening',
    'monthly',
    'rise',
    'returns',
    'annuity',
    'annuityRate',
  ],
  calculate: (v, choice, format) => {
    if (v.exit <= v.age) throw new RangeError('The exit age must be above your age now.');
    const result = npsAtExit({
      years: v.exit - v.age,
      opening: v.opening,
      monthly: v.monthly,
      yearlyRisePercent: v.rise,
      returnPercent: v.returns,
      sector: choice.sector as 'private' | 'government',
      annuityPercent: v.annuity,
      annuityRatePercent: v.annuityRate,
    });
    const money = (value: number) => format.money(value, 0);
    const labels = result.values.map((_, year) => `Age ${v.age + year}`);
    return {
      label: `NPS balance at ${v.exit}`,
      value: money(result.corpus),
      rows: [
        { label: 'Paid in', value: money(result.invested) },
        { label: 'Lump sum', value: money(result.lumpSum) },
        ...(result.taxableLumpSum > 0.5
          ? [{ label: 'Part of the lump sum that is taxable', value: money(result.taxableLumpSum) }]
          : []),
        { label: 'Used to buy a pension', value: money(result.annuity) },
        { label: 'Pension each month, before tax', value: money(result.monthlyPension) },
      ],
      note:
        result.corpus <= nps.fullWithdrawalLimit
          ? 'Up to ₹8 lakh can be taken fully as a lump sum. Only 60% of the balance is tax-free.'
          : 'The pension is taxed as income. It usually does not rise with prices.',
      below: (
        <>
          <LineChart
            title="NPS balance"
            labels={labels}
            series={[{ name: 'Balance', values: result.values }]}
            format={money}
          />
          <DataTable
            summary="Show the figures as a table"
            headings={['Age', 'Balance']}
            rows={result.values.map((value, year) => [labels[year] ?? '', money(value)])}
          />
        </>
      ),
    };
  },
});

export default {
  Calculator: indiaTool(Calculator, 'Uses the exit rules in force since December 2025.'),
  method: (
    <p>
      Each month the balance grows by (1 + return)<sup>1 ÷ 12</sup> − 1, and then your payment is
      added. At exit, the share you choose buys a pension: monthly pension = that amount × yearly
      rate ÷ 12. The rest is the lump sum. Of the whole balance, up to 60% as a lump sum is
      tax-free.
    </p>
  ),
  assumptions: [
    'The return is the same every year, after fees. Real returns move with markets and can be negative.',
    'Private accounts may take up to 80% as a lump sum, but the tax law still frees only 60% of the balance.',
    'Between ₹8 lakh and ₹12 lakh there is one more choice: up to ₹6 lakh as a lump sum and the rest in instalments over at least 6 years. It is not shown here.',
    'Leaving before 60, the Unified Pension Scheme for government staff and NPS Vatsalya are not covered.',
    'Tax deductions for paying in are not included.',
  ],
  example: (
    <p>
      Paying in ₹5,000 a month from 30, with 5% more each year and a 10% return, gives ₹1,64,62,539
      at 60. Using 40% at a 6% rate pays a pension of ₹32,925 a month.
    </p>
  ),
  sources: indiaSources.nps,
  sourcesReviewed: indiaReviewed,
} satisfies ToolContent;
