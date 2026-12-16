import type { Source } from './types';

/** Date every rule and source below was last checked. Update it only after rechecking all. */
export const indiaReviewed = '16 December 2026';

/** Small savings rates are set every quarter. These apply from 1 October to 31 December 2026. */
export const ppf = { ratePercent: 7.1, minYearly: 500, maxYearly: 150_000 };

export const sukanya = {
  ratePercent: 8.2,
  minYearly: 250,
  maxYearly: 150_000,
  depositYears: 15,
  totalYears: 21,
};

export const epf = {
  /** Declared for 2025-26. The 2026-27 rate is declared after the year ends. */
  ratePercent: 8.25,
  sharePercent: 12,
  pensionPercent: 8.33,
  /** Monthly wages, from 17 September 2026. */
  ceiling: 25_000,
};

export const nps = {
  /** Smallest share that must buy a pension at normal exit. */
  minAnnuityPercent: { private: 20, government: 40 },
  /** Up to this amount, all of it can be taken as a lump sum. */
  fullWithdrawalLimit: 800_000,
  taxFreePercent: 60,
};

export const gratuity = { cap: 2_000_000, days: 15, monthDays: 26 };

export const hra = {
  rentLessPercent: 10,
  listedCitiesPercent: 50,
  otherPercent: 40,
};

export const indiaSources = {
  ppf: [
    {
      title: 'National Savings Institute: Public Provident Fund Scheme, 2019',
      url: 'https://www.nsiindia.gov.in/InternalPage.aspx?Id_Pk=169',
    },
    {
      title: 'Business Standard: small savings rates for October to December 2026',
      url: 'https://www.business-standard.com/finance/news/interest-rates-on-small-savings-schemes-remain-unchanged-for-oct-dec-126093001595_1.html',
    },
  ],
  sukanya: [
    {
      title: 'India Post: Sukanya Samriddhi Account Scheme, 2019',
      url: 'https://www.indiapost.gov.in/documents/offerings/schemesandservices/posb/SukanyaSamriddhiAccountScheme2019English.pdf',
    },
    {
      title: 'Business Standard: small savings rates for October to December 2026',
      url: 'https://www.business-standard.com/finance/news/interest-rates-on-small-savings-schemes-remain-unchanged-for-oct-dec-126093001595_1.html',
    },
  ],
  epf: [
    {
      title: 'Press Information Bureau: EPF wage ceiling and pension share (September 2026)',
      url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2313829&reg=48&lang=2',
    },
    {
      title: 'Press Information Bureau: 8.25% interest for 2025-26',
      url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2234502&reg=3&lang=1',
    },
  ],
  nps: [
    {
      title: 'PFRDA: Exits and withdrawals for the All Citizen Model',
      url: 'https://pfrda.org.in/documents/33652/676426/Exits+and+Withdrawals+under+NPS+for+All+Citizen+Model.pdf',
    },
    {
      title: 'Protean CRA: NPS exit rules for each sector',
      url: 'https://www.npscra.proteantech.in/nps-exit/',
    },
    {
      title: 'Income Tax Department: benefits for salaried people, including NPS',
      url: 'https://www.incometaxindia.gov.in/w/income-from-salary',
    },
  ],
  gratuity: [
    {
      title: 'Ministry of Labour: FAQs on the four Labour Codes (October 2026)',
      url: 'https://www.labour.gov.in/static/uploads/2026/11/da640b1558a315e81e22ce5ac12f463f.pdf',
    },
    {
      title: 'Code on Social Security, 2020, section 53',
      url: 'https://apps.labour.gov.in/cgit/sites/default/files/Social%20Security%20Code,%202020.pdf',
    },
  ],
  hra: [
    {
      title: 'Income Tax Department: Rule 279 of the Income-tax Rules, 2026',
      url: 'https://wm.incometaxindia.gov.in/web/guest/w/rule-279-1',
    },
    {
      title: 'Income Tax Department: House Rent Allowance calculator',
      url: 'https://www.incometaxindia.gov.in/tax-tools',
    },
  ],
} satisfies Record<string, readonly Source[]>;
