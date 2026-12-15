import { createCalculator } from '../../components/calculator/createCalculator';
import { LineChart } from '../../components/calculator/LineChart';
import { DataTable } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { earlyRetirement } from '../../lib/finance/withdrawals';
import { formatMonths } from '../../lib/format/format';

const Calculator = createCalculator({
  fields: {
    age: { label: 'Your age', initial: '30', min: 0, max: 100, whole: true },
    spending: {
      label: 'Yearly spending once you stop working',
      hint: 'In today’s prices. Include health costs and tax.',
      initial: '40000',
      unit: 'money',
      min: 1,
      max: 1e11,
    },
    savings: { label: 'Invested now', initial: '50000', unit: 'money', min: 0, max: 1e12 },
    monthly: {
      label: 'Invested every month',
      hint: 'You would raise this with inflation each year.',
      initial: '2000',
      unit: 'money',
      min: 0,
      max: 1e10,
    },
    returns: { label: 'Return per year', initial: '8', unit: '%', min: 0, max: 50 },
    inflation: { label: 'Inflation per year', initial: '3', unit: '%', min: 0, max: 50 },
    withdrawal: {
      label: 'Share you would withdraw each year',
      hint: '4% is a common starting point. A lower share is safer for a long retirement.',
      initial: '4',
      unit: '%',
      min: 0.5,
      max: 20,
    },
  },
  show: () => ['age', 'spending', 'savings', 'monthly', 'returns', 'inflation', 'withdrawal'],
  calculate: (v, _choice, { money, percent }) => {
    const result = earlyRetirement({
      age: v.age,
      yearlySpending: v.spending,
      savings: v.savings,
      monthlyInvestment: v.monthly,
      returnPercent: v.returns,
      inflationPercent: v.inflation,
      withdrawalPercent: v.withdrawal,
    });
    const { months, targetThen } = result;
    const labels = result.values.map((_, year) => `Age ${v.age + year}`);
    return {
      label: months === null ? 'With these numbers' : 'You could stop working at about age',
      value: months === null ? 'Not within 60 years' : String(v.age + Math.floor(months / 12)),
      rows: [
        { label: 'Amount needed, in today’s money', value: money(result.target, 0) },
        ...(months !== null
          ? [
              {
                label: 'Time to get there',
                value: months === 0 ? 'Already there' : formatMonths(months),
              },
            ]
          : []),
        ...(targetThen !== null && months !== 0
          ? [{ label: 'Same amount in future money', value: money(targetThen, 0) }]
          : []),
        { label: 'Return after inflation', value: percent(result.realReturnPercent) },
      ],
      note: 'Small changes in return or spending can move this by many years. Try a lower return too.',
      below: (
        <>
          <LineChart
            title="Savings in today’s money"
            labels={labels}
            series={[
              { name: 'Savings', values: result.values },
              { name: 'Amount needed', values: result.values.map(() => result.target) },
            ]}
            format={(value) => money(value, 0)}
          />
          <DataTable
            summary="Show the figures as a table"
            headings={['Age', 'Savings']}
            rows={result.values.map((value, year) => [labels[year] ?? '', money(value, 0)])}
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
      Amount needed = yearly spending ÷ withdrawal share. At 4% that is 25 times your spending.
      Savings then grow month by month at the return after inflation, (1 + return) ÷ (1 + inflation)
      − 1, with your investment added at the end of each month, until they reach that amount.
    </p>
  ),
  assumptions: [
    'The 4% figure comes from studies of past US markets over about 30 years. Other countries and longer retirements may need a lower share.',
    'Returns and inflation are steady. Fees and tax on investments are not included, so use a return after both.',
    'State or workplace pensions are not included. They can lower what you need later in life.',
  ],
  example: (
    <p>
      Spending 40,000 a year at 4% needs 1,000,000. Starting at 30 with 50,000 and adding 2,000 a
      month, at 8% return and 3% inflation, takes 21 years and 1 month.
    </p>
  ),
} satisfies ToolContent;
