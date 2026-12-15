# Contributing

Thank you for helping. The project is in early development, so please open an issue before large changes. Contributions are released under the [MIT license](../LICENSE).

- Read [ARCHITECTURE.md](ARCHITECTURE.md) first.
- Run `npm run check` and `npm run test:e2e` before a pull request.
- Never add analytics, remote scripts or fonts, external APIs, or real financial data.
- Formula changes need a test and an independently calculated example.
- Tax, brokerage and trading changes need an official source, its effective date and a maintainer's review.
- To add a tool: pure maths in `src/lib/finance`, a page in `src/features`, an entry in `src/app/toolModules.ts`, and `available` in `src/data/tools.ts` only when the tests and documentation are done.
- To add a country: `src/config/regions.ts`, plus its verified rates in `src/data`.
- Use made-up numbers in issues and tests.
