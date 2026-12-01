# Content guide

How to change what the site says without breaking the rules. Everything below is plain files in `src/content/` and `src/config/`. After any edit run `npm run check` and `npm run lint:copy`.

## The rules that never bend

1. Do not state a fact you have not confirmed. Write `{{VERIFY: what is needed}}` instead. The register is rebuilt by `npm run verify:list`.
2. Prices: set `priceDisplay` to `exact`, `from`, `included` or `quote`. Use `quote` until the price is confirmed.
3. Voice: plain, short, specific, second person where it helps. The copy lint rejects banned phrases, uppercase styling and filler.
4. Photos: use real photos only. Until one exists the page shows the "photo needed" placeholder. Always write meaningful `alt` text.
5. Never write a claim about 911, uptime, response times, awards, years in business or customer counts without confirmation.

## Products (`src/content/products/*.json`)

Copy a similar product file (for example `yealink-t46s.json`) and change it. `src/content.config.ts` is the source of truth for fields; `npm run check` names anything missing. Key fields:

- Identity: `name`, `brand`, `model`, `category` (`desk`, `cordless`, `conference`, `headset`, `paging`, `network`), `tier` (`good`, `better`, `best`), `bestFor`, `summary`.
- Matching: `roles` and `platforms` feed the phone finder; `attributes` (line keys, display, Wi-Fi, PoE and so on) feed the filters and compare table.
- `specs`: grouped rows shown in the spec sheet. Add a row only from the manufacturer datasheet.
- `price` and `priceDisplay` (`exact`, `from`, `included`, `quote`). Keep `quote` until a price is confirmed.
- `powerSupplyId`, `expansionModuleId` and `accessoryIds` point at files in `src/content/accessories`.
- `images`: add the file under `src/assets/products/` and reference it with meaningful `alt` text.
- `status`: `active`, `discontinued` or `draft` (drafts are not published). `verified: true` only when the whole record was confirmed.

The finder, compare table, accessory suggestions and quote list all read this one collection, so a new product appears everywhere on the next build.

## Accessories (`src/content/accessories`)

Fields: `name`, `kind` (`power-supply`, `poe-switch`, `expansion-module`, `headset`, `wall-mount`, `other`), `reason` (one line, 120 characters at most), `compatibleWith` (a list of product ids, which are the product file names), `price`, `priceDisplay` and `verified`. The finder and product pages follow `compatibleWith`.

## Services (`src/content/services/*.mdx`)

One file per page under `/phone-systems`. Frontmatter: `title`, `navLabel`, `summary` (160 characters at most), `order`, `interactive` (`call-flow`, `closet`, `porting`, `bandwidth`, `analog`, `apps`, `training` or `plans`), `seoTitle` (60 at most), `seoDescription` (110 to 160), `legacyUrl` and `verified`. Do not add a service the company has not confirmed. Pages with `verified: false` stay out of structured data.

## FAQs, glossary and guides

- `src/content/faqs/*.json`: `question`, `answer`, `tags`, `order`, `verified`. FAQ structured data uses verified entries only.
- `src/content/glossary/*.json`: `term`, `short` (180 characters at most) and `aliases`. Each term gets an anchor on `/learn`.
- `src/content/guides/*.mdx`: how-tos for `/support` with `title`, `platform`, `models`, `order` and `verified`. One task per guide, numbered steps, and the phone model it applies to.

## Site facts (`src/config/site.ts`)

Phone, address, hours, email, legal name and coordinates live here as `{ value, verified }` pairs. Set `verified: true` only when confirmed in writing. Hours drive the "Open now" light in the header, and they are Eastern time.

## Navigation (`src/config/nav.ts`)

The line-key navigation and footer are built from this file. Keep labels to two words or fewer.

## Redirects

Edit `docs/redirects.csv` (legacy path, new path, status), run `npm run redirects`, and commit `redirects.caddy` and the generated map. Every legacy URL from `docs/content-inventory.md` must resolve.

## Open Graph images

Generated at build time by `scripts/og-images.mjs` from page titles and product photos. Add on-demand page titles to `src/config/og.json`.

## Before publishing a change

```bash
npm run check && npm run test && npm run lint:copy && npm run lint:slop
ALLOW_PLACEHOLDERS=true npm run build && npm run check:seo
```
