import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { ChoiceField, NumberField } from '../../components/calculator/fields';
import { ResultNote, Split } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import { regions } from '../../config/regions';
import { salesTax, salesTaxReviewed } from '../../data/salesTaxRates';
import { calculateSalesTax } from '../../lib/finance/salesTax';

type Supply = 'unsure' | 'within' | 'between';

function Calculator() {
  const { region, money, number } = useRegion();
  const info = salesTax[region];
  const [mode, setMode] = useState<'add' | 'remove'>('add');
  const [supply, setSupply] = useState<Supply>('unsure');
  const fields = useFields({
    amount: { label: 'Amount', initial: '1000', unit: 'money', min: 0, max: 1e12 },
    rate: {
      label: `${info.taxName} rate`,
      hint: info.note,
      initial: String(
        info.presets.find((preset) => preset.label === 'Standard')?.rate ??
          info.presets[0]?.rate ??
          '',
      ),
      unit: '%',
      min: 0,
      max: 100,
    },
  });
  const { result, error } = attempt(fields.read('amount', 'rate'), ({ amount, rate }) =>
    calculateSalesTax({ amount, ratePercent: rate, mode }),
  );

  const taxRows = (halves: readonly [number, number], tax: number) => {
    if (region === 'IN' && supply === 'within') {
      return [
        { label: 'CGST', value: money(halves[0]) },
        { label: 'SGST or UTGST', value: money(halves[1]) },
      ];
    }
    const name = region === 'IN' && supply === 'between' ? 'IGST' : info.taxName;
    return [{ label: name, value: money(tax) }];
  };

  return (
    <Split
      inputs={
        <>
          <ChoiceField
            label="What do you want to do?"
            value={mode}
            options={[
              { value: 'add', label: 'Add tax' },
              { value: 'remove', label: 'Take tax out' },
            ]}
            onChange={setMode}
          />
          <NumberField {...fields.field('amount')} />
          <div>
            <NumberField {...fields.field('rate')} />
            {info.presets.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {info.presets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => fields.set('rate', String(preset.rate))}
                    className="min-h-11 rounded-full border border-field px-4 text-sm hover:bg-surface"
                  >
                    {preset.label} {number(preset.rate)}%
                  </button>
                ))}
              </div>
            )}
          </div>
          {region === 'IN' && (
            <ChoiceField
              label="Where is the supply?"
              hint="This changes how the tax is split, not the total."
              value={supply}
              options={[
                { value: 'unsure', label: 'Just show the total' },
                { value: 'within', label: 'Within one state' },
                { value: 'between', label: 'Between states' },
              ]}
              onChange={setSupply}
            />
          )}
        </>
      }
      results={
        <ResultNote
          label={mode === 'add' ? 'Total with tax' : 'Amount before tax'}
          value={result && money(mode === 'add' ? result.total : result.net)}
          error={error}
          rows={
            result
              ? [
                  { label: 'Amount before tax', value: money(result.net) },
                  ...taxRows(result.halves, result.tax),
                  { label: 'Total with tax', value: money(result.total) },
                ]
              : []
          }
        />
      }
    />
  );
}

/** Starts again when the country changes, so one country's rate is never used for another. */
function CalculatorByRegion() {
  const { region } = useRegion();
  return (
    <>
      <p className="mb-5">
        Showing <strong>{regions[region].name}</strong>. Change the country at the top of the page.
      </p>
      <Calculator key={region} />
    </>
  );
}

export default {
  Calculator: CalculatorByRegion,
  method: (
    <ul>
      <li>Add tax: amount × rate ÷ 100, added to the amount</li>
      <li>Take tax out: total × 100 ÷ (100 + rate)</li>
      <li>
        India: a supply within one state is split equally into CGST and SGST (or UTGST). A supply
        between states has one tax, IGST, at the full rate. You choose; the tool does not guess.
      </li>
    </ul>
  ),
  assumptions: [
    'Amounts are rounded to 2 decimal places, and amount plus tax always equals the total.',
    'If the tax cannot be halved exactly, CGST is shown 0.01 higher than SGST.',
    'The rate buttons are general rates. The right rate depends on the item, and exemptions are not covered.',
    'Other charges, such as import duty, are not included.',
  ],
  example: (
    <p>
      1,000 plus 18% tax is 180 tax and 1,180 in total. Going back, 1,180 × 100 ÷ 118 = 1,000.
      Taking 18% off 1,180 would give 967.60, which is wrong.
    </p>
  ),
  sources: Object.values(salesTax).flatMap((info) => info.sources),
  sourcesReviewed: salesTaxReviewed,
} satisfies ToolContent;
