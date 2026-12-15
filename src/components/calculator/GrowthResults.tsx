import { useRegion } from '../../app/region';
import type { GrowthResult } from '../../lib/finance/growth';
import { formatMonths } from '../../lib/format/format';
import { DataTable } from './results';
import { StackedBars } from './StackedBars';

interface GrowthResultsProps {
  result: GrowthResult;
  gainName: string;
}

const pointLabel = (month: number) =>
  month % 12 === 0 ? `Year ${month / 12}` : formatMonths(month);

/** Year-by-year chart with the same figures in a table. */
export function GrowthResults({ result, gainName }: GrowthResultsProps) {
  const { money } = useRegion();
  return (
    <>
      <StackedBars
        title="Growth year by year"
        series={['Invested', gainName]}
        bars={result.points.map((point) => ({
          label: pointLabel(point.month),
          values: [point.invested, Math.max(0, point.value - point.invested)],
        }))}
      />
      <DataTable
        summary="Show the figures as a table"
        headings={['Time', 'Invested', gainName, 'Value']}
        rows={result.points.map((point) => [
          pointLabel(point.month),
          money(point.invested, 0),
          money(point.value - point.invested, 0),
          money(point.value, 0),
        ])}
      />
    </>
  );
}
