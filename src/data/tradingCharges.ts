import type { Source } from './types';

export const tradingChargesReviewed = '15 December 2026';

export type Segment = 'delivery' | 'intraday' | 'futures' | 'options';

interface SegmentRates {
  /** Securities transaction tax, as a percent of each side's value (premium for options). */
  sttBuy: number;
  sttSell: number;
  /** Stamp duty on the buy side, percent. */
  stamp: number;
  /** NSE transaction charge including its investor protection fund share, percent, each side. */
  nse: number;
}

export const india = {
  segments: {
    delivery: { sttBuy: 0.1, sttSell: 0.1, stamp: 0.015, nse: 0.00307 },
    intraday: { sttBuy: 0, sttSell: 0.025, stamp: 0.003, nse: 0.00307 },
    futures: { sttBuy: 0, sttSell: 0.05, stamp: 0.002, nse: 0.00183 },
    options: { sttBuy: 0, sttSell: 0.15, stamp: 0.003, nse: 0.03553 },
  } as Record<Segment, SegmentRates>,
  /** ₹10 per crore. */
  sebiPercent: 0.0001,
  /** On brokerage, exchange charges and the SEBI fee. */
  gstPercent: 18,
};

export const us = {
  /** $20.60 per million dollars of sales, since 4 April 2026. */
  secFeePercent: 0.00206,
  /** FINRA Trading Activity Fee per share sold. Set to zero for October to December 2026. */
  taf: { perShare: 0.000195, maximum: 9.79 },
};

export const uk = {
  stampDutyPercent: 0.5,
  /** Charged per trade worth more than the threshold. */
  ptmLevy: { amount: 1.5, above: 10_000 },
};

export const tradingSources: readonly Source[] = [
  {
    title: 'NSE: Securities Transaction Tax rates from 1 April 2026',
    url: 'https://nsearchives.nseindia.com/content/circulars/FATAX73524.pdf',
  },
  {
    title: 'NSE: Transaction charges from 1 March 2026',
    url: 'https://nsearchives.nseindia.com/content/circulars/FA73061.pdf',
  },
  {
    title: 'NSE: SEBI turnover fees and other levies',
    url: 'https://www.nseindia.com/static/invest/first-time-investor-sebi-turnover-fees-stt-other-levies',
  },
  {
    title: 'NSE: Stamp duty',
    url: 'https://www.nseindia.com/static/invest/first-time-investor-stamp-duty-charges-taxes',
  },
  {
    title: 'US SEC: Section 31 fee rate from 4 April 2026',
    url: 'https://www.sec.gov/rules-regulations/fee-rate-advisories/2026-2',
  },
  {
    title: 'US SEC: FINRA pause of the Trading Activity Fee (2026)',
    url: 'https://www.sec.gov/files/rules/sro/finra/2026/34-106409.pdf',
  },
  {
    title: 'FINRA: Fee schedule, including the Trading Activity Fee for 2027',
    url: 'https://www.finra.org/rules-guidance/rule-filings/sr-finra-2024-019/fee-adjustment-schedule',
  },
  { title: 'GOV.UK: Tax when you buy shares', url: 'https://www.gov.uk/tax-buy-shares' },
  {
    title: 'UK Takeover Panel: PTM levy',
    url: 'https://www.thetakeoverpanel.org.uk/disclosure/ptm-levy',
  },
];
