import type { ToolContent } from '../../components/calculator/types';
import { sharpe } from '../../lib/finance/statistics';
import { ReturnRatio } from './ReturnRatio';

const Calculator = () => (
  <ReturnRatio
    name="Sharpe ratio"
    rateLabel="Risk-free rate per year"
    rateHint="Such as the yield on short-term government bonds."
    riskLabel="Volatility, per year"
    calculate={(returns, rate, periods) => {
      const result = sharpe(returns, rate, periods);
      return { ...result, yearlyRisk: result.yearlyDeviation };
    }}
  />
);

export default {
  Calculator,
  method: (
    <p>
      Sharpe ratio = (average return − risk-free return) ÷ standard deviation of returns, all per
      period, × √(periods per year). The yearly risk-free rate is converted with (1 + r)
      <sup>1 ÷ periods</sup> − 1. The standard deviation is the sample version.
    </p>
  ),
  assumptions: [
    'Years are counted as 252 daily, 52 weekly, 12 monthly or 4 quarterly returns.',
    'Scaling by the square root assumes returns in different periods are unrelated.',
    'If the returns never change, there is no risk to divide by, so no ratio is shown.',
    'A negative ratio means the return was below the risk-free rate. Negative ratios should not be ranked against each other.',
    'The ratio treats big gains and big losses as equally risky.',
  ],
  example: (
    <p>
      Monthly returns of 2, −1, 3, 4, −2 and 1 with a 3% yearly risk-free rate give a Sharpe ratio
      of 1.38 per year.
    </p>
  ),
} satisfies ToolContent;
