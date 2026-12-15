import type { ToolContent } from '../components/calculator/types';

/** One separately loaded module per finished tool, keyed by its slug in data/tools.ts. */
export const toolModules: Record<string, () => Promise<{ default: ToolContent }>> = {
  'percentage-calculator': () => import('../features/everyday-utilities/percentage'),
  'discount-calculator': () => import('../features/everyday-utilities/discount'),
  'gst-vat-sales-tax-calculator': () => import('../features/everyday-utilities/salesTax'),
  'compound-interest-calculator': () => import('../features/investment-planning/compoundInterest'),
  'sip-and-lumpsum-calculator': () => import('../features/personal-finance/sipLumpsum'),
  'loan-emi-and-prepayment-calculator': () => import('../features/personal-finance/loan'),
};
