# Project status

Updated: 2026-12-16

## All 33 tools built (Milestones 0 to 5). Not live yet

**Completed**

- 33 tools with method, assumptions, worked example and tests
- Income tax, take-home pay: India, US, UK, Canada, Australia
- Trading charges: India, US, UK; typed rates elsewhere
- CSV files opened and saved on the device
- Upload package tested on a local Apache server

**Tests**

| Command            | Result                                                                   |
| ------------------ | ------------------------------------------------------------------------ |
| `npm run check`    | Passed: types, lint, format, 119 unit tests, build                       |
| `npm run test:e2e` | Passed: 226 of 226 (113 tests on desktop and phone sizes, Chromium only) |

**Not tested:** Bluehost, Firefox, Safari, screen readers.

**Known issues**

- Limits of each tax rule are listed in [FORMULAS_AND_ASSUMPTIONS.md](FORMULAS_AND_ASSUMPTIONS.md#tax-and-charges).
- Page text is drawn by JavaScript. Titles and descriptions are in the HTML, but the body is not.
- Vite prints a warning about a future configuration format. It does not affect the build.

**Next steps**

1. Owner uploads the package. Then check the live site: pages, refresh, headers, and no added scripts.
2. Recheck rates on the dates listed in the formulas document. The first is 1 January 2027.
