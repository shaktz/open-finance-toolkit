import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { ChoiceField, NumberField } from '../../components/calculator/fields';
import { ResultNote, Split } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import { calculateDiscount } from '../../lib/finance/discount';

type DiscountType = 'percent' | 'amount';

function Calculator() {
  const { money, percent } = useRegion();
  const [type, setType] = useState<DiscountType>('percent');
  const fields = useFields({
    price: { label: 'Marked price', initial: '2000', unit: 'money', min: 0, max: 1e12 },
    percent: { label: 'Discount', initial: '20', unit: '%', min: 0, max: 100 },
    amount: { label: 'Discount', initial: '400', unit: 'money', min: 0, max: 1e12 },
    extra: {
      label: 'Extra discount',
      hint: 'Taken off the already reduced price, like a coupon.',
      initial: '',
      unit: '%',
      min: 0,
      max: 100,
      optional: true,
    },
    tax: {
      label: 'Tax added at checkout',
      hint: 'Leave blank if the price already includes tax.',
      initial: '',
      unit: '%',
      min: 0,
      max: 100,
      optional: true,
    },
  });

  const { result, error } = attempt(fields.read('price', type, 'extra', 'tax'), (values) => {
    if (type === 'amount' && values.amount > values.price) {
      throw new RangeError('The discount cannot be more than the price.');
    }
    return calculateDiscount({
      price: values.price,
      discount: { type, value: values[type] },
      extraDiscountPercent: values.extra,
      taxPercent: values.tax,
    });
  });

  return (
    <Split
      inputs={
        <>
          <NumberField {...fields.field('price')} />
          <ChoiceField
            label="Discount type"
            value={type}
            options={[
              { value: 'percent', label: 'Percentage' },
              { value: 'amount', label: 'Fixed amount' },
            ]}
            onChange={setType}
          />
          <NumberField key={type} {...fields.field(type)} />
          <NumberField {...fields.field('extra')} />
          <NumberField {...fields.field('tax')} />
        </>
      }
      results={
        <ResultNote
          label="You pay"
          value={result && money(result.finalPrice)}
          error={error}
          rows={
            result
              ? [
                  { label: 'You save (before tax)', value: money(result.saving) },
                  {
                    label: 'Total discount',
                    value: percent(result.effectiveDiscountPercent),
                  },
                  { label: 'Price before tax', value: money(result.priceBeforeTax) },
                  { label: 'Tax', value: money(result.tax) },
                ]
              : []
          }
        />
      }
    />
  );
}

export default {
  Calculator,
  method: (
    <p>
      The first discount comes off the marked price. The extra discount comes off what is left. Tax
      is then added to the reduced price.
    </p>
  ),
  assumptions: [
    'Two discounts are applied one after the other, not added together.',
    'Amounts are rounded to 2 decimal places for display only, so a shop bill may differ slightly.',
    'Shops and countries can differ on whether tax applies before or after a coupon.',
  ],
  example: (
    <p>
      2,000 with 20% off is 1,600. An extra 10% off makes it 1,440, and 5% tax brings it to 1,512.
      The two discounts together equal 28%, not 30%.
    </p>
  ),
} satisfies ToolContent;
