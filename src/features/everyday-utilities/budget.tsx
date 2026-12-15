import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { NumberField } from '../../components/calculator/fields';
import { ResultNote, Split } from '../../components/calculator/results';
import { useRows } from '../../components/calculator/rows';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import { downloadCsv, toCsv } from '../../lib/format/csv';

const columns = {
  text: { name: { label: 'Name' } },
  numbers: { amount: { label: 'Monthly amount', unit: 'money', min: 0, max: 1e11 } },
  minimum: 0,
} as const;

const share = { unit: '%', min: 0, max: 100 } as const;

function Calculator() {
  const { money, percent } = useRegion();
  const fields = useFields({
    income: {
      label: 'Monthly income after tax',
      initial: '4000',
      unit: 'money',
      min: 1,
      max: 1e11,
    },
    needs: { label: 'Needs', initial: '50', ...share },
    wants: { label: 'Wants', initial: '30', ...share },
    savings: { label: 'Savings', initial: '20', ...share },
  });
  const needs = useRows({
    ...columns,
    item: 'Need',
    initial: [
      { name: 'Rent or home loan', amount: '1200' },
      { name: 'Food', amount: '450' },
      { name: 'Bills and travel', amount: '400' },
    ],
  });
  const wants = useRows({
    ...columns,
    item: 'Want',
    initial: [
      { name: 'Eating out', amount: '250' },
      { name: 'Fun and shopping', amount: '350' },
    ],
  });
  const savings = useRows({
    ...columns,
    item: 'Saving',
    initial: [
      { name: 'Emergency fund', amount: '300' },
      { name: 'Investments', amount: '400' },
    ],
  });

  const values = fields.read('income', 'needs', 'wants', 'savings');
  const [needRows, wantRows, savingRows] = [needs.read(), wants.read(), savings.read()];
  const ready =
    values && needRows && wantRows && savingRows
      ? { values, needRows, wantRows, savingRows }
      : null;
  const { result, error } = attempt(ready, (input) => {
    const { income, ...plan } = input.values;
    const planned = plan.needs + plan.wants + plan.savings;
    if (Math.abs(planned - 100) > 0.001) {
      throw new RangeError(`Your plan adds up to ${percent(planned)}. Make it 100%.`);
    }
    const groups = [
      { name: 'Needs', target: plan.needs, rows: input.needRows },
      { name: 'Wants', target: plan.wants, rows: input.wantRows },
      { name: 'Savings', target: plan.savings, rows: input.savingRows },
    ].map(({ name, target, rows }) => {
      const total = rows.reduce((sum, row) => sum + (row.amount ?? 0), 0);
      return { name, rows, total, target: (income * target) / 100, share: (total / income) * 100 };
    });
    return { income, groups, left: income - groups.reduce((sum, group) => sum + group.total, 0) };
  });

  const save = () => {
    if (!result) return;
    downloadCsv(
      'monthly-budget.csv',
      toCsv([
        ['Group', 'Name', 'Monthly amount'],
        ['Income', 'Income after tax', result.income],
        ...result.groups.flatMap((group) =>
          group.rows.map((row) => [group.name, row.name, row.amount ?? 0]),
        ),
        ['Total', 'Left over', result.left],
      ]),
    );
  };

  const compare = (total: number, target: number) => {
    const gap = total - target;
    if (Math.abs(gap) < 0.005) return 'on plan';
    return `${money(Math.abs(gap), 0)} ${gap > 0 ? 'above' : 'below'} plan`;
  };

  return (
    <Split
      inputs={
        <>
          <NumberField {...fields.field('income')} />
          <h2 className="text-2xl font-semibold">Needs</h2>
          {needs.editor}
          <h2 className="text-2xl font-semibold">Wants</h2>
          {wants.editor}
          <h2 className="text-2xl font-semibold">Savings and extra debt payments</h2>
          {savings.editor}
          <fieldset>
            <legend className="text-2xl font-semibold">Your plan</legend>
            <p className="text-sm text-muted">
              50, 30 and 20 is a simple starting point. Change it to suit your life.
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <NumberField {...fields.field('needs')} />
              <NumberField {...fields.field('wants')} />
              <NumberField {...fields.field('savings')} />
            </div>
          </fieldset>
        </>
      }
      results={
        <ResultNote
          label={
            result && result.left < 0
              ? 'You plan to spend more than you earn by'
              : 'Left over each month'
          }
          value={result && money(Math.abs(result.left))}
          error={error}
          rows={
            result
              ? result.groups.map((group) => ({
                  label: `${group.name}: ${percent(group.share, 1)} of income`,
                  value: `${money(group.total, 0)} (${compare(group.total, group.target)})`,
                }))
              : []
          }
        >
          {result && result.left > 0 && (
            <p className="mt-4 text-sm">Give the money left over a job, such as savings or debt.</p>
          )}
          <button
            type="button"
            onClick={save}
            className="mt-5 min-h-11 rounded-full border border-ink px-5 font-semibold hover:bg-surface"
          >
            Save as a CSV file
          </button>
          <p className="mt-2 text-sm">The file is made in your browser and saved to your device.</p>
        </ResultNote>
      }
    />
  );
}

export default {
  Calculator,
  method: (
    <p>
      Left over = income − needs − wants − savings. Each group is compared with your plan: income ×
      the share you chose for that group.
    </p>
  ),
  assumptions: [
    'Turn yearly costs into monthly ones by dividing by 12. Multiply weekly costs by 52 and divide by 12.',
    'The 50, 30 and 20 split is a rule of thumb, not a target everyone can meet. High rent alone can break it.',
    'Put minimum debt payments under needs, and anything extra under savings.',
    'Nothing is remembered when you leave the page. Save the file to keep it.',
  ],
  example: (
    <p>
      With an income of 4,000, needs of 2,050, wants of 600 and savings of 700, you have 650 left
      over. Needs are 51.3% of income, which is 50 above a 50% plan.
    </p>
  ),
} satisfies ToolContent;
