import { describe, expect, it } from 'vitest';
import { calculateDiscount, type DiscountInput } from './discount';
import { MAX_AMOUNT, roundTo } from './numbers';
import {
  originalBeforeChange,
  percentChange,
  percentOf,
  whatPercent,
  wholeFromPart,
} from './percentage';
import { calculateSalesTax } from './salesTax';

describe('roundTo', () => {
  it('rounds half away from zero despite binary noise', () => {
    expect(roundTo(1.005, 2)).toBe(1.01);
    expect(roundTo(-1.005, 2)).toBe(-1.01);
    expect(roundTo(2.675, 2)).toBe(2.68);
    expect(Object.is(roundTo(-0.001, 2), 0)).toBe(true);
  });
});

describe('percentage', () => {
  it('matches worked examples', () => {
    expect(percentOf(15, 2400)).toBe(360);
    expect(whatPercent(45, 60)).toBe(75);
    expect(percentChange(80, 100)).toBe(25);
    expect(percentChange(100, 80)).toBe(-20);
    expect(wholeFromPart(45, 15)).toBe(300);
    expect(originalBeforeChange(1200, 20)).toBe(1000);
    expect(originalBeforeChange(750, -25)).toBe(1000);
  });

  it('treats a rise from a negative value as positive', () => {
    expect(percentChange(-50, 50)).toBe(200);
  });

  it('refuses undefined or malformed operations', () => {
    expect(() => percentChange(0, 10)).toThrow(RangeError);
    expect(() => whatPercent(1, 0)).toThrow(RangeError);
    expect(() => wholeFromPart(1, 0)).toThrow(RangeError);
    expect(() => originalBeforeChange(1, -100)).toThrow(RangeError);
    expect(() => percentOf(Number.NaN, 1)).toThrow(RangeError);
    expect(() => percentOf(1, MAX_AMOUNT * 2)).toThrow(RangeError);
  });
});

describe('discount', () => {
  const base: DiscountInput = {
    price: 2000,
    discount: { type: 'percent', value: 20 },
    extraDiscountPercent: 0,
    taxPercent: 0,
  };

  it('applies a second discount to the reduced price, then tax', () => {
    // 2000 - 20% = 1600; - 10% = 1440; + 5% = 1512
    const result = calculateDiscount({ ...base, extraDiscountPercent: 10, taxPercent: 5 });
    expect(result.priceBeforeTax).toBeCloseTo(1440, 9);
    expect(result.tax).toBeCloseTo(72, 9);
    expect(result.finalPrice).toBeCloseTo(1512, 9);
    expect(result.saving).toBeCloseTo(560, 9);
    expect(result.effectiveDiscountPercent).toBeCloseTo(28, 9);
  });

  it('accepts a fixed amount, full discount and zero price', () => {
    const amount = calculateDiscount({ ...base, discount: { type: 'amount', value: 500 } });
    expect(amount.finalPrice).toBe(1500);
    expect(
      calculateDiscount({ ...base, discount: { type: 'percent', value: 100 } }).finalPrice,
    ).toBe(0);
    expect(calculateDiscount({ ...base, price: 0 }).effectiveDiscountPercent).toBe(0);
  });

  it('refuses impossible discounts', () => {
    expect(() => calculateDiscount({ ...base, discount: { type: 'amount', value: 2001 } })).toThrow(
      RangeError,
    );
    expect(() => calculateDiscount({ ...base, discount: { type: 'percent', value: 101 } })).toThrow(
      RangeError,
    );
    expect(() => calculateDiscount({ ...base, price: -1 })).toThrow(RangeError);
  });
});

describe('sales tax', () => {
  it('adds and removes tax', () => {
    expect(calculateSalesTax({ amount: 1000, ratePercent: 18, mode: 'add' })).toEqual({
      net: 1000,
      tax: 180,
      total: 1180,
      halves: [90, 90],
    });
    expect(calculateSalesTax({ amount: 1180, ratePercent: 18, mode: 'remove' }).net).toBe(1000);
    expect(calculateSalesTax({ amount: 120, ratePercent: 20, mode: 'remove' }).tax).toBe(20);
  });

  it('handles zero amount and zero rate', () => {
    expect(calculateSalesTax({ amount: 0, ratePercent: 18, mode: 'add' }).total).toBe(0);
    expect(calculateSalesTax({ amount: 99.99, ratePercent: 0, mode: 'remove' }).tax).toBe(0);
  });

  it('always reconciles to the cent', () => {
    for (let cents = 1; cents < 5000; cents += 7) {
      for (const ratePercent of [5, 8.875, 13, 18, 40]) {
        for (const mode of ['add', 'remove'] as const) {
          const r = calculateSalesTax({ amount: cents / 100, ratePercent, mode });
          expect(roundTo(r.net + r.tax, 2)).toBe(r.total);
          expect(roundTo(r.halves[0] + r.halves[1], 2)).toBe(r.tax);
        }
      }
    }
  });

  it('refuses invalid input', () => {
    expect(() => calculateSalesTax({ amount: -1, ratePercent: 18, mode: 'add' })).toThrow();
    expect(() => calculateSalesTax({ amount: 1, ratePercent: 101, mode: 'add' })).toThrow();
  });
});
