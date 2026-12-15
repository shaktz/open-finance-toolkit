import { useId, useState } from 'react';
import { attempt } from '../../components/calculator/attempt';
import { NumberField, SelectField } from '../../components/calculator/fields';
import { ResultNote, Split } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';

const codes = [
  'AED',
  'AUD',
  'BDT',
  'BRL',
  'CAD',
  'CHF',
  'CNY',
  'DKK',
  'EUR',
  'GBP',
  'HKD',
  'IDR',
  'INR',
  'JPY',
  'KRW',
  'KWD',
  'LKR',
  'MXN',
  'MYR',
  'NOK',
  'NPR',
  'NZD',
  'PHP',
  'PKR',
  'QAR',
  'SAR',
  'SEK',
  'SGD',
  'THB',
  'TRY',
  'USD',
  'VND',
  'ZAR',
];

const names = new Intl.DisplayNames('en', { type: 'currency' });
const options = codes.map((code) => ({ value: code, label: `${code}: ${names.of(code) ?? code}` }));

const show = (value: number, currency: string) =>
  new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' }).format(
    value,
  );

const showRate = (value: number) =>
  new Intl.NumberFormat('en', { maximumSignificantDigits: 7 }).format(value);

function Calculator() {
  const dateId = useId();
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('INR');
  const [date, setDate] = useState('');
  const fields = useFields({
    amount: { label: 'Amount', initial: '100', min: 0, max: 1e12 },
    rate: {
      label: `Exchange rate: 1 ${from} in ${to}`,
      hint: 'You enter this. Copy the rate your bank or card offers.',
      initial: '',
      min: 0.00000001,
      max: 1e9,
    },
  });
  const { result, error } = attempt(fields.read('amount', 'rate'), ({ amount, rate }) => {
    if (from === to) throw new RangeError('Choose two different currencies.');
    return { converted: amount * rate, amount, inverse: 1 / rate };
  });
  // A rate belongs to one pair, so it must not survive a change of currency.
  const change = (set: (code: string) => void) => (code: string) => {
    set(code);
    fields.set('rate', '');
    setDate('');
  };

  return (
    <Split
      inputs={
        <>
          <NumberField {...fields.field('amount')} />
          <SelectField label="From" value={from} options={options} onChange={change(setFrom)} />
          <SelectField label="To" value={to} options={options} onChange={change(setTo)} />
          <NumberField {...fields.field('rate')} />
          <div>
            <label htmlFor={dateId} className="block font-semibold">
              Date of this rate <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id={dateId}
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-field bg-surface px-3 text-lg"
            />
          </div>
        </>
      }
      results={
        <ResultNote
          label={result ? `${show(result.amount, from)} is` : ''}
          value={result && show(result.converted, to)}
          error={error ?? 'Enter today’s exchange rate to see the result.'}
          rows={result ? [{ label: `1 ${to}`, value: `${showRate(result.inverse)} ${from}` }] : []}
        >
          <p className="mt-4 text-sm">
            This uses the rate you typed{date ? `, dated ${date}` : ''}. It is not a live rate and
            may be out of date.
          </p>
        </ResultNote>
      }
    />
  );
}

export default {
  Calculator,
  method: (
    <p>Converted amount = amount × the exchange rate you enter. The reverse rate is 1 ÷ rate.</p>
  ),
  assumptions: [
    'No live rates are loaded, because that would mean contacting another company’s server.',
    'Banks, cards and exchange counters add a margin or fee, so the rate you get is usually worse than the one in the news.',
  ],
  example: <p>If 1 USD is 90 INR, then 100 USD is 9,000 INR and 1 INR is about 0.0111 USD.</p>,
} satisfies ToolContent;
