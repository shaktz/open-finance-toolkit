/** Invented monthly returns in percent, used only as examples. */
export const twoSeries = `Month,Fund,Benchmark
2025-01,2,1
2025-02,-1,-2
2025-03,3,2
2025-04,4,3
2025-05,-2,-1
2025-06,1,2`;

export const oneSeries = '2\n-1\n3\n4\n-2\n1';

export const periodOptions = [
  { value: '12', label: 'Monthly' },
  { value: '52', label: 'Weekly' },
  { value: '252', label: 'Daily' },
  { value: '4', label: 'Quarterly' },
  { value: '1', label: 'Yearly' },
] as const;

export type Periods = (typeof periodOptions)[number]['value'];

/** Few data points give unreliable statistics, so say so next to the result. */
export const sampleNote = (count: number, skipped: number): string =>
  [
    `Based on ${count} returns.`,
    count < 30 ? 'That is a small sample, so treat the result as rough.' : '',
    skipped > 0 ? `${skipped} incomplete rows were left out.` : '',
  ]
    .filter(Boolean)
    .join(' ');
