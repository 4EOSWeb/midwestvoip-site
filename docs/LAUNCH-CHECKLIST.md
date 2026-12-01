# Launch checklist

Work top to bottom. A box is ticked only when someone has checked it, not when it is assumed.

## 1. Decisions to close (see `docs/DECISIONS.md`, D1 to D13)

- [ ] D1 Hosting: Docker behind Caddy on SafeHouse DataCenter, or a managed host (then swap the adapter and move headers and redirects, see brief section 23.5).
- [ ] D2 Price visibility: keep "Priced with your quote" or show "From" prices.
- [ ] D3 Form delivery: Microsoft Graph or SMTP for production, whether to send the customer confirmation, and whether to turn Turnstile on.
- [ ] D4 Analytics: none (default) or Plausible. Update the privacy page to match.
- [ ] D5 Catalog scope: Yealink desk and conference phones now; confirm whether headsets, cordless, paging or network gear should be added.
- [ ] D6 Phone system offers: confirm hosted, Microsoft Teams and the on-premise platform name.
- [ ] D7 3D phone: keep the progressive upgrade or ship the 2.5D hero only.
- [ ] D8 to D13: photography, testimonials and logos, brand assets, support links, domain and email, legal review.

## 2. Facts that block launch

`npm run verify:strict` must report zero open items. The register in `docs/VERIFY.md` lists every item, first those that block launch, grouped by owner. The groups, in the order they usually unblock:

- [ ] Operations: street address, hours (Eastern), sales and support email, response times, coordinates, support plan details, remote-support link.
- [ ] Legal: legal entity name, the 911 answer and the privacy, terms and accessibility drafts. Each needs a legal review before the flags are removed.
- [ ] Sales: confirmed product list and prices, which services are offered, hosted platform details, porting promises, warranty and returns.
- [ ] Marketing: team photos with written consent, real product and install photos, testimonials with permission.
- [ ] Technical: mail credentials, webhook target, Turnstile keys, the final remote-support and guide URLs.

## 3. Content

- [ ] Replace every "photo needed" placeholder or leave it deliberately.
- [ ] Re-run `npm run verify:list` and send the register to each owner. Paste their answers into the content files and set `verified: true`.
- [ ] Read every page aloud once for voice and accuracy.

## 4. Staging

1. Build with placeholders allowed and staging mode on.

```bash
docker build -t midwestvoip-site:staging --build-arg ALLOW_PLACEHOLDERS=true --build-arg SITE_URL=https://staging.midwestvoip.com .
docker run -d --name midwestvoip-staging --restart unless-stopped \
  -e SITE_ENV=staging -e SITE_URL=https://staging.midwestvoip.com -e ALLOW_PLACEHOLDERS=true \
  -e MAIL_PROVIDER=graph --env-file .env.staging -p 127.0.0.1:4322:4321 midwestvoip-site:staging
```

2. Add the `staging.midwestvoip.com` block from `Caddyfile.example` (basic auth and `X-Robots-Tag: noindex`), with `redirects.caddy` next to it.
3. Point `SALES_INBOX` and `SUPPORT_INBOX` at a test inbox.
4. Check: `/healthz` returns 200; `/robots.txt` disallows everything; a quote submission arrives in the test inbox with the reference number; a legacy URL such as `/contacts` redirects with 301; response headers include HSTS and `X-Robots-Tag`.
5. Run the checks against staging: `BASE=https://staging.midwestvoip.com npm run check:seo` after a local build, and a manual pass on a phone.

## 5. Production

- [ ] `npm run verify:strict` passes and `npm run qa` is green on `main`.
- [ ] Build without `ALLOW_PLACEHOLDERS` (the build fails while any placeholder remains).
- [ ] `.env` has real mail credentials, `SITE_ENV=production`, `TRUST_PROXY=true` and no staging values.
- [ ] Caddy loads the production block and `redirects.caddy` (`caddy validate --config Caddyfile`).
- [ ] Submit one real quote and one contact message; confirm they reach the right inboxes.
- [ ] Submit the sitemap in Google Search Console and Bing Webmaster Tools, and confirm the `www` property.
- [ ] Update the Google Business Profile with the confirmed address, hours and website URL.
- [ ] Uptime checks on `/` and `/healthz` every minute; a weekly synthetic quote flagged so it never reaches sales.
- [ ] Container logs kept 30 days.

## 6. After launch

- [ ] Watch Search Console for 404s on legacy URLs and add them to `docs/redirects.csv`.
- [ ] Review the CSP report-only findings, then move the policy from report-only to enforced.
- [ ] Review `npm audit` and Dependabot pull requests weekly.
