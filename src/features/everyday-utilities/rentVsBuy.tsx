import { createCalculator } from '../../components/calculator/createCalculator';
import { LineChart } from '../../components/calculator/LineChart';
import { DataTable } from '../../components/calculator/results';
import type { ToolContent } from '../../components/calculator/types';
import { rentVsBuy } from '../../lib/finance/rentVsBuy';

const percentField = (label: string, initial: string, hint?: string) => ({
  label,
  initial,
  unit: '%' as const,
  min: -20,
  max: 50,
  ...(hint ? { hint } : {}),
});

const Calculator = createCalculator({
  fields: {
    years: {
      label: 'How long you would stay',
      initial: '10',
      unit: 'years',
      min: 1,
      max: 50,
      whole: true,
    },
    rent: { label: 'Rent per month', initial: '1500', unit: 'money', min: 0, max: 1e9 },
    rentRise: percentField('Rent increase per year', '3'),
    price: { label: 'Home price', initial: '300000', unit: 'money', min: 1, max: 1e12 },
    down: { label: 'Down payment', initial: '60000', unit: 'money', min: 0, max: 1e12 },
    buyCost: percentField(
      'Buying costs',
      '3',
      'Taxes, registration and fees, as a share of the price.',
    ),
    loanRate: { label: 'Home loan rate per year', initial: '6', unit: '%', min: 0, max: 50 },
    loanYears: {
      label: 'Home loan length',
      initial: '30',
      unit: 'years',
      min: 1,
      max: 50,
      whole: true,
    },
    ownerCost: percentField(
      'Yearly cost of owning',
      '2',
      'Repairs, property tax and insurance, as a share of the home’s value.',
    ),
    homeGrowth: percentField('Home price growth per year', '3'),
    sellCost: percentField('Selling costs', '6', 'As a share of the sale price.'),
    returns: percentField('Return on other investments per year', '7'),
  },
  show: () => [
    'years',
    'rent',
    'rentRise',
    'price',
    'down',
    'buyCost',
    'loanRate',
    'loanYears',
    'ownerCost',
    'homeGrowth',
    'sellCost',
    'returns',
  ],
  calculate: (v, _choice, { money }) => {
    if (v.down > v.price) throw new RangeError('The down payment cannot be more than the price.');
    const result = rentVsBuy({
      monthlyRent: v.rent,
      rentIncreasePercent: v.rentRise,
      price: v.price,
      downPayment: v.down,
      buyingCostPercent: v.buyCost,
      loanRatePercent: v.loanRate,
      loanYears: v.loanYears,
      ownerCostPercent: v.ownerCost,
      homeGrowthPercent: v.homeGrowth,
      sellingCostPercent: v.sellCost,
      returnPercent: v.returns,
      years: v.years,
    });
    const difference = result.buyer - result.renter;
    const crossing = result.years.find((year) => year.buyer >= year.renter);
    return {
      label:
        difference >= 0
          ? `With these numbers, buying leaves you ahead after ${v.years} years by`
          : `With these numbers, renting leaves you ahead after ${v.years} years by`,
      value: money(Math.abs(difference), 0),
      rows: [
        { label: 'Wealth if you buy, then sell', value: money(result.buyer, 0) },
        { label: 'Wealth if you rent and invest', value: money(result.renter, 0) },
        { label: 'Monthly loan payment', value: money(result.loanPayment, 0) },
        { label: 'Cash needed to buy', value: money(result.upfront, 0) },
        { label: 'Total rent paid', value: money(result.rentPaid, 0) },
        { label: 'Total paid as owner', value: money(result.ownerPaid, 0) },
      ],
      note: `${
        crossing
          ? `Buying is first level or ahead in year ${crossing.year}.`
          : 'Buying does not catch up in this time.'
      } Small changes in growth or return can change the answer, and it leaves out how you want to live.`,
      below: (
        <>
          <LineChart
            title="Wealth over time"
            labels={result.years.map(({ year }) => `Year ${year}`)}
            series={[
              { name: 'Buy', values: result.years.map((year) => year.buyer) },
              { name: 'Rent', values: result.years.map((year) => year.renter) },
            ]}
            format={(value) => money(value, 0)}
          />
          <DataTable
            summary="Show the figures as a table"
            headings={['Time', 'Buy', 'Rent']}
            rows={result.years.map(({ year, buyer, renter }) => [
              `Year ${year}`,
              money(buyer, 0),
              money(renter, 0),
            ])}
          />
        </>
      ),
    };
  },
});

export default {
  Calculator,
  method: (
    <>
      <p>
        Both people start with the same cash and spend the same each month. The buyer pays the down
        payment, buying costs, loan and running costs. The renter invests that starting cash and
        pays rent. Whoever has the cheaper month invests the difference.
      </p>
      <p>
        At the end, the buyer sells: home value − selling costs − loan left + anything invested. The
        renter has the investments.
      </p>
    </>
  ),
  assumptions: [
    'The renter really does invest the difference every month. If they would spend it, buying looks better than shown.',
    'Rent rises once a year. Home value and investments grow evenly every month.',
    'Tax relief, tax on gains, deposits paid to a landlord and moving costs are not included. They differ by country.',
    'The loan rate is fixed.',
  ],
  example: (
    <p>
      With the numbers first shown on this page, the loan payment is 1,439 a month. After 10 years
      the buyer would have 178,139 and the renter 190,270.
    </p>
  ),
} satisfies ToolContent;
