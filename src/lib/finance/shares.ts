import { MAX_AMOUNT, requireRange } from './numbers';

export interface Purchase {
  quantity: number;
  price: number;
  fees: number;
}

export function averagePrice(purchases: readonly Purchase[]) {
  let quantity = 0;
  let cost = 0;
  for (const purchase of purchases) {
    requireRange('Quantity', purchase.quantity, 0, MAX_AMOUNT);
    requireRange('Price', purchase.price, 0, MAX_AMOUNT);
    requireRange('Fees', purchase.fees, 0, MAX_AMOUNT);
    quantity += purchase.quantity;
    cost += purchase.quantity * purchase.price + purchase.fees;
  }
  if (quantity === 0) throw new RangeError('Enter a quantity above zero.');
  requireRange('Total cost', cost, 0, MAX_AMOUNT);
  return { quantity, cost, average: cost / quantity };
}

export function shareProfit(cost: number, quantity: number, price: number, fees: number) {
  const value = quantity * price - fees;
  return {
    value,
    profit: value - cost,
    percent: cost === 0 ? null : ((value - cost) / cost) * 100,
  };
}

/** Shares to buy at `price` so that the average becomes `target`. */
export function sharesForTarget(cost: number, quantity: number, price: number, target: number) {
  const average = cost / quantity;
  if (Math.abs(average - target) < 1e-9) return { extra: 0, spend: 0 };
  // Buying can only move the average towards the new price, and never all the way to it.
  if ((target - price) * (average - target) <= 0) {
    throw new RangeError(
      'Buying at this price cannot reach that average. Choose a target between your average and the new price.',
    );
  }
  const extra = (cost - target * quantity) / (target - price);
  requireRange('The amount to spend', extra * price, 0, MAX_AMOUNT);
  return { extra, spend: extra * price };
}
