import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { gratuity, indiaReviewed, indiaSources } from '../../data/indiaSchemes';
import { gratuityAmount, type JobType } from '../../lib/finance/india';
import { indiaTool } from './indiaTool';

const Calculator = createCalculator({
  fields: {
    basic: {
      label: 'Last monthly basic pay plus dearness allowance',
      initial: '30000',
      unit: 'money',
      min: 1,
      max: 1e8,
    },
    total: {
      label: 'Last total monthly pay',
      hint: 'With all regular allowances. Leave out bonus and incentives.',
      initial: '',
      unit: 'money',
      min: 0,
      max: 1e8,
      optional: true,
    },
    years: {
      label: 'Full years worked',
      initial: '7',
      unit: 'years',
      min: 0,
      max: 60,
      whole: true,
    },
    months: {
      label: 'Extra months',
      initial: '7',
      unit: 'months',
      min: 0,
      max: 11,
      whole: true,
      optional: true,
    },
  },
  choices: {
    job: {
      label: 'Why is the job ending?',
      select: true,
      initial: 'permanent',
      options: [
        { value: 'permanent', label: 'I resign, retire or lose a regular job' },
        { value: 'fixed-term', label: 'My fixed-term contract ends' },
        { value: 'death', label: 'Death or disablement' },
      ],
    },
  },
  show: () => ['job', 'basic', 'total', 'years', 'months'],
  calculate: (v, choice, format) => {
    const result = gratuityAmount({
      basic: v.basic,
      totalPay: v.total,
      years: v.years,
      months: v.months,
      job: choice.job as JobType,
    });
    const capped = result.eligible && result.full > gratuity.cap;
    return {
      label: 'Gratuity',
      value: format.money(result.amount, 0),
      rows: [
        { label: 'Wages used', value: format.money(result.wages, 0) },
        { label: 'Years counted', value: format.number(result.countedYears) },
        ...(capped
          ? [{ label: 'Before the ₹20 lakh limit', value: format.money(result.full, 0) }]
          : []),
      ],
      note: !result.eligible
        ? `The law asks for at least ${result.minimumYears === 1 ? '1 year' : `${result.minimumYears} years`} of service here. If you are close, check how your employer counts your service.`
        : capped
          ? 'The law requires up to ₹20 lakh. Your employer may choose to pay more.'
          : 'The employer must pay this within 30 days.',
    };
  },
});

export default {
  Calculator: indiaTool(
    Calculator,
    'Follows the Code on Social Security, in force since November 2025.',
  ),
  method: (
    <>
      <p>Gratuity = last monthly wages × 15 ÷ 26 × years counted, up to ₹20,00,000.</p>
      <p>
        More than 6 extra months count as a full year. Wages are basic pay plus dearness allowance,
        or half of your total pay if that is higher.
      </p>
    </>
  ),
  assumptions: [
    'A regular job needs 5 years of continuous service. A fixed-term contract needs 1 year. Death or disablement needs none.',
    'The law covers workplaces with 10 or more employees. Seasonal work has a different formula.',
    'Government staff have their own rules and limits.',
    'A contract or company policy can give you more than the law does.',
    'For most private employees, gratuity worked out this way is tax-free up to ₹20 lakh over a lifetime. Gratuity paid while you are still in the job is taxable.',
  ],
  example: (
    <p>
      With wages of ₹30,000 and 7 years and 7 months of service, 8 years count. ₹30,000 × 15 ÷ 26 ×
      8 = ₹1,38,462.
    </p>
  ),
  sources: indiaSources.gratuity,
  sourcesReviewed: indiaReviewed,
} satisfies ToolContent;
