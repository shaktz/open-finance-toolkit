import type { useRegion } from '../../app/region';
import { LineChart } from '../../components/calculator/LineChart';
import { DataTable } from '../../components/calculator/results';

export const timing = {
  label: 'When do you deposit?',
  hint: 'A deposit made after the 5th earns no interest for that month.',
  select: true,
  initial: 'april',
  options: [
    { value: 'april', label: 'Once a year, by 5 April' },
    { value: 'monthly', label: 'Every month, by the 5th' },
    { value: 'march', label: 'Once a year, late in March' },
  ],
};

/** Chart and table of the balance at the end of each year. */
export function YearlyBalances({
  balances,
  paidIn,
  format,
}: {
  balances: readonly number[];
  /** Total paid in by the end of each year. */
  paidIn: (year: number) => number;
  format: ReturnType<typeof useRegion>;
}) {
  const money = (value: number) => format.money(value, 0);
  const labels = balances.map((_, index) => `Year ${index + 1}`);
  const paid = balances.map((_, index) => paidIn(index + 1));
  return (
    <>
      <LineChart
        title="Balance at the end of each year"
        labels={labels}
        series={[
          { name: 'Balance', values: balances },
          { name: 'Paid in', values: paid },
        ]}
        format={money}
      />
      <DataTable
        summary="Show the figures as a table"
        headings={['Year', 'Paid in', 'Balance']}
        rows={balances.map((balance, index) => [
          String(index + 1),
          money(paid[index] ?? 0),
          money(balance),
        ])}
      />
    </>
  );
}
