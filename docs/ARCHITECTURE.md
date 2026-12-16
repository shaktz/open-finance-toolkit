# Architecture

## Rules

1. **Static and client-side only.** No backend, database, accounts, analytics or remote scripts.
2. **Maths is separate from UI.** `src/lib/finance` holds pure TypeScript and must not import React or touch the DOM, storage or network.
3. **One registry.** `src/data/tools.ts` is the only place a tool's name, category, description, route, status and keywords are written.
4. **One config file.** Owner-supplied links live in `src/config/site.ts`. `null` means "not supplied", and the UI must not show a working link.
5. **Tools are isolated.** Each tool loads as its own chunk behind an error boundary, so one defect cannot break the others.
6. **Inputs stay in memory.** Never in URLs, logs or browser storage.

## Regions

`src/config/regions.ts` sets the currency, number grouping and tax presets. The first region is guessed from the browser's time zone and language, on the device. The choice is kept in memory and is never stored or sent.

## Privacy enforcement

`build/hosting.ts` defines a Content Security Policy and adds it to every HTML page, to the generated `.htaccess`, and to the local preview server that Playwright tests. `connect-src 'none'` makes the browser refuse fetch, XHR, WebSocket and beacon calls, and `form-action 'none'` refuses form submissions.

This is a second line of defence. It does not block ordinary link navigation, so inputs have no `name`, are never inside a `<form>`, and must never be put in links.

## Routing and hosting

The site is published under `/tools/` (`site.base`). The build writes a real `index.html` for each page, with its own title, description and canonical address, so refresh and shared links work on ordinary hosting. `.htaccess` covers unknown addresses, caching and security headers on Apache.

Build command: `npm run build`. Upload the contents of `dist`, including the hidden `.htaccess`, to the `tools` folder of the site. It must not replace files outside that folder. Behaviour on the real host must be confirmed at release.

## Tool status

`planned`, `needs-review` (rules not verified) or `available` (meets the full definition of done).

## Search engines

- Each page gets its title and description from `src/data/tools.ts`. `search` overrides them when people look for other words than the tool's name. The heading on the page stays the same.
- The build writes `sitemap.xml` inside `/tools/`.
- `robots.txt` only works at the root of the domain, so it is uploaded beside the Meedhimoney homepage and is not part of this build. It allows all pages and points to `https://meedhimoney.com/tools/sitemap.xml`.
- The app mentioned under each result is `app` in `src/config/site.ts`. Set it to `null` to hide it.
