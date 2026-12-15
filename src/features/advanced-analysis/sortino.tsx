import type { ToolContent } from '../../components/calculator/types';
import { sortino } from '../../lib/finance/statistics';
import { ReturnRatio } from './ReturnRatio';

const Calculator = () => (
  <ReturnRatio
    name="Sortino ratio"
    rateLabel="Lowest return you accept, per year"
    rateHint="Returns below this count as downside. Some people use 0 or a risk-free rate."
    riskLabel="Downside deviation, per year"
    calculate={(returns, rate, periods) => {
      const result = sortino(returns, rate, periods);
      return { ...result, yearlyRisk: result.yearlyDownside };
    }}
  />
);

export default {
  Calculator,
  method: (
    <>
      <p>
        Sortino ratio = (average return − target return) ÷ downside deviation, all per period, ×
        √(periods per year).
      </p>
      <p>
        Downside deviation is the square root of the average of (return − target)², counting any
        return at or above the target as zero. The average is over all periods, not only the bad
        ones.
      </p>
    </>
  ),
  assumptions: [
    'Some tools divide by only the number of bad periods, or use a different target. Compare ratios only when the method matches.',
    'The yearly target is converted with (1 + r)^(1 ÷ periods) − 1.',
    'If no return is below the target, there is no downside to divide by, so no ratio is shown.',
    'With few bad periods, the result is very sensitive to each one.',
  ],
  example: (
    <p>
      Monthly returns of 2, −1, 3, 4, −2 and 1 with a 3% yearly target give a Sortino ratio of 3.04
      per year.
    </p>
  ),
} satisfies ToolContent;
