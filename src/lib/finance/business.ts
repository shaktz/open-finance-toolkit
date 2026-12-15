import { MAX_AMOUNT, requireRange, roundTo } from './numbers';

const DAY_HOURS = 8;

export function freelanceRate(input: {
  takeHome: number;
  costs: number;
  taxPercent: number;
  weeksOff: number;
  billableHours: number;
}) {
  requireRange('Take-home pay', input.takeHome, 0, MAX_AMOUNT);
  requireRange('Costs', input.costs, 0, MAX_AMOUNT);
  requireRange('Tax', input.taxPercent, 0, 90);
  requireRange('Weeks off', input.weeksOff, 0, 51);
  requireRange('Paid hours', input.billableHours, 0.1, 168);
  const profit = input.takeHome / (1 - input.taxPercent / 100);
  const income = profit + input.costs;
  const weeks = 52 - input.weeksOff;
  const hourly = income / (weeks * input.billableHours);
  return {
    income,
    tax: profit - input.takeHome,
    hours: weeks * input.billableHours,
    hourly,
    daily: hourly * DAY_HOURS,
    monthly: income / 12,
  };
}

/** Margin is the share of the price. Markup is the share of the cost. */
export function marginFromPrice(cost: number, price: number) {
  requireRange('Cost', cost, 0, MAX_AMOUNT);
  requireRange('Price', price, 0.01, MAX_AMOUNT);
  const profit = price - cost;
  return {
    price,
    profit,
    marginPercent: (profit / price) * 100,
    markupPercent: cost === 0 ? null : (profit / cost) * 100,
  };
}

export function priceFromMargin(cost: number, marginPercent: number) {
  requireRange('Margin', marginPercent, 0, 99.99);
  requireRange('Cost', cost, 0.01, MAX_AMOUNT);
  return marginFromPrice(cost, cost / (1 - marginPercent / 100));
}

export function breakEven(input: {
  fixedCosts: number;
  price: number;
  unitCost: number;
  targetProfit: number;
}) {
  requireRange('Fixed costs', input.fixedCosts, 0, MAX_AMOUNT);
  requireRange('Target profit', input.targetProfit, 0, MAX_AMOUNT);
  const perUnit = input.price - input.unitCost;
  if (perUnit <= 0) {
    throw new RangeError(
      'The price must be more than the cost of one unit. Otherwise every sale loses money.',
    );
  }
  // Whole units: a part of a sale does not count. The tiny step removes binary noise.
  const units = (amount: number) => Math.ceil(Number((amount / perUnit).toPrecision(12)));
  const toBreakEven = units(input.fixedCosts);
  const toTarget = units(input.fixedCosts + input.targetProfit);
  requireRange('Sales', toTarget * input.price, 0, MAX_AMOUNT);
  return {
    perUnit,
    units: toBreakEven,
    sales: toBreakEven * input.price,
    targetUnits: toTarget,
    targetSales: toTarget * input.price,
  };
}

export interface InvoiceLine {
  quantity: number;
  price: number;
  taxPercent: number;
}

/**
 * Each line is rounded to 0.01, then the discount. Tax is worked out once for each tax rate, so
 * the printed lines always add up to the printed total.
 */
export function invoiceTotals(lines: readonly InvoiceLine[], discountPercent: number) {
  requireRange('Discount', discountPercent, 0, 100);
  const taxed = new Map<number, number>();
  const amounts = lines.map((line) => {
    requireRange('Quantity', line.quantity, 0, 1e9);
    requireRange('Price', line.price, 0, 1e12);
    requireRange('Tax', line.taxPercent, 0, 100);
    const amount = roundTo(line.quantity * line.price, 2);
    const afterDiscount = roundTo(amount * (1 - discountPercent / 100), 2);
    taxed.set(line.taxPercent, (taxed.get(line.taxPercent) ?? 0) + afterDiscount);
    return amount;
  });
  const subtotal = roundTo(
    amounts.reduce((sum, amount) => sum + amount, 0),
    2,
  );
  const net = roundTo(
    [...taxed.values()].reduce((sum, amount) => sum + amount, 0),
    2,
  );
  const taxes = [...taxed]
    .filter(([ratePercent]) => ratePercent > 0)
    .sort(([a], [b]) => a - b)
    .map(([ratePercent, base]) => ({
      ratePercent,
      base: roundTo(base, 2),
      tax: roundTo((base * ratePercent) / 100, 2),
    }));
  const tax = taxes.reduce((sum, item) => sum + item.tax, 0);
  requireRange('The total', net + tax, 0, 1e13);
  return {
    amounts,
    subtotal,
    discount: roundTo(subtotal - net, 2),
    net,
    taxes,
    total: roundTo(net + tax, 2),
  };
}
