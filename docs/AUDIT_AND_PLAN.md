# Milestone 0: audit and plan

Date: 2026-12-15. Status: **approved by the owner**, with the changes below.
Source of truth: [master specification](../OPEN_FINANCE_TOOLKIT_MASTER_SPEC.md).

## Owner decisions, 2026-12-15

These replace the matching parts of the master specification and of the audit below.

| Topic                  | Decision                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| Audience               | Global, not India-first. Country rules for India, the US, the UK, Canada and Australia first |
| Address                | `https://meedhimoney.com/tools/`, linked from the existing Meedhimoney site                  |
| Hosting                | The existing Bluehost plan, instead of Cloudflare Pages                                      |
| Public name            | Meedhimoney Free Tools (working name). The repository keeps its name                         |
| License and visibility | MIT, public                                                                                  |
| Support link           | Buy Me a Coffee, optional                                                                    |
| Release style          | Staged. Finished tools are listed first, the rest as "Coming later"                          |

### What "global" changes

- **Any country now:** tools that are plain maths need only a currency and number format.
- **Per-country rules:** sales tax, income tax, take-home pay and brokerage charges need verified rules for each country. They are released country by country.
- Four tools were renamed to suit: GST, VAT & Sales Tax; Income Tax; Take-Home Pay; Brokerage & Trading Charges.

## 1. Repository audit (observed facts)

| Item                                       | Finding                                                  |
| ------------------------------------------ | -------------------------------------------------------- |
| Repository                                 | `shaktz/open-finance-toolkit`                            |
| Default branch                             | `main`, with no commits before this work                 |
| Existing files, branches, uncommitted work | None                                                     |
| Visibility                                 | **Public** already                                       |
| License                                    | None                                                     |
| GitHub Pages                               | Not enabled                                              |
| Deployment configuration                   | None in the repository. Cloudflare was not inspected     |
| Existing portfolio tracker                 | Not in this repository. Nothing to overwrite             |
| Build environment                          | Node 22.23.5, npm 10.9.9, git 2.43.0, Chromium available |

## 2. Assumptions (not confirmed)

- "Open Finance Toolkit" is the working name. No domain is assumed.
- npm is the package manager (no existing lockfile to follow).
- English-only interface, INR and Indian digit grouping by default.
- Cloudflare Pages will serve the site from the domain root.

## 3. Architecture

Static single-page app. See [ARCHITECTURE.md](ARCHITECTURE.md) for the rules. In short:

```text
src/
  app/        app shell, routes
  components/ layout, calculator, shared UI
  config/     site.ts: every owner-supplied link, in one place
  data/       tools.ts: the tool registry, the only catalogue source
  features/   one folder per category, one folder per tool (UI only)
  lib/        finance/ (pure maths), format/, validation/
  pages/      home, about, privacy, methodology, contributing, disclaimer
e2e/          Playwright journeys and the network audit
```

Version decisions, checked against npm on the audit date:

| Package      | Choice                  | Reason                                                                                                        |
| ------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| TypeScript   | 6.0.3, not 7.0.2        | `typescript-eslint` 8.76.0 accepts `<6.1.0` only                                                              |
| ESLint       | 10                      | `eslint-plugin-jsx-a11y` 6.10.2 does not support it, so accessibility is to be checked in the browser instead |
| React Router | 8, added in Milestone 1 | Needs Node >= 22.22.0                                                                                         |
| Recharts     | Not installed           | Add only if a small SVG chart proves insufficient                                                             |

## 4. Milestones

| #   | Scope                                                                                                                                       | Done when                                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 0   | Audit, plan, project skeleton                                                                                                               | Owner has reviewed this document                                         |
| 1   | Routing, design system, home search and filters, static pages, shared calculator components, parsing and formatting, issue and PR templates | Checks pass; nested routes refresh correctly; network audit passes       |
| 2   | Percentage, Discount, GST, Compound Interest, SIP and Lumpsum, Loan EMI and Prepayment (in that order)                                      | Each tool meets the spec section 8 definition of done                    |
| 3a  | Emergency Fund, Inflation, Savings Goal, FD and RD, Currency Converter, Net Worth                                                           | Same                                                                     |
| 3b  | CAGR and XIRR, Asset Allocation, Retirement, Debt Payoff, Rent vs Buy, Education Loan                                                       | Same, plus convergence tests for XIRR                                    |
| 4a  | Position Size, Risk-to-Reward, Drawdown, Options Payoff, Rebalancing, Dividend Income                                                       | Same                                                                     |
| 4b  | Bond Yield, Correlation, Beta, Sharpe, Sortino, Monte Carlo                                                                                 | Same, plus numerical-method documentation and reference checks           |
| 5   | Income Tax, CTC to In-Hand, Brokerage and Charges                                                                                           | Official sources recorded with effective dates; otherwise "Needs review" |
| 6   | Privacy, accessibility and performance audit                                                                                                | No open critical or high issues                                          |
| 7   | Public release                                                                                                                              | Owner approves deployment                                                |

CTC to In-Hand moves from Milestone 3 to 5 because it depends on income tax rules.

## 5. Risks

| Risk                                                          | Impact | Mitigation                                                                                                 |
| ------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------- |
| Tax, GST or market-charge rules are out of date               | High   | No rate is shown as current without an official source and review date                                     |
| GST is in the first group, and its preset rates are rules too | High   | Rate is typed by the user; presets are added only once verified                                            |
| Financial formula error                                       | High   | Pure functions, independently calculated examples, boundary tests                                          |
| Host injects an analytics script                              | High   | Content Security Policy blocks third-party scripts and all connections; leave Cloudflare Web Analytics off |
| The "33 tools" headline appears while few work                | Medium | Show the available count and mark planned tools                                                            |
| Floating-point artefacts                                      | Medium | Round only for display; document rounding per tool                                                         |
| Monte Carlo is slow on phones                                 | Medium | Cap the simulation count; move to a Web Worker if measurements require it                                  |
| Repository is public without a license                        | Medium | Owner decision 1                                                                                           |

## 6. Open decisions

1. Final public name, if not "Meedhimoney Free Tools".
2. Approval to go live. Given; live since 16 December 2026.
3. Offline installation (PWA): recommended for after the first release.
