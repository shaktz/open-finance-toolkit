import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { ResultNote, Split } from '../../components/calculator/results';
import { useRows } from '../../components/calculator/rows';
import type { ToolContent } from '../../components/calculator/types';
import { downloadCsv, toCsv } from '../../lib/format/csv';
import { groupHoldings } from '../../lib/finance/portfolio';

const amount = { label: 'Amount', unit: 'money', min: 0, max: 1e12 } as const;

function Calculator() {
  const { money } = useRegion();
  const assets = useRows({
    item: 'Asset',
    text: { name: { label: 'Type' } },
    numbers: { amount },
    initial: [
      { name: 'Cash and bank', amount: '15000' },
      { name: 'Investments', amount: '60000' },
      { name: 'Home', amount: '250000' },
    ],
    minimum: 0,
  });
  const debts = useRows({
    item: 'Debt',
    text: { name: { label: 'Type' } },
    numbers: { amount },
    initial: [
      { name: 'Home loan', amount: '180000' },
      { name: 'Credit card', amount: '2000' },
    ],
    minimum: 0,
  });
  const [assetRows, debtRows] = [assets.read(), debts.read()];
  const { result, error } = attempt(
    assetRows && debtRows ? { assetRows, debtRows } : null,
    (rows) => {
      const group = (items: typeof rows.assetRows) =>
        groupHoldings(
          items.map((row) => ({ name: row.name, value: row.amount ?? 0, targetPercent: null })),
        );
      const sum = (items: { value: number }[]) =>
        items.reduce((total, row) => total + row.value, 0);
      const owned = group(rows.assetRows);
      const owed = group(rows.debtRows);
      return { owned, owed, assets: sum(owned), debts: sum(owed), net: sum(owned) - sum(owed) };
    },
  );

  const save = () => {
    if (!result) return;
    downloadCsv(
      'net-worth.csv',
      toCsv([
        ['Type', 'Name', 'Amount'],
        ...result.owned.map((row) => ['Asset', row.name, row.value]),
        ...result.owed.map((row) => ['Debt', row.name, row.value]),
        ['Total', 'Net worth', result.net],
      ]),
    );
  };

  return (
    <Split
      inputs={
        <>
          <h2 className="text-2xl font-semibold">What you own</h2>
          {assets.editor}
          <h2 className="text-2xl font-semibold">What you owe</h2>
          {debts.editor}
        </>
      }
      results={
        <ResultNote
          label="Net worth"
          value={result && money(result.net)}
          error={error}
          rows={
            result
              ? [
                  { label: 'Total owned', value: money(result.assets) },
                  { label: 'Total owed', value: money(result.debts) },
                  ...result.owned.map((row) => ({ label: row.name, value: money(row.value) })),
                  ...result.owed.map((row) => ({ label: row.name, value: money(-row.value) })),
                ]
              : []
          }
        >
          <button
            type="button"
            onClick={save}
            className="mt-5 min-h-11 rounded-full border border-ink px-5 font-semibold hover:bg-surface"
          >
            Save as a CSV file
          </button>
          <p className="mt-2 text-sm">
            The file is made in your browser and saved to your device. Anyone with the file can read
            it.
          </p>
        </ResultNote>
      }
    />
  );
}

export default {
  Calculator,
  method: <p>Net worth = total of everything you own − total of everything you owe.</p>,
  assumptions: [
    'Use what you could sell each asset for today, not what you paid.',
    'Use the amount left on each debt, not the original loan.',
    'Rows with the same name are added together. Selling costs and tax are not included.',
    'Nothing is remembered when you leave the page. Save the file if you want to compare later.',
  ],
  example: <p>Owning 325,000 in total and owing 182,000 gives a net worth of 143,000.</p>,
} satisfies ToolContent;
