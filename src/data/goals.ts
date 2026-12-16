import { tools, type Tool } from './tools';

interface GoalData {
  id: string;
  name: string;
  /** Tool slugs in the order to use them, each with the question it answers. */
  steps: readonly (readonly [slug: string, question: string])[];
}

const data: readonly GoalData[] = [
  {
    id: 'budget',
    name: 'Manage my monthly money',
    steps: [
      ['monthly-budget-planner', 'Where does my money go?'],
      ['emergency-fund-planner', 'How much should I keep for surprises?'],
      ['savings-goal-calculator', 'How much must I save for a goal?'],
      ['net-worth-calculator', 'What do I own and owe in total?'],
    ],
  },
  {
    id: 'debt',
    name: 'Get out of debt',
    steps: [
      ['monthly-budget-planner', 'How much can I spare each month?'],
      ['debt-payoff-planner', 'Which debt should I clear first?'],
      ['loan-refinance-calculator', 'Would a lower rate really save money?'],
      ['emergency-fund-planner', 'How do I avoid borrowing again?'],
    ],
  },
  {
    id: 'home',
    name: 'Buy a home',
    steps: [
      ['rent-vs-buy-calculator', 'Should I rent or buy?'],
      ['loan-affordability-calculator', 'How much could I borrow?'],
      ['savings-goal-calculator', 'How much must I save each month for the down payment?'],
      ['loan-emi-and-prepayment-calculator', 'What would I pay each month?'],
      ['life-insurance-calculator', 'Could my family keep the home without me?'],
    ],
  },
  {
    id: 'car',
    name: 'Get a car',
    steps: [
      ['loan-affordability-calculator', 'What can I afford?'],
      ['car-buy-vs-lease-calculator', 'Is it cheaper to buy or lease?'],
      ['loan-emi-and-prepayment-calculator', 'What would I pay each month?'],
      ['monthly-budget-planner', 'Does it fit my budget, with fuel and insurance?'],
    ],
  },
  {
    id: 'invest',
    name: 'Start investing',
    steps: [
      ['emergency-fund-planner', 'Do I have a safety net first?'],
      ['inflation-and-purchasing-power-calculator', 'What happens if I only keep cash?'],
      ['sip-and-lumpsum-calculator', 'What could regular investing grow to?'],
      ['asset-allocation-calculator', 'How is my money spread?'],
    ],
  },
  {
    id: 'retire',
    name: 'Plan for retirement',
    steps: [
      ['retirement-planning-calculator', 'How much do I need, and am I on track?'],
      ['early-retirement-calculator', 'Could I stop working sooner?'],
      ['regular-withdrawal-calculator', 'How long would my savings last?'],
      ['monte-carlo-retirement-simulator', 'What if markets are good or bad?'],
    ],
  },
  {
    id: 'pay',
    name: 'Understand my pay and tax',
    steps: [
      ['take-home-pay-calculator', 'What will I really receive?'],
      ['income-tax-calculator', 'How is my income tax worked out?'],
      ['monthly-budget-planner', 'How should I use my pay?'],
    ],
  },
  {
    id: 'family',
    name: 'Protect my family',
    steps: [
      ['emergency-fund-planner', 'How much should we keep ready?'],
      ['life-insurance-calculator', 'How much life cover would they need?'],
      ['net-worth-calculator', 'What do we own and owe?'],
    ],
  },
  {
    id: 'study',
    name: 'Pay for education',
    steps: [
      ['inflation-and-purchasing-power-calculator', 'What will it cost by then?'],
      ['savings-goal-calculator', 'How much should I save each month?'],
      ['education-loan-calculator', 'What would a loan cost?'],
    ],
  },
  {
    id: 'trade',
    name: 'Trade shares with less risk',
    steps: [
      ['risk-to-reward-calculator', 'Is this trade worth the risk?'],
      ['position-size-calculator', 'How many should I buy?'],
      ['brokerage-trading-charges-calculator', 'What will the charges be?'],
      ['average-share-price-calculator', 'What is my average price and profit?'],
    ],
  },
  {
    id: 'review',
    name: 'Check my investments',
    steps: [
      ['cagr-and-xirr-calculator', 'What return have I really earned?'],
      ['asset-allocation-calculator', 'Has my mix moved away from my plan?'],
      ['portfolio-rebalancing-tool', 'What would bring it back?'],
      ['dividend-income-calculator', 'How much income do my shares pay?'],
    ],
  },
  {
    id: 'business',
    name: 'Freelance or run a business',
    steps: [
      ['freelance-rate-calculator', 'What should I charge?'],
      ['profit-margin-and-break-even-calculator', 'How many sales cover my costs?'],
      ['gst-vat-sales-tax-calculator', 'How much tax do I add?'],
      ['invoice-maker', 'How do I bill my client?'],
    ],
  },
  {
    id: 'india-savings',
    name: 'Use Indian savings schemes',
    steps: [
      ['epf-calculator', 'What will my provident fund grow to?'],
      ['ppf-calculator', 'What could a PPF account add?'],
      ['nps-calculator', 'What pension could NPS pay me?'],
      ['sukanya-samriddhi-calculator', 'What can I save for my daughter?'],
    ],
  },
  {
    id: 'india-job',
    name: 'Check my Indian salary benefits',
    steps: [
      ['hra-calculator', 'How much of my HRA is tax-free?'],
      ['epf-calculator', 'How much goes into my PF?'],
      ['take-home-pay-calculator', 'What will I really receive?'],
      ['gratuity-calculator', 'What am I owed if I leave?'],
    ],
  },
  {
    id: 'share',
    name: 'Share costs with friends',
    steps: [
      ['bill-and-trip-splitter', 'Who pays whom?'],
      ['currency-converter', 'What is that in my currency?'],
    ],
  },
];

export interface Goal {
  id: string;
  name: string;
  steps: { tool: Tool; question: string }[];
}

export const goals: readonly Goal[] = data.map(({ id, name, steps }) => ({
  id,
  name,
  steps: steps.map(([slug, question]) => {
    const tool = tools.find((item) => item.slug === slug);
    if (!tool) throw new Error(`Goal "${id}" uses an unknown tool: ${slug}`);
    return { tool, question };
  }),
}));

export const findGoal = (id: unknown): Goal | undefined => goals.find((goal) => goal.id === id);
