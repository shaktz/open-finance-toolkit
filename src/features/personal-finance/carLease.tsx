import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { buyOrLease } from '../../lib/finance/borrowing';

const money = { unit: 'money', min: 0, max: 1e10 } as const;
const months = { unit: 'months', min: 1, max: 120, whole: true } as const;

const Calculator = createCalculator({
  fields: {
    months: { label: 'Lease length', initial: '36', ...months },
    leaseUpfront: { label: 'Lease: paid at the start', initial: '2000', ...money, optional: true },
    leaseMonthly: { label: 'Lease: monthly payment', initial: '400', ...money },
    leaseEnd: {
      label: 'Lease: charges at the end',
      hint: 'Return fee, plus extra distance or damage you expect.',
      initial: '300',
      ...money,
      optional: true,
    },
    price: { label: 'Buy: price with tax and fees', initial: '30000', ...money, min: 1 },
    deposit: { label: 'Buy: down payment', initial: '5000', ...money, optional: true },
    rate: { label: 'Buy: loan rate per year', initial: '7', unit: '%', min: 0, max: 100 },
    loanMonths: { label: 'Buy: loan length', initial: '60', ...months },
    resale: {
      label: 'Car’s value when the lease would end',
      hint: 'Look up what the same model of that age sells for today.',
      initial: '16500',
      ...money,
    },
  },
  show: () => [
    'months',
    'leaseUpfront',
    'leaseMonthly',
    'leaseEnd',
    'price',
    'deposit',
    'rate',
    'loanMonths',
    'resale',
  ],
  calculate: (v, _choice, format) => {
    const result = buyOrLease({ ...v, ratePercent: v.rate });
    const difference = result.buy - result.lease;
    return {
      label:
        difference >= 0
          ? `Over ${v.months} months, leasing costs less by`
          : `Over ${v.months} months, buying costs less by`,
      value: format.money(Math.abs(difference), 0),
      rows: [
        { label: 'Cost of leasing', value: format.money(result.lease, 0) },
        { label: 'Cost of buying', value: format.money(result.buy, 0) },
        { label: 'Buying: monthly loan payment', value: format.money(result.payment) },
        { label: 'Buying: paid by then', value: format.money(result.paid, 0) },
        { label: 'Buying: still owed', value: format.money(result.owed, 0) },
        { label: 'Buying: value of the car', value: format.money(v.resale, 0) },
      ],
      note: 'The car’s later value is a guess, and it can change the answer. Keeping a bought car for many years usually lowers its yearly cost.',
    };
  },
});

export default {
  Calculator,
  method: (
    <p>
      Cost of leasing = start payment + monthly payments + end charges. Cost of buying = down
      payment + loan payments made in that time + amount still owed − what the car is worth. Both
      are compared on the day the lease ends.
    </p>
  ),
  assumptions: [
    'Fuel, insurance, servicing and tax are treated as the same for both. If your lease includes servicing, take that off the monthly payment.',
    'Money you do not spend at the start could earn interest. That is not counted.',
    'Business tax relief is not included and differs by country.',
  ],
  example: (
    <p>
      A 30,000 car with 5,000 down and a 5-year loan at 7% costs 495.03 a month. After 3 years
      11,057 is still owed and the car is worth 16,500, so buying has cost 17,378. Leasing at 400 a
      month with 2,000 at the start and 300 at the end costs 16,700.
    </p>
  ),
} satisfies ToolContent;
