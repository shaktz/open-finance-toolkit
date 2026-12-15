import * as rates from '../../data/tradingCharges';
import type { Segment } from '../../data/tradingCharges';
import type { Line } from './incomeTax';
import { MAX_AMOUNT, requireRange } from './numbers';

export interface Trade {
  buyPrice: number;
  sellPrice: number;
  /** A side with a price of zero is treated as not traded. */
  quantity: number;
}

export interface Brokerage {
  type: 'none' | 'flat' | 'percent';
  /** Money per order for `flat`, percent of value for `percent`. */
  rate: number;
  /** Highest fee per order for `percent`. Zero means no cap. */
  cap: number;
}

export interface ChargesResult {
  buyValue: number;
  sellValue: number;
  lines: Line[];
  charges: number;
  /** Only meaningful when both sides are traded. */
  netProfit: number;
}

function brokerageFor(value: number, { type, rate, cap }: Brokerage): number {
  if (value === 0 || type === 'none') return 0;
  if (type === 'flat') return rate;
  const fee = (value * rate) / 100;
  return cap > 0 ? Math.min(fee, cap) : fee;
}

function settle(trade: Trade, lines: Line[]): ChargesResult {
  const { buyValue, sellValue } = values(trade);
  const charges = lines.reduce((sum, line) => sum + line.amount, 0);
  return { buyValue, sellValue, lines, charges, netProfit: sellValue - buyValue - charges };
}

function values({ buyPrice, sellPrice, quantity }: Trade) {
  requireRange('Buy price', buyPrice, 0, MAX_AMOUNT);
  requireRange('Sell price', sellPrice, 0, MAX_AMOUNT);
  requireRange('Quantity', quantity, 0, MAX_AMOUNT);
  const buyValue = buyPrice * quantity;
  const sellValue = sellPrice * quantity;
  if (buyValue + sellValue === 0) throw new RangeError('Enter a price and a quantity.');
  return { buyValue, sellValue };
}

const commission = (trade: Trade, brokerage: Brokerage) => {
  const { buyValue, sellValue } = values(trade);
  return brokerageFor(buyValue, brokerage) + brokerageFor(sellValue, brokerage);
};

export function indiaCharges(
  trade: Trade,
  segment: Segment,
  brokerage: Brokerage,
  exchangePercent: number,
  other: number,
): ChargesResult {
  requireRange('Exchange charge', exchangePercent, 0, 5);
  const { buyValue, sellValue } = values(trade);
  const turnover = buyValue + sellValue;
  const rule = rates.india.segments[segment];
  const broker = commission(trade, brokerage);
  const exchange = (turnover * exchangePercent) / 100;
  const sebi = (turnover * rates.india.sebiPercent) / 100;
  return settle(trade, [
    { label: 'Brokerage', amount: broker },
    {
      label: 'Securities transaction tax (STT)',
      amount: (buyValue * rule.sttBuy + sellValue * rule.sttSell) / 100,
    },
    { label: 'Exchange charges', amount: exchange },
    { label: 'SEBI fee', amount: sebi },
    { label: 'GST (18%)', amount: ((broker + exchange + sebi) * rates.india.gstPercent) / 100 },
    { label: 'Stamp duty', amount: (buyValue * rule.stamp) / 100 },
    { label: 'Other charges you entered', amount: other },
  ]);
}

export function usCharges(
  trade: Trade,
  brokerage: Brokerage,
  tafApplies: boolean,
  other: number,
): ChargesResult {
  const { sellValue } = values(trade);
  const sold = sellValue > 0 ? trade.quantity : 0;
  const taf = Math.min(sold * rates.us.taf.perShare, rates.us.taf.maximum);
  return settle(trade, [
    { label: 'Commission', amount: commission(trade, brokerage) },
    { label: 'SEC fee on the sale', amount: (sellValue * rates.us.secFeePercent) / 100 },
    { label: 'FINRA activity fee on the sale', amount: tafApplies ? taf : 0 },
    { label: 'Other charges you entered', amount: other },
  ]);
}

export function ukCharges(
  trade: Trade,
  brokerage: Brokerage,
  ukCompany: boolean,
  other: number,
): ChargesResult {
  const { buyValue, sellValue } = values(trade);
  const { amount, above } = rates.uk.ptmLevy;
  const levies = [buyValue, sellValue].filter((value) => value > above).length;
  return settle(trade, [
    { label: 'Dealing fee', amount: commission(trade, brokerage) },
    {
      label: 'Stamp Duty Reserve Tax on the purchase',
      amount: ukCompany ? (buyValue * rates.uk.stampDutyPercent) / 100 : 0,
    },
    { label: 'PTM levy', amount: ukCompany ? levies * amount : 0 },
    { label: 'Other charges you entered', amount: other },
  ]);
}

/** For countries without rates in this tool: only what the user types. */
export function genericCharges(
  trade: Trade,
  brokerage: Brokerage,
  buyTaxPercent: number,
  sellTaxPercent: number,
  other: number,
): ChargesResult {
  requireRange('Tax on buying', buyTaxPercent, 0, 100);
  requireRange('Tax on selling', sellTaxPercent, 0, 100);
  const { buyValue, sellValue } = values(trade);
  return settle(trade, [
    { label: 'Brokerage', amount: commission(trade, brokerage) },
    {
      label: 'Transaction taxes you entered',
      amount: (buyValue * buyTaxPercent + sellValue * sellTaxPercent) / 100,
    },
    { label: 'Other charges you entered', amount: other },
  ]);
}
