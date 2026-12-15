import { useState } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from '../../components/calculator/attempt';
import { ChoiceField, NumberField, SelectField } from '../../components/calculator/fields';
import { DataTable, ResultNote, Split } from '../../components/calculator/results';
import { StackedBars } from '../../components/calculator/StackedBars';
import type { ToolContent } from '../../components/calculator/types';
import { useFields } from '../../components/calculator/useFields';
import { monthlyRate } from '../../lib/finance/growth';
import { calculateLoan, MAX_LOAN_MONTHS, type Prepayment } from '../../lib/finance/loan';
import { formatMonths } from '../../lib/format/format';

type Repeat = 'none' | Prepayment['repeat'];

function Calculator() {
  const { money } = useRegion();
  const [compounding, setCompounding] = useState<'12' | '2'>('12');
  const [repeat, setRepeat] = useState<Repeat>('none');
  const [effect, setEffect] = useState<Prepayment['effect']>('shorten');
  const fields = useFields({
    principal: { label: 'Loan amount', initial: '200000', unit: 'money', min: 1, max: 1e12 },
    rate: { label: 'Interest rate per year', initial: '7', unit: '%', min: 0, max: 100 },
    years: { label: 'Years', initial: '20', unit: 'years', min: 0, max: 50, whole: true },
    months: {
      label: 'Extra months',
      initial: '',
      unit: 'months',
      min: 0,
      max: 11,
      whole: true,
      optional: true,
    },
    extra: { label: 'Extra payment', initial: '20000', unit: 'money', min: 0, max: 1e12 },
    startMonth: {
      label: 'First extra payment, after month',
      hint: 'Month 12 is one year into the loan.',
      initial: '24',
      min: 1,
      max: MAX_LOAN_MONTHS,
      whole: true,
    },
  });

  const loanValues = fields.read('principal', 'rate', 'years', 'months');
  const extraValues = fields.read('extra', 'startMonth');
  const ready =
    loanValues && (repeat === 'none' || extraValues) ? { loan: loanValues, extraValues } : null;
  const { result, error } = attempt(ready, ({ loan, extraValues: extra }) => {
    const months = loan.years * 12 + loan.months;
    if (months === 0) throw new RangeError('Enter a loan length of at least 1 month.');
    if (months > MAX_LOAN_MONTHS) throw new RangeError('Enter a loan length of 50 years or less.');
    const input = {
      principal: loan.principal,
      monthlyRate: monthlyRate(loan.rate, Number(compounding)),
      months,
    };
    const base = calculateLoan(input);
    if (repeat === 'none' || !extra) return { base, changed: null };
    if (extra.startMonth >= months) {
      throw new RangeError('The extra payment must start before the last month of the loan.');
    }
    const prepayment = { amount: extra.extra, startMonth: extra.startMonth, repeat, effect };
    return { base, changed: calculateLoan({ ...input, prepayment }) };
  });

  const shown = result && (result.changed ?? result.base);

  return (
    <>
      <Split
        inputs={
          <>
            <NumberField {...fields.field('principal')} />
            <NumberField {...fields.field('rate')} />
            <div className="grid grid-cols-2 gap-4">
              <NumberField {...fields.field('years')} />
              <NumberField {...fields.field('months')} />
            </div>
            <SelectField
              label="Interest is calculated"
              hint="Monthly suits most loans. Fixed-rate mortgages in Canada usually use half-yearly."
              value={compounding}
              options={[
                { value: '12', label: 'Monthly' },
                { value: '2', label: 'Half-yearly' },
              ]}
              onChange={setCompounding}
            />
            <SelectField
              label="Extra payments (prepayment)"
              value={repeat}
              options={[
                { value: 'none', label: 'None' },
                { value: 'once', label: 'One time' },
                { value: 'monthly', label: 'Every month' },
                { value: 'yearly', label: 'Every year' },
              ]}
              onChange={setRepeat}
            />
            {repeat !== 'none' && (
              <>
                <NumberField {...fields.field('extra')} />
                <NumberField {...fields.field('startMonth')} />
                <ChoiceField
                  label="Use extra payments to"
                  value={effect}
                  options={[
                    { value: 'shorten', label: 'Finish sooner' },
                    { value: 'lower', label: 'Lower the monthly payment' },
                  ]}
                  onChange={setEffect}
                />
              </>
            )}
          </>
        }
        results={
          <ResultNote
            label="Monthly payment (EMI)"
            value={result && money(result.base.firstPayment)}
            error={error}
            rows={
              result
                ? [
                    { label: 'Total interest', value: money(result.base.totalInterest) },
                    { label: 'Total you repay', value: money(result.base.totalPaid) },
                    { label: 'Loan length', value: formatMonths(result.base.months) },
                  ]
                : []
            }
          >
            {result?.changed && (
              <div className="mt-5 border-t-2 border-ink pt-4">
                <p>Interest saved by paying extra</p>
                <p className="font-serif text-2xl font-semibold tabular-nums">
                  {money(result.base.totalInterest - result.changed.totalInterest)}
                </p>
                <p className="mt-2">
                  {effect === 'shorten'
                    ? `The loan ends in ${formatMonths(result.changed.months)}, which is ${formatMonths(result.base.months - result.changed.months)} sooner. The monthly payment stays the same.`
                    : `The monthly payment falls to ${money(result.changed.lastRegularPayment)} after the last extra payment. The loan length is ${formatMonths(result.changed.months)}.`}
                </p>
                <p className="mt-2">
                  Total interest is now {money(result.changed.totalInterest)}, and extra payments
                  come to {money(result.changed.totalPrepaid)}.
                </p>
              </div>
            )}
          </ResultNote>
        }
      />
      {shown && (
        <>
          <StackedBars
            title={
              result.changed
                ? 'What you pay each year, with extra payments'
                : 'What you pay each year'
            }
            series={['Loan repaid', 'Interest']}
            bars={shown.years.map((year) => ({
              label: `Year ${year.year}`,
              values: [year.principal, year.interest],
            }))}
          />
          <DataTable
            summary="Show the figures as a table"
            headings={['Time', 'Loan repaid', 'Interest', 'Still owed']}
            rows={shown.years.map((year) => [
              `Year ${year.year}`,
              money(year.principal, 0),
              money(year.interest, 0),
              money(year.balance, 0),
            ])}
          />
        </>
      )}
    </>
  );
}

export default {
  Calculator,
  method: (
    <>
      <p>
        Monthly payment = P × i ÷ (1 − (1 + i)<sup>−n</sup>). P is the loan amount, i the monthly
        interest rate, and n the number of months. EMI (equated monthly instalment) is the common
        name for this in India.
      </p>
      <p>
        With monthly interest, i is the yearly rate ÷ 12. With half-yearly interest, i is (1 + r ÷
        2)
        <sup>1 ÷ 6</sup> − 1. The loan is then worked out month by month, and each extra payment
        comes straight off what you owe.
      </p>
    </>
  ),
  assumptions: [
    'The interest rate stays fixed, and every payment is made on time at the end of the month.',
    'An extra payment is made just after that month’s regular payment.',
    '“Finish sooner” keeps the monthly payment. “Lower the monthly payment” keeps the end date and recalculates after each extra payment.',
    'Fees, insurance, taxes and early repayment charges are not included. Check these with your lender before paying extra.',
    'Nothing is rounded until display. Lenders often round each payment, so their figures can differ slightly.',
  ],
  example: (
    <p>
      200,000 at 7% for 20 years has a monthly payment of 1,550.60 and total interest of 172,143.49.
      Paying 20,000 extra after month 24 and keeping the payment ends the loan in 200 months. Total
      interest falls to 129,627.48.
    </p>
  ),
  sources: [
    {
      title: 'Justice Laws Canada: Interest Act, section 6 (mortgage interest statements)',
      url: 'https://laws-lois.justice.gc.ca/eng/acts/I-15/section-6.html',
    },
  ],
  sourcesReviewed: '15 December 2026',
} satisfies ToolContent;
