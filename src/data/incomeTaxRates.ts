import type { Source } from './types';

/** Upper limit of each band (null for no limit) and its rate in percent. */
export type Band = readonly [upTo: number | null, percent: number];

export type TaxCountry = 'IN' | 'US' | 'GB' | 'CA' | 'AU';

/** Date every source below was last checked. Update it only after rechecking all of them. */
export const incomeTaxReviewed = '15 December 2026';

export const taxYears: Record<TaxCountry, string> = {
  IN: 'Tax year 2026-27 (1 April 2026 to 31 March 2027)',
  US: 'Tax year 2026 (1 January to 31 December 2026)',
  GB: 'Tax year 2026 to 2027 (6 April 2026 to 5 April 2027)',
  CA: 'Tax year 2026 (1 January to 31 December 2026)',
  AU: 'Income year 2026–27 (1 July 2026 to 30 June 2027)',
};

const oldSlabs = (exempt: number): Band[] => [
  [exempt, 0],
  ...(exempt < 500_000 ? [[500_000, 5] as const] : []),
  [1_000_000, 20],
  [null, 30],
];

export const india = {
  newSlabs: [
    [400_000, 0],
    [800_000, 5],
    [1_200_000, 10],
    [1_600_000, 15],
    [2_000_000, 20],
    [2_400_000, 25],
    [null, 30],
  ] as readonly Band[],
  oldSlabs: {
    under60: oldSlabs(250_000),
    from60: oldSlabs(300_000),
    from80: oldSlabs(500_000),
  },
  standardDeduction: { new: 75_000, old: 50_000 },
  rebate: { new: { limit: 1_200_000, max: 60_000 }, old: { limit: 500_000, max: 12_500 } },
  /** Income above each amount, with the surcharge percent. */
  surcharge: {
    new: [
      [5_000_000, 10],
      [10_000_000, 15],
      [20_000_000, 25],
    ],
    old: [
      [5_000_000, 10],
      [10_000_000, 15],
      [20_000_000, 25],
      [50_000_000, 37],
    ],
  } as Record<'new' | 'old', readonly (readonly [number, number])[]>,
  cessPercent: 4,
  /** Employee and employer each pay this share of basic wages. */
  pfPercent: 12,
  /** Monthly wage ceiling since 17 September 2026. */
  pfMonthlyCeiling: 25_000,
};

const usSingle: readonly Band[] = [
  [12_400, 10],
  [50_400, 12],
  [105_700, 22],
  [201_775, 24],
  [256_225, 32],
  [640_600, 35],
  [null, 37],
];

export const us = {
  single: { bands: usSingle, standardDeduction: 16_100, medicareThreshold: 200_000 },
  joint: {
    bands: [
      [24_800, 10],
      [100_800, 12],
      [211_400, 22],
      [403_550, 24],
      [512_450, 32],
      [768_700, 35],
      [null, 37],
    ] as readonly Band[],
    standardDeduction: 32_200,
    medicareThreshold: 250_000,
  },
  separate: {
    bands: [...usSingle.slice(0, 5), [384_350, 35], [null, 37]] as readonly Band[],
    standardDeduction: 16_100,
    medicareThreshold: 125_000,
  },
  head: {
    bands: [
      [17_700, 10],
      [67_450, 12],
      [105_700, 22],
      [201_750, 24],
      [256_200, 32],
      [640_600, 35],
      [null, 37],
    ] as readonly Band[],
    standardDeduction: 24_150,
    medicareThreshold: 200_000,
  },
};
export const usPayroll = {
  socialSecurityPercent: 6.2,
  socialSecurityLimit: 184_500,
  medicarePercent: 1.45,
  additionalMedicarePercent: 0.9,
};

export const uk = {
  personalAllowance: 12_570,
  allowanceTaperStart: 100_000,
  /** Bands of income after the Personal Allowance. */
  bands: {
    rest: [
      [37_700, 20],
      [125_140, 40],
      [null, 45],
    ],
    scotland: [
      [3_967, 19],
      [16_956, 20],
      [31_092, 21],
      [62_430, 42],
      [125_140, 45],
      [null, 48],
    ],
  } as Record<'rest' | 'scotland', readonly Band[]>,
  nationalInsurance: [
    [12_570, 0],
    [50_270, 8],
    [null, 2],
  ] as readonly Band[],
  studentLoans: {
    none: { threshold: 0, percent: 0 },
    plan1: { threshold: 26_900, percent: 9 },
    plan2: { threshold: 29_385, percent: 9 },
    plan4: { threshold: 33_795, percent: 9 },
    plan5: { threshold: 25_000, percent: 9 },
    postgraduate: { threshold: 21_000, percent: 6 },
  },
};

export const canada = {
  bands: [
    [58_523, 14],
    [117_045, 20.5],
    [181_440, 26],
    [258_482, 29],
    [null, 33],
  ] as readonly Band[],
  creditPercent: 14,
  basicAmount: { max: 16_452, min: 14_829, taperStart: 181_440, taperEnd: 258_482 },
  employmentAmount: 1_501,
  cpp: { exemption: 3_500, limit: 74_600, basePercent: 4.95, firstAdditionalPercent: 1 },
  cpp2: { limit: 85_000, percent: 4 },
  ei: { limit: 68_900, percent: 1.63 },
};

export const australia = {
  bands: [
    [18_200, 0],
    [45_000, 15],
    [135_000, 30],
    [190_000, 37],
    [null, 45],
  ] as readonly Band[],
  /** Published for 2025–26. The 2026–27 thresholds were not out when this was checked. */
  medicare: { percent: 2, lower: 28_011, upper: 35_013, phaseInPercent: 10 },
  lowIncomeOffset: { max: 700, firstLimit: 37_500, secondLimit: 45_000, secondAmount: 325 },
};

export const incomeTaxSources: Record<TaxCountry, readonly Source[]> = {
  IN: [
    {
      title: 'Income Tax Department: FAQs on computation of tax (tax year 2026-27)',
      url: 'https://www.incometaxindia.gov.in/documents/d/guest/faqs-on-computation-of-tax',
    },
    {
      title: 'Union Budget: Finance Bill 2026 memorandum (rates and surcharge)',
      url: 'https://www.indiabudget.gov.in/doc/memo.pdf',
    },
    {
      title: 'Income-tax Act, 2025, section 19 (standard deduction)',
      url: 'https://wm.incometaxindia.gov.in/w/section-19-206',
    },
  ],
  US: [
    {
      title: 'IRS: Revenue Procedure 2025-32 (2026 rates and standard deduction)',
      url: 'https://www.irs.gov/pub/irs-drop/rp-25-32.pdf',
    },
  ],
  GB: [
    {
      title: 'GOV.UK: Rates and thresholds for employers 2026 to 2027',
      url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
    },
    { title: 'GOV.UK: Income Tax rates', url: 'https://www.gov.uk/income-tax-rates' },
  ],
  CA: [
    {
      title: 'Canada Revenue Agency: Tax rates and income brackets (2026)',
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html',
    },
    {
      title: 'Canada Revenue Agency: Payroll deductions tables T4032 (2026)',
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4032-payroll-deductions-tables/t4032oc-jan/t4032oc-january-general-information.html',
    },
  ],
  AU: [
    {
      title: 'Australian Taxation Office: Resident tax rates',
      url: 'https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents',
    },
    {
      title: 'Australian Taxation Office: Low income tax offset',
      url: 'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/tax-offsets/low-income-tax-offset',
    },
    {
      title: 'Australian Taxation Office: Medicare levy reduction',
      url: 'https://www.ato.gov.au/individuals-and-families/medicare-and-private-health-insurance/medicare-levy/medicare-levy-reduction/medicare-levy-reduction-for-low-income-earners',
    },
  ],
};

export const payrollSources: readonly Source[] = [
  {
    title: 'Press Information Bureau: EPF wage ceiling raised to ₹25,000 (2026)',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2314111&reg=48&lang=2',
  },
  {
    title: 'IRS: Publication 15 (2026), Social Security and Medicare',
    url: 'https://www.irs.gov/pub/irs-pdf/p15.pdf',
  },
  {
    title: 'IRS: Topic 560, Additional Medicare Tax',
    url: 'https://www.irs.gov/taxtopics/tc560',
  },
];
