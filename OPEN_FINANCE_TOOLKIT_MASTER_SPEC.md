# OPEN FINANCE TOOLKIT
## Master Product Requirements & Development Specification

**Working project name:** Open Finance Toolkit  
**Tagline:** Your finances. Your data. Your control.  
**Project type:** Free, open-source, privacy-first financial calculators and analysis tools  
**Primary market:** India-first, with globally useful tools where practical  
**Repository suggestion:** `open-finance-toolkit`  
**Suggested license:** MIT (confirm before publishing)  
**Suggested deployment:** Cloudflare Pages  
**Status:** Master specification — implementation must follow the acceptance criteria below.

---

## 1. Product vision

Build one trustworthy, fast, mobile-friendly website containing 33 practical financial tools. The tools should help people understand, plan, calculate, and analyse common financial decisions without requiring an account, subscription, or payment.

The product exists to create useful public value. Core tools must remain free. Users may optionally support the project through Buy Me a Coffee, but support must never unlock features or affect access.

**Core promise:** financial inputs and calculations are processed locally in the user's browser. The application must not send financial values, imported files, calculation results, or personal financial information to a project-controlled server.

The site should be genuinely open source, easy to inspect, easy to contribute to, and straightforward to deploy.

### Product principles
1. Free to use; no paywall and no feature gating.
2. No login, registration, or account system.
3. Privacy by design: calculations happen in the browser.
4. No application database or application backend.
5. No analytics, advertising trackers, session replay, or telemetry.
6. No unnecessary cookies, external fonts, or third-party scripts.
7. Transparent formulas, assumptions, limitations, and references.
8. Financial accuracy and explainability over visual gimmicks.
9. Mobile-first, accessible, quick, and usable on modest devices.
10. No personalised investment recommendations or promises of returns.

---

## 2. Non-negotiable privacy and security contract

### Application behaviour
- Build a static client-side application. Do not create a backend API, database, authentication, user profiles, or cloud sync.
- All calculator inputs, uploaded CSV files, intermediate calculations, and results must remain in browser memory unless a user explicitly chooses a local export or local save feature.
- Do not transmit financial inputs or results to Cloudflare, GitHub, analytics services, error reporting tools, AI services, or any other endpoint.
- Do not add Google Analytics, Google Tag Manager, Meta Pixel, Hotjar, PostHog, Sentry, advertising pixels, or equivalent services.
- Do not load third-party fonts or remote scripts. Prefer bundled assets and system font stacks.
- Do not add a live currency-rate API by default. Currency conversion must support a manually entered exchange rate, with a clear label that the rate is user-supplied and may be stale.
- CSV imports must be parsed locally. Do not upload imported files.
- Avoid localStorage by default. If a tool later offers local persistence, make it opt-in, explain where data is stored, provide a clear delete/reset action, and never sync it.
- Do not include secrets, API keys, credentials, or private user data in source control.
- External links such as Buy Me a Coffee and official references may leave the site; clearly identify external destinations.

### Infrastructure transparency
Do not claim that literally no data is processed anywhere. Static hosting and network providers may process technical request information such as IP addresses, request metadata, or security logs. The privacy notice must distinguish:
- **Application data:** financial inputs, imported files, and calculations are not collected or transmitted by the application.
- **Hosting/network data:** the hosting provider may process technical access logs under its own policies.

### Privacy acceptance checks
- Inspect the production build and network requests.
- Confirm no request contains calculator inputs, imported data, or calculation outputs.
- Confirm there are no analytics/tracking dependencies or unexpected third-party requests.
- Add a privacy page describing the actual implementation, not aspirational claims.

---

## 3. Technology and architecture

### Recommended stack
- React
- TypeScript with strict mode
- Vite
- Tailwind CSS
- Recharts only where charts materially improve understanding; otherwise use lightweight SVG/CSS.
- Vitest for unit tests
- Playwright for critical end-to-end flows
- ESLint and Prettier
- Cloudflare Pages for static hosting
- GitHub for public source control and issue tracking

Do not add Python, Rust, a backend, microservices, serverless functions, or a database to this website unless a documented requirement proves they are necessary.

### Architecture
Use a modular structure. Each calculator must be isolated so a defect in one tool does not break the others.

Suggested structure:

```text
open-finance-toolkit/
├── public/
│   ├── icons/
│   └── manifest.webmanifest
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── routes.tsx
│   │   └── navigation.ts
│   ├── components/
│   │   ├── layout/
│   │   ├── calculator/
│   │   ├── charts/
│   │   └── shared/
│   ├── data/
│   │   ├── tools.ts
│   │   └── references/
│   ├── features/
│   │   ├── personal-finance/
│   │   ├── investment-planning/
│   │   ├── trading/
│   │   ├── salary-tax/
│   │   ├── everyday-utilities/
│   │   └── advanced-analysis/
│   ├── lib/
│   │   ├── finance/
│   │   ├── format/
│   │   ├── validation/
│   │   └── privacy/
│   ├── pages/
│   ├── styles/
│   └── test/
├── docs/
│   ├── PRODUCT_SPEC.md
│   ├── FORMULAS_AND_ASSUMPTIONS.md
│   ├── PRIVACY.md
│   ├── CONTRIBUTING.md
│   ├── TEST_PLAN.md
│   └── RELEASE_NOTES.md
├── .github/
│   ├── ISSUE_TEMPLATE/
│   └── workflows/
├── README.md
├── LICENSE
└── package.json
```

This is a suggested layout, not a reason to create needless abstraction. Keep the code understandable.

### Calculation-engine rules
- Separate calculation functions from UI components.
- Prefer pure functions: inputs in, outputs out, no hidden side effects.
- Use explicit units and currency types where practical.
- Avoid floating-point display artefacts; define rounding rules and apply them consistently.
- Validate empty, negative, zero, extremely large, malformed, and contradictory inputs.
- Handle leap years, date boundaries, compounding frequency, payment timing, and cash-flow signs explicitly where relevant.
- Never silently substitute missing inputs with arbitrary defaults.
- Display assumptions and the formula/method used.
- Include worked examples and tests for every calculator.
- Where multiple accepted conventions exist, explain the selected convention and allow a choice if it materially changes results.
- Do not present estimates as guaranteed outcomes.

---

## 4. Design system and user experience

### Visual direction
Create a calm, trustworthy, editorial financial-tool experience. Avoid casino-like trading visuals, aggressive gradients, excessive animations, or sales-heavy design.

Suggested palette:
- Warm off-white / cream background
- Forest green accent: `#1F6B4F`
- Dark charcoal text
- Muted neutral surfaces and borders
- Accessible success, warning, and error states

Use a clean system font stack. Design for mobile first, then scale to desktop.

### Core pages
1. Home / tool directory
2. Individual tool pages
3. About
4. Privacy
5. Methodology / formulas
6. Contributing
7. Disclaimer
8. Optional changelog

### Homepage requirements
- Clear headline: **33 practical financial tools. One simple website.**
- Supporting line: **Your finances. Your data. Your control.**
- Search tools by name and keyword.
- Category filters.
- Responsive tool cards with concise descriptions.
- A visible privacy explanation.
- A featured section linking to the user's existing portfolio analytics and risk management tracker. Do not rebuild that product as part of these 33 tools. Keep its URL configurable and clearly labelled as a separate/featured project until code integration is explicitly requested.
- GitHub repository link.
- Optional Buy Me a Coffee link, clearly voluntary and never obstructive.

### Individual calculator page requirements
Each tool should include:
- Tool name and plain-language description.
- Input fields with units and helpful examples.
- Clear calculate/reset actions where appropriate.
- Main result, supporting breakdown, and chart/table only where useful.
- Formula or calculation method.
- Assumptions and limitations.
- Worked example.
- Relevant source references, especially for Indian tax and regulated/official calculations.
- Disclaimer that results are estimates/educational and not personalised financial advice.
- Accessible labels, keyboard support, and readable validation messages.

### Accessibility
Target WCAG 2.2 AA where practical:
- Semantic HTML
- Keyboard navigation
- Visible focus
- Sufficient colour contrast
- Labels and descriptions for inputs
- Charts with text/table alternatives
- Reduced-motion support
- No colour-only communication

---

## 5. The 33 tools and their requirements

Implement the tools in the following six categories. Keep the catalogue metadata in one central registry so search, filtering, navigation, and category pages use the same source.

### A. Personal Finance
1. **SIP & Lumpsum Calculator**
   - Monthly contribution, initial lump sum (optional), expected annual return, duration, contribution timing.
   - Show invested amount, estimated value, estimated gain, and year-wise growth.
   - Clearly state that the return is an assumed rate, not a forecast.

2. **Loan EMI & Prepayment Calculator**
   - Principal, annual interest rate, tenure, payment frequency if supported, prepayment amount and timing.
   - Show EMI, total interest, total repayment, revised tenure/interest after prepayment.
   - State whether the model reduces tenure or EMI after prepayment.

3. **Emergency Fund Planner**
   - Monthly essential expenses, number of months of cover, current emergency savings.
   - Show target amount, gap, and monthly saving required by a user-selected deadline.

4. **Inflation & Purchasing Power Calculator**
   - Current amount, annual inflation assumption, number of years.
   - Show future equivalent cost and/or present purchasing power.
   - Explain nominal versus real value.

### B. Investment Planning
5. **Compound Interest Calculator**
   - Principal, recurring contribution if applicable, rate, compounding frequency, duration.
   - Support lump sum and recurring contribution modes.
   - State contribution timing and compounding convention.

6. **CAGR & XIRR Calculator**
   - CAGR for beginning value, ending value, and duration.
   - XIRR for dated cash flows with correct sign convention and numerical convergence handling.
   - Explain that CAGR is unsuitable for irregular cash flows.

7. **Asset Allocation Calculator**
   - Portfolio value by asset class or holding.
   - Show weights, category totals, and deviation from user-defined target allocation.
   - No buy/sell recommendations.

8. **Retirement Planning Calculator**
   - Current age, retirement age, current corpus, monthly investment, inflation, assumed return, post-retirement duration.
   - Show projected corpus, estimated retirement need, and gap/surplus.
   - Explain pre- and post-retirement assumptions.

### C. Stock Market & Trading
9. **Position Size Calculator**
   - Account/equity value, risk percentage or amount, entry price, stop-loss price.
   - Show risk per unit, maximum quantity, and total exposure.
   - Include lot-size mode as optional if appropriate.

10. **Risk-to-Reward Calculator**
    - Entry, stop loss, target, direction (long/short), quantity optional.
    - Show monetary risk/reward and ratio.
    - Validate direction and price relationships.

11. **Indian Brokerage & Trading Charges Calculator**
    - Segment, exchange, buy/sell turnover, quantity, brokerage plan/rate, applicable taxes/charges.
    - Display a transparent itemised estimate.
    - Keep rates configurable and date-stamped. Verify current rates against official exchange, regulator, and broker documentation before release. Do not invent or hardcode unverified rates.

12. **Drawdown & Recovery Calculator**
    - Peak value and current/trough value, optionally a series of portfolio values.
    - Show drawdown percentage and gain required to recover.
    - Explain the asymmetry between losses and recovery gains.

13. **Options Payoff Calculator**
    - Underlying price, strike, premium, quantity/lot size, expiry payoff, call/put, buy/sell.
    - Show payoff at expiry, breakeven, maximum profit/loss where bounded.
    - Explicitly label this as expiry payoff, excluding brokerage, taxes, and early-exercise complexities unless modelled.

### D. Salary, Tax & Savings
14. **Indian Income Tax Calculator**
    - Financial year selection and regime selection.
    - Taxable income and supported deductions/rebates.
    - Itemised calculation, slabs, cess, surcharge if applicable, and comparison where feasible.
    - Treat as high-maintenance. Verify every rule against current official Income Tax Department / Finance Act sources. Display financial year, effective date, source links, and last-reviewed date. Never guess current slabs or thresholds. If current rules cannot be verified, clearly mark the calculator as not yet current and do not imply accuracy.

15. **CTC to In-Hand Salary Calculator**
    - Annual CTC components, fixed/variable, employer PF, gratuity, employee PF, professional tax where applicable, income tax inputs.
    - Show monthly gross, deductions, estimated take-home, and assumptions.
    - State that employer structures differ.

16. **FD & RD Calculator**
    - Deposit amount/installment, rate, tenure, compounding/payment convention, deposit frequency.
    - Show maturity value and interest.
    - Explain tax is not included unless separately modelled.

### E. Everyday Financial Utilities
17. **Discount Calculator**
    - Marked price, discount percentage or amount, optional additional discount/tax.
    - Show savings and final price.

18. **GST Calculator**
    - Amount, GST rate, inclusive/exclusive mode.
    - Show taxable value, CGST, SGST, IGST mode where selected, and total.
    - Explain intra-state versus inter-state treatment; do not infer jurisdiction.

19. **Percentage Calculator**
    - Percentage of a value, percentage change, value from percentage, and reverse percentage.
    - Clear labels for each operation.

20. **Currency Converter**
    - Amount, from currency, to currency, manually entered exchange rate.
    - No live API by default. Clearly label the rate as user-entered and provide a rate timestamp field optionally.

21. **Savings Goal Calculator**
    - Goal amount, current savings, time horizon, assumed return, contribution frequency.
    - Show required contribution and projected progress.
    - Allow a zero-return mode.

22. **Net Worth Calculator**
    - Assets and liabilities entered by category.
    - Show total assets, liabilities, net worth, and category breakdown.
    - Keep data local; provide optional local CSV export.

23. **Debt Payoff Planner**
    - Multiple debts with balance, rate, minimum payment.
    - Compare avalanche and snowball strategies using transparent assumptions.
    - Show estimated payoff time and interest; do not imply guaranteed lender terms.

24. **Rent vs Buy Calculator**
    - Rent, rent escalation, property price, down payment, loan rate, tenure, maintenance, taxes/fees, investment return assumption, holding period.
    - Compare total cash flows and estimated ending net worth under clearly documented assumptions.
    - Avoid declaring one option universally better.

25. **Education Loan Calculator**
    - Loan amount, interest rate, study/moratorium period, repayment tenure, repayment start.
    - Show moratorium interest treatment, EMI, and total repayment.
    - Explain capitalization assumptions.

### F. Advanced Financial Analysis
26. **Bond Yield Calculator**
    - Face value, price, coupon, maturity, payment frequency.
    - Calculate current yield and yield to maturity using a documented numerical method.
    - State day-count and reinvestment assumptions.

27. **Dividend Income Calculator**
    - Shares, dividend per share, frequency, optional tax assumption.
    - Show gross income and optional estimated net income.
    - Do not forecast future dividends.

28. **Portfolio Correlation Tool**
    - Accept aligned return series for two or more assets, via manual entry or local CSV.
    - Calculate Pearson correlation with clear data requirements and missing-data handling.
    - All file parsing remains local.

29. **Beta Calculator**
    - Asset returns and benchmark returns over aligned periods.
    - Calculate covariance/variance beta.
    - State frequency, sample size, and benchmark assumptions.

30. **Sharpe Ratio Calculator**
    - Portfolio returns, risk-free rate, periods per year.
    - Annualisation convention stated clearly.
    - Handle zero/negative volatility correctly.

31. **Sortino Ratio Calculator**
    - Portfolio returns, target/minimum acceptable return, periods per year.
    - Document downside deviation convention and annualisation.

32. **Portfolio Rebalancing Tool**
    - Current holdings/weights, target weights, total portfolio value.
    - Show drift and indicative buy/sell amounts to reach targets.
    - No brokerage/tax assumptions unless user enters them; no trade execution.

33. **Monte Carlo Retirement Simulator**
    - Current corpus, contributions, time horizon, withdrawal plan, return and volatility assumptions, simulation count.
    - Use a documented and tested random simulation method; allow reproducible seed if feasible.
    - Show outcome distribution and probability of meeting a user-defined goal, with strong caveats that results depend on assumptions and are not forecasts.
    - Keep simulations efficient on mobile devices.

---

## 6. Existing portfolio tracker

The user already has a portfolio analytics and risk management tracker. It is an existing project and must not be rebuilt or duplicated as one of the 33 tools.

- Add a featured link/card on the home page.
- Make the destination URL configurable in one place.
- If the user later supplies its source code and explicitly asks for integration, inspect it before proposing changes.
- Do not assume its tech stack, data flow, privacy properties, or URL.

---

## 7. Financial methodology and source policy

Create `docs/FORMULAS_AND_ASSUMPTIONS.md` and keep it updated.

For each tool document:
- Formula or algorithm
- Variable definitions and units
- Compounding/payment/date conventions
- Rounding rules
- Assumptions
- Known limitations
- Worked example with expected output
- Unit test references
- Sources and last-reviewed date for changeable rules

### Source hierarchy
Prefer:
1. Official Indian government / Income Tax Department / Gazette / Finance Act sources for tax.
2. SEBI, NSE, BSE, RBI, and other relevant official regulators/exchanges for rules and charges.
3. Official broker documentation for broker-specific charges, clearly labelled as broker-specific.
4. Reputable primary or academic references for mathematical methods.

Do not invent a citation, rule, rate, slab, or charge. If not verified, mark it as unverified and do not present it as current.

### Disclaimer
The website provides educational calculators and estimates. It is not a financial adviser, broker, tax professional, or legal service. Outputs depend on user inputs and assumptions and should be independently checked before making financial, tax, trading, or borrowing decisions. No calculator guarantees returns or outcomes.

---

## 8. Quality assurance and acceptance criteria

A tool is not complete merely because its screen renders.

For every tool:
- Unit tests for normal, boundary, invalid, and edge cases.
- At least one independently calculated reference example.
- Tests for rounding and sign conventions.
- Input validation and accessible error states.
- Formula/methodology documentation.
- Mobile and desktop layout check.
- No console errors.
- No unexpected network requests.
- No financial data transmitted off-device.

### Project-wide tests
- Build passes.
- TypeScript strict checks pass.
- Lint passes.
- All calculator tests pass.
- Critical user flows pass in Playwright.
- Search and category filters work.
- Direct navigation and refresh on nested routes work on the deployment host.
- Privacy/network audit passes.
- PWA/offline behaviour, if implemented, is tested and documented.

### Definition of done for each tool
1. Implemented.
2. Formula reviewed.
3. Unit tests pass.
4. Worked example verified.
5. UI is responsive and accessible.
6. Documentation complete.
7. Privacy check passed.
8. Status recorded in the tool registry and changelog.

---

## 9. Delivery plan

Build in small, reviewable milestones. Do not generate all 33 complex calculators in one unreviewed code dump.

### Milestone 0 — Discovery and repository audit
- Inspect the repository and existing files.
- Confirm project name, domain (if any), license, existing tracker URL, and deployment target.
- Produce architecture, implementation plan, risk register, and open questions.
- Do not write application code until the plan is reviewed or the user explicitly authorises autonomous execution.

### Milestone 1 — Foundation
- Scaffold React + TypeScript + Vite + Tailwind.
- Set up routing, design tokens, tool registry, shared calculator components, validation, formatting, tests, CI.
- Create homepage shell and static content pages.
- Confirm static build and hosting configuration.

### Milestone 2 — First release calculators
Build and verify a coherent initial group:
- Percentage Calculator
- Discount Calculator
- GST Calculator
- Compound Interest Calculator
- SIP & Lumpsum Calculator
- Loan EMI & Prepayment Calculator

### Milestone 3 — Remaining standard calculators
Implement Personal Finance, Investment Planning, Everyday Utilities, and Salary/Savings tools.

### Milestone 4 — Trading and advanced analytics
Implement trading tools, portfolio statistics, bond yield, and Monte Carlo simulator with stronger test coverage.

### Milestone 5 — Indian tax and charges verification
Implement or update tax and brokerage calculators only after authoritative rules and effective dates are verified.

### Milestone 6 — Privacy, accessibility, and performance audit
Run the full audit and fix all critical/high issues.

### Milestone 7 — Public release
- Finalise README, license, privacy notice, disclaimer, contribution guide.
- Configure Cloudflare Pages from the GitHub repository.
- Verify production deployment, HTTPS, redirects, and nested routes.
- Publish a release note and known limitations.

---

## 10. Repository and contribution requirements

- Public GitHub repository.
- MIT license only after owner confirmation.
- Clear README with features, privacy model, local development steps, testing, deployment, contribution process, and disclaimer.
- Add issue templates for bugs and feature requests.
- Add pull request template and contribution guide.
- No secrets or personal financial information in commits.
- Use small commits with meaningful messages.
- Do not accept unreviewed formula changes to tax, brokerage, or trading calculations.
- Keep dependencies lean and review their privacy/network behaviour.

---

## 11. Open decisions (do not silently invent answers)

Use sensible temporary defaults in code, but surface these decisions to the owner:
- Final product name and domain.
- Final license (MIT suggested).
- Existing portfolio tracker URL.
- Buy Me a Coffee URL.
- Whether to include PWA installation/offline support in the first release.
- Whether tax and brokerage calculators launch only after official rule verification.
- Whether user wants all 33 tools visible at launch or staged releases.

Do not block useful progress on non-critical decisions. Keep uncertain links configurable and visibly marked as placeholders until confirmed.

---

## 12. Final instruction to any AI coding agent

Treat this document as the source of truth. Inspect before changing. Explain important decisions. Never fabricate integrations, financial rates, official references, or test results. Preserve the privacy contract. Build in small milestones, run tests, report what changed, list what remains, and ask for approval before publishing, changing repository visibility, buying a domain, or taking any action that incurs cost.
