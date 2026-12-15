import { describe, expect, it } from 'vitest';
import { bondPrice, bondYield } from './bond';
import { normalGenerator, percentile, randomGenerator, simulateRetirement } from './monteCarlo';
import { analysePortfolio, groupHoldings } from './portfolio';
import { cagr, dayNumber, xirr } from './returns';
import { beta, correlation, mean, sharpe, sortino, standardDeviation } from './statistics';
import {
  analyseOption,
  drawdown,
  maxDrawdown,
  optionPayoff,
  positionSize,
  riskReward,
} from './trading';

const flows = (...items: [string, number][]) =>
  items.map(([date, amount]) => ({ day: dayNumber(date) ?? Number.NaN, amount }));

describe('CAGR and XIRR', () => {
  it('calculates CAGR', () => {
    expect(cagr(100000, 250000, 7)).toBeCloseTo(13.985228, 6);
    expect(cagr(100, 0, 2)).toBe(-100);
    expect(() => cagr(0, 100, 1)).toThrow(RangeError);
  });
  it('matches the published spreadsheet example (37.336%)', () => {
    const result = xirr(
      flows(
        ['2008-01-01', -10000],
        ['2008-03-01', 2750],
        ['2008-10-30', 4250],
        ['2009-02-15', 3250],
        ['2009-04-01', 2750],
      ),
    );
    expect(result).toBeCloseTo(37.336253, 5);
  });
  it('handles losses, any order and large returns', () => {
    expect(xirr(flows(['2021-01-01', 50], ['2020-01-02', -100]))).toBeCloseTo(-50, 6);
    expect(xirr(flows(['2021-01-01', -100], ['2022-01-01', 5000]))).toBeCloseTo(4900, 4);
  });
  it('refuses flows with no answer or several answers', () => {
    expect(() => xirr(flows(['2021-01-01', -100], ['2022-01-01', -5]))).toThrow(/at least one/);
    expect(() => xirr(flows(['2021-01-01', -100], ['2021-01-01', 110]))).toThrow(/same/);
    // -100, +230, -132 has two answers: 10% and 20%.
    expect(() =>
      xirr(flows(['2021-01-01', -100], ['2022-01-01', 230], ['2023-01-01', -132])),
    ).toThrow(/more than one/);
  });
  it('checks real dates, including leap days', () => {
    expect(dayNumber('2024-02-29')).not.toBeNull();
    expect(dayNumber('2023-02-29')).toBeNull();
    expect(dayNumber('')).toBeNull();
  });
});

describe('portfolio', () => {
  const rows = [
    { name: 'Equity', value: 6000, targetPercent: 50 },
    { name: 'Bonds', value: 4000, targetPercent: 50 },
  ];
  it('finds weights, drift and balanced trades', () => {
    const result = analysePortfolio(rows);
    expect(result.rows.map((row) => row.weight)).toEqual([60, 40]);
    expect(result.rows.map((row) => row.drift)).toEqual([10, -10]);
    expect(result.rows.map((row) => row.trade)).toEqual([-1000, 1000]);
    expect(analysePortfolio(rows, 2000).rows.map((row) => row.trade)).toEqual([0, 2000]);
  });
  it('adds up rows with the same name', () => {
    const grouped = groupHoldings([
      ...rows,
      { name: ' equity ', value: 1000, targetPercent: null },
    ]);
    expect(grouped).toHaveLength(2);
    expect(grouped[0]).toMatchObject({ value: 7000, targetPercent: 50 });
  });
  it('refuses targets that do not add up', () => {
    expect(() => analysePortfolio([{ name: 'A', value: 1, targetPercent: 90 }])).toThrow(/90%/);
    expect(() => analysePortfolio(rows, -10000)).toThrow(RangeError);
    expect(() => analysePortfolio([{ name: 'A', value: 0, targetPercent: null }])).toThrow();
  });
});

describe('trading', () => {
  const position = { equity: 100000, riskAmount: 1000, entry: 500, stop: 490, lotSize: 1 };
  it('sizes a position without going over the risk', () => {
    expect(positionSize(position)).toMatchObject({
      quantity: 100,
      exposure: 50000,
      actualRisk: 1000,
    });
    expect(positionSize({ ...position, lotSize: 75 }).quantity).toBe(75);
    expect(positionSize({ ...position, riskAmount: 100, entry: 1, stop: 0.9 }).quantity).toBe(1000);
    expect(positionSize({ ...position, stop: 510 }).direction).toBe('short');
    expect(positionSize({ ...position, riskAmount: 5 }).quantity).toBe(0);
    expect(() => positionSize({ ...position, stop: 500 })).toThrow(RangeError);
  });
  it('compares risk and reward in both directions', () => {
    const long = { direction: 'long', entry: 100, stop: 95, target: 115, quantity: 10 } as const;
    expect(riskReward(long)).toMatchObject({ totalRisk: 50, totalReward: 150, ratio: 3 });
    expect(riskReward(long).breakEvenWinPercent).toBe(25);
    expect(riskReward({ ...long, direction: 'short', stop: 105, target: 90 }).ratio).toBe(2);
    expect(() => riskReward({ ...long, stop: 101 })).toThrow(RangeError);
  });
  it('measures drawdown and recovery', () => {
    expect(drawdown(200, 100)).toEqual({ loss: 100, drawdownPercent: 50, recoveryPercent: 100 });
    expect(drawdown(200, 0).recoveryPercent).toBeNull();
    expect(maxDrawdown([100, 120, 90, 130, 104])).toMatchObject({ peak: 120, trough: 90 });
    expect(maxDrawdown([100, 110]).drawdownPercent).toBe(0);
    expect(() => drawdown(100, 101)).toThrow(RangeError);
  });
  it('calculates option payoffs at expiry', () => {
    const call = { type: 'call', side: 'buy', strike: 100, premium: 5, quantity: 50 } as const;
    expect([90, 105, 120].map((price) => optionPayoff(call, price))).toEqual([-250, 0, 750]);
    expect(analyseOption(call)).toEqual({ breakEven: 105, maxProfit: null, maxLoss: 250 });
    expect(analyseOption({ ...call, side: 'sell' })).toMatchObject({
      maxProfit: 250,
      maxLoss: null,
    });
    const put = { ...call, type: 'put' } as const;
    expect(optionPayoff(put, 0)).toBe(4750);
    expect(analyseOption(put)).toEqual({ breakEven: 95, maxProfit: 4750, maxLoss: 250 });
    expect(optionPayoff({ ...put, side: 'sell' }, 0)).toBe(-4750);
    expect(() => analyseOption({ ...put, premium: 101 })).toThrow(RangeError);
  });
});

describe('bond yield', () => {
  const bond = {
    faceValue: 1000,
    price: 950,
    couponPercent: 6,
    paymentsPerYear: 2,
    periods: 20,
  } as const;
  it('solves for yield to maturity', () => {
    const result = bondYield(bond);
    expect(result.ytmPercent).toBeCloseTo(6.69390218, 7);
    expect(result.effectiveYtmPercent).toBeCloseTo(6.805923, 6);
    expect(result.currentYieldPercent).toBeCloseTo(6.315789, 6);
  });
  it('equals the coupon at par and handles zero-coupon bonds', () => {
    expect(bondYield({ ...bond, price: 1000 }).ytmPercent).toBeCloseTo(6, 9);
    const zero = {
      ...bond,
      couponPercent: 0,
      price: 500,
      paymentsPerYear: 1,
      periods: 10,
    } as const;
    expect(bondYield(zero).ytmPercent).toBeCloseTo((2 ** 0.1 - 1) * 100, 9);
    expect(bondPrice({ ...bond, periods: 4 }, 0)).toBe(1120);
  });
  it('supports prices that give a negative yield and refuses impossible ones', () => {
    expect(bondYield({ ...bond, price: 1700 }).ytmPercent).toBeLessThan(0);
    expect(() => bondYield({ ...bond, price: 0.01 })).toThrow(RangeError);
  });
});

describe('return statistics', () => {
  const a = [2, -1, 3, 4, -2, 1];
  const b = [1, -2, 2, 3, -1, 2];
  it('matches a separate statistics library', () => {
    expect(correlation(a, b)).toBeCloseTo(0.8970842059, 9);
    expect(beta(a, b).beta).toBeCloseTo(1.0707964602, 9);
    expect(sharpe(a, 3, 12).ratio).toBeCloseTo(1.3757669591, 9);
    expect(sortino(a, 3, 12).ratio).toBeCloseTo(3.0384661684, 9);
  });
  it('keeps sign and exact limits', () => {
    expect(correlation(a, a)).toBeCloseTo(1, 12);
    expect(
      correlation(
        a,
        a.map((value) => -value),
      ),
    ).toBeCloseTo(-1, 12);
    expect(
      sharpe(
        a.map((value) => value - 5),
        3,
        12,
      ).ratio,
    ).toBeLessThan(0);
  });
  it('refuses flat, short or misaligned data', () => {
    expect(correlation([0.1, 0.1, 0.1], [1, 2, 3])).toBeNull();
    expect(() => beta(a, [1, 1, 1, 1, 1, 1])).toThrow(/never change/);
    expect(() => sharpe([0.1, 0.1, 0.1], 0, 12)).toThrow(/never change/);
    expect(() => sortino([1, 2, 3], 0, 12)).toThrow(/below the target/);
    expect(() => correlation(a, b.slice(1))).toThrow(/same number/);
    expect(() => beta([1, 2], [1, 2])).toThrow(/at least 3/);
  });
});

describe('Monte Carlo', () => {
  const plan = {
    corpus: 100000,
    monthlyContribution: 1000,
    yearsToRetirement: 20,
    yearsInRetirement: 25,
    monthlyWithdrawal: 2000,
    inflationPercent: 3,
    returnPercent: 7,
    volatilityPercent: 12,
    simulations: 1000,
    seed: 1,
  };
  it('draws uniform and normal numbers with the right shape', () => {
    const random = randomGenerator(7);
    const uniform = Array.from({ length: 100_000 }, random);
    expect(mean(uniform)).toBeCloseTo(0.5, 2);
    expect(uniform.every((value) => value >= 0 && value < 1)).toBe(true);
    const normal = Array.from({ length: 100_000 }, normalGenerator(7));
    expect(Math.abs(mean(normal))).toBeLessThan(0.015);
    expect(standardDeviation(normal)).toBeCloseTo(1, 1);
    expect(normal.filter((value) => Math.abs(value) < 1.96).length / 100_000).toBeCloseTo(0.95, 2);
  });
  it('gives the same answer for the same seed', () => {
    expect(simulateRetirement(plan)).toEqual(simulateRetirement(plan));
    expect(simulateRetirement(plan)).not.toEqual(simulateRetirement({ ...plan, seed: 2 }));
  });
  it('matches the fixed-return ledger when volatility is zero', () => {
    const result = simulateRetirement({
      ...plan,
      volatilityPercent: 0,
      yearsInRetirement: 1,
      monthlyWithdrawal: 0,
    });
    let expected = 100000;
    for (let month = 0; month < 240; month++) expected = (expected + 1000) * 1.07 ** (1 / 12);
    expect(result.points[19]?.middle).toBeCloseTo(expected, 4);
    expect(result.successPercent).toBe(100);
  });
  it('has a median close to the typical return and ordered bands', () => {
    const result = simulateRetirement({
      ...plan,
      monthlyContribution: 0,
      monthlyWithdrawal: 0,
      simulations: 10_000,
    });
    const tenth = result.points[9];
    expect((tenth?.middle ?? 0) / (100000 * 1.07 ** 10)).toBeCloseTo(1, 1);
    for (const point of result.points) {
      expect(point.low <= point.middle && point.middle <= point.high).toBe(true);
    }
  });
  it('responds sensibly to withdrawals', () => {
    const success = (monthlyWithdrawal: number) =>
      simulateRetirement({ ...plan, monthlyWithdrawal }).successPercent;
    expect(success(500)).toBeGreaterThan(success(3000));
    expect(success(1e6)).toBe(0);
    expect(percentile([1, 2, 3, 4], 50)).toBe(2.5);
  });
});
