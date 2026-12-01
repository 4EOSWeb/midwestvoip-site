# QA report

Run on 2026-12-01 against the production build (`ALLOW_PLACEHOLDERS=true`, `MAIL_PROVIDER=log`). `npm run qa` needs `ALLOW_PLACEHOLDERS=true` until every VERIFY item is resolved (decision D49).

## Check results

| Check | Result |
| --- | --- |
| `npm run check` (astro check, TypeScript) | 0 errors, 0 warnings |
| `npm run test` (unit, vitest) | 11 files, 122 tests passed |
| `npm run lint:copy` | Passed |
| `npm run lint:slop` | Passed |
| `npm run lint:contrast` | Passed |
| `npm run build` | Passed (47 social images written) |
| `npm run check:seo` | 42 pages, 0 errors, 0 warnings |
| End-to-end, Chromium and Firefox | 242 passed (includes axe, keyboard, no-JavaScript, forms, redirects) |
| `npm run lhci` (10 pages, 3 runs each) | All assertions passed |
| Bundle budget (`scripts/budget.mjs`) | Within limits (below) |

WebKit could not be installed here, so Safari was not tested. Run the end-to-end suite with the `webkit` project and a real iOS device before launch (decision D54).

## Lighthouse (median of 3, mobile profile, compression proxy)

| Page | Perf | A11y | Best practices | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | 100 | 100 | 100 | 100 | 1.1s | 0.000 | 0ms |
| `/contact` | 100 | 100 | 96 | 100 | 0.9s | 0.000 | 0ms |
| `/how-it-works` | 100 | 100 | 100 | 100 | 0.9s | 0.000 | 0ms |
| `/phone-finder` | 100 | 100 | 100 | 100 | 0.9s | 0.000 | 0ms |
| `/phone-systems` | 100 | 100 | 100 | 100 | 0.9s | 0.000 | 0ms |
| `/phone-systems/network-readiness` | 100 | 100 | 100 | 100 | 0.9s | 0.000 | 0ms |
| `/products/ip-phones` | 99 | 100 | 100 | 100 | 2.1s | 0.016 | 0ms |
| `/products/ip-phones/yealink-t46s` | 100 | 100 | 100 | 100 | 1.7s | 0.000 | 0ms |
| `/quote` | 99 | 100 | 96 | 66 (noindex on purpose) | 2.1s | 0.000 | 0ms |
| `/support` | 100 | 100 | 100 | 100 | 1.8s | 0.000 | 0ms |

Targets: LCP 2.5s or less, CLS 0.1 or less, performance 90 or more, accessibility 100.

## Bundle budget (home page, gzipped bytes)

| Profile | JavaScript | CSS | Total transferred | Budget |
| --- | --- | --- | --- | --- |
| Mobile 375 | 19,184 | 15,357 | 120,101 | JS 90KB, CSS 45KB |
| Desktop, no 3D | 63,968 | 15,357 | 164,885 | JS 90KB, CSS 45KB |
| Desktop with 3D | 199,770 | 15,357 | 300,687 | 3D chunk under 600KB (it is 136KB) |

The 3D chunk loads only on capable desktop devices after idle (decision D31).

## Fixes made during QA

- Header overflowed at 320px on every page (D55).
- Support call panel overflowed at 320px.
- Print stylesheet selectors did not match the real class names.
- Product list: heading order and LCP image priority; tiles hydrate on idle and reorder safely (D52).
- Quote page layout shift while the list island loaded (skeleton sized to its content).
- Classed lists kept the browser's 40px indent, pushing sections away from the page edge (D56).
- E2e hydration races (compare toggle) and the Firefox axe crash with the fixed tray (D53).

## Manual-check equivalents automated

Reflow at 320px, reduced motion, forced colours, keyboard-only paths, no-JavaScript paths and print are covered by `tests/e2e/modes.spec.ts` and the page specs.

## Known open items before launch

- `docs/VERIFY.md` lists the unconfirmed facts (155 open items as of this report). A production build fails until they are resolved.
- Legal review of the privacy, terms and accessibility drafts.
- A real-device pass on iOS Safari.
