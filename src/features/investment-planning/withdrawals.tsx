import { createCalculator } from '../../components/calculator/createCalculator';
import { LineChart } from '../../components/calculator/LineChart';
import { DataTable } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { regularWithdrawals } from '../../lib/finance/withdrawals';
import { formatMonths } from '../../lib/format/format';

const Calculator = createCalculator({
  fields: {
    savings: { label: 'Money invested now', initial: '500000', unit: 'money', min: 1, max: 1e12 },
    withdrawal: {
      label: 'Taken out every month',
      initial: '3000',
      unit: 'money',
      min: 0,
      max: 1e10,
    },
    rise: {
      label: 'Yearly increase in the withdrawal',
      hint: 'Use your inflation estimate to keep the same buying power.',
      initial: '3',
      unit: '%',
      min: 0,
      max: 50,
    },
    returns: { label: 'Return per year', initial: '7', unit: '%', min: 0, max: 50 },
    years: {
      label: 'Years it should last',
      initial: '25',
      unit: 'years',
      min: 1,
      max: 60,
      whole: true,
    },
  },
  show: () => ['savings', 'withdrawal', 'rise', 'returns', 'years'],
  calculate: (v, _choice, { money }) => {
    const result = regularWithdrawals({
      savings: v.savings,
      monthlyWithdrawal: v.withdrawal,
      returnPercent: v.returns,
      yearlyRisePercent: v.rise,
      years: v.years,
    });
    const { lastsMonths } = result;
    const runsOut = lastsMonths !== null && lastsMonths < v.years * 12;
    const labels = result.balances.map((_, year) => (year === 0 ? 'Today' : `Year ${year}`));
    return {
      label: runsOut ? 'The money runs out after' : `Money left after ${v.years} years`,
      value: runsOut ? formatMonths(lastsMonths) : money(result.left, 0),
      rows: [
        { label: 'Total taken out', value: money(result.withdrawn, 0) },
        {
          label: `Most you could start with for ${v.years} years`,
          value: `${money(result.highestWithdrawal)} a month`,
        },
        ...(runsOut
          ? []
          : [
              {
                label: 'Lasts in total',
                value: lastsMonths === null ? 'More than 60 years' : formatMonths(lastsMonths),
              },
            ]),
      ],
      note: 'A steady return is assumed. Bad years near the start can empty the money much sooner.',
      below: (
        <>
          <LineChart
            title="Money left"
            labels={labels}
            series={[{ name: 'Money left', values: result.balances }]}
            format={(value) => money(value, 0)}
            initial={0}
          />
          <DataTable
            summary="Show the figures as a table"
            headings={['Time', 'Money left']}
            rows={result.balances.map((balance, year) => [labels[year] ?? '', money(balance, 0)])}
          />
        </>
      ),
    };
  },
});

export default {
  Calculator,
  method: (
    <p>
      Each month the money grows by (1 + return)<sup>1 ÷ 12</sup> − 1, and then the withdrawal is
      taken out. The withdrawal goes up once a year. The highest starting amount is the one that
      leaves exactly nothing at the end of the years you chose.
    </p>
  ),
  assumptions: [
    'The return is the same every year, after fees. Real returns change and can be negative.',
    'Tax on withdrawals and exit charges are not included.',
    'To see a range of good and bad markets, use the Monte Carlo Retirement Simulator.',
  ],
  example: (
    <p>
      From 500,000 earning 7%, taking 3,000 a month that rises 3% a year lasts 20 years and 3
      months. To last 25 years, the first withdrawals could be at most 2,630.10.
    </p>
  ),
} satisfies ToolContent;
