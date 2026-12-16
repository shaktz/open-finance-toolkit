import { describe, expect, it } from 'vitest';
import {
  epfBalances,
  epfMonth,
  gratuityAmount,
  hraExemption,
  npsAtExit,
  yearlyCreditedBalances,
} from './india';

// Reference values come from separate month-by-month ledgers in Python with exact fractions.

describe('PPF and Sukanya Samriddhi', () => {
  const ppf = { yearlyDeposit: 150_000, ratePercent: 7.1, depositYears: 15, totalYears: 16 };
  const ssy = { yearlyDeposit: 150_000, ratePercent: 8.2, depositYears: 15, totalYears: 21 };
  it.each([
    ['april', 4_068_208, 4_357_051, 7_182_127],
    ['monthly', 3_944_600, 4_224_667, 6_932_655],
    ['march', 3_798_514, 4_068_208, 6_637_825],
  ] as const)('matches the ledger for deposits in %s', (timing, year15, year16, girl) => {
    const balances = yearlyCreditedBalances({ ...ppf, timing });
    expect(balances[14]).toBe(year15);
    expect(balances[15]).toBe(year16);
    expect(yearlyCreditedBalances({ ...ssy, timing }).at(-1)).toBe(girl);
  });
  it('needs the account to last at least as long as the deposits', () => {
    expect(() => yearlyCreditedBalances({ ...ppf, timing: 'april', totalYears: 14 })).toThrow();
  });
});

describe('EPF', () => {
  it('splits the employer share as EPFO does at the ceiling', () => {
    const month = { wages: 25_000, fullWages: true, pensionMember: true, extraPercent: 0 };
    expect(epfMonth(month)).toEqual({ employee: 3000, employer: 917, pension: 2083 });
    expect(epfMonth({ ...month, wages: 60_000 })).toEqual({
      employee: 7200,
      employer: 5117,
      pension: 2083,
    });
    expect(epfMonth({ ...month, wages: 60_000, fullWages: false }).employee).toBe(3000);
    expect(epfMonth({ ...month, pensionMember: false }).employer).toBe(3000);
  });
  const base = {
    wages: 40_000,
    yearlyRisePercent: 5,
    fullWages: true,
    pensionMember: true,
    extraPercent: 0,
    openingBalance: 200_000,
    ratePercent: 8.25,
    years: 25,
  };
  it('matches the ledger', () => {
    const result = epfBalances(base);
    expect(result.balances.at(-1)).toBe(13_719_134);
    expect([result.own, result.employer, result.pension]).toEqual([2_749_080, 2_124_180, 624_900]);
    expect(epfBalances({ ...base, fullWages: false }).balances.at(-1)).toBe(5_150_303);
    const extra = { yearlyRisePercent: 0, pensionMember: false, extraPercent: 10, years: 1 };
    expect(epfBalances({ ...base, ...extra, openingBalance: 0 }).balances).toEqual([169_371]);
  });
});

describe('NPS', () => {
  const base = {
    years: 30,
    opening: 0,
    monthly: 5000,
    yearlyRisePercent: 5,
    returnPercent: 10,
    sector: 'private',
    annuityPercent: 40,
    annuityRatePercent: 6,
  } as const;
  it('matches the ledger and taxes only the part above 60%', () => {
    const result = npsAtExit(base);
    expect(result.corpus).toBeCloseTo(16_462_539.142, 2);
    expect(result.invested).toBeCloseTo(3_986_330.851, 2);
    expect(result.monthlyPension).toBeCloseTo(32_925.078, 2);
    expect(result.taxableLumpSum).toBeCloseTo(0, 6);
    const most = npsAtExit({ ...base, annuityPercent: 20 });
    expect(most.taxableLumpSum).toBeCloseTo(result.corpus * 0.2, 4);
  });
  it('applies the smallest pension share by sector, except for small amounts', () => {
    expect(() => npsAtExit({ ...base, annuityPercent: 19 })).toThrow('At least 20%');
    expect(() => npsAtExit({ ...base, sector: 'government', annuityPercent: 39 })).toThrow(
      'At least 40%',
    );
    expect(npsAtExit({ ...base, years: 5, annuityPercent: 0 }).annuity).toBe(0);
  });
});

describe('gratuity', () => {
  const base = { basic: 30_000, totalPay: 0, years: 7, months: 7, job: 'permanent' } as const;
  it('rounds more than six months up, and stops at the cap', () => {
    expect(gratuityAmount(base).amount).toBeCloseTo(138_461.538, 3);
    expect(gratuityAmount({ ...base, months: 6 }).countedYears).toBe(7);
    const long = gratuityAmount({ ...base, basic: 120_000, years: 31, months: 0 });
    expect(long.full).toBeCloseTo(2_146_153.846, 3);
    expect(long.amount).toBe(2_000_000);
  });
  it('uses half of total pay when basic is lower, as in the ministry example', () => {
    expect(gratuityAmount({ ...base, basic: 20_000, totalPay: 60_000 }).wages).toBe(30_000);
    expect(gratuityAmount({ ...base, totalPay: 50_000 }).wages).toBe(30_000);
    expect(() => gratuityAmount({ ...base, totalPay: 10_000 })).toThrow('Total pay');
  });
  it('checks the years needed for each kind of job', () => {
    expect(gratuityAmount({ ...base, years: 4, months: 11 }).amount).toBe(0);
    expect(gratuityAmount({ ...base, years: 1, months: 0, job: 'fixed-term' }).eligible).toBe(true);
    expect(gratuityAmount({ ...base, years: 0, months: 8, job: 'death' }).countedYears).toBe(1);
  });
});

describe('HRA', () => {
  const base = { salary: 50_000, allowance: 20_000, rent: 18_000, months: 12, listedCity: true };
  it('uses the smallest of the three limits', () => {
    expect(hraExemption(base)).toEqual({
      limits: { received: 240_000, rent: 156_000, city: 300_000 },
      exempt: 156_000,
      taxable: 84_000,
    });
    const high = { ...base, allowance: 30_000, rent: 40_000 };
    expect(hraExemption(high).exempt).toBe(300_000);
    expect(hraExemption({ ...high, listedCity: false }).exempt).toBe(240_000);
    expect(hraExemption({ ...base, rent: 4000 }).exempt).toBe(0);
  });
});
