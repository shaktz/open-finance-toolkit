import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { NumberField } from '../../components/calculator/fields';
import { DataTable, ResultNote, Split } from '../../components/calculator/results';
import { useRows } from '../../components/calculator/rows';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import { payOffDebts } from '../../lib/finance/debt';
import { formatMonths } from '../../lib/format/format';

function Calculator() {
  const { money } = useRegion();
  const fields = useFields({
    extra: {
      label: 'Extra you can pay each month',
      hint: 'On top of all the minimum payments.',
      initial: '200',
      unit: 'money',
      min: 0,
      max: 1e10,
      optional: true,
    },
  });
  const { editor, read } = useRows({
    item: 'Debt',
    text: { name: { label: 'Name' } },
    numbers: {
      balance: { label: 'Amount owed', unit: 'money', min: 0, max: 1e11 },
      rate: { label: 'Interest rate per year', unit: '%', min: 0, max: 200 },
      minimum: { label: 'Minimum monthly payment', unit: 'money', min: 0, max: 1e10 },
    },
    initial: [
      { name: 'Credit card', balance: '5000', rate: '24', minimum: '150' },
      { name: 'Personal loan', balance: '2000', rate: '12', minimum: '60' },
    ],
  });
  const rows = read();
  const extra = fields.read('extra');
  const { result, error } = attempt(rows && extra ? { rows, extra } : null, (input) => {
    const debts = input.rows.map((row) => ({
      name: row.name,
      balance: row.balance ?? 0,
      ratePercent: row.rate ?? 0,
      minimum: row.minimum ?? 0,
    }));
    return {
      avalanche: payOffDebts(debts, input.extra.extra, 'avalanche'),
      snowball: payOffDebts(debts, input.extra.extra, 'snowball'),
    };
  });
  const difference = result ? result.snowball.totalInterest - result.avalanche.totalInterest : 0;

  return (
    <>
      <Split
        inputs={
          <>
            {editor}
            <NumberField {...fields.field('extra')} />
          </>
        }
        results={
          <div className="grid gap-5">
            <ResultNote
              label="Highest rate first (avalanche)"
              value={result && formatMonths(result.avalanche.months)}
              error={error}
              rows={
                result
                  ? [
                      { label: 'Total interest', value: money(result.avalanche.totalInterest) },
                      {
                        label: 'Order',
                        value: result.avalanche.order.map((debt) => debt.name).join(', '),
                      },
                    ]
                  : []
              }
            />
            {result && (
              <ResultNote
                label="Smallest amount first (snowball)"
                value={formatMonths(result.snowball.months)}
                rows={[
                  { label: 'Total interest', value: money(result.snowball.totalInterest) },
                  {
                    label: 'Order',
                    value: result.snowball.order.map((debt) => debt.name).join(', '),
                  },
                ]}
              />
            )}
            {result && (
              <p>
                {Math.abs(difference) < 0.005
                  ? 'Both ways cost the same here.'
                  : `Highest rate first costs ${money(difference)} less interest. Smallest first clears a whole debt sooner, which some people find easier to stick to.`}
              </p>
            )}
          </div>
        }
      />
      {result && (
        <DataTable
          summary="Show when each debt is cleared"
          headings={['Debt', 'Highest rate first', 'Smallest first']}
          rows={result.avalanche.order.map((debt, index) => [
            `${index + 1}. ${debt.name}`,
            formatMonths(debt.month),
            formatMonths(
              result.snowball.order.find((other) => other.name === debt.name)?.month ?? debt.month,
            ),
          ])}
        />
      )}
    </>
  );
}

export default {
  Calculator,
  method: (
    <p>
      Each month, interest of rate ÷ 12 is added to every debt, then every minimum is paid. All the
      money left goes to one target debt. When a debt is cleared, its minimum moves to the next
      target, so you pay the same total every month until the end.
    </p>
  ),
  assumptions: [
    'No new borrowing, fees or penalties, and the rates do not change.',
    'Minimum payments stay fixed. Card companies often lower them as the balance falls.',
    'Lenders can calculate interest daily or apply payments differently, so real figures will differ.',
    'Ask your lender about early repayment charges before paying extra.',
  ],
  example: (
    <p>
      5,000 at 24% (minimum 150) and 2,000 at 12% (minimum 60), with 200 extra a month. Both ways
      take 21 months. Highest rate first costs 1,256.15 in interest, and smallest first costs
      1,518.60.
    </p>
  ),
} satisfies ToolContent;
