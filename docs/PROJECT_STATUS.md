# Project status

Updated: 2026-12-15

## Milestones 0, 1 and 2: plan, foundation and first six tools (built, not live)

**Completed**

- Plan updated for a global audience at `meedhimoney.com/tools`
- Country choice, search, category filters, content pages, shared calculator parts
- Percentage, Discount, GST/VAT/Sales Tax, Compound Interest, SIP and Lumpsum, Loan EMI and Prepayment
- Sales tax rates checked on official pages for India, the UK, Canada and Australia
- A separate HTML file per page, a sitemap, and Apache settings
- MIT license, issue forms and pull request template

**Tests run on 2026-12-15**

| Command            | Result                                                                |
| ------------------ | --------------------------------------------------------------------- |
| `npm run check`    | Passed: types, lint, format, 40 unit tests, build                     |
| `npm run test:e2e` | Passed: 50 of 50 (25 tests on desktop and phone sizes, Chromium only) |

**Not tested:** Bluehost, the GitHub Actions workflow, Firefox, Safari, screen readers.

**Known issues**

- Page text is drawn by JavaScript. Titles and descriptions are in the HTML, but the body is not.
- Canadian provincial sales taxes must be added by the user.
- Vite prints a warning about a future configuration format. It does not affect the build.

**Owner decisions needed:** approval to go live, and the final public name.

**Next steps**

1. Owner tries the tools.
2. Milestone 3a: Emergency Fund, Inflation, Savings Goal, FD and RD, Currency Converter, Net Worth.
3. With approval: add a Free Tools link to meedhimoney.com and upload the build to its `tools` folder.
