import { describe, expect, it } from 'vitest';
import { calculateGrowth, MAX_GROWTH_MONTHS, monthlyRate, type GrowthInput } from './growth';

// Expected values were calculated separately with 50-digit decimals and closed-form formulas.
const base: GrowthInput = {
  initial: 0,
  monthlyContribution: 1000,
  monthlyRate: monthlyRate(12, 1),
  months: 120,
  timing: 'start',
};

describe('growth', () => {
  it('compounds a lump sum at the chosen frequency', () => {
    const quarterly = { ...base, initial: 100000, monthlyContribution: 0 };
    expect(calculateGrowth({ ...quarterly, monthlyRate: monthlyRate(8, 4) }).value).toBeCloseTo(
      220803.97,
      2,
    );
    expect(calculateGrowth(quarterly).value).toBeCloseTo(310584.82, 2);
  });

  it('adds monthly contributions under both return conventions', () => {
    expect(calculateGrowth(base).value).toBeCloseTo(224035.89, 2);
    expect(calculateGrowth({ ...base, monthlyRate: monthlyRate(12, 12) }).value).toBeCloseTo(
      232339.08,
      2,
    );
  });

  it('combines a lump sum with end-of-month contributions', () => {
    const result = calculateGrowth({
      ...base,
      initial: 100000,
      monthlyRate: monthlyRate(8, 4),
      timing: 'end',
    });
    expect(result.value).toBeCloseTo(403212.64, 2);
    expect(result.invested).toBe(220000);
    expect(result.gain).toBeCloseTo(183212.64, 2);
  });

  it('earns one extra month when contributions are made at the start', () => {
    const start = calculateGrowth(base).value;
    const end = calculateGrowth({ ...base, timing: 'end' }).value;
    expect(start / end).toBeCloseTo(1 + base.monthlyRate, 12);
  });

  it('gains nothing at zero return', () => {
    expect(calculateGrowth({ ...base, monthlyRate: monthlyRate(0, 1) }).gain).toBe(0);
  });

  it('reports each full year and the final month', () => {
    const points = calculateGrowth({ ...base, months: 30 }).points;
    expect(points.map((point) => point.month)).toEqual([12, 24, 30]);
  });

  it('refuses invalid or unrepresentable input', () => {
    expect(() => calculateGrowth({ ...base, months: 0 })).toThrow(RangeError);
    expect(() => calculateGrowth({ ...base, months: 1.5 })).toThrow(RangeError);
    expect(() => calculateGrowth({ ...base, months: MAX_GROWTH_MONTHS + 1 })).toThrow(RangeError);
    expect(() => calculateGrowth({ ...base, initial: -1 })).toThrow(RangeError);
    expect(() => monthlyRate(Number.NaN, 12)).toThrow(RangeError);
    expect(() =>
      calculateGrowth({ ...base, initial: 1e13, monthlyRate: monthlyRate(100, 1) }),
    ).toThrow(/too large/);
  });
});
