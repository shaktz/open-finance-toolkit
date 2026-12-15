import type { RegionId } from '../config/regions';
import type { Source } from './types';

export interface SalesTaxInfo {
  taxName: string;
  presets: readonly { rate: number; label: string }[];
  note: string;
  sources: readonly Source[];
}

/** Date the official pages below were last checked. Update it only after rechecking them. */
export const salesTaxReviewed = '15 December 2026';

export const salesTax: Record<RegionId, SalesTaxInfo> = {
  IN: {
    taxName: 'GST',
    presets: [
      { rate: 5, label: 'Merit' },
      { rate: 18, label: 'Standard' },
      { rate: 40, label: 'Special' },
    ],
    note: 'Some goods have other rates or none. Check the rate for your item.',
    sources: [
      {
        title: 'Press Information Bureau: Next-Gen GST Process Reforms (2026)',
        url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2321603&reg=48&lang=2',
      },
      {
        title: 'Press Information Bureau: 56th GST Council meeting (September 2025)',
        url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2163555&reg=48&lang=2',
      },
    ],
  },
  GB: {
    taxName: 'VAT',
    presets: [
      { rate: 20, label: 'Standard' },
      { rate: 5, label: 'Reduced' },
      { rate: 0, label: 'Zero' },
    ],
    note: 'Some goods and services are exempt, which is different from zero-rated.',
    sources: [{ title: 'GOV.UK: VAT rates', url: 'https://www.gov.uk/vat-rates' }],
  },
  CA: {
    taxName: 'GST/HST',
    presets: [
      { rate: 5, label: 'GST' },
      { rate: 13, label: 'Ontario' },
      { rate: 14, label: 'Nova Scotia' },
      { rate: 15, label: 'NB, NL, PE' },
    ],
    note: 'Some provinces add their own sales tax. For a combined estimate, type both rates added together.',
    sources: [
      {
        title: 'Canada Revenue Agency: Which rate to charge',
        url: 'https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-gst/charge-gst-hst.html',
      },
    ],
  },
  AU: {
    taxName: 'GST',
    presets: [{ rate: 10, label: 'Standard' }],
    note: 'Some sales are GST-free.',
    sources: [
      {
        title: 'Australian Taxation Office: How GST works',
        url: 'https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/how-gst-works',
      },
    ],
  },
  US: {
    taxName: 'Sales tax',
    presets: [],
    note: 'There is no national sales tax. Type your combined state and local rate.',
    sources: [],
  },
  EU: {
    taxName: 'VAT',
    presets: [],
    note: 'Each country sets its own VAT rates. Type the rate that applies to you.',
    sources: [],
  },
  OTHER: {
    taxName: 'Tax',
    presets: [],
    note: 'Type the rate that applies to you.',
    sources: [],
  },
};
