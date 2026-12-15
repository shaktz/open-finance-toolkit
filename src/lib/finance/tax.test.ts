import { describe, expect, it } from 'vitest';
import {
  australiaTax,
  canadaContributions,
  canadaTax,
  indiaTax,
  ukNationalInsurance,
  ukStudentLoan,
  ukTax,
  usPayrollTax,
  usTax,
  type IndiaInput,
  type UsStatus,
} from './incomeTax';
import { indiaTakeHome, type IndiaPayInput } from './takeHome';
import { genericCharges, indiaCharges, ukCharges, usCharges } from './tradingCharges';

const line = (result: { lines: { label: string; amount: number }[] }, label: string) =>
  result.lines.find((item) => item.label.startsWith(label))?.amount ?? Number.NaN;

describe('India income tax, 2026-27', () => {
  const old: IndiaInput = {
    salary: 0,
    otherIncome: 0,
    regime: 'old',
    age: 'under60',
    deductions: 0,
    professionalTax: 0,
  };
  const fresh: IndiaInput = { ...old, regime: 'new' };

  // Worked examples published by the Income Tax Department in its FAQs.
  it.each([
    [5_100_000, 70_000, 1_469_000],
    [10_200_000, 421_250, 3_425_500],
    [10_700_000, 453_375, 3_614_910],
  ])('matches the official surcharge example for %i', (otherIncome, surcharge, tax) => {
    const result = indiaTax({ ...old, otherIncome });
    expect(line(result, 'Surcharge')).toBeCloseTo(surcharge, 6);
    expect(result.tax).toBe(tax);
  });

  it('gives a full rebate up to 12 lakh, then marginal relief', () => {
    expect(indiaTax({ ...fresh, salary: 1_275_000 }).tax).toBe(0);
    // 12,10,000 taxable: slab tax 61,500 is limited to the 10,000 above 12 lakh, plus 4% cess.
    expect(indiaTax({ ...fresh, otherIncome: 1_210_000 }).tax).toBe(10_400);
    // Far above the limit there is no relief: 1,20,000 + 4%.
    expect(indiaTax({ ...fresh, otherIncome: 1_600_000 }).tax).toBe(124_800);
    expect(indiaTax({ ...fresh, otherIncome: 2_400_000 }).tax).toBe(312_000);
  });

  it('uses the old regime’s rebate, age limits and deductions', () => {
    expect(indiaTax({ ...old, otherIncome: 500_000 }).tax).toBe(0);
    expect(indiaTax({ ...old, otherIncome: 500_010 }).tax).toBe(13_000);
    expect(indiaTax({ ...old, otherIncome: 1_000_000, age: 'from80' }).tax).toBe(104_000);
    const result = indiaTax({
      ...old,
      salary: 1_200_000,
      deductions: 150_000,
      professionalTax: 2_500,
    });
    expect(result.taxableIncome).toBe(997_500);
    expect(indiaTax({ ...fresh, salary: 1_200_000, deductions: 150_000 }).taxableIncome).toBe(
      1_125_000,
    );
  });

  it('caps the new regime surcharge at 25% and the old at 37%', () => {
    const high = 100_000_000;
    const ratio = (regime: 'new' | 'old') => {
      const result = indiaTax({ ...old, regime, otherIncome: high });
      return line(result, 'Surcharge') / line(result, 'Tax on the slabs');
    };
    expect(ratio('new')).toBeCloseTo(0.25, 9);
    expect(ratio('old')).toBeCloseTo(0.37, 9);
  });

  it('never makes a person worse off at a threshold beyond the extra income and cess', () => {
    for (const regime of ['new', 'old'] as const) {
      for (const limit of [5e6, 1e7, 2e7, 5e7]) {
        const below = indiaTax({ ...old, regime, otherIncome: limit }).tax;
        const above = indiaTax({ ...old, regime, otherIncome: limit + 10_000 }).tax;
        expect(above - below).toBeLessThanOrEqual(10_410);
      }
    }
  });
});

describe('US federal tax, 2026', () => {
  // Base amounts printed in Revenue Procedure 2025-32.
  it.each<[UsStatus, number, number, number]>([
    ['single', 16_100, 640_600, 192_979.25],
    ['single', 16_100, 105_700, 17_966],
    ['joint', 32_200, 768_700, 206_583.5],
    ['joint', 32_200, 211_400, 35_932],
    ['head', 24_150, 640_600, 191_171],
    ['separate', 16_100, 384_350, 103_291.75],
  ])('matches the IRS table for %s', (status, standard, taxable, tax) => {
    expect(usTax(taxable + standard, status, 0).tax).toBeCloseTo(tax, 6);
  });
  it('uses the larger deduction', () => {
    expect(usTax(100_000, 'single', 20_000).taxableIncome).toBe(80_000);
    expect(usTax(10_000, 'single', 0).tax).toBe(0);
  });
  it('caps Social Security and adds the extra Medicare tax', () => {
    const [social, medicare] = usPayrollTax(300_000, 'single');
    expect(social?.amount).toBeCloseTo(11_439, 6);
    expect(medicare?.amount).toBeCloseTo(4_350 + 900, 6);
  });
});

describe('UK, 2026 to 2027', () => {
  it('calculates Income Tax with the allowance taper', () => {
    expect(ukTax(60_000, 'rest').tax).toBeCloseTo(11_432, 6);
    expect(ukTax(110_000, 'rest').tax).toBeCloseTo(33_432, 6);
    expect(ukTax(125_140, 'rest').taxableIncome).toBe(125_140);
    expect(ukTax(12_570, 'rest').tax).toBe(0);
    expect(ukTax(50_000, 'scotland').tax).toBeCloseTo(8_982.05, 2);
  });
  it('calculates National Insurance and student loans', () => {
    expect(ukNationalInsurance(60_000)).toBeCloseTo(3_210.6, 6);
    expect(ukStudentLoan(60_000, 'plan2')).toBeCloseTo(2_755.35, 6);
    expect(ukStudentLoan(20_000, 'plan1')).toBe(0);
    expect(ukStudentLoan(60_000, 'none')).toBe(0);
  });
});

describe('Canada, 2026', () => {
  it('reaches the published maximum contributions', () => {
    const top = canadaContributions(200_000);
    expect(top.cpp).toBeCloseTo(4_230.45, 6);
    expect(top.cpp2).toBeCloseTo(416, 6);
    expect(top.ei).toBeCloseTo(1_123.07, 6);
  });
  it('matches the credits in the Canada Revenue Agency’s T4032 example', () => {
    // 1,300 a week: credits are 14% of 22,227.92 (the agency rounds each week's contributions).
    expect(-line(canadaTax(67_600, 0), 'Federal tax credits')).toBeCloseTo(22_227.92 * 0.14, 1);
  });
  it('reduces the basic amount for high incomes and never goes below zero', () => {
    expect(canadaTax(10_000, 0).tax).toBe(0);
    const high = canadaTax(400_000, 0);
    const base = (14_829 + 3_519.45 + 1_123.07 + 1_501) * 0.14;
    expect(-line(high, 'Federal tax credits')).toBeCloseTo(base, 6);
  });
});

describe('Australia, 2026–27', () => {
  it('matches the tax office table', () => {
    expect(line(australiaTax(135_000), 'Tax on the brackets')).toBeCloseTo(31_020, 6);
    expect(line(australiaTax(190_000), 'Tax on the brackets')).toBeCloseTo(51_370, 6);
    expect(australiaTax(100_000).tax).toBeCloseTo(22_520, 6);
  });
  it('phases the offset and Medicare levy', () => {
    expect(australiaTax(18_200).tax).toBe(0);
    expect(australiaTax(30_000).tax).toBeCloseTo(1_770 - 700 + 198.9, 6);
    expect(line(australiaTax(45_000), 'Low income')).toBeCloseTo(-325, 6);
    expect(line(australiaTax(66_667), 'Low income')).toBeCloseTo(0, 1);
    expect(line(australiaTax(35_013), 'Medicare')).toBeCloseTo(700.2, 1);
  });
});

describe('India take-home pay', () => {
  const base: IndiaPayInput = {
    ctc: 1_200_000,
    variable: 0,
    basicPercent: 50,
    pf: 'full',
    gratuityInCtc: true,
    professionalTax: 2_500,
    regime: 'new',
    age: 'under60',
    deductions: 0,
  };
  it('splits the CTC', () => {
    const pay = indiaTakeHome(base);
    expect(pay.employerPf).toBe(72_000);
    expect(pay.gratuity).toBeCloseTo(28_846.15, 2);
    expect(pay.tax).toBe(0);
    expect(pay.takeHome).toBeCloseTo(1_200_000 - 144_000 - 28_846.15 - 2_500, 1);
    expect(pay.monthly * 12).toBeCloseTo(pay.takeHome, 6);
  });
  it('limits PF to the wage ceiling', () => {
    expect(indiaTakeHome({ ...base, pf: 'ceiling' }).employeePf).toBe(36_000);
    expect(indiaTakeHome({ ...base, pf: 'none' }).employeePf).toBe(0);
  });
  it('keeps variable pay out of the monthly figure but not out of the year', () => {
    const pay = indiaTakeHome({ ...base, ctc: 2_400_000, variable: 300_000 });
    expect(pay.monthly * 12 + pay.variableAfterTax).toBeCloseTo(pay.takeHome, 6);
    expect(() => indiaTakeHome({ ...base, variable: 900_000 })).toThrow(/basic pay/);
  });
});

describe('trading charges', () => {
  const trade = { buyPrice: 1000, sellPrice: 1100, quantity: 100 };
  const flat = { type: 'flat', rate: 20, cap: 0 } as const;

  it('itemises an Indian delivery trade', () => {
    const result = indiaCharges(trade, 'delivery', { ...flat, type: 'none' }, 0.00307, 0);
    expect(line(result, 'Securities')).toBeCloseTo(210, 9);
    expect(line(result, 'Exchange')).toBeCloseTo(6.447, 9);
    expect(line(result, 'SEBI')).toBeCloseTo(0.21, 9);
    expect(line(result, 'GST')).toBeCloseTo(1.19826, 9);
    expect(line(result, 'Stamp')).toBeCloseTo(15, 9);
    expect(result.netProfit).toBeCloseTo(10_000 - 232.85526, 6);
  });
  it('applies intraday, futures and options tax to the sale only', () => {
    const stt = (segment: 'intraday' | 'futures' | 'options') =>
      line(indiaCharges(trade, segment, flat, 0, 0), 'Securities');
    expect(stt('intraday')).toBeCloseTo(27.5, 9);
    expect(stt('futures')).toBeCloseTo(55, 9);
    expect(stt('options')).toBeCloseTo(165, 9);
    expect(line(indiaCharges(trade, 'options', flat, 0, 0), 'GST')).toBeCloseTo(7.2378, 4);
  });
  it('charges brokerage only on sides that trade, with a cap', () => {
    const buyOnly = { ...trade, sellPrice: 0 };
    expect(line(usCharges(buyOnly, flat, true, 0), 'Commission')).toBe(20);
    const capped = { type: 'percent', rate: 0.03, cap: 20 } as const;
    expect(line(usCharges(trade, capped, true, 0), 'Commission')).toBe(40);
    expect(line(usCharges(trade, { ...capped, cap: 0 }, true, 0), 'Commission')).toBeCloseTo(63, 9);
    expect(() => usCharges({ ...trade, quantity: 0 }, flat, true, 0)).toThrow(RangeError);
  });
  it('adds US fees to sales only', () => {
    const million = { buyPrice: 10, sellPrice: 10, quantity: 100_000 };
    const result = usCharges(million, flat, true, 0);
    expect(line(result, 'SEC')).toBeCloseTo(20.6, 9);
    expect(line(result, 'FINRA')).toBe(9.79);
    expect(line(usCharges(million, flat, false, 0), 'FINRA')).toBe(0);
    expect(line(usCharges({ ...million, sellPrice: 0 }, flat, true, 0), 'FINRA')).toBe(0);
  });
  it('adds UK stamp duty and the PTM levy', () => {
    const result = ukCharges({ buyPrice: 10, sellPrice: 12, quantity: 1000 }, flat, true, 0);
    expect(line(result, 'Stamp')).toBe(50);
    // 10,000 is not above the limit; 12,000 is.
    expect(line(result, 'PTM')).toBe(1.5);
    const exempt = ukCharges({ buyPrice: 10, sellPrice: 12, quantity: 1000 }, flat, false, 0);
    expect(line(exempt, 'Stamp') + line(exempt, 'PTM')).toBe(0);
  });
  it('uses only typed rates elsewhere', () => {
    expect(genericCharges(trade, flat, 0.3, 0.1, 5).charges).toBeCloseTo(40 + 300 + 110 + 5, 9);
  });
});
