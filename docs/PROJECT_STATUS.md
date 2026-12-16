# Project status

Updated: 2026-12-16

## 51 tools built, 45 live at meedhimoney.com/tools

The India pack (tools 46 to 51) is tested and waiting to be uploaded.

**Completed**

- 51 tools with method, assumptions, worked example and tests
- Income tax, take-home pay: India, US, UK, Canada, Australia
- India: PPF, EPF, NPS, Sukanya Samriddhi, gratuity and HRA
- Trading charges: India, US, UK; typed rates elsewhere
- CSV files opened and saved on the device
- Upload package tested on a local Apache server
- Uploaded to Bluehost on 16 December 2026
- Goal finder: 15 goals, each with its tools in order
- Buy Me a Coffee button at the top of each page and under each result

**Tests**

| Command            | Result                                                                   |
| ------------------ | ------------------------------------------------------------------------ |
| `npm run check`    | Passed: types, lint, format, 153 unit tests, build                       |
| `npm run test:e2e` | Passed: 346 of 346 (173 tests on desktop and phone sizes, Chromium only) |

**Live site check (16 December 2026, desktop Chrome):** all 51 pages return the expected size, all 45 tools open and show results, a missing page returns 404, and the security policy is active. No added scripts were found on the homepage.

**Not tested:** Firefox, Safari, screen readers, and the live site on a real phone.

**Known issues**

- Limits of each tax rule are listed in [FORMULAS_AND_ASSUMPTIONS.md](FORMULAS_AND_ASSUMPTIONS.md#tax-and-charges).
- Page text is drawn by JavaScript. Titles and descriptions are in the HTML, but the body is not.
- Vite prints a warning about a future configuration format. It does not affect the build.

**Next steps**

1. Recheck rates on the dates listed in the formulas document. The first is 1 January 2027.
