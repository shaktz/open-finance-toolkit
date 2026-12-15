import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { fixedDeposit, recurringDeposit } from '../../lib/finance/income';
import { formatMonths } from '../../lib/format/format';

const Calculator = createCalculator({
  fields: {
    deposit: { label: 'Deposit amount', initial: '100000', unit: 'money', min: 0, max: 1e12 },
    instalment: { label: 'Paid in each month', initial: '5000', unit: 'money', min: 0, max: 1e10 },
    rate: { label: 'Interest rate per year', initial: '7', unit: '%', min: 0, max: 100 },
    years: { label: 'Years', initial: '2', unit: 'years', min: 0, max: 59, whole: true },
    months: {
      label: 'Extra months',
      initial: '',
      unit: 'months',
      min: 0,
      max: 11,
      whole: true,
      optional: true,
    },
  },
  choices: {
    kind: {
      label: 'Deposit type',
      initial: 'fixed',
      options: [
        { value: 'fixed', label: 'One deposit (FD, CD)' },
        { value: 'recurring', label: 'Monthly deposits (RD)' },
      ],
    },
    interest: {
      label: 'Interest is',
      hint: 'Banks in India usually add it quarterly. Check your own bank.',
      initial: '4',
      select: true,
      options: [
        { value: '12', label: 'Added monthly' },
        { value: '4', label: 'Added quarterly' },
        { value: '2', label: 'Added half-yearly' },
        { value: '1', label: 'Added yearly' },
        { value: '365', label: 'Added daily' },
        { value: 'payout', label: 'Paid out to you, not added' },
      ],
    },
    recurringInterest: {
      label: 'Interest is added',
      hint: 'Banks in India usually add it quarterly. Check your own bank.',
      initial: '4',
      select: true,
      options: [
        { value: '12', label: 'Monthly' },
        { value: '4', label: 'Quarterly' },
        { value: '2', label: 'Half-yearly' },
        { value: '1', label: 'Yearly' },
      ],
    },
  },
  show: ({ kind }) =>
    kind === 'fixed'
      ? ['kind', 'deposit', 'rate', 'interest', 'years', 'months']
      : ['kind', 'instalment', 'rate', 'recurringInterest', 'years', 'months'],
  calculate: (v, { kind, interest, recurringInterest }, { money }) => {
    const months = v.years * 12 + v.months;
    if (months === 0) throw new RangeError('Enter at least 1 month.');
    const paidOut = kind === 'fixed' && interest === 'payout';
    const result =
      kind === 'fixed'
        ? fixedDeposit(v.deposit, v.rate, months, paidOut ? null : Number(interest))
        : recurringDeposit(v.instalment, v.rate, months, Number(recurringInterest));
    return {
      label: paidOut ? 'Total interest paid to you' : 'Value at maturity',
      value: money(paidOut ? result.interest : result.maturity),
      rows: [
        { label: 'You deposit', value: money(result.deposited) },
        { label: 'Interest', value: money(result.interest) },
        ...(paidOut
          ? [{ label: 'Interest per month', value: money(result.interest / months) }]
          : []),
        { label: 'Time', value: formatMonths(months) },
      ],
      note: 'Before tax.',
    };
  },
});

export default {
  Calculator,
  method: (
    <>
      <p>
        One deposit: maturity = P × (1 + r ÷ n)<sup>n × t</sup>, where n is how often interest is
        added each year. If interest is paid out, it is P × r × t.
      </p>
      <p>
        Monthly deposits: each instalment earns interest from the month it is paid until maturity,
        using the same formula for its own time. The results are added together.
      </p>
    </>
  ),
  assumptions: [
    'Each monthly deposit is paid at the start of its month.',
    'Banks may count exact days, or use simple interest for part periods, so their figure can differ slightly.',
    'Tax and early withdrawal penalties are not included.',
  ],
  example: (
    <p>
      100,000 at 7% for 2 years, added quarterly, becomes 114,888.18. Paying 5,000 a month on the
      same terms totals 120,000 and becomes 129,098.90.
    </p>
  ),
} satisfies ToolContent;
