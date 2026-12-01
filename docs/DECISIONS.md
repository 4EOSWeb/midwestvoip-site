# Decisions, dependencies and deviations

## Facts that differ from the brief (section 2)

Legacy crawl, 2026-12-01.

| Fact | Brief says | Legacy site shows | What we did |
|---|---|---|---|
| Main phone | (260) 203-9875, VERIFY (directories) | "Call Us Today: 260-203-9875" on the home page | Marked verified. Same number as the brief. |
| Street address | 9809 Dawsons Creek Blvd, VERIFY | Not published; the contact page map is centered on 41.173371, -85.146892 | Address stays `verified: false`. Coordinates stored as a VERIFY item. |
| Hosted phone service | Likely; unknown | Legacy PBX page is about 3CX: self-hosted on-premise or in the customer's own cloud account | Hosted service stays VERIFY. We do not claim a Midwest-run cloud. 3CX is recorded as a VERIFY item. |
| Brands | Unknown | Yealink only (14 desk phones, 2 conference phones) | Catalog is Yealink. Other categories are not built (D5). |
| Experience claim | None | "Combined 100 years" of networking experience on the team | Kept as a VERIFY item on About. Not used elsewhere. |
| Prices | Unknown | None shown | Every price shows "Priced with your quote" (D2). |
| Hours, email addresses, remote support link | Unknown | None shown | VERIFY. |
| Founded 2014, legal name, family of companies | VERIFY | Not on the legacy site | VERIFY. |
| Product photos | Unknown | 3 of 14 appear to show the wrong model (T53W, T54W, T46G) | Left out; those products show a photo-needed placeholder. |

## Dependencies

| Package | Reason |
|---|---|
| `astro`, `@astrojs/node`, `@astrojs/preact`, `@astrojs/sitemap`, `@astrojs/mdx` | Framework, standalone server, islands, sitemap, MDX for services and guides (brief section 6) |
| `preact` | Island runtime |
| `nanostores`, `@nanostores/persistent`, `@nanostores/preact` | Shared quote and compare state in `localStorage` |
| `astro-icon`, `@iconify-json/lucide` | Inline SVG icons at build time |
| `gsap` | Line-key scene scroll scrub (home page only, dynamic import) |
| `three` | Optional 3D hero upgrade (dynamic import, capable devices only) |
| `nodemailer` | `smtp` mail provider (loaded only when `MAIL_PROVIDER=smtp`) |
| `@fontsource-variable/big-shoulders-display`, `@fontsource-variable/atkinson-hyperlegible-next` | Source of the self-hosted, subset font files |
| `typescript`, `@astrojs/check`, `@types/*` | Strict types |
| `eslint@9`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-astro@1`, `eslint-plugin-jsx-a11y`, `globals`, `prettier`, `prettier-plugin-astro` | Linting and formatting. ESLint is pinned to 9 because `eslint-plugin-jsx-a11y` does not yet support ESLint 10. |
| `vitest` | Unit tests |
| `@playwright/test`, `@axe-core/playwright` | End-to-end and accessibility tests |
| `@lhci/cli` | Lighthouse CI |
| `culori` | Contrast checks and hex equivalents from OKLCH tokens (dev only) |
| `satori`, `@resvg/resvg-js` | Open Graph images at build time (dev only) |
| `cheerio` | Legacy crawler HTML parsing (dev only) |

## Decisions D1 to D13

| ID | Decision | Outcome so far |
|---|---|---|
| D1 | Hosting | Docker build ready for SafeHouse DataCenter (default). Open. |
| D2 | Price visibility | "Priced with your quote" everywhere (default). Recommend at least "From" prices. Open. |
| D3 | Form delivery | `log` in development, Graph in production, confirmation email off, Turnstile off. Open. |
| D4 | Analytics | None (default). Open. |
| D5 | Catalog scope | Yealink desk phones and conference phones from the legacy import. Cordless, headsets, paging and network categories are not built. Open. |
| D6 | Phone system offers | On-premise confirmed. Hosted, Microsoft Teams support and 3CX as the platform are VERIFY. Open. |
| D7 | Hero 3D | 2.5D hero only (default). The `Phone3D` upgrade is built with a hand-built procedural model (brief 16.7 option 3) behind capability checks. Open. |
| D8 | Photography | `PhotoNeeded` placeholders. Open. |
| D9 | Testimonials and logos | None shown. Open. |
| D10 | Brand | Line Status palette and fonts. The legacy logo is 125 x 65 px, so an interim text wordmark is used until a vector logo arrives. No three-rivers motif. Open. |
| D11 | Support links | VERIFY. Open. |
| D12 | Domain and email | `www` canonical. Sender and recipient addresses are VERIFY. Open. |
| D13 | Legal | Privacy, terms and 911 language are VERIFY with counsel. Open. |

## Deviations from the brief

| Deviation | Why |
|---|---|
| ESLint 9, not 10 | `eslint-plugin-jsx-a11y` peer range stops at ESLint 9. |
| Draft tier assignments (good, better, best) and the home tier trio (T42S, T46S, T48S) are our proposal | The brief says to VERIFY which three models. The trio is the cheapest-looking pick in each class, not a Midwest VoIP recommendation. |
| `--border-strong` is `--ink-500`, not `--ink-300` | `--ink-300` on paper is about 1.6:1; field and chip edges must reach 3:1 (WCAG 1.4.11). `--ink-500` gives 4.8:1. The same applies to the off-state LED ring (`--led-off`). |
| Font files are the Fontsource Latin subsets as shipped | They already cover Basic Latin, Latin-1, dashes, curly quotes, bullet, ellipsis, trademark and multiplication signs and total 69 KB, under the 110 KB target. |
| Astro redirects return 308 from the Node server | Production gets real 301s from Caddy (`redirects.caddy`). Phase 8 adds middleware so the Node server also returns 301. |
| Product `verified: false` on all 16 products | Specs come from Yealink datasheets, not from Midwest VoIP. Production builds fail until Sales confirms them. |

## Design review log

_(Filled during Phase 10.)_

## Phase 2 notes

- D14: The Node adapter serves prerendered pages straight from disk, so `src/middleware.ts` runs only for on-demand routes (`/healthz`, legacy redirects). Security headers on static pages come from the Caddy proxy (`Caddyfile.example`); the middleware mirrors them for on-demand responses and returns real 301 and 410 responses for legacy URLs.
- D15: `/dev/kitchen-sink` is generated only when `ALLOW_PLACEHOLDERS=true` at build time (`getStaticPaths` returns no paths otherwise), so production builds return 404 for it.
- D16: Mega-menu panels sit inside their key's list item, directly after the button, so Tab moves from a key into its panel. Keys render as plain links until JavaScript replaces them with disclosure buttons.
- D17: Roles whose catalog has no products (cordless, and conference if empty) link to `/phone-finder?r=<role>` instead of a missing page.

### D18: Build format `directory`

`build.format: 'file'` wrote `products/ip-phones.html` next to a `products/ip-phones/` folder holding the product pages. The Node adapter's static handler treats a path that is a directory as `<path>/index.html`, so `/products/ip-phones` returned 404. With `format: 'directory'` every page is `<path>/index.html` and `trailingSlash: 'never'` still serves and canonicalizes the slash-less URL.

## Phase 4 notes

- D19: The "good, better, best" trio is configured in `src/config/catalog.ts` (T42S, T46S, T48S) and flagged for verification, because several phones carry each tier tag in the data.
- D20: The catalog filter engine is a pure module (`src/lib/catalog-filters.ts`) with unit tests. Roles, screen and line keys combine with OR inside a group; "Features" combines with AND. Groups with fewer than two options present in the data (for example Brand today) are hidden.
- D21: Product pages exist only for categories that have active products, so cordless, headset, paging and network pages are not generated until products are added. Navigation already hides those links.
- D22: Product photos are 250 px legacy images, so they display at natural size on a plinth. Higher-resolution photos, spin frames and 3D models are not faked; the gallery shows thumbnails, and the 360 and 3D hooks are omitted until the data exists.
- D23: The accessory rules from the brief (section 16.3.3) live in `src/lib/accessories.ts` and only ever suggest. Nothing is added to a quote automatically.

## Phase 5 notes

- D24: Browser and server validate with the same hand-written rules (`src/lib/validation.ts`). The zod schemas in `src/lib/schemas.ts` wrap those rules, so no zod ships to the client, and a unit-test table checks both sides return the same message for the same input.
- D25: The phone finder extends D23: recommended accessories are listed with their own Add buttons. Nothing is added to the quote unless the visitor presses one.
- D26: `/compare` is `noindex`. Its content depends on `?ids=` and the visitor's saved picks, so it has no stable page worth ranking. Product pages carry the SEO weight.
- D27: Islands read prerendered JSON from `/data/catalog.json`, `/data/compare.json` and `/data/finder.json` instead of receiving lookup props. The on-demand `/quote` page therefore never runs image processing, and the data is cached by the browser once.
- D28: Astro Actions parse empty form fields as `null`, and only unwrap a bare `z.optional()`. Optional fields that are transformed or defaulted go through `orUndefined()` in the schemas. A unit test covers the null case.
- D29: Spam protection is layered and silent: a honeypot field and a 3-second time trap (both answered with a normal-looking success and no mail), an in-memory per-hashed-IP rate limit (`RATE_LIMIT_PER_HOUR`), and optional Turnstile. The forwarded IP is trusted only when `TRUST_PROXY=true`. The in-memory limiter resets on restart and is per-instance; the Caddy proxy is the place for hard limits.

## Phase 6 notes

- D30: The home page's signature moment is one sticky "line-key" scene. A visitor scrolls through five panels (Set up, Your number, Network, Anywhere, Support) and the phone's keys light one by one while its screen text changes. It only runs on screens of at least 1024px with motion allowed. Everywhere else each panel carries its own static mini phone, so the content never depends on the animation.
- D31: The 3D phone (decision D7) is a hand-built procedural model drawn with three.js, not a downloaded asset. It carries no licence risk and no extra file, and it matches the DOM phone. It loads from a dynamic import only when the device is capable: 1024px or wider, 4 or more cores, 4GB or more memory when reported, no Save-Data, no reduced motion, and WebGL2 available. Otherwise the DOM phone stays and no three.js bytes are requested. The 3D chunk is about 136KB gzipped. Pause, rotate and reset buttons and keyboard-reachable hotspots are always shown with it.
- D32: The hero text is server-rendered and visible at first paint. The entrance motion plays once per session (`sessionStorage`), only changes transform and opacity on the phone, and never delays the headline, so LCP is not tied to JavaScript.
- D33: Glossary gained "DNS" and "SSL" because the install-day work order names them. Work-order items link their technical words to `/learn#<term>`.
- D34: `faqJsonLd` emits FAQ structured data only for answers that contain no unverified facts. The home FAQ wraps unverified answers in the visible `Verify` marker.
- D35: Home first-load budget measured with `scripts/budget.mjs` on the preview build: about 18KB JS and 13KB CSS gzipped on mobile, about 63KB JS on desktop without 3D, and about 199KB JS on desktop with the 3D chunk and GSAP loaded after idle.

## Phase 7 notes

- D36: Service pages are one dynamic route (`/phone-systems/[slug]`) fed by the `services` collection. The MDX body carries the prose, and an `interactive` front-matter key picks the one tool on the page (call flow, equipment closet, porting timeline and checklist, bandwidth calculator, analog diagram, apps diagram, training outline, plans). FAQs come from the shared FAQ data by tag.
- D37: The call-flow connectors draw with a CSS transform transition keyed by each node's `--step`, with no JavaScript animation, and they do not animate under reduced motion. The route is also available as plain text in a details element.
- D38: The bandwidth calculator plans for about 100 kbps per call each way plus 20% headroom, and judges the slower of upload and download. The figure is flagged VERIFY until the technical team confirms it. Logic lives in `src/lib/bandwidth.ts` with unit tests.
- D39: `/contact` is an on-demand page. A successful send redirects to `/contact?sent=<ref>`, which is `noindex` and shows the thanks state. `?topic=` is checked against the allowed topics, and `?product=<id>` prefills the message and sets the topic to phones-only.
- D40: There are no articles on `/learn`, only the glossary. Section 13 of the brief asks for reviewed content only, and none exists yet. The page lists every term with an id anchor so glossary links from other pages land on the term.
- D41: The hosted service page carries a VERIFY flag, because the brief does not confirm that Midwest VoIP offers hosted service.
- D42: Privacy, terms and accessibility are drafts written from what the site actually does (forms by email, no cookies, device-only storage, analytics off). Each carries a visible legal-review flag that fails the production build until it is resolved.

## Phase 8 notes

- D43: Every page gets its own 1200 x 630 social image. `scripts/og-images.mjs` runs after `astro build`, reads each built page's `og:url`, `og:image` and `og:title`, and renders ink-and-paper cards with satori and resvg. Product pages show the product photo on a plinth. Satori cannot read WOFF2 or variable fonts, so the script uses the static WOFF files from `@fontsource/*` (dev dependencies, same families as the site).
- D44: `src/lib/seo.ts` holds the canonical, social-image and length rules. `scripts/check-seo.mjs` audits the built output (unique titles and descriptions, canonical self-reference, Open Graph tags, JSON-LD shape with no placeholders, sitemap against noindex) and a unit test runs it when `dist` exists. It runs in `npm run qa` after the build.
- D45: `robots.txt` is an on-demand route so staging and production can differ at runtime (`SITE_ENV=staging` disallows everything). Static files bypass Astro middleware, so the staging `X-Robots-Tag` header is also set in the Caddy proxy, and in the middleware for on-demand pages.
- D46: `llms.txt` leaves out any contact fact that is not verified yet instead of printing a placeholder. It lists service pages from the collection, skipping hosted until it is confirmed.
- D47: Service structured data (`Service` with the LocalBusiness as provider) is not emitted for the hosted page until that service is verified, so structured data never claims an unconfirmed offer.
- D48: Legacy redirects answer 301 from Astro, and 308 for file paths (the Node static handler). Both are permanent. The e2e test accepts either; the Caddy include (`redirects.caddy`) answers exact 301 and 410 in production.

## Phase 9 to 11 notes

- D49: `npm run build` runs `scripts/verify-placeholders.mjs --strict` first, so a production build fails while any unresolved `{{VERIFY}}` item remains. Local, CI and staging builds set `ALLOW_PLACEHOLDERS=true`, which also shows the visible Verify markers. `npm run qa` therefore needs that variable until launch.
- D50: Lighthouse CI runs against `scripts/lhci-server.mjs`, a small gzip proxy in front of the Node server. Production compresses in Caddy (`encode zstd gzip`), and without the proxy the simulated-throttling score would punish a transfer the real site never makes. `/quote` is excluded from the SEO category only, because it is deliberately `noindex`.
- D51: Analytics is Plausible only, off unless `ANALYTICS_PROVIDER=plausible` and a domain are set. It honours Global Privacy Control and Do Not Track, sets no cookies and sends no personal data (events carry only product ids, categories and counts). GA4 is not implemented: the brief allows it only after a consent banner, and nothing needs one yet.
- D52: Catalog tiles hydrate with `client:idle` and the filter island only reorders the grid after pending tile islands have hydrated. Moving an unhydrated `astro-island` reconnects it, and Firefox then hydrates it twice.
- D53: One axe call in the compare e2e test is skipped on Firefox. Firefox crashes the page when axe runs against the fixed compare tray; Chromium covers the same assertion.
- D54: WebKit cannot be installed in this build environment, so Safari is untested here. The CSS avoids features without Safari 16 support and the launch checklist lists a real-device pass on iOS Safari.
- D55: At 380px and below the header compacts (smaller gaps, the Menu text is visually hidden but still the button's accessible name) so nothing overflows at the 320px reflow requirement.
- D56: The reset layer zeroes the default `padding` of any list that has a class. Several component lists set `list-style: none` and relied on `role="list"`, so the browser's 40px list indent shifted whole sections away from the page edge. Lists inside `.prose` and the two lists that need an indent set their own padding.

## Design review log

The optional design-review skills named in the brief (Impeccable, Hallmark and similar) are not installed in this environment, so the review was done by hand: full-page screenshots at 375px and 1440px of the key templates, read against the brief's design bans, the token scale and the alignment grid. Screenshots are in `docs/review/` (`before` is the home page as first captured, `after` is every reviewed template after the fixes).

| Date       | Method                         | Target                         | Finding                                                                 | Severity | Fix                                                                  | Screenshots                                  |
| ---------- | ------------------------------ | ------------------------------ | ----------------------------------------------------------------------- | -------- | -------------------------------------------------------------------- | -------------------------------------------- |
| 2026-12-01 | Manual, screenshot + DOM probe | Home, 1440                     | Role rail, tier trio, process and work order start 25 to 40px right of their headings | High     | D56: zero default padding on classed lists (`reset.css`)             | `before/home-1440.png`, `after/home-1440.png` |
| 2026-12-01 | Manual                         | Product page, 1440             | Specifications note touches the first spec group                        | Low      | Top margin on `.spec-sheet`                                          | `after/products-ip-phones-yealink-t46s-1440.png` |
| 2026-12-01 | Manual                         | Header, 320 to 375             | Header overflowed the viewport on every page                            | High     | D55: compact header at narrow widths                                 | `after/*-375.png`                            |
| 2026-12-01 | Manual                         | Support, 320                   | Call panel overflowed                                                   | Medium   | Padding fix on `.support-call`                                       | `after/support-375.png`                      |
| 2026-12-01 | Manual                         | Quote, 375                     | Layout shift while the list island loaded                               | Medium   | Skeleton sized to the loaded height                                  | `after/quote-375.png`                        |
| 2026-12-01 | Manual                         | Service, product, finder, quote, support, about, how it works | No overlap, clipped text or contrast problems at 375 and 1440 after the above | None     | None needed                                                          | `after/*.png`                                |

The full-page captures show the fixed mobile action bar in the middle of the page. That is a screenshot artefact of fixed elements, not a layout bug.
