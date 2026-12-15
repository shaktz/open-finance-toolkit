import { MAX_AMOUNT, requireRange } from './numbers';

export interface DiscountInput {
  price: number;
  discount: { type: 'percent' | 'amount'; value: number };
  /** Percent taken off the already reduced price. */
  extraDiscountPercent: number;
  /** Percent added after all discounts. */
  taxPercent: number;
}

export interface DiscountResult {
  priceBeforeTax: number;
  tax: number;
  finalPrice: number;
  /** Saving before tax. */
  saving: number;
  /** The single discount equal to all discounts together. */
  effectiveDiscountPercent: number;
}

export function calculateDiscount(input: DiscountInput): DiscountResult {
  const { price, discount, extraDiscountPercent, taxPercent } = input;
  requireRange('Price', price, 0, MAX_AMOUNT);
  requireRange('Discount', discount.value, 0, discount.type === 'percent' ? 100 : price);
  requireRange('Extra discount', extraDiscountPercent, 0, 100);
  requireRange('Tax', taxPercent, 0, 100);

  const firstDiscount =
    discount.type === 'percent' ? (price * discount.value) / 100 : discount.value;
  const priceBeforeTax = (price - firstDiscount) * (1 - extraDiscountPercent / 100);
  const tax = (priceBeforeTax * taxPercent) / 100;
  const saving = price - priceBeforeTax;
  return {
    priceBeforeTax,
    tax,
    finalPrice: priceBeforeTax + tax,
    saving,
    effectiveDiscountPercent: price === 0 ? 0 : (saving / price) * 100,
  };
}
