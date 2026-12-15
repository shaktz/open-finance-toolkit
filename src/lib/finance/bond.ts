import { MAX_AMOUNT, requireRange, requireWholeNumber } from './numbers';

export interface BondInput {
  faceValue: number;
  price: number;
  couponPercent: number;
  paymentsPerYear: 1 | 2 | 4 | 12;
  /** Whole coupon periods left. */
  periods: number;
}

/** Clean price for a yield per coupon period, on a coupon date. */
export function bondPrice(bond: Omit<BondInput, 'price'>, periodYield: number): number {
  const coupon = (bond.faceValue * bond.couponPercent) / 100 / bond.paymentsPerYear;
  if (Math.abs(periodYield) < 1e-12) return coupon * bond.periods + bond.faceValue;
  const discount = (1 + periodYield) ** -bond.periods;
  return (coupon * (1 - discount)) / periodYield + bond.faceValue * discount;
}

/** Price falls as yield rises, so bisection always finds the single answer. */
export function bondYield(bond: BondInput) {
  requireRange('Face value', bond.faceValue, 0.01, MAX_AMOUNT);
  requireRange('Price', bond.price, 0.01, MAX_AMOUNT);
  requireRange('Coupon', bond.couponPercent, 0, 100);
  requireWholeNumber('Periods', bond.periods, 1, 1200);
  let low = -0.99;
  let high = 10;
  if (bondPrice(bond, low) < bond.price || bondPrice(bond, high) > bond.price) {
    throw new RangeError('No realistic yield fits this price. Check the price and face value.');
  }
  for (let i = 0; i < 200; i++) {
    const middle = (low + high) / 2;
    if (bondPrice(bond, middle) > bond.price) low = middle;
    else high = middle;
  }
  const periodYield = (low + high) / 2;
  const yearlyCoupon = (bond.faceValue * bond.couponPercent) / 100;
  return {
    yearlyCoupon,
    currentYieldPercent: (yearlyCoupon / bond.price) * 100,
    /** Period yield × payments per year: the usual quoted figure. */
    ytmPercent: periodYield * bond.paymentsPerYear * 100,
    effectiveYtmPercent: ((1 + periodYield) ** bond.paymentsPerYear - 1) * 100,
  };
}
