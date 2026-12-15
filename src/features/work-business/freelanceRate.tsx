import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { freelanceRate } from '../../lib/finance/business';

const Calculator = createCalculator({
  fields: {
    takeHome: {
      label: 'What you want to keep in a year',
      hint: 'After tax. Include pension and savings.',
      initial: '60000',
      unit: 'money',
      min: 0,
      max: 1e11,
    },
    costs: {
      label: 'Business costs in a year',
      hint: 'Software, equipment, insurance, accountant, travel.',
      initial: '6000',
      unit: 'money',
      min: 0,
      max: 1e11,
      optional: true,
    },
    tax: {
      label: 'Tax on your profit',
      hint: 'Your average rate, including social security. The Income Tax Calculator can help.',
      initial: '25',
      unit: '%',
      min: 0,
      max: 90,
    },
    weeksOff: {
      label: 'Weeks without work in a year',
      hint: 'Holidays, sick days and gaps between clients.',
      initial: '6',
      min: 0,
      max: 51,
    },
    hours: {
      label: 'Paid hours in a working week',
      hint: 'Only hours a client pays for. Finding clients and admin are not paid.',
      initial: '25',
      min: 1,
      max: 100,
    },
  },
  show: () => ['takeHome', 'costs', 'tax', 'weeksOff', 'hours'],
  calculate: (v, _choice, { money, number }) => {
    const result = freelanceRate({
      takeHome: v.takeHome,
      costs: v.costs,
      taxPercent: v.tax,
      weeksOff: v.weeksOff,
      billableHours: v.hours,
    });
    return {
      label: 'Lowest hourly rate to charge',
      value: money(result.hourly),
      rows: [
        { label: 'For a day of 8 paid hours', value: money(result.daily) },
        { label: 'Income needed in a year', value: money(result.income, 0) },
        { label: 'Income needed in a month', value: money(result.monthly, 0) },
        { label: 'Set aside for tax', value: money(result.tax, 0) },
        { label: 'Paid hours in a year', value: number(result.hours) },
      ],
      note: 'This covers your costs and goal only. Your skill and what clients usually pay may support a higher rate.',
    };
  },
});

export default {
  Calculator,
  method: (
    <p>
      Income needed = take-home ÷ (1 − tax rate) + business costs. Hourly rate = income needed ÷
      ((52 − weeks off) × paid hours a week).
    </p>
  ),
  assumptions: [
    'Business costs are taken off before tax. One average tax rate is used for all profit.',
    'VAT, GST or sales tax is not part of the rate. If you must charge it, add it on top.',
    'Clients who pay late or not at all are not included. Add some weeks off to allow for them.',
  ],
  example: (
    <p>
      To keep 60,000 after 25% tax with 6,000 of costs, you need 86,000. With 46 working weeks of 25
      paid hours, that is 74.78 an hour.
    </p>
  ),
} satisfies ToolContent;
