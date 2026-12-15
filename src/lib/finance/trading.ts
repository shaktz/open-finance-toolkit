import { MAX_AMOUNT, requireRange } from './numbers';

const requirePrice = (name: string, value: number, min = 0.000001) =>
  requireRange(name, value, min, MAX_AMOUNT);

export function positionSize(input: {
  equity: number;
  riskAmount: number;
  entry: number;
  stop: number;
  lotSize: number;
}) {
  requirePrice('Account value', input.equity);
  requireRange('Risk', input.riskAmount, 0, input.equity);
  requirePrice('Entry price', input.entry);
  requirePrice('Stop-loss price', input.stop, 0);
  requirePrice('Lot size', input.lotSize);
  const riskPerUnit = Math.abs(input.entry - input.stop);
  if (riskPerUnit === 0) throw new RangeError('The entry and stop-loss prices must be different.');
  // The tiny margin stops 100 / 0.1 from becoming 999 units.
  const lots = Math.floor(input.riskAmount / (riskPerUnit * input.lotSize) + 1e-9);
  const quantity = lots * input.lotSize;
  return {
    direction: input.stop < input.entry ? ('long' as const) : ('short' as const),
    riskPerUnit,
    lots,
    quantity,
    exposure: quantity * input.entry,
    actualRisk: quantity * riskPerUnit,
  };
}

export function riskReward(input: {
  direction: 'long' | 'short';
  entry: number;
  stop: number;
  target: number;
  quantity: number;
}) {
  const { direction, entry, stop, target, quantity } = input;
  requirePrice('Entry price', entry);
  requirePrice('Stop-loss price', stop, 0);
  requirePrice('Target price', target, 0);
  requireRange('Quantity', quantity, 0, MAX_AMOUNT);
  const sign = direction === 'long' ? 1 : -1;
  const risk = (entry - stop) * sign;
  const reward = (target - entry) * sign;
  if (risk <= 0 || reward <= 0) {
    throw new RangeError(
      direction === 'long'
        ? 'For a long trade, the stop loss must be below the entry and the target above it.'
        : 'For a short trade, the stop loss must be above the entry and the target below it.',
    );
  }
  return {
    risk,
    reward,
    totalRisk: risk * quantity,
    totalReward: reward * quantity,
    ratio: reward / risk,
    /** Share of trades that must win to break even, before costs. */
    breakEvenWinPercent: (risk / (risk + reward)) * 100,
  };
}

export function drawdown(peak: number, current: number) {
  requirePrice('Peak value', peak);
  requireRange('Current value', current, 0, MAX_AMOUNT);
  if (current > peak) throw new RangeError('The current value must not be above the peak.');
  return {
    loss: peak - current,
    drawdownPercent: ((peak - current) / peak) * 100,
    /** Null when everything is lost, because no gain can recover from zero. */
    recoveryPercent: current === 0 ? null : (peak / current - 1) * 100,
  };
}

/** Largest fall from any earlier high in a list of values, oldest first. */
export function maxDrawdown(values: readonly number[]) {
  if (values.length < 2) throw new RangeError('Enter at least 2 values.');
  let high = 0;
  let worst = { peak: values[0] ?? 0, trough: values[0] ?? 0, ratio: 0 };
  for (const value of values) {
    requirePrice('Portfolio value', value, 0);
    high = Math.max(high, value);
    if (high === 0) throw new RangeError('The first value must be above zero.');
    const ratio = 1 - value / high;
    if (ratio > worst.ratio) worst = { peak: high, trough: value, ratio };
  }
  return { peak: worst.peak, trough: worst.trough, ...drawdown(worst.peak, worst.trough) };
}

export interface OptionInput {
  type: 'call' | 'put';
  side: 'buy' | 'sell';
  strike: number;
  premium: number;
  /** Units in total: lots × lot size. */
  quantity: number;
}

/** Profit or loss at expiry for the whole position, before costs. */
export function optionPayoff(option: OptionInput, price: number): number {
  const intrinsic = Math.max(
    0,
    option.type === 'call' ? price - option.strike : option.strike - price,
  );
  return (intrinsic - option.premium) * option.quantity * (option.side === 'buy' ? 1 : -1);
}

export function analyseOption(option: OptionInput) {
  requirePrice('Strike price', option.strike);
  requireRange('Premium', option.premium, 0, MAX_AMOUNT);
  requirePrice('Quantity', option.quantity);
  if (option.type === 'put' && option.premium > option.strike) {
    throw new RangeError('A put premium cannot be more than its strike price.');
  }
  const premiumTotal = option.premium * option.quantity;
  // Best case for the buyer. Null means no limit.
  const buyerBest =
    option.type === 'call' ? null : (option.strike - option.premium) * option.quantity;
  return {
    breakEven:
      option.type === 'call' ? option.strike + option.premium : option.strike - option.premium,
    maxProfit: option.side === 'buy' ? buyerBest : premiumTotal,
    maxLoss: option.side === 'buy' ? premiumTotal : buyerBest,
  };
}
