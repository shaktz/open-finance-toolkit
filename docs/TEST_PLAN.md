# Test plan

| Command                | Checks                                                     |
| ---------------------- | ---------------------------------------------------------- |
| `npm run typecheck`    | TypeScript strict mode                                     |
| `npm run lint`         | ESLint                                                     |
| `npm run format:check` | Prettier                                                   |
| `npm test`             | Vitest unit tests                                          |
| `npm run build`        | Production build into `dist`                               |
| `npm run test:e2e`     | Playwright against the production build, phone and desktop |

`npm run check` runs the first five.

## Required for every calculator

Normal, boundary, invalid and extreme inputs; rounding and sign conventions; one example calculated independently of the code under test.

## Browser tests

For every finished tool and page, on desktop and phone sizes:

- direct load and refresh, no console errors, no sideways scrolling
- automated accessibility rules (axe)
- no request to another site

For every finished tool: the worked example shows the documented result, and a recognisable number typed into it never appears in a request, the address, cookies or browser storage. The security policy is checked by attempting a blocked connection.

Not automated: screen reader use, Firefox, Safari, and the live host.
