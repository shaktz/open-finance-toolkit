# Formulas and assumptions

Each tool's page shows its method, assumptions and example to users. This file adds conventions and test references. Reference values marked "independent" were calculated separately with 50-digit decimals and closed-form formulas, not with the code under test.

Shared rules: calculations are not rounded until display, half is rounded away from zero, amounts above 1e15 are refused, and blank required fields never become zero.

## Percentage

- Part: `value * p / 100`. Share: `part / whole * 100`. Change: `(to - from) / |from| * 100`. Whole: `part * 100 / p`. Before a change: `final * 100 / (100 + p)`.
- Refused: a zero start, whole or percentage where it would divide by zero, and a decrease of 100% or more in reverse.
- Example: 1,200 after a 20% rise was 1,000. Tests: `src/lib/finance/basics.test.ts`.

## Discount

- `(price - first discount) * (1 - extra / 100)`, then tax is added.
- Example: 2,000, less 20%, less 10%, plus 5% tax is 1,512. Tests: `basics.test.ts`.

## GST, VAT and sales tax

- Add: `tax = amount * r / 100`. Remove: `net = total * 100 / (100 + r)`.
- Rounded to 2 decimals inside the calculation, so `net + tax = total` exactly. If the tax cannot be halved, CGST gets the extra 0.01.
- India's split is chosen by the user and never inferred.
- Example: 1,000 at 18% is 1,180. Tests: `basics.test.ts`.
- Rates reviewed 2026-12-15. Official sources are in `src/data/salesTaxRates.ts`. India 5, 18, 40; UK 20, 5, 0; Canada 5, 13, 14, 15; Australia 10. The US, euro area and other regions have no preset.
- Limits: general rates only. Item-level rates, exemptions and Canadian provincial sales taxes are not modelled.

## Compound interest

- Equal monthly rate: `i = (1 + r/n)^(n/12) - 1`. The balance is worked out monthly, with additions at the start or end of the month.
- Example (independent): 100,000 at 8% quarterly for 10 years is 220,803.97. With 1,000 added at each month end it is 403,212.64. Tests: `src/lib/finance/growth.test.ts`.

## SIP and lumpsum

- Same engine. The default treats the return as an effective yearly return, `(1 + r)^(1/12) - 1`. The alternative is `r / 12`, used by many SIP calculators and higher for the same inputs.
- Example (independent): 1,000 a month at 12% for 10 years, paid at month start, is 224,035.89 (effective) or 232,339.08 (`r / 12`). Tests: `growth.test.ts`.

## Loan EMI and prepayment

- `payment = P * i / (1 - (1 + i)^-n)`. `i` is `r / 12`, or `(1 + r/2)^(1/6) - 1` for half-yearly interest.
- An extra payment is applied just after that month's regular payment. It either shortens the loan or lowers the payment.
- Examples (independent): 200,000 at 7% for 240 months is 1,550.60 a month and 172,143.49 interest. With 20,000 extra after month 24 it ends in 200 months with 129,627.48 interest, or the payment falls to 1,387.50 with 156,913.80 interest. 300,000 at 5% half-yearly for 25 years is 1,744.81. Tests: `src/lib/finance/loan.test.ts`.
- Limits: fixed rate, no fees, and no rounding of each payment.

## Planning tools

Tests: `src/lib/finance/planning.test.ts`. All examples are independent.

- **Emergency fund:** `target = expenses * months`; gap divided by the months left. No interest. Example: 2,000 x 6 less 3,000 over 12 months is 750.
- **Inflation:** `amount * (1 + i)^years` and `amount / (1 + i)^years`. Example: 1,000 at 6% for 10 years is 1,790.85 and 558.39.
- **Savings goal:** end-of-period savings at `(1 + r)^(1/p) - 1`. Example: 500,000 from 50,000 in 5 years at 8% needs 5,847.36 a month.
- **Retirement:** monthly growth before retirement (start of month). The need is the present value, on the first day of retirement, of spending paid monthly in advance and rising monthly with inflation. The example is on the tool page.
- **FD and RD:** `P * (1 + r/n)^(n*t)`; each recurring instalment is compounded for its own time from the start of its month. Example: 100,000 at 7% quarterly for 2 years is 114,888.18; 5,000 a month is 129,098.90.
- **Education loan:** interest during the pause is paid, simple (added once) or compounded monthly; then a level payment. Example: 1,000,000 at 10%, 30 months, 10 years is 13,215.07, 16,518.84 or 16,950.92.
- **Debt payoff:** monthly interest of rate / 12, all minimums, then all spare money to one debt. The total budget stays fixed. Limit 600 months. Example: 1,256.15 against 1,518.60 interest.
- **Rent or buy:** both people spend the same each month, and the one with the cheaper month invests the difference. Rent rises yearly; home value and investments grow monthly. Example: 178,139 against 190,270 after 10 years.
- **Dividend income:** `shares * dividend * payments`, less one flat tax rate.
- **Net worth, currency:** sums, and amount x a typed rate. CSV export disarms cells that a spreadsheet could run as formulas.

## Borrowing, household and business tools

Tests: `src/lib/finance/everyday.test.ts`. Examples marked * are independent month-by-month ledgers.

- **Loan affordability:** payment = income x share less other payments; the loan is the level payment formula reversed. The 40% share is an example, not a lender rule. Example*: 1,700 a month at 7% for 20 years repays 219,270.26.
- **Refinance:** payments left now, less payments on the new loan, less fees paid in cash. Fees are covered after `fees / monthly saving`, rounded up. Example*: saves 17,456.57, covered after 27 months.
- **Car, buy or lease:** both compared on the day the lease ends. Buying = deposit + payments made + amount owed - car value. Example*: 17,377.62 against 16,700.
- **Life cover:** present value of monthly costs paid in advance and rising monthly with inflation, plus debts and goals, less savings and existing cover. Example*: 639,204.39.
- **Budget:** sums compared with a split the user sets. 50/30/20 is a starting point.
- **Splitter:** whole cents. An uneven cent goes to the first people who share the cost. The largest debtor pays the largest creditor until all are level.
- **Regular withdrawals:** effective yearly return, withdrawal at each month end, rising once a year. Looks ahead 60 years. Example*: 243 months; highest start for 25 years 2,630.10.
- **Early retirement:** worked in today's money with the return after inflation. Target = spending / withdrawal share. Example*: 253 months.
- **Average share price:** fees included in cost. Target quantity = `(cost - target x held) / (target - price)`. Refused when the target is not between the average and the new price.
- **Freelance rate:** `(take-home / (1 - tax) + costs) / (working weeks x paid hours)`. Example: 74.78.
- **Margin and break-even:** margin on price, markup on cost, units rounded up.
- **Invoice:** each line rounded to 0.01, then the discount, then tax once for each rate. No country's invoice rules are checked.

## Market and portfolio tools

Tests: `src/lib/finance/markets.test.ts`.

- **CAGR:** `(end / begin)^(1/years) - 1`.
- **XIRR:** actual/365. Scans yearly growth factors from 0.0001 to 10,000 in 2,000 logarithmic steps, then bisects. Outflows are negative. Refuses flows without both signs, flows all on one day, no root, or several roots. Two roots inside one scan step could be missed. Reference: the published spreadsheet example, 37.336%.
- **Allocation and rebalancing:** `trade = new total * target - value`. Targets must total 100% (tolerance 0.01).
- **Position size:** rounds down to whole lots. **Risk to reward** checks price order for the direction. **Drawdown:** recovery is `peak / value - 1`.
- **Options:** single European-style payoff at expiry. Unlimited profit or loss is stated, not shown as a number.
- **Bond yield:** price on a coupon date with whole periods, solved by bisection between -99% and 1,000% per period. The quoted yield is period yield x payments a year. Independent example: 6.6939%.
- **Correlation, beta, Sharpe, Sortino:** sample statistics (n - 1). At least 3 returns. Yearly rates become `(1 + r)^(1/p) - 1` per period, and ratios are scaled by `sqrt(p)`. Downside deviation averages over all periods. Flat series are refused. Checked against Python's `statistics` module.
- **Monte Carlo:** independent monthly lognormal growth, `exp(ln(1 + r)/12 + v/sqrt(12) * z)`, Box-Muller normals from a seeded mulberry32 generator. The entered return is the median. Cash moves at the start of the month. Tests cover the distribution, repeatability, and the zero-volatility ledger.

## India: savings and salary

Tests: `src/lib/finance/india.test.ts`. Rules, rates and sources: `src/data/indiaSchemes.ts`, reviewed 2026-12-16. These tools always use rupees. Reference values are separate Python month-by-month ledgers.

- **PPF, Sukanya Samriddhi:** monthly interest on the lowest balance from the 5th to the month end, credited yearly and rounded to a rupee. PPF runs to the end of the 15th year after the opening year, so 16 financial years. Sukanya: deposits for 15 years, maturity after 21. Examples: 40,68,208 and 71,82,127.
- **EPF:** 12% each side, rounded to a rupee. Employer pension share is 8.33% of wages up to 25,000. Each contribution earns from the next month. Example: 1,37,19,134.
- **EPF pension ceiling:** press releases from EPFO offices (23 September 2026) give 2,083 a month. G.S.R. 890(E) of 15 October 2026 sets 15,000 for the Central Government's 1.16% share. Some readers apply it to the employer share too. The page says so.
- **NPS:** exit at 60 or later. Smallest pension share 20% (private) or 40% (government), none up to 8 lakh. The tax-free lump sum is 60% of the balance. The 8 to 12 lakh instalment choice is not modelled.
- **Gratuity:** wages x 15 / 26 x years, more than 6 months rounds up, capped at 20 lakh. Wages are at least half of total pay (Labour Ministry FAQ 9 example: 60,000 gives 30,000).
- **HRA:** least of three limits in Rule 279 of the Income-tax Rules, 2026. 50% in eight cities. Old regime only.

## Tax and charges

Tests: `src/lib/finance/tax.test.ts`. Rates and sources: `src/data/incomeTaxRates.ts` and `src/data/tradingCharges.ts`. All reviewed 2026-12-15.

| Country        | Year         | Checked against                                                                  |
| -------------- | ------------ | -------------------------------------------------------------------------------- |
| India          | 2026-27      | Three surcharge examples published by the Income Tax Department                  |
| United States  | 2026         | Base amounts printed in Revenue Procedure 2025-32                                |
| United Kingdom | 2026 to 2027 | Hand calculation from GOV.UK bands                                               |
| Canada         | 2026         | Credit total in the CRA's T4032 example, and the published contribution maximums |
| Australia      | 2026-27      | Base amounts in the ATO table                                                    |

Known limits:

- US state, Canadian provincial and Quebec rules are not built in. Users type an estimate.
- Australia uses the 2025-26 low-income Medicare thresholds, the latest published when checked.
- India: capital gains and other special-rate income are not covered. The EPF ceiling is 25,000 a month, from 17 September 2026, applied to the whole year.
- Trading: India (NSE rates), the US and the UK only. BSE's charge was found only on a broker's page, so users type it.

### Rates to recheck

| When           | What                                                                                          |
| -------------- | --------------------------------------------------------------------------------------------- |
| 1 January 2027 | FINRA fee restarts; new US and Canadian tax years; PPF and Sukanya rates (then every quarter) |
| 1 April 2027   | India: new tax year, STT; EPF rate for 2026-27                                                |
| 6 April 2027   | UK: new tax year                                                                              |
| 1 July 2027    | Australia: 15% rate falls to 14%, new offset                                                  |
