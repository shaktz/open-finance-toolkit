# Open Finance Toolkit

The source of **Meedhimoney Free Tools**: free, private financial calculators for any country, planned for `meedhimoney.com/tools`.

Your finances. Your data. Your control.

**Status: in development and not live yet.** 6 of 33 planned tools are ready:

- Percentage
- Discount
- GST, VAT and sales tax (rates for India, the UK, Canada and Australia; type your own elsewhere)
- Compound interest
- SIP and lumpsum
- Loan EMI and prepayment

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

## Contributing

See [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).

## License

[MIT](LICENSE)

## Disclaimer

For education and estimates only. This project is not a financial adviser, broker, tax professional or legal service. Check results independently before making decisions. No calculator guarantees returns or outcomes.
