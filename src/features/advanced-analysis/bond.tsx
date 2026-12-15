import { createCalculator } from '../../components/calculator/createCalculator';
import type { ToolContent } from '../../components/calculator/types';
import { bondYield, type BondInput } from '../../lib/finance/bond';

const Calculator = createCalculator({
  fields: {
    face: { label: 'Face value', initial: '1000', unit: 'money', min: 0.01, max: 1e12 },
    price: {
      label: 'Price you pay',
      hint: 'Without accrued interest (the clean price).',
      initial: '950',
      unit: 'money',
      min: 0.01,
      max: 1e12,
    },
    coupon: { label: 'Coupon rate per year', initial: '6', unit: '%', min: 0, max: 100 },
    years: {
      label: 'Years to maturity',
      hint: 'Must be a whole number of coupon periods, like 9.5 for half-yearly coupons.',
      initial: '10',
      unit: 'years',
      min: 0.08,
      max: 100,
    },
  },
  choices: {
    frequency: {
      label: 'Coupons are paid',
      initial: '2',
      options: [
        { value: '1', label: 'Yearly' },
        { value: '2', label: 'Half-yearly' },
        { value: '4', label: 'Quarterly' },
        { value: '12', label: 'Monthly' },
      ],
    },
  },
  show: () => ['face', 'price', 'coupon', 'frequency', 'years'],
  calculate: (v, { frequency }, { money, percent }) => {
    const paymentsPerYear = Number(frequency) as BondInput['paymentsPerYear'];
    const exact = v.years * paymentsPerYear;
    const periods = Math.round(exact);
    if (periods < 1 || Math.abs(exact - periods) > 0.01) {
      throw new RangeError('The time to maturity must be a whole number of coupon periods.');
    }
    const result = bondYield({
      faceValue: v.face,
      price: v.price,
      couponPercent: v.coupon,
      paymentsPerYear,
      periods,
    });
    return {
      label: 'Yield to maturity (YTM)',
      value: percent(result.ytmPercent, 3),
      rows: [
        { label: 'Current yield', value: percent(result.currentYieldPercent, 3) },
        { label: 'YTM as a true yearly rate', value: percent(result.effectiveYtmPercent, 3) },
        { label: 'Coupon income per year', value: money(result.yearlyCoupon) },
        {
          label: 'Gain or loss at maturity',
          value: money(v.face - v.price),
        },
      ],
    };
  },
});

export default {
  Calculator,
  method: (
    <>
      <p>Current yield = yearly coupon ÷ price.</p>
      <p>
        Yield to maturity is the rate at which all future coupons and the face value are worth
        exactly today’s price. There is no direct formula, so the tool halves the range of possible
        rates again and again until it finds it. The main figure is the rate per coupon period ×
        coupons per year.
      </p>
    </>
  ),
  assumptions: [
    'You buy on a coupon date, so there is no accrued interest. Day-count rules are not needed or applied.',
    'You hold to maturity, every payment is made, and coupons are reinvested at the same yield.',
    'Tax, fees, default risk, and bonds that can be repaid early are not covered.',
  ],
  example: (
    <p>
      A 1,000 bond bought at 950 with a 6% coupon paid half-yearly and 10 years left has a current
      yield of 6.316% and a yield to maturity of 6.694%.
    </p>
  ),
} satisfies ToolContent;
