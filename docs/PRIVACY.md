# Privacy

The public notice is the Privacy page of the site (`src/pages/ContentPage.tsx`). This file records what it is based on.

**Application data.** Inputs and results stay in browser memory. There is no backend, account, analytics, tracking, cookie or browser storage. The country is guessed on the device from the time zone and language, and is not sent or stored.

**Hosting and network data.** The site is not live yet. Once it is, the web host may process technical data such as IP addresses, page requests and access logs under its own policies. We do not claim that no data is processed anywhere.

**External links** are marked with an arrow, send no referrer, and are subject to the destination's policies.

**Before release:** confirm that the host does not add analytics or other scripts to the `/tools/` pages.

How this is enforced: [ARCHITECTURE.md](ARCHITECTURE.md#privacy-enforcement). How it is tested: [TEST_PLAN.md](TEST_PLAN.md).
