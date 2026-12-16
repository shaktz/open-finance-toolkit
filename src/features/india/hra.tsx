import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { indiaReviewed, indiaSources } from '../../data/indiaSchemes';
import { hraExemption } from '../../lib/finance/india';
import { indiaTool } from './indiaTool';

const money = { unit: 'money', min: 0, max: 1e8 } as const;

const Calculator = createCalculator({
  fields: {
    salary: {
      label: 'Monthly basic pay plus dearness allowance',
      hint: 'Count dearness allowance only if it is part of your retirement benefits.',
      initial: '50000',
      ...money,
      min: 1,
    },
    allowance: { label: 'HRA you receive each month', initial: '20000', ...money },
    rent: { label: 'Rent you pay each month', initial: '18000', ...money },
    months: {
      label: 'Months you paid rent in the tax year',
      initial: '12',
      unit: 'months',
      min: 1,
      max: 12,
      whole: true,
    },
  },
  choices: {
    city: {
      label: 'Where is the home you rent?',
      hint: 'The 8 listed cities are Mumbai, Delhi, Kolkata, Chennai, Bengaluru, Hyderabad, Pune and Ahmedabad.',
      select: true,
      initial: 'listed',
      options: [
        {
          value: 'listed',
          label: 'One of the 8 listed cities',
        },
        { value: 'other', label: 'Anywhere else' },
      ],
    },
  },
  show: () => ['salary', 'allowance', 'rent', 'city', 'months'],
  calculate: (v, choice, format) => {
    const listedCity = choice.city === 'listed';
    const result = hraExemption({ ...v, listedCity });
    const show = (amount: number) => format.money(amount, 0);
    return {
      label: 'HRA free of tax for the year',
      value: show(result.exempt),
      rows: [
        { label: 'HRA that is taxed', value: show(result.taxable) },
        { label: 'Limit 1: HRA received', value: show(result.limits.received) },
        { label: 'Limit 2: rent less 10% of pay', value: show(result.limits.rent) },
        {
          label: `Limit 3: ${listedCity ? 50 : 40}% of pay`,
          value: show(result.limits.city),
        },
      ],
      note: 'This works only in the old tax regime. In the new regime, which is the default, all HRA is taxed.',
    };
  },
});

export default {
  Calculator: indiaTool(Calculator, 'For the tax year from 1 April 2026 to 31 March 2027.'),
  method: (
    <p>
      The tax-free part is the smallest of three amounts: the HRA you receive, the rent you pay less
      10% of your pay, and 50% of your pay in eight listed cities or 40% elsewhere.
    </p>
  ),
  assumptions: [
    'Your pay, HRA, rent and city are the same in every month. If one changed, work out each part of the year on its own and add them.',
    'You must really pay rent, and you cannot own the home you rent.',
    'Pay also includes commission that is a fixed share of your sales. Add it to basic pay if you have it.',
    'For 2025-26 and earlier, only Mumbai, Delhi, Kolkata and Chennai had the 50% limit.',
    'Keep your rent receipts. Your employer may ask for the rental agreement and your landlord’s PAN.',
  ],
  example: (
    <p>
      With ₹50,000 of basic pay, ₹20,000 of HRA and ₹18,000 of rent in Chennai, the limits are
      ₹2,40,000, ₹1,56,000 and ₹3,00,000. So ₹1,56,000 is tax-free and ₹84,000 is taxed.
    </p>
  ),
  sources: indiaSources.hra,
  sourcesReviewed: indiaReviewed,
} satisfies ToolContent;
