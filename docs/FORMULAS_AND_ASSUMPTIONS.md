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
