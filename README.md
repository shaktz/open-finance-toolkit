# Open Finance Toolkit

The source of **Meedhimoney Free Tools**: free, private financial calculators for any country, live at [meedhimoney.com/tools](https://meedhimoney.com/tools/).

Your finances. Your data. Your control.

**Status: 51 tools and a goal finder, live since 16 December 2026.**

| Category                | Tools                                                                                                                                               |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Personal finance        | SIP and lumpsum, loan EMI and prepayment, emergency fund, inflation, loan affordability, refinance, car buy or lease, life cover                    |
| Investment planning     | Compound interest, CAGR and XIRR, asset allocation, retirement, early retirement, regular withdrawals                                               |
| Trading                 | Position size, risk to reward, brokerage and charges, drawdown, options payoff, average share price                                                 |
| Salary, tax and savings | Income tax, take-home pay, FD and RD                                                                                                                |
| Everyday                | Discount, GST/VAT/sales tax, percentage, currency, savings goal, net worth, debt payoff, rent or buy, education loan, monthly budget, bill splitter |
| Work and business       | Freelance rate, margin and break-even, invoice maker                                                                                                |
| India                   | PPF, EPF, NPS, Sukanya Samriddhi, gratuity, HRA                                                                                                     |
| Advanced                | Bond yield, dividend income, correlation, beta, Sharpe, Sortino, rebalancing, Monte Carlo                                                           |

Tax and salary rules cover India, the US, the UK, Canada and Australia. The other tools work anywhere.

See [project status](docs/PROJECT_STATUS.md) and the [plan](docs/AUDIT_AND_PLAN.md).

## Privacy model

Everything is calculated in the browser. There is no backend, account, analytics, tracking or browser storage, and a security policy blocks background connections. The web host may still process technical request data. Details: [docs/PRIVACY.md](docs/PRIVACY.md).

## Local development

Needs Node.js 22.22.2 or later.

```sh
npm ci
npm run dev                       # open http://localhost:5173/tools/
```

## Testing

```sh
npm run check                     # types, lint, format, unit tests, build
npx playwright install chromium   # once
npm run test:e2e
```

## Deployment

Static files for any Apache host. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#routing-and-hosting). Going live needs the owner's approval.

## Support

Every tool is free and stays free. If one helped you, you can [buy me a coffee](https://buymeacoffee.com/shaktz). It is optional and unlocks nothing.

## Contributing

See [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).

## License

[MIT](LICENSE)

## Disclaimer

For education and estimates only. This project is not a financial adviser, broker, tax professional or legal service. Check results independently before making decisions. No calculator guarantees returns or outcomes.
