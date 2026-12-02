# Midwest VoIP website

The rebuilt midwestvoip.com for Midwest VoIP in Fort Wayne, Indiana. Astro 7 (static pages with on-demand routes for forms), Preact islands, CSS layers with OKLCH tokens, and a Node standalone server behind Caddy.

Read these first:

- `PRODUCT.md`: audience, jobs, voice and anti-references.
- `DESIGN.md`: concept, tokens, components, motion rules and contrast table.
- `docs/DECISIONS.md`: every decision and deviation, the dependency table, the QA report and the design review log.
- `docs/VERIFY.md`: the register of facts that are not confirmed yet.
- `docs/CONTENT-GUIDE.md`: how to edit products, services, FAQs and guides.
- `docs/LAUNCH-CHECKLIST.md`: what must be true before launch, and how to deploy.

## The truth protocol

No fact about the business appears unless it is confirmed. Anything unconfirmed is written as `{{VERIFY: note}}` in content or config, or rendered with the `<Verify>` component. Placeholders show as flagged text locally and on staging, and `npm run verify:strict` (and therefore a production build) fails while any remain. Structured data, `llms.txt` and the sitemap only ever carry verified facts.

## Requirements

Node 22 (`.nvmrc`) and npm. Playwright browsers for e2e (`npx playwright install chromium`). Chrome for Lighthouse CI (set `CHROME_PATH` if it is not on the default path).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 4321 with placeholders allowed. |
| `npm run build` | `astro build`, then generates the Open Graph images into `dist/client/og`. |
| `npm run preview` | Serves the built site (Node standalone). |
| `npm run check` | `astro check`, ESLint and Prettier. |
| `npm run test` | Vitest unit tests. |
| `npm run test:e2e` | Playwright tests (Chromium; set `ALL_BROWSERS=1` for Firefox and WebKit). |
| `npm run lint:copy` / `lint:slop` / `lint:contrast` | Copy rules, design bans and colour contrast. |
| `npm run check:seo` | Audits `dist` for titles, descriptions, canonicals, JSON-LD and sitemap. |
| `npm run verify:list` | Rewrites `docs/VERIFY.md` from every open placeholder. |
| `npm run verify:strict` | Fails while placeholders remain. Required for production. |
| `npm run redirects` | Regenerates `redirects.caddy` and the redirect map from `docs/redirects.csv`. |
| `npm run crawl:legacy` | Re-crawls the old site into `legacy/` (gitignored). |
| `npm run lhci` | Lighthouse CI against a local preview server. |
| `npm run qa` | Everything above in order. Needs `ALLOW_PLACEHOLDERS=true` until the VERIFY register is empty. |

Local work: `ALLOW_PLACEHOLDERS=true MAIL_PROVIDER=log npm run build && npm run preview`. The `log` mail provider prints messages to the server console instead of sending.

On Windows, double-click `start-site.bat`. It builds the site and opens Caddy, which forwards HTTPS to the app on `127.0.0.1:4321`. `https://testsite.4eos.com` uses a public certificate. `https://localhost` and `https://` plus this PC's IP use a local certificate, so the handshake succeeds when the browser opens the IP directly. The first run downloads Caddy into `tools/` when it is not already installed. Ports 80 and 443 need an Administrator window, and the router must forward external 443 to port 443 on this PC, not to port 4321.

## Environment variables

All variables are listed with comments in `.env.example`. The important ones:

- `SITE_URL`, `SITE_ENV` (`production` or `staging`; staging sends `noindex` and a disallow-all `robots.txt`).
- `ALLOW_PLACEHOLDERS` (`true` only for local and staging builds).
- `MAIL_PROVIDER` (`log`, `graph` or `smtp`) with its `GRAPH_*` or `SMTP_*` settings, plus `SALES_INBOX`, `SUPPORT_INBOX` and `SEND_CUSTOMER_CONFIRMATION`.
- `QUOTE_WEBHOOK_URL` and `QUOTE_WEBHOOK_SECRET` for an optional CRM hand-off.
- `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` for optional bot checks, `RATE_LIMIT_PER_HOUR` and `TRUST_PROXY` (set to `true` only behind Caddy).
- `ANALYTICS_PROVIDER` (`none` or `plausible`) and `PLAUSIBLE_DOMAIN`.

## Project layout

```text
src/content/       products, accessories, services (MDX), faqs, glossary, guides, team
src/config/        site facts, navigation, redirects, OG titles
src/lib/           pure logic: finder, accessories, hours, schema, seo, stores, validation
src/components/    layout, ui, forms and Preact islands
src/pages/         routes, actions in src/actions
src/styles/        tokens, reset, base, layout, components, pages, print
scripts/           crawl, lint, verify, redirects, OG images, SEO audit
tests/             unit and e2e
docs/              decisions, verify register, content guide, launch checklist
```

## Deployment

Build and run the container, then put Caddy in front of it (`Caddyfile.example`, which imports `redirects.caddy`).

```bash
docker build -t midwestvoip-site --build-arg ALLOW_PLACEHOLDERS=true .   # staging
docker build -t midwestvoip-site .                                        # production, fails until VERIFY is empty
docker run -d --name midwestvoip --env-file .env -p 127.0.0.1:4321:4321 midwestvoip-site
```

The container health check calls `/healthz`. Staging and production steps are in `docs/LAUNCH-CHECKLIST.md`.

## Quality gates

CI (`.github/workflows/ci.yml`) runs the same checks as `npm run qa`, plus `npm audit --omit=dev --audit-level=high`, and runs `verify:strict` on `main`. Performance budgets: LCP 2.5 s, INP 200 ms, CLS 0.1, first-load JavaScript 90 KB gzip, CSS 45 KB gzip.
