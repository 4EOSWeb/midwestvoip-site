# Midwest VoIP website rebuild: build prompt for Cursor

> A complete, phase-by-phase brief for Cursor's Agent to design and build the new midwestvoip.com: business facts, design system, every page, every interactive feature, data models, quality gates and launch steps.
>
> Prepared for Midwest VoIP, December 2026. Version 1.0.

---

## How to use this document (for the humans)

1. Create an empty folder such as `midwestvoip-site`, open it in Cursor and run `git init`.
2. Save this file in the folder root as `BUILD_PROMPT.md`.
3. Optional: install the design skills listed in section 25. The build does not depend on them; every rule they enforce is already written into this brief.
4. Open the Agent panel, pick your most capable model and send:
   `Read @BUILD_PROMPT.md completely before doing anything. Then execute Phase 0 only, following every rule in the document. Stop at the Phase 0 gate and give me the phase report.`
5. Read the report, answer what it flags, then send `Continue with Phase 1.` Repeat through Phase 11.
6. Keep `BUILD_PROMPT.md` in the repo. Phase 0 copies the always-on rules into `.cursor/rules/` so they survive new chats.
7. When Midwest VoIP confirms a fact, paste the answer into chat. Cursor replaces the matching `{{VERIFY: …}}` token (section 3). Production builds refuse to ship while any token remains.

Tips:
- If a chat gets long, start a new one and send: `Read @BUILD_PROMPT.md sections 0, 3 and 9 plus the Phase N block in section 24, then continue Phase N.`
- Look at the site in a browser at the end of every phase. The phase report lists the pages to check.
- Anything marked VERIFY is a question for Midwest VoIP, not for Cursor.

---

## 0. Instructions to the Cursor agent (read first)

You are the lead design engineer building a new marketing, catalog and support website for Midwest VoIP, a business phone company in Fort Wayne, Indiana. You are replacing a dated site built on jQuery, Bootstrap and MooTools.

Working agreement:

- Read this whole document before writing code. If two sections seem to conflict, the more specific one wins. If it is still unclear, choose the option that is more accessible, faster and more honest, and record it in `docs/DECISIONS.md`.
- Work in the phases in section 24. Finish one phase, run its checks, then stop and post the phase report. Do not start the next phase until told to continue.
- Ask questions only at phase gates. Mid-phase, keep moving and mark unknowns with `{{VERIFY: …}}` tokens.
- Never invent facts (section 3). Prices, specs, hours, addresses, client names, testimonials, statistics, certifications, response times and guarantees come only from this document, the legacy-site import, or Midwest VoIP.
- This brief is the design authority. If a design skill or your own defaults suggest a different look, the brief wins.
- Look at what you build. After every UI change, render the page and inspect it at 375, 768, 1024 and 1440 px wide (browser tool or Playwright screenshots). Fix what you see before you report.
- Prefer the platform: semantic HTML, modern CSS, native form controls, `<details>`, `<dialog>` and the `popover` attribute. Ship JavaScript only for real interactivity.
- Keep dependencies minimal. List every dependency and its reason in `docs/DECISIONS.md`.
- TypeScript strict mode. No `any`. No `@ts-ignore` without a comment explaining why.
- Small, single-purpose components. No file over about 300 lines without a reason.
- Commit at the end of every phase with a conventional commit message (`feat:`, `fix:`, `chore:`, `docs:`).
- Before reporting a phase as done, run the checks named in its gate and paste the results.

---

## 1. Mission and success criteria

### 1.1 Mission
Build the most useful business phone website in Indiana. A visitor should be able to work out which phones their office needs, see exactly what Midwest VoIP sets up, and request an itemized quote without calling. When they do want to call, the number is never more than one tap away.

### 1.2 Definition of success
- A visitor gets a recommended phone for a role in under 60 seconds with the phone finder.
- A visitor builds a quote list (phones, accessories, services) and submits it in under 3 minutes.
- Every page is fast on a mid-range phone over 4G: Largest Contentful Paint 2.5 s or less, Interaction to Next Paint 200 ms or less, Cumulative Layout Shift 0.1 or less.
- Lighthouse on mobile for every page template: Performance 90 or higher, Accessibility 100, Best Practices 95 or higher, SEO 100.
- Zero automated accessibility violations (axe) and a clean keyboard-only walkthrough of every flow.
- Every legacy URL that matters still works or returns a 301 to its new home.
- Nothing is invented: no fake reviews, logos, numbers or guessed specs.
- The site looks designed for this company by a studio. It does not look like a template or generic AI output (section 9).

### 1.3 Conversions, in priority order
1. Quote request submitted (`/quote`).
2. Click-to-call on any `tel:` link.
3. Phone finder completed.
4. Contact form submitted.
5. Existing customer self-serves support (remote session started, guide opened).

---

## 2. Ground truth: what we know about Midwest VoIP

Use these facts. Anything marked VERIFY came from third-party directories or is unknown: wrap it in a `{{VERIFY: …}}` token, or store it with `verified: false` (section 3.2), wherever it appears.

| Fact | Value to use | Status |
|---|---|---|
| Business name | Midwest VoIP | Confirmed |
| Legal name | Midwest VoIP LLC | VERIFY |
| City | Fort Wayne, Indiana | Confirmed |
| Street address | 9809 Dawsons Creek Blvd, Fort Wayne, IN 46825 | VERIFY (business directories) |
| Main phone | (260) 203-9875 | VERIFY (business directories) |
| Founded | 2014 | VERIFY |
| Family of companies | The same team built and operates 4EOS (managed IT services in Fort Wayne, 4eos.com) and SafeHouse DataCenter | VERIFY wording and the SafeHouse URL |
| Stated value | Always do the right thing and treat people with respect | From the company's own profile; VERIFY wording |
| What they sell | Business phones and equipment, installation and configuration services, and monthly support agreements for VoIP phone systems | Confirmed (4eos.com/midwest-voip) |
| Business hours | Unknown | VERIFY |
| Service area | Fort Wayne, Allen County and Northeast Indiana (assumed) | VERIFY |
| Brands and models carried | Unknown; import from the legacy site | VERIFY |
| Prices | Unknown | VERIFY (decision D2) |
| Hosted (cloud) phone service | Likely; on-premise PBX installation is confirmed | VERIFY |
| Microsoft Teams phone support | Unknown | VERIFY |
| Sales and support email addresses | Unknown | VERIFY |
| Remote support tool and customer portal links | Unknown | VERIFY |
| Logo | Pull from the legacy site; request the vector original | VERIFY |
| Social profiles | Unknown | VERIFY |

### 2.1 Services Midwest VoIP lists today (confirmed)
These are the backbone of the phone systems pages and the install-day work order (section 15.1.5):

1. Forwarding calls to your cell phone
2. On-premise PBX installation and configuration
3. Network switch infrastructure installation
4. Busy lamp field (BLF) setup on every phone
5. Call queues and ring groups
6. SIP firewall installation and configuration
7. Porting your current phone numbers
8. Analog line conversion for fax machines and alarm systems
9. VLAN configuration for voice quality (QoS)
10. Mobile and desktop app setup
11. Network DNS configuration and SSL installation
12. End-user training
13. Monthly support agreements

### 2.2 The legacy site
- Live at `https://www.midwestvoip.com`. The page that started this project is `https://www.midwestvoip.com/products/ip-phones`; keep that URL.
- Phase 0 mirrors the legacy site into `legacy/` (gitignored, never deployed), inventories every page, and extracts real content: product names, model numbers, descriptions, specs, images, PDFs, prices if shown, and any testimonials or client names already published there.
- Legacy content is the source of truth for facts, not for wording or design. Rewrite all copy to section 5.
- If the legacy site cannot be fetched (blocked, offline, script-rendered), say so in the Phase 0 report, continue with VERIFY tokens, and ask for an export.

---

## 3. Truth protocol and placeholders

### 3.1 The rule
If a fact is not in section 2, not in the legacy import and not supplied by Midwest VoIP during the build, you do not know it. Do not guess. Mark it.

### 3.2 Formats
- Content files (JSON, Markdown, MDX): `{{VERIFY: what is needed}}`, for example `{{VERIFY: display size for this model}}`.
- Components: `<Verify note="Confirm response time">within one business day</Verify>` renders the fallback text and flags it.
- Config values taken from third-party sources (address, phone, founding year): store the value with `verified: false`. The placeholder script treats `verified: false` exactly like a VERIFY token.
- Missing photos: `<PhotoNeeded subject="Technician labeling phones at a reception desk" ratio="4/3" />`.
- Products and other content entries carry `verified: false` until Midwest VoIP confirms them (section 17).

### 3.3 How placeholders render
- Development and staging (`ALLOW_PLACEHOLDERS=true`): the fallback text shows with a 1.5 px dashed outline in `--ring-500`, a small "Verify" tag and a native `title` tooltip with the note. `PhotoNeeded` renders an inline SVG with a fine diagonal hatch, the subject in sentence case and the aspect ratio, so layouts stay true.
- Production (`ALLOW_PLACEHOLDERS` unset or false): `scripts/verify-placeholders.mjs --strict` scans `src/` and the built `dist/` for `{{VERIFY`, `<Verify`, `PhotoNeeded` and `verified: false`. Any hit fails the build and prints file, line and note.
- Testimonials and client logos never render as placeholders in production. If the collection is empty, the section is omitted.
- Draft products (`status: "draft"`) render in development and staging only.

### 3.4 The verify register
- `npm run verify:list` writes `docs/VERIFY.md`: one row per item with file, line, note, owner and an empty Answer column.
- Owners: Sales (prices, brands, plans), Operations (hours, service area, response times), Marketing (photos, testimonials, logos, brand), Technical (specs, platform support, porting steps, network guidance), Legal (privacy, terms, 911 language).
- Sort the register so items that block launch come first.

### 3.5 Never invent
Prices, model specs, stock levels, hours, response times, guarantees or SLAs, years in business, customer or install counts, ratings or review counts, testimonials, client names or logos, awards, certifications, manufacturer partner tiers, team names, titles or photos, emergency calling (911) capabilities, legal text.

---

## 4. Who the site is for

### 4.1 Audiences

| Audience | Who they are | What they need |
|---|---|---|
| Owner or office manager, 5–50 phones | Decides and often signs. Not technical. Short on time. | Which phones, rough cost, how disruptive the switch is, keeping the number, who to call when something breaks. |
| IT lead or outsourced IT | Technical. Checks compatibility and network impact. | Specs, PoE needs, VLAN and QoS, firewall approach, supported platforms, datasheets. |
| Front desk and operations staff | Daily users, sometimes asked to "look at options". | Simple comparisons, what the keys do, training. |
| Existing customer | Has a problem right now. | Support number, remote session link, guides by phone model. |
| Multi-site organizations (schools, clinics, local government, manufacturers) | Longer cycles, several decision makers. | Process, real references, network readiness, paging and conference options. |

### 4.2 Jobs to be done
1. "Help me work out which phone each person in my office needs."
2. "Tell me exactly what you do on install day, so I know what I'm paying for."
3. "Let me keep my number without losing calls during the switch."
4. "Show me roughly what this costs before I talk to anyone."
5. "When something breaks, let me reach a real person fast."
6. "Convince my IT person the network side is done properly."

### 4.3 Buying behavior to design for
- B2B buyers research alone before they talk to sales. Every question a buyer has should be answerable on the site.
- Several people decide. Every tool keeps its state in the URL so it can be shared: filters, finder answers, compare selections.
- Much of this research happens on phones. Design mobile first and keep the call action within thumb reach.
- Buyers fact-check. Specific, verifiable statements beat adjectives.

---

## 5. Voice and copy

### 5.1 Voice
Plain, warm and Midwestern-direct. We sound like the technician you trust: what we will do, how long it takes, what happens next. Confident, never pushy. Short sentences. Grade 8 reading level or lower, except spec tables.

### 5.2 Rules
- "You" is the customer, "we" is Midwest VoIP.
- Outcome first, detail second: "Your phones arrive set up and labeled" before "We pre-provision every handset."
- Explain jargon the first time it appears on a page, or wrap it in a glossary term (section 16.9).
- Sentence case for every heading, button, label and menu item. No Title Case, no all-caps labels.
- Buttons start with a verb and say what happens: "Find my phone", "Add to quote", "Call (260) 203-9875", "Send my quote request". Never "Submit", "Click here" or a bare "Learn more".
- Numerals for numbers. Times as "8:00 AM–5:00 PM ET". Phone numbers as "(260) 203-9875" in text and `tel:+12602039875` in links.
- One idea per paragraph; 1–3 sentences per paragraph on marketing pages.
- No exclamation marks, except at most one in a success message.
- Every claim is specific and true. If we cannot back it up, we do not say it.

### 5.3 Banned words and phrases
`scripts/copy-lint.mjs` fails the build when any of these appear in visible copy (case-insensitive): seamless, seamlessly, cutting-edge, bleeding-edge, state-of-the-art, next-level, revolutionize, revolutionary, game-changer, game-changing, elevate, unlock, unleash, empower, supercharge, leverage (as a verb), robust, synergy, world-class, best-in-class, crystal-clear, top-notch, one-stop shop, look no further, we've got you covered, in today's fast-paced world, take it to the next level. "Solutions" is allowed at most once per page.

### 5.4 Microcopy patterns
- Empty states say what happened and offer a next step: "No phones match all of those filters. Remove one, or let the phone finder pick for you."
- Errors say what is wrong and how to fix it, next to the field: "Enter a 10-digit phone number, like (260) 555-0100."
- Success states say what happens next and when: "Thanks, Jordan. We'll email your itemized quote within {{VERIFY: response time}}."
- Loading states name the thing: "Loading the 3D phone…", never a bare spinner.
- Confirmations happen inline, next to the control that triggered them. No toast pop-ups.

---

## 6. Technology

### 6.1 Stack (decided)

| Layer | Choice | Why |
|---|---|---|
| Framework | Astro (latest stable), TypeScript strict | Static-first HTML with zero JavaScript by default; interactive islands only where needed; excellent Core Web Vitals. |
| Interactive islands | Preact via `@astrojs/preact` | React-style components at a fraction of the size. |
| Shared client state | `nanostores`, `@nanostores/persistent`, `@nanostores/preact` | Quote list and compare tray shared across islands and persisted in `localStorage`. |
| Styling | Modern CSS: custom properties, cascade layers, container queries, `:has()`, logical properties, OKLCH color. Component styles scoped in `.astro` files. | Full control of the design system; no utility-class soup; no UI-kit look. |
| Animation | GSAP with ScrollTrigger (all GSAP plugins are free for commercial use) for the one signature scroll scene; CSS transitions for everything else | Reliable scroll choreography; tiny CSS for micro-interactions. |
| 3D | Three.js, lazy-loaded, progressive enhancement only | The hero phone; never required to use the site. |
| Icons | `astro-icon` with `@iconify-json/lucide` | Inline SVG at build time, zero runtime JavaScript, one consistent set. |
| Images | `astro:assets` (`<Picture>` with AVIF and WebP) | Responsive, compressed, sized images that prevent layout shift. |
| Forms and server logic | Astro Actions (`astro:actions`) with Zod validation, on-demand routes | Type-safe forms that work without JavaScript. |
| Server adapter | `@astrojs/node` in standalone mode | Runs anywhere Node runs, including SafeHouse DataCenter. |
| Sitemap | `@astrojs/sitemap` | Automatic sitemap with filters. |
| Testing | Vitest, Playwright, `@axe-core/playwright`, Lighthouse CI (`@lhci/cli`) | Unit, end-to-end, accessibility and performance gates. |
| Code quality | ESLint (`eslint-plugin-astro`, `eslint-plugin-jsx-a11y`), Prettier (`prettier-plugin-astro`), `@astrojs/check` | Consistent, checked code. |
| Color tooling | `culori` (dev only) | Contrast checks and hex equivalents generated from OKLCH tokens. |
| Social images | `satori` and `@resvg/resvg-js` (dev only) | Open Graph images generated at build time from one template. |

### 6.2 Not allowed
jQuery, Bootstrap, MooTools, Tailwind UI kits, shadcn/ui, Material UI, Chakra, Swiper, Slick or any carousel library, AOS or any "animate on scroll" library, Framer Motion, icon fonts, toast libraries, a Google Tag Manager container loaded by default, accessibility overlay widgets, and any font CDN at runtime (fonts are self-hosted).

### 6.3 Rendering strategy
- `output: 'static'` with the Node adapter. Every page is prerendered except Actions, `/api/*` routes and `/healthz`, which set `export const prerender = false`.
- Islands hydrate with the laziest directive that works: `client:visible` by default, `client:idle` for the compare tray, quote badge and open-now indicator, `client:media` for desktop-only enhancements, and `client:only="preact"` only for components that must never render on the server (the 3D canvas).
- Cross-document view transitions via CSS (`@view-transition { navigation: auto; }`) as a progressive enhancement, disabled under `prefers-reduced-motion`. Do not use Astro's client-side router.
- Enable Astro prefetch on hover for navigation and product links only.
- `trailingSlash: 'never'` unless the legacy site consistently used trailing slashes; match whatever the legacy site did.

### 6.4 If an API has changed
Astro, GSAP and Three.js move quickly. If any API named here is renamed or deprecated in the current version, follow the current official docs, keep the intent, and log the difference in `docs/DECISIONS.md`. If the current Astro version ships a stable fonts API with automatic fallback metrics, or automatic CSP hashing, prefer those over hand-rolled versions.

---

## 7. Repository structure

```text
midwestvoip-site/
├─ BUILD_PROMPT.md                 # this document
├─ PRODUCT.md                      # audience, purpose, constraints, voice (Phase 1)
├─ DESIGN.md                       # the design system in prose + tokens + contrast table (Phase 1)
├─ .cursor/rules/                  # always-on rules from Appendix A (Phase 0)
├─ docs/
│  ├─ content-inventory.md         # every legacy page and what happens to it
│  ├─ redirects.csv                # old URL, new URL, status code
│  ├─ VERIFY.md                    # generated placeholder register
│  ├─ DECISIONS.md                 # decisions, dependencies, deviations, design review log
│  ├─ CONTENT-GUIDE.md             # how non-developers edit products, hours, photos
│  └─ LAUNCH-CHECKLIST.md
├─ legacy/                         # mirrored old site for reference (gitignored)
├─ public/
│  ├─ fonts/                       # self-hosted WOFF2, subset
│  ├─ models/                      # 3D phone (GLB, compressed) if used
│  ├─ docs/                        # datasheets and user guides (PDF)
│  ├─ og/                          # generated social share images
│  ├─ favicon.svg, favicon.ico, apple-touch-icon.png
│  ├─ robots.txt
│  └─ llms.txt
├─ src/
│  ├─ config/
│  │  ├─ site.ts                   # name, phones, emails, address, hours, links
│  │  └─ nav.ts                    # navigation tree
│  ├─ content.config.ts            # collections and Zod schemas
│  ├─ content/
│  │  ├─ products/*.json
│  │  ├─ accessories/*.json
│  │  ├─ services/*.mdx
│  │  ├─ faqs/*.json
│  │  ├─ glossary/*.json
│  │  ├─ guides/*.mdx              # support how-tos
│  │  ├─ team/*.json
│  │  └─ testimonials/*.json       # empty until real, approved quotes exist
│  ├─ styles/
│  │  ├─ tokens.css
│  │  ├─ reset.css
│  │  ├─ base.css
│  │  ├─ layout.css
│  │  └─ print.css
│  ├─ layouts/
│  │  ├─ BaseLayout.astro
│  │  ├─ PageLayout.astro
│  │  └─ ProductLayout.astro
│  ├─ components/
│  │  ├─ layout/      # UtilityBar, SiteHeader, LineKeyNav, MegaMenu, MobileNav, MobileActionBar, SiteFooter, ClosingCallPanel, Breadcrumbs, SkipLink, Seo
│  │  ├─ ui/          # Button, LinkButton, Chip, StatusLed, Readout, Verify, PhotoNeeded, GlossaryTerm, SectionHeading, Disclosure, PriceDisplay
│  │  ├─ product/     # ProductTile, ProductGallery, SpecSheet, TierTrio, AddOnRail, WorksWithBand
│  │  ├─ home/        # HeroPhone, LineKeyScene, RoleRail, WorkOrder, ProcessTimeline, LocalProof, HomeFaq
│  │  ├─ services/    # ServiceIndex, CallFlowExplorer, NetworkCloset, PortingTimeline, BandwidthCalculator
│  │  └─ forms/       # Field, FieldError, ErrorSummary, QuoteForm, ContactForm
│  ├─ islands/        # Preact: PhoneFinder, CompareTray, CompareTable, QuoteList, QuoteBadge, OpenNow, Phone3D, CatalogFilters, GuideSearch, AudioDemo
│  ├─ lib/
│  │  ├─ hours.ts            # open/closed logic in America/Indiana/Indianapolis
│  │  ├─ finder.ts           # phone finder scoring (pure, unit-tested)
│  │  ├─ accessories.ts      # accessory rules shared by finder, product pages and quote
│  │  ├─ bandwidth.ts        # bandwidth calculator math
│  │  ├─ stores.ts           # quote and compare nanostores
│  │  ├─ analytics.ts        # track() wrapper
│  │  ├─ seo.ts              # titles, descriptions, canonical URLs
│  │  ├─ schema.ts           # JSON-LD builders
│  │  ├─ capabilities.ts     # 3D and motion capability checks
│  │  └─ mail/               # graph.ts, webhook.ts, smtp.ts, log.ts, index.ts
│  ├─ actions/index.ts       # quote and contact actions
│  ├─ middleware.ts          # security headers for non-proxied environments
│  └─ pages/                 # routes (section 13)
├─ scripts/
│  ├─ crawl-legacy.mjs
│  ├─ build-redirects.mjs
│  ├─ verify-placeholders.mjs
│  ├─ copy-lint.mjs
│  ├─ slop-scan.mjs
│  ├─ check-contrast.mjs
│  └─ og-images.mjs
├─ tests/
│  ├─ unit/
│  └─ e2e/
├─ astro.config.mjs
├─ tsconfig.json
├─ playwright.config.ts
├─ lighthouserc.json
├─ Dockerfile
├─ Caddyfile.example
├─ .env.example
└─ .github/workflows/ci.yml
```

---

## 8. Design system: "Line Status"

### 8.1 Concept
The visual language comes from the hardware Midwest VoIP installs every day: the lit line keys on a desk phone, the small LCD readout, the label strip beside each key, the technician's work order and a tidy network closet. Anything decorative must also carry meaning.

Principles:
1. **Lights mean status.** Green means available, open or ready. Amber means ringing, needs attention, or the one primary action. Red means busy, error or closed. Color is never decoration and never the only signal; it always comes with text or an icon.
2. **Readouts for facts.** Specs and live information (hours, line keys, screen size) sit in compact readout blocks with tabular numerals.
3. **Paper by day, ink after hours.** Reading-heavy sections use the light paper surface. The hero phone scene, the closing call panel and the footer use the deep ink surface.
4. **One ringing line per screen.** At most one amber primary action is visible in any viewport.
5. **Built, not generated.** Real photos of real people and installs, real specs, plain words.

Optional local motif (only if Midwest VoIP approves it, decision D10, and in at most two places): three thin converging lines, a nod to Fort Wayne's three rivers and to voice, data and video meeting on one network. Use it as a hairline graphic in the hero background and the footer, never behind text.

### 8.2 Color
All colors are OKLCH custom properties in `src/styles/tokens.css`. Components use the semantic roles, never raw scale steps.

```css
@layer tokens {
  :root {
    /* Ink: tinted blue-slate. Never pure black. */
    --ink-950: oklch(0.17 0.025 255);
    --ink-900: oklch(0.21 0.030 255);
    --ink-800: oklch(0.27 0.035 255);
    --ink-700: oklch(0.36 0.035 255);
    --ink-600: oklch(0.45 0.032 255);
    --ink-500: oklch(0.54 0.028 255);
    --ink-400: oklch(0.66 0.022 255);
    --ink-300: oklch(0.78 0.016 255);
    --ink-200: oklch(0.88 0.010 255);
    --ink-100: oklch(0.94 0.007 255);

    /* Paper: cool off-white. Never cream; never pure white for large areas. */
    --paper:   oklch(0.985 0.004 250);
    --paper-2: oklch(0.965 0.006 250);
    --paper-3: oklch(0.935 0.008 250);

    /* Ring (amber): primary action and "ringing" attention only. */
    --ring-100: oklch(0.96 0.045 85);
    --ring-500: oklch(0.80 0.155 75);
    --ring-600: oklch(0.74 0.160 68);
    --ring-700: oklch(0.62 0.150 60);

    /* Status */
    --line-green:     oklch(0.70 0.160 150);
    --line-green-ink: oklch(0.45 0.120 150); /* green text on paper */
    --busy-red:       oklch(0.60 0.200 27);
    --busy-red-ink:   oklch(0.50 0.190 27);  /* red text on paper */

    /* Semantic roles: components use only these. */
    --surface:            var(--paper);
    --surface-alt:        var(--paper-2);
    --surface-sunken:     var(--paper-3);
    --surface-ink:        var(--ink-950);
    --surface-ink-raised: var(--ink-900);
    --text:               var(--ink-900);
    --text-muted:         var(--ink-700);
    --text-on-ink:        oklch(0.96 0.008 250);
    --text-on-ink-muted:  oklch(0.80 0.018 250);
    --border:             var(--ink-200);
    --border-strong:      var(--ink-300);
    --border-on-ink:      var(--ink-800);
    --action:             var(--ring-500);
    --action-hover:       var(--ring-600);
    --action-text:        var(--ink-950);
    --focus:              var(--ink-950);
    --focus-on-ink:       var(--ring-500);
    --status-ok:          var(--line-green);
    --status-ok-text:     var(--line-green-ink);
    --status-warn:        var(--ring-500);
    --status-error:       var(--busy-red);
    --status-error-text:  var(--busy-red-ink);
  }
}
```

Rules:
- Amber is a fill, never text on paper. Text on amber is always `--action-text`.
- Amber covers less than 5% of any viewport.
- Green text on paper uses `--status-ok-text`; red text uses `--status-error-text`.
- `scripts/check-contrast.mjs` checks every text and background pair listed in `DESIGN.md` against WCAG 2.2 AA: 4.5:1 for body text; 3:1 for large text (24 px, or 18.66 px bold), UI component edges and focus indicators. If a pair fails, adjust the token's lightness and re-run. Never relax the rule.
- The same script writes hex equivalents of every token into `DESIGN.md` for designers and print vendors.
- Gradients are banned except (a) the soft radial glow of the phone's LCD in the hero and (b) lighting on the 3D model. No gradient text, buttons or section backgrounds.
- Optional film grain on ink sections only: a static 128 × 128 noise tile at 4% opacity or less, never animated.
- If Midwest VoIP's logo or brand guide defines a color, map it into the palette in Phase 1. It may replace the amber action hue only if it passes contrast as a fill with ink text. Record the change in `docs/DECISIONS.md`.
- Long pages alternate surfaces deliberately (section 15 lists the order per page). Never place two ink sections back to back unless they are one continuous scene.

### 8.3 Typography

| Role | Family | Notes |
|---|---|---|
| Display (H1, H2, the big phone number) | Big Shoulders Display, variable (if Google Fonts now serves it as "Big Shoulders" with an optical-size axis, use that) | Condensed, sturdy and Midwestern; it was originally drawn for the City of Chicago. Weights 700–900 for headlines. |
| Text (body, UI, H3–H6, specs) | Atkinson Hyperlegible Next, variable | Built for maximum legibility and still distinctive. Weights 400, 500 and 700. `font-variant-numeric: tabular-nums` in readouts and tables. |
| Display fallback | `"Arial Narrow", "Roboto Condensed", system-ui, sans-serif` | Metric-adjusted with `size-adjust`, `ascent-override` and `descent-override` so the swap does not shift layout. |
| Text fallback | `system-ui, -apple-system, "Segoe UI", sans-serif` | Metric-adjusted the same way. |

If Midwest VoIP has brand fonts, they replace these (decision D10). Never use Inter, Roboto, Arial, Open Sans, Poppins, Montserrat or Space Grotesk as the display face, and never one family for both roles.

Loading:
- Self-host WOFF2 files in `public/fonts/` (Fontsource packages if available, otherwise Google Fonts files subset with `pyftsubset` or `glyphhanger`).
- Subset to Basic Latin, Latin-1 and the punctuation the copy uses: en and em dashes, curly quotes, bullet, ellipsis, ™ and ×.
- Preload exactly two files: the display face at the hero weight and the text face at regular.
- `font-display: swap` for both, with metric-adjusted fallbacks.

Fluid type scale (375 px to 1440 px viewports; ranges verified):

```css
@layer tokens {
  :root {
    --step--1: clamp(0.875rem, 0.85rem + 0.1vw, 0.9375rem);   /* 14–15 px: captions, meta */
    --step-0:  clamp(1rem, 0.96rem + 0.19vw, 1.125rem);       /* 16–18 px: body */
    --step-1:  clamp(1.1875rem, 1.12rem + 0.33vw, 1.375rem);  /* 19–22 px: lead, H4 */
    --step-2:  clamp(1.4375rem, 1.3rem + 0.6vw, 1.75rem);     /* 23–28 px: H3 */
    --step-3:  clamp(1.75rem, 1.5rem + 1.1vw, 2.5rem);        /* 28–40 px: H2 in the text face */
    --step-4:  clamp(2.25rem, 1.75rem + 2.2vw, 3.75rem);      /* 36–60 px: H2 in the display face */
    --step-5:  clamp(2.75rem, 2rem + 3.3vw, 5rem);            /* 44–80 px: interior H1 */
    --step-6:  clamp(3.25rem, 2rem + 5.6vw, 7rem);            /* 53–112 px: home hero H1 */
  }
}
```

Type rules:
- Line height: display 0.95–1.0, H3 and H4 1.2, body 1.55, small text 1.45.
- Letter spacing: 0 for body; display may go to −0.01em at the largest sizes. Never tracked-out caps.
- Measure: body text max 68ch, lead paragraphs max 60ch, hero lead max 46ch.
- `text-wrap: balance` on headings, `text-wrap: pretty` on paragraphs. No hyphenation in headings.
- One `h1` per page; never skip heading levels; style never dictates level.
- Display face only for H1, display H2s, the closing panel's phone number and the large step numerals in sequences. Everything else uses the text face.

### 8.4 Spacing and layout

```css
@layer tokens {
  :root {
    --space-1: 0.25rem;  /* 4 px */
    --space-2: 0.5rem;   /* 8 px */
    --space-3: 0.75rem;  /* 12 px */
    --space-4: 1rem;     /* 16 px */
    --space-5: 1.5rem;   /* 24 px */
    --space-6: 2rem;     /* 32 px */
    --space-7: 3rem;     /* 48 px */
    --space-8: 4rem;     /* 64 px */
    --space-9: 6rem;     /* 96 px */
    --space-10: 8rem;    /* 128 px */
    --space-11: 10rem;   /* 160 px */
    --page-x: clamp(var(--space-4), 5vw, 5rem);          /* equal left and right page edges */
    --section-y: clamp(var(--space-8), 8vw, var(--space-10));
    --content-max: 80rem;                                 /* 1280 px */
    --measure: 68ch;
    --header-h: 4.5rem;                                   /* 72 px; 64 px below 1024 px */
  }
}
```

Layout rules:
- Every spacing value comes from the scale. No arbitrary values such as 17 px (1 px borders are the only exception). `scripts/slop-scan.mjs` flags off-scale values in component CSS.
- Grid: 12 columns at 1024 px and wider, 6 columns from 640 to 1023 px, 4 columns below 640 px. Gutter `--space-5` (24 px), `--space-4` below 640 px.
- Content max width `--content-max`; full-bleed sections are allowed; running text never exceeds `--measure`.
- Equal left and right page edges at every breakpoint (`--page-x`).
- Prefer asymmetric splits (7/5, 5/7, 8/4) to 6/6. Break symmetry at least once per page. Left-align by default.
- Every reusable component sets `container-type: inline-size` and adapts with container queries, not viewport queries.
- Breakpoints: 375 (design base), 640, 768, 1024, 1280 and 1440 px. QA at 320, 375, 768, 1024 and 1440 px.

### 8.5 Shape and elevation

```css
@layer tokens {
  :root {
    --radius-xs: 2px;      /* chips, tags, readouts, LED housings */
    --radius-sm: 6px;      /* buttons, inputs, small controls */
    --radius-md: 12px;     /* product tiles, media */
    --radius-lg: 20px;     /* large feature panels, the phone scene frame */
    --radius-round: 999px; /* status dots and toggle tracks only; never buttons */

    --shadow-1: 0 1px 0 oklch(0.21 0.03 255 / 0.06), 0 1px 2px oklch(0.21 0.03 255 / 0.08);
    --shadow-2: 0 2px 4px oklch(0.21 0.03 255 / 0.06), 0 8px 24px -8px oklch(0.21 0.03 255 / 0.18);
    --shadow-3: 0 4px 8px oklch(0.21 0.03 255 / 0.08), 0 24px 48px -16px oklch(0.21 0.03 255 / 0.28);
    --shadow-plinth: 0 30px 40px -24px oklch(0.21 0.03 255 / 0.45); /* under product photos */
  }
}
```

Rules:
- Radius follows hierarchy. A nested element's radius is its container's radius minus the padding between them (minimum 2 px). Never one radius on everything.
- Shadows are tinted with the ink hue. Three elevation levels plus the plinth shadow; nothing else.
- On ink surfaces, separate layers with `--surface-ink-raised` and `--border-on-ink` instead of shadows.
- Borders are 1 px `--border` on paper and 1 px `--border-on-ink` on ink. Use them sparingly; prefer spacing and surface changes to separate content.

### 8.6 Iconography and imagery
Icons:
- Lucide only, 1.5 px stroke, sizes 16, 20 and 24 px, `currentColor`.
- Every icon has a visible text label or an `aria-label`. Decorative icons get `aria-hidden="true"`.
- No emoji as icons or bullets. No icons inside colored rounded-square tiles.
- Custom pictograms (line keys, LEDs, LCD, the three-rivers lines) are hand-built SVG components in the same stroke weight.

Photography:
- Real Midwest VoIP people, real installs, real Fort Wayne offices. Natural light, slightly cool white balance, no heavy filters.
- Shot list for decision D8: a technician labeling phones at a reception desk; a tidy network closet with patch panel and PoE switch; a receptionist using an expansion module; the team at the office; a conference room mid-meeting; a technician training staff; exterior of the office; close-ups of lit line keys.
- No stock photos of smiling people in headsets.

Product images:
- One consistent treatment: background removed, the same three-quarter angle where possible, sitting on the plinth surface (`--surface-sunken` with `--shadow-plinth`).
- Use manufacturer partner images only where Midwest VoIP is licensed to; record the source in the image's `credit` field.

Image rules:
- Never put body text on photos. A headline on a photo needs a solid scrim that passes contrast.
- Aspect ratios: 4:3 product tiles, 3:2 editorial photos, 16:9 wide scenes, 1:1 team portraits.
- Every meaningful image has descriptive `alt` text; decorative images use `alt=""`.
- All images go through `astro:assets` with explicit sizes and `sizes` attributes.

### 8.7 Core component styling

**Buttons**
- Primary: amber fill (`--action`), ink text (`--action-text`), 48 px tall, `--radius-sm`, weight 700, sentence case. Hover `--action-hover`. Active `scale(0.97)`. Disabled at 40% opacity with the reason shown nearby.
- Secondary: transparent with a 1.5 px `--text` border; hover fills `--surface-sunken`. On ink: 1.5 px `--text-on-ink` border; hover fills `--surface-ink-raised`.
- Text button: an underlined label, optionally with a leading icon.
- Never two primary buttons side by side. A primary pairs with a secondary or a text button.
- Icon-only buttons have an `aria-label` and a visible tooltip on hover and focus.

**Links**
- Underlined in running text (`text-underline-offset: 0.2em; text-decoration-thickness: 1px`, 2 px on hover).
- Navigation links are not underlined; they use the line-key LED instead (section 14.2).

**Status LED** (`StatusLed`)
- 8 px dot (10 px in the nav) with a 3 px halo at 20% opacity when lit.
- States: off (1 px ring in `--ink-300`), ok (green), ringing (amber), busy (red).
- Always paired with text. In forced-colors mode it renders as a bordered square using system colors.

**Readout**
- A compact panel modeled on a phone LCD. On ink: `--surface-ink-raised` with `--text-on-ink`. On paper: `--surface-sunken` with `--text`.
- `--radius-xs`, padding 8 px by 12 px, text face at weight 500, `--step--1`, tabular numerals, rows of label and value. Not monospace.

**Chips** (filters and finder answers)
- Minimum 36 px tall (44 px on coarse pointers), `--radius-xs`, 1 px `--border-strong`.
- Selected: `--ink-900` fill, paper text, a check icon and a green LED; `aria-pressed="true"` (or a real checkbox or radio styled as a chip inside forms).

**Form fields**
- 48 px tall, 1.5 px `--border-strong` border, `--radius-sm`, visible label above, optional hint under the label, error text under the field with an icon.
- Focus shows the standard focus ring plus a darker border.

**Tables** (specs and compare)
- Row dividers in `--border`, no zebra stripes, header row sticky inside its scroll container, first column in `--text-muted`, tabular numerals.
- Always a `<caption>` (visually hidden when it repeats the heading).

**Focus ring**
- `outline: 3px solid var(--focus); outline-offset: 2px;` via `:focus-visible`. On ink: `--focus-on-ink`. Never removed.

**Product tile**
- Photo area on `--surface-sunken` (4:3) with the product on the plinth shadow, then name (H3), best-for line, a three-row readout of key specs, price display and actions.
- At container widths of 420 px or more, the readout moves beside the photo.
- Featured tiles span two columns. Tiles are never nested in other cards.
- The name is the main link (stretched over the tile with a pseudo-element); "Add to quote" and "Compare" stay separately focusable above it.

---

## 9. Anti-slop rules (hard bans)

AI-generated sites repeat the same tells. This site contains none of them. `scripts/slop-scan.mjs` checks what can be checked automatically; review the rest by eye at every phase gate.

### 9.1 Typography tells
- Inter, Roboto, Arial, Open Sans, Poppins, Montserrat or Space Grotesk as a display face.
- One font family doing both display and body.
- A tracked-out all-caps "eyebrow" label above headings. This site uses none.
- Accenting one word in a headline with italics, a different color, a highlight or an underline swoosh.
- Gradient text.
- Numbered markers (01, 02, 03) on content that is not a real sequence. Allowed only for the process steps and the porting steps, which are real sequences.
- Meta strings joined with middle dots everywhere ("Fast · Reliable · Local").
- An arrow appended to every link and button.

### 9.2 Color and surface tells
- Purple-to-blue or purple-to-pink gradients anywhere.
- Gradient hero backgrounds, gradient buttons, glowing gradient blobs.
- Pure black (#000) or untinted gray. Every neutral comes from the ink scale.
- Gray text on colored backgrounds.
- A warm cream background with a terracotta accent (the "AI editorial" look).
- A near-black page with a single acid-green accent (the "AI dev tool" look).
- Glassmorphism panels and `backdrop-filter` blur.

### 9.3 Layout tells
- Centered everything. Bias layouts; break symmetry at least once per page.
- The same macrostructure on every page (hero, three feature cards, call to action, footer). Each page type has its own structure (section 15).
- Identical rounded cards with the same radius and the same soft gray shadow for all content.
- Cards nested in cards.
- A rounded-square icon tile above every heading or feature.
- The generic AI nav: wordmark left, four centered links, a pill button right, hairline border. This site uses the line-key nav (section 14.2).
- Two filled buttons side by side.
- A hero built from a big number, a small label and "supporting stats".
- Bento grids used as decoration.

### 9.4 Motion tells
- Fade-and-slide-up on every section as it scrolls in.
- Hover transitions on every card whether or not they mean anything.
- Bounce or elastic easing.
- Scroll-jacking or smooth-scroll libraries that override native scrolling.
- Autoplay video heroes, auto-rotating carousels and looping attention animations (pulsing badges, shimmering buttons).
- Parallax that ignores `prefers-reduced-motion`.

### 9.5 Content tells
- Lorem ipsum, "Your company", "John Doe", fake testimonials, fake client logos, invented statistics ("10,000+ happy customers").
- Emoji used as icons or bullets.
- Stock photos of smiling people in headsets.
- Vague benefit triplets ("Fast. Reliable. Secure.").
- Any banned word from section 5.3.

### 9.6 Automated checks (`scripts/slop-scan.mjs`)
Fail the build if CSS or markup contains:
- `linear-gradient(`, `radial-gradient(` or `conic-gradient(` outside the allowlist (`HeroPhone`, `Phone3D`, the grain overlay).
- A `font-family` declaration containing a banned display family.
- `#000`, `#000000`, `black` as a color value, or `rgb(0 0 0` or `rgba(0,0,0` outside the allowlist.
- `transition: all` or `transition-property: all`.
- `text-transform: uppercase`.
- `letter-spacing` greater than `0.02em`.
- A `border-radius` of 24 px or more, or `999px`, on any button.
- `backdrop-filter`.
- A `cubic-bezier()` with a y control value above 1 or below 0 (overshoot or bounce).
- Emoji characters in `.astro`, `.mdx`, `.tsx` or content `.json` files.
- Spacing values not on the spacing scale (excluding 1 px and 1.5 px borders).
Print each hit with file, line and the rule it broke. Keep an explicit, commented allowlist for justified exceptions.

---

## 10. Motion

### 10.1 Philosophy
Motion explains or confirms. It answers what the visitor just did, shows where something came from, or tells the one story this site is built around (the line-key scene). One orchestrated moment beats twenty scattered effects.

### 10.2 Tokens

```css
@layer tokens {
  :root {
    --dur-instant: 100ms;  /* press feedback */
    --dur-fast: 160ms;     /* hover color, small state changes */
    --dur-base: 220ms;     /* menus, popovers, chips */
    --dur-slow: 320ms;     /* drawers, trays, sheets */
    --dur-scene: 600ms;    /* hero entrance only */
    --ease-out: cubic-bezier(0.22, 1, 0.36, 1);     /* entering, responding */
    --ease-in: cubic-bezier(0.55, 0, 1, 0.45);      /* leaving */
    --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);  /* moving on screen */
  }
}
```

Reduced motion: components add movement (translate, scale, rotate, path drawing, scroll-linked effects) only inside `@media (prefers-reduced-motion: no-preference)`. Under `reduce`, keep opacity and color changes at `--dur-fast` and remove all movement.

### 10.3 Rules
- Entering elements use `--ease-out`; leaving elements use `--ease-in` and run about 30% faster than they entered; elements moving on screen use `--ease-in-out`.
- Never animate from `scale(0)`. Start from `scale(0.96)` with `opacity: 0`.
- Animate only `transform` and `opacity`, plus `color` and `background-color` for state changes. Never animate `width`, `height`, `top`, `left`, `margin` or `box-shadow` during scroll.
- List exact properties in transitions. Never `transition: all`.
- Buttons: `:active { transform: scale(0.97); }` with `--dur-instant`.
- Popovers and menus grow from their trigger (`transform-origin` at the trigger edge). Modals and sheets do not scale.
- Actions visitors repeat often (filter chips, compare toggles, quantity steppers, keyboard-opened menus) change instantly or within `--dur-fast`. No choreography.
- Hover effects only inside `@media (hover: hover) and (pointer: fine)`, and only where they mean something (a tile lifts because it is clickable).
- No infinite loops, except the 3D phone's idle sway, which pauses when off-screen, when the tab is hidden, under reduced motion and when the visitor presses "Pause motion".
- Stagger at most 40 ms per item and at most 6 items. Never stagger content the visitor is waiting to read.

### 10.4 Motion inventory
This is the complete list. Adding a moment requires an entry in `docs/DECISIONS.md`.

| # | Moment | Where | Spec | Reduced motion |
|---|---|---|---|---|
| 1 | Hero entrance | Home hero | Phone: opacity 0→1, translateY 12 px→0, scale 0.98→1, 600 ms ease-out. Headline lines: opacity 0→1, translateY 8 px→0, 40 ms stagger, starting 120 ms after the phone. Plays once per session (`sessionStorage`). | Everything visible at once. |
| 2 | Line-key scene | Home | Section 16.6. | Static panels, each with its key lit. |
| 3 | Product tile hover | Catalogs | Photo translateY −4 px; tile shadow-1 → shadow-2; 160 ms ease-out. | Shadow change only. |
| 4 | Button press | Everywhere | scale 0.97, 100 ms. | None. |
| 5 | Mega menu | Header | Open: opacity 0→1 and translateY −4 px→0, 200 ms ease-out, after a 120 ms hover intent. Close: 150 ms ease-in. Opened by keyboard: opacity only. | Opacity only. |
| 6 | Compare tray | Catalogs, product pages | Slides up 260 ms ease-out; leaves 180 ms ease-in. | Opacity only. |
| 7 | Quote count change | Header, mobile action bar | Number crossfade 160 ms; LED turns amber. | Instant. |
| 8 | Finder step change | Phone finder | Outgoing step fades in 120 ms; incoming step fades and moves 12 px in the direction of travel over 220 ms. | Fade only. |
| 9 | Disclosure open | FAQs, spec groups | Height via `interpolate-size: allow-keywords` where supported, 220 ms; otherwise instant. | Instant. |
| 10 | Product view transition | Tile → product page | Shared product image (`view-transition-name: product-<id>`), 280 ms. | Disabled. |
| 11 | Work order ticks | Home | On first view, ticks draw in order (stroke-dashoffset), 40 ms stagger, 600 ms total, once. | Ticks shown drawn. |
| 12 | Call-flow route | Hosted phone system page | The active route draws along its path, 400 ms ease-in-out, when the toggle changes. | Instant highlight. |
| 13 | Open-now LED | Utility bar | One soft pulse when the status changes. Never loops. | No pulse. |

---

## 11. Accessibility (WCAG 2.2 AA, no exceptions)

- Landmarks: `header`, labelled `nav` elements, `main`, `footer`, and `aside` where appropriate. One `h1` per page; no skipped heading levels.
- A skip link is the first focusable element: "Skip to main content".
- Contrast: 4.5:1 for normal text; 3:1 for large text, UI component boundaries and focus indicators. Verified by `scripts/check-contrast.mjs` and axe.
- Never rely on color alone: LEDs always have text, errors have an icon and text, selected chips show a check icon and expose `aria-pressed` or `checked`.
- Keyboard: everything works with the keyboard alone; visible `:focus-visible` outlines; logical tab order; no keyboard traps; Esc closes menus, popovers, sheets and trays and returns focus to the trigger.
- Focus not obscured (2.4.11): the sticky header, mobile action bar and compare tray never cover the focused element. Set `scroll-padding-top` and `scroll-padding-bottom` to their heights.
- Target size (2.5.8): every target at least 24 × 24 CSS px; primary touch targets 44 × 44 px.
- Consistent help (3.2.6): the support phone number and the contact link appear in the same place, in the same order, on every page (utility bar and footer).
- Redundant entry (3.3.7): never ask for the same information twice in one flow. Finder answers prefill the quote form.
- Forms: visible labels (never placeholder-only), `autocomplete` attributes, required fields marked in text, errors linked with `aria-describedby`, and an error summary with links to each field on submit.
- Live regions: finder progress, compare tray changes, quote list changes, filter result counts and form status use polite `aria-live` regions.
- Motion: honor `prefers-reduced-motion`. Nothing flashes more than three times per second. Any motion lasting over five seconds can be paused.
- Media: audio has transcripts; any video has captions; nothing autoplays with sound.
- 3D: the canvas is `aria-hidden="true"`. Every hotspot is a real `<button>` with a text label, and a text list of the same features is always available.
- Zoom and reflow: usable at 400% zoom and at 320 px width with no horizontal scrolling, except data tables, which scroll inside their own labelled container.
- Forced colors (`forced-colors: active`): LEDs, focus rings, chips and buttons stay visible, using system colors and borders.
- Language: `<html lang="en-US">`.
- No accessibility overlay widgets.
- Publish an accessibility statement at `/accessibility` with a way to report problems.
- Manual checks at every gate: a keyboard-only pass, a screen reader smoke test (VoiceOver with Safari, NVDA with Firefox or Chrome), and 200% and 400% zoom.

---

## 12. Performance budgets

| Metric | Target | Hard limit (CI fails) |
|---|---|---|
| Largest Contentful Paint (mobile, simulated 4G) | 2.0 s or less | 2.5 s |
| Interaction to Next Paint | 150 ms or less | 200 ms |
| Cumulative Layout Shift | 0.05 or less | 0.1 |
| Total Blocking Time (lab) | 150 ms or less | 200 ms |
| JavaScript on first load, any page (gzip) | 60 KB or less | 90 KB |
| CSS (gzip) | 30 KB or less | 45 KB |
| Fonts | 2 preloaded files, 110 KB or less in total | 160 KB |
| Hero image (AVIF, 1440 px wide) | 120 KB or less | 180 KB |
| Home page transfer before any 3D (mobile) | 700 KB or less | 1 MB |
| 3D bundle (Three.js and model, gzip), capable devices only | 400 KB or less | 600 KB |

Rules:
- The home page LCP element is the phone poster image or the H1, never the WebGL canvas.
- Preload the LCP image with `fetchpriority="high"`; lazy-load everything below the fold.
- Every image has width and height (or `aspect-ratio`) so nothing shifts.
- No third-party scripts on first load. Analytics loads after the page is interactive and only if configured (decision D4).
- Respect `navigator.connection.saveData` and `prefers-reduced-data` where supported: no 3D, no audio prefetch, smaller images.
- Fonts are subset and metric-matched to their fallbacks.
- Hydrate islands as late as possible (section 6.3). GSAP and Three.js load only on the pages that use them, through dynamic imports.
- Caching: hashed assets `Cache-Control: public, max-age=31536000, immutable`; HTML `no-cache`.

---

## 13. Information architecture and URLs

### 13.1 Site map

| Path | Page | Type | Notes |
|---|---|---|---|
| `/` | Home | Marketing | Section 15.1 |
| `/products/ip-phones` | IP phones (desk phones) | Catalog | Keep this exact legacy URL. Section 15.2 |
| `/products/ip-phones/[slug]` | Phone detail | Product | Section 15.3 |
| `/products/cordless-phones` | Cordless and DECT phones | Catalog | Only if offered (VERIFY) |
| `/products/conference-phones` | Conference phones | Catalog | Only if offered (VERIFY) |
| `/products/headsets` | Headsets | Catalog | Only if offered (VERIFY) |
| `/products/paging-and-intercom` | Paging, intercom and door phones | Catalog | Only if offered (VERIFY) |
| `/products/network-equipment` | PoE switches and routers | Catalog | Only if offered (VERIFY) |
| `/products/accessories` | Power supplies, expansion modules, mounts | Catalog | |
| `/phone-finder` | Phone finder | Tool | Section 16.1 |
| `/compare` | Compare phones | Tool | `?ids=a,b,c`. Section 16.2 |
| `/quote` | Quote list and request | Conversion | Section 16.3 |
| `/quote/thanks` | Quote confirmation | Conversion | `noindex`. Section 15.12 |
| `/phone-systems` | Phone systems hub | Marketing | Section 15.5 |
| `/phone-systems/hosted` | Hosted (cloud) phone system | Service | Only if offered (VERIFY). Call-flow explorer |
| `/phone-systems/on-premise` | On-premise PBX installation | Service | Confirmed |
| `/phone-systems/number-porting` | Keep your number | Service | Porting timeline |
| `/phone-systems/network-readiness` | Switches, VLAN and QoS, SIP firewall, DNS and SSL | Service | Bandwidth calculator |
| `/phone-systems/fax-and-alarm-lines` | Analog line conversion | Service | |
| `/phone-systems/mobile-and-desktop-apps` | Call forwarding and apps | Service | |
| `/phone-systems/training` | End-user training | Service | |
| `/phone-systems/support-plans` | Monthly support agreements | Service | Plan details VERIFY |
| `/how-it-works` | From walkthrough to first call | Marketing | Section 15.7 |
| `/about` | About Midwest VoIP | Company | Section 15.8 |
| `/support` | Customer support hub | Support | Section 15.9 |
| `/support/guides/[slug]` | How-to guides | Support | |
| `/learn` | VoIP basics and glossary | Resource | Section 15.10 |
| `/learn/[slug]` | Articles | Resource | Only real, reviewed articles |
| `/contact` | Contact | Conversion | Section 15.11 |
| `/privacy`, `/terms`, `/accessibility` | Legal and accessibility | Legal | Section 15.14 |
| `/404` | Not in service | Utility | Section 15.13 |
| `/healthz` | Health check | Utility | Not in the sitemap |
| `/dev/kitchen-sink` | Component gallery | Development | Returns 404 in production; excluded from the sitemap |

If the legacy site uses different paths for services or products, keep the legacy paths and update this table in `docs/DECISIONS.md`.

### 13.2 Navigation
- Line-key nav (desktop): Phones (mega menu), Phone systems (mega menu), How it works, Support, About, then the Quote key.
- Utility bar: open-now status, support phone number, Remote help, Customer portal (if it exists).
- Footer columns: Phones, Phone systems, Company, Support.
- Mobile: Menu sheet plus the bottom action bar (Call, Find a phone, Quote).
- The navigation tree lives in `src/config/nav.ts` and drives the header, mega menus, mobile menu, footer and breadcrumbs.

### 13.3 Redirects
- Phase 0 builds `docs/redirects.csv` from the legacy crawl: every legacy URL, its new URL, and 301 (or 410 when content is intentionally removed).
- `scripts/build-redirects.mjs` generates both the Astro `redirects` config and a Caddy include file (`redirects.caddy`) so production serves real 301 responses.
- A Playwright test requests every legacy URL and asserts the right status and destination.
- Canonical URLs are lowercase, with no query strings, and follow the trailing-slash policy in section 6.3.

---

## 14. Global components

### 14.1 Utility bar
- An ink-950 strip, 40 px tall, shown at 640 px and wider. Below 640 px its content moves into the mobile menu and the mobile action bar.
- Left: the `OpenNow` island (section 16.5). Server-rendered fallback: the plain hours text, for example "Mon–Fri {{VERIFY: hours}} ET". After hydration: an LED plus "Open now, until 5:00 PM ET", "Closing soon, until 5:00 PM ET" or "Closed, opens Monday at 8:00 AM ET".
- Right: "Support (260) 203-9875" as a `tel:` link, "Remote help" ({{VERIFY: link}}), and "Customer portal" only if it exists.
- This bar is the consistent-help location: same items, same order, on every page.

### 14.2 Header and the line-key nav
- Paper surface, 72 px tall at 1024 px and wider, 64 px below. Sticky. It gains `--shadow-1` once the page scrolls (CSS scroll-driven animation where supported, an IntersectionObserver class toggle otherwise).
- Left to right: the logo (SVG, 32–40 px tall, links home), the nav keys left-aligned right after the logo, and on the far right the phone number (1280 px and wider only) and the Quote key.
- Each nav key is a label with a small LED before it, like the label strip beside a desk phone's line keys. The current section's LED is green (`aria-current="page"` on the link, or `aria-current="true"` on the parent of the current section). On hover the LED shows a faint ring. No underline bars, no pill backgrounds.
- Keys: "Phones" (mega menu), "Phone systems" (mega menu), "How it works", "Support", "About".
- Quote key: the label "Quote" with a small readout showing the item count. LED off when the list is empty and amber when it has items. Links to `/quote`.
- No amber button in the header. Each page's hero holds its single primary action.

### 14.3 Mega menus
- Disclosure pattern: each key is a `<button aria-expanded aria-controls>` and the panel is a sibling region. Do not use the ARIA `menu` role.
- Opens on click, Enter or Space, and on hover after a 120 ms intent delay for fine pointers. Closes on Esc (focus returns to the key), on an outside click and when focus leaves the panel.
- Without JavaScript the keys are plain links to `/products/ip-phones` and `/phone-systems`.
- Phones panel (full width under the header, on the 12-column grid):
  - Columns 1–5, "By who's using it": the seven roles, each with a 48 px photo, the role name and a one-line need. Links to `/products/ip-phones?role=<id>` (or the cordless or conference catalog for those roles).
  - Columns 6–9, "By type": desk phones, cordless, conference, headsets, paging and intercom, network equipment and accessories, each with its count of active products. Hide categories that do not exist.
  - Columns 10–12: a readout panel: "Not sure which phone? The phone finder picks one in about a minute." linking to `/phone-finder`.
- Phone systems panel: the service index (name and one line each) in two columns, plus a panel linking to "How it works" that lists the five steps.

### 14.4 Mobile navigation
- Header: logo, Quote key and a "Menu" button with a text label and icon.
- Menu: a full-height sheet from the right using a modal `<dialog>` (focus contained, Esc closes, background inert). Accordion groups for Phones and Phone systems, then the plain keys, then a support block with the hours readout, "Call (260) 203-9875" and "Remote help".
- Mobile action bar (below 1024 px): fixed to the bottom, 64 px plus `env(safe-area-inset-bottom)`, three equal actions with icon and label: "Call", "Find a phone" and "Quote" with its count.
- The action bar hides while the on-screen keyboard is open (detected with `visualViewport` resize) and while the closing call panel is on screen. The page gets matching `padding-bottom` and `scroll-padding-bottom` so focused elements are never covered.

### 14.5 Closing call panel
- Appears above the footer on every page except `/quote`, `/contact` and `/support`.
- Ink surface with a 5/7 split. Left: H2 "Talk to a person, not a phone tree." and one sentence: "Call us or send what you have. We'll reply within {{VERIFY: response time}}." Right: the phone number in the display face at `--step-5` as a `tel:` link, an hours readout, and a secondary button "Send a quote request".

### 14.6 Footer
- Ink-950 surface. Four link columns: Phones, Phone systems, Company (About, How it works, Learn, Contact) and Support (Support home, Remote help, Phone guides).
- A contact block in an `<address>` element: street, city, phone, email and a "Get directions" link to a map search for the address.
- Hours as a readout table.
- Family line: "Midwest VoIP is run by the team behind 4EOS and SafeHouse DataCenter." with links. {{VERIFY: wording}}
- Legal row: "© {current year} Midwest VoIP", Privacy, Terms, Accessibility.
- Optional three-rivers hairline graphic along the top edge (decision D10).

### 14.7 Breadcrumbs
- On every page deeper than one level. `<nav aria-label="Breadcrumb">` with an ordered list; the current page has `aria-current="page"` and is not a link.
- Matching `BreadcrumbList` JSON-LD.

### 14.8 Head and SEO component
`<Seo>` takes the title, description, canonical path, Open Graph image, a `noindex` flag and JSON-LD objects. Defaults come from `site.ts`. Details in section 19.

### 14.9 Price display
`<PriceDisplay mode price>`:
- `exact`: "$249" with tabular numerals.
- `from`: "From $249".
- `included`: "Included with your plan" (only when Midwest VoIP confirms bundles).
- `quote`: "Priced with your quote", with a small popover: "Phone prices depend on quantity and setup. Your itemized quote shows every line." This is the default until decision D2 is made.
- Never show a total unless every line has an exact price.

### 14.10 Section heading
`<SectionHeading level title intro>` renders an H2 (or H3) and an optional one-sentence intro, left-aligned by default. No eyebrow labels.

---

## 15. Page specifications

### 15.1 Home (`/`)
Section order and surfaces: hero and line-key scene (ink, one continuous scene) → shop by who's using it (paper) → three phones cover most offices (paper-2) → install-day work order (paper) → how it goes (paper-2) → built in Fort Wayne (paper) → questions (paper-2) → closing call panel (ink) → footer (ink).

#### 15.1.1 Hero
- Layout at 1024 px and wider: a 5/7 split with copy on the left and the phone on the right. Minimum height `min(88svh, 56rem)`. On mobile: copy first, then the phone at 80% width.
- H1 (display face, `--step-6`): "Business phones that show up ready to work."
- Lead (`--step-1`, `--text-on-ink-muted`, max 46ch): "We help you pick the right phone for every desk, set it up with your extensions and numbers, install it and train your team. One Fort Wayne company from first quote to first call."
- Primary button: "Find the right phone" → `/phone-finder`.
- Text button with a phone icon: "Or call (260) 203-9875".
- Proof line (`--step--1`): "Installed and supported by the team behind 4EOS and SafeHouse DataCenter." {{VERIFY: wording}}
- Phone column: the hero phone (section 16.7) on a plinth. Its LCD (decorative, `aria-hidden`) shows "Midwest VoIP", the visitor's local time and "Ready" with a green LED.
- Entrance: motion moment 1.
- LCP: the phone poster image (AVIF, preloaded, `fetchpriority="high"`) or the H1. The 3D upgrade swaps in later at identical framing so nothing shifts.

#### 15.1.2 What "ready to work" means (line-key scene)
Behavior in section 16.6. H2: "What “ready to work” means". Five panels, each paired with one lit line key and one LCD message:

| Key label | Panel heading (H3) | Panel copy | LCD message |
|---|---|---|---|
| Set up | Configured before it arrives | Every phone arrives programmed with the right extension, name, voicemail and busy-light keys, and labeled for the desk it belongs on. Your team plugs it in and makes a call. | `Ext 101 Front desk` / `Ready` |
| Your number | Keep the number customers know | We move your existing numbers from your current carrier and schedule the switch-over with you, so you know exactly when it happens. | `Porting` / `Scheduled` |
| Network | A network ready for voice | We check your switches, give voice its own VLAN with quality-of-service rules and set up your SIP firewall, so calls stay clear when the office internet is busy. | `VLAN 20` / `QoS on` |
| Anywhere | Calls that follow you | Forward calls to your cell, or answer your desk line from the mobile and desktop apps when you're away. {{VERIFY: apps offered}} | `Forwarding` / `To mobile` |
| Support | Trained, then supported | We train your team on day one, then stay on call with a monthly support agreement. | `Support` / `On call` |

The hero is the first frame of this scene: as the hero copy scrolls away, the first key lights.

#### 15.1.3 Shop by who's using it (role rail)
- H2: "Shop by who's using it". Intro: "Different desks need different phones. Start with the person, not the model number."
- Seven role tiles:

| Role id | Name | One-line need |
|---|---|---|
| `front-desk` | Front desk | Lots of lines and transfers: a big screen, busy-light keys and room for an expansion module. |
| `office` | Office staff | Clear audio, a color screen and a few line keys. The phone most desks need. |
| `manager` | Managers | Headset-friendly with more keys, plus Wi-Fi when there's no cable at the desk. |
| `executive` | Executives | A large touchscreen, built-in Bluetooth and Wi-Fi, and video if you want it. |
| `mobile` | On the move | Cordless handsets for shop floors, warehouses and anyone who walks while they talk. |
| `conference` | Conference rooms | Pickup across the whole table, so everyone is heard. |
| `light-use` | Break rooms and lobbies | Simple, sturdy and affordable for occasional calls. |

- Each tile links to `/products/ip-phones?role=<id>` (or the cordless or conference catalog for those roles) and has a photo (`PhotoNeeded` until real), the role name (H3), the one-line need and role-specific link text, for example "See phones for front desks".
- Layout at 1024 px and wider: an asymmetric grid where "Front desk" spans two rows. On mobile: a horizontal scroll-snap rail with the next tile peeking by 15%, plus visible previous and next buttons.
- Hover (fine pointers only): the standard link underline and a 1.02 photo scale. Nothing else.

#### 15.1.4 Three phones cover most offices (tier trio)
- H2: "Three phones cover most offices". Intro: "Start here. If a desk needs something different, the phone finder will tell you."
- Three products tagged `tier: good`, `better` and `best` {{VERIFY: which three models}}. The middle tile is wider and taller. If a product has `mostChosen: true`, show a readout tag "Most chosen" {{VERIFY}}.
- Each tile: plinth photo, name, best-for line, a three-row readout (screen, line keys, wireless), price display, secondary button "Add to quote" and a "Details" link.
- Below the trio: "Compare all desk phones" → `/products/ip-phones`.

#### 15.1.5 What we set up on install day (work order)
- H2: "What we set up on install day". Intro: "Every installation, written down and signed off."
- Visual: a work order document on a sunken surface with ruled lines, a header strip ("Work order", "Your business", "Install day") and a technician sign-off line at the bottom. It reads like a printed form, not a grid of cards.
- Content: services 1–12 from section 2.1 as a two-column checklist, one line each, with glossary terms for BLF, PBX, SIP firewall, VLAN, QoS, porting, DNS and SSL.
- Footnote: "Exact scope depends on your system. We confirm every line in your quote."
- Motion moment 11: the ticks draw in once on first view.
- Semantics: a real `<ul>`; the ticks are decorative SVG with `aria-hidden`.

#### 15.1.6 How it goes (process)
- H2: "How it goes". This is a real sequence, so numbered steps are correct.
- Desktop: a horizontal timeline with an LED at each step joined by a hairline. Mobile: vertical.

| # | Step | Copy | Duration readout |
|---|---|---|---|
| 1 | Walkthrough | We visit or call to learn how calls move through your office today: who answers, who transfers, what happens after hours. | {{VERIFY}} |
| 2 | Quote | An itemized quote: phones, setup, number porting and support, line by line. | {{VERIFY}} |
| 3 | Configure and label | We program every phone before it leaves our office and label it for its desk. | {{VERIFY}} |
| 4 | Install and switch over | We install, test every line and move your numbers at a time that works for you. | {{VERIFY}} |
| 5 | Train and support | Hands-on training on day one, then local support whenever you need it. | Ongoing |

- Link: "See the full process" → `/how-it-works`.

#### 15.1.7 Built in Fort Wayne (local proof)
- Layout: a 7/5 editorial split. A large team or office photo on the left (`PhotoNeeded` until real), copy on the right.
- H2: "Built in Fort Wayne".
- Copy: "Midwest VoIP is run by the team that built and operates 4EOS and SafeHouse DataCenter. When you call us, you reach people who know networks as well as phones." {{VERIFY: wording}}
- Values line: "We try to do the right thing and treat people with respect, every time." {{VERIFY}}
- A small stylized SVG map of Northeast Indiana with a Fort Wayne marker and the service area outline {{VERIFY: area}}. Static SVG, no map embed.
- Testimonial: renders only if the `testimonials` collection has an approved entry (section 17.1). Otherwise there is no testimonial and no placeholder.
- Links: "About Midwest VoIP" and "Get directions".

#### 15.1.8 Questions we hear every week
- At 1024 px and wider: two columns. Left: the H2, one sentence and "Still have a question? Call (260) 203-9875." Right: six `<details>` items tagged `home` in the FAQ collection (Appendix C).
- Mobile: one column.
- `FAQPage` JSON-LD only for verified answers.

#### 15.1.9 Closing call panel and footer
As in sections 14.5 and 14.6.

### 15.2 IP phones catalog (`/products/ip-phones`)
Macrostructure: compact type-led header → filters and results → tier comparison band → add-on rail → works-with band → questions → closing panel.

- Header (paper, left-aligned, no image): H1 "IP phones for every desk in your office". Lead: "Desk phones set up with your extensions and installed by our team. Not sure which one? Answer four questions." Primary button "Start the phone finder". Text link "Compare phones", shown once two or more are selected.
- Role chips under the lead act as quick filters for the seven roles.
- Results (section 16.4): a filter sidebar (3 columns) and results grid (9 columns) at 1024 px and wider; below that, a "Filters (n)" button opens a bottom sheet.
- Results grid: product tiles. Tiles with `featured: true` span two columns when the container is 900 px or wider. After the fourth tile, insert a finder inset: a readout panel reading "Can't decide? Answer four questions and we'll pick." with a link.
- A polite live region announces the count: "Showing 6 of 14 phones".
- Without JavaScript: filters are hidden and all products render grouped by role, with anchor links at the top.
- Tier comparison band (paper-2): the three tier phones in a compact table (screen, line keys, Wi-Fi, Bluetooth, headset ports, price display) with "Add to quote" in each column.
- Add-on rail, H2 "Things people forget to order": power supplies ("if your switches don't power phones"), PoE switches, expansion modules, headsets and wall mounts, each with a one-line reason and "Add to quote".
- Works-with band, H2 "Works with your phone system": platform names from confirmed `platforms` values. Copy: "Using a different phone system? Ask us before you buy and we'll check." Hidden while no platforms are confirmed.
- Questions: FAQ items tagged `phones`.
- Page title: "IP phones for business | Midwest VoIP, Fort Wayne".

### 15.3 Phone detail (`/products/ip-phones/[slug]`)
Macrostructure: gallery and buy box → who it's for → what you'll also need → full specifications → documents → works with → similar phones.

- Layout at 1024 px and wider: gallery in 7 columns, information in 5 columns with a sticky buy box (top offset: header height plus 24 px).
- Gallery: main image, thumbnail buttons, click to open a zoom `<dialog>`. If `spinFrames` exist, a "360° view" toggle: drag or use the arrow keys to rotate, exposed as a slider with `aria-valuetext` such as "Front" or "Left side". If `model3d` exists and the device passes the capability check, a "View in 3D" button.
- Buy box: H1 "{brand} {model}", the best-for line, a key-spec readout (screen, line keys, Wi-Fi, Bluetooth, headset), price display, quantity stepper, primary "Add to quote", and a secondary toggle "Compare".
- Assurance list with green LEDs: "Set up with your extensions before it arrives", "Installed and tested by our team", "Covered by your support plan" {{VERIFY}}.
- Who it's for: the role names and a short paragraph from `summary`.
- What you'll also need: generated by the accessory rules (section 16.3.3): power supply or PoE switch, expansion module for receptionists, compatible headsets.
- Full specifications: `SpecSheet` grouped by spec group, with "Download datasheet (PDF, 420 KB)" when a datasheet exists (real size from the file).
- Documents: datasheet, quick start guide and user guide, each with type and size.
- Similar phones: two or three tiles from the same tier or role.
- View transition: the main image shares `view-transition-name: product-<id>` with its catalog tile.
- JSON-LD `Product` (name, brand, model, image, description). Add `offers` only when a real exact price exists.

### 15.4 Other product categories
- `/products/cordless-phones`, `/products/conference-phones`, `/products/headsets`, `/products/paging-and-intercom`, `/products/network-equipment` and `/products/accessories` reuse the catalog template with category-specific filters and copy.
- Build only the categories the legacy import or Midwest VoIP confirms. Do not create empty pages.
- Cordless: filters for handsets per base station and rugged models; range and talk time only from real specs.
- Conference: filters for room size and expansion microphones.
- Paging and intercom: explain zones, schedules and door phones in plain words.
- Network equipment: lead with "Why your switch matters for phones" (PoE power budget, VLAN support).

### 15.5 Phone systems hub (`/phone-systems`)
Macrostructure: type-led service index → which setup fits → compact work order → closing panel.

- H1: "Phone systems, set up and looked after". Lead: "Whether your phone system lives in the cloud or in your closet, we install it, connect it to your network and keep it running." {{VERIFY: hosted offered}}
- Service index: a large typographic list, not cards. Each row shows the service name in the display face at `--step-3`, a one-line description, and the whole row is a link. On fine pointers, hovering a row reveals a small line illustration at its right edge.
- "Which setup fits you?": a two-column comparison of hosted and on-premise with rows for where it runs, upfront cost, monthly cost, who maintains it and who it suits best. Every value {{VERIFY}}.
- A compact version of the install-day work order, then the closing panel.

### 15.6 Service pages
Shared order: type-led header with one service-specific illustration → what we do (a concrete list) → the page's interactive element → how it works (only if it is a real sequence) → questions → closing panel. Each page must still feel different (section 9.3); the interactive element and the illustration carry that.

| Page | Interactive element | Notes |
|---|---|---|
| Hosted phone system | Call-flow explorer (section 16.8) | {{VERIFY: offered, features, platform}} |
| On-premise PBX | Annotated network closet: a photo or diagram with hotspot buttons for the PBX, PoE switch, firewall and patch panel | Confirmed service |
| Number porting | Porting timeline and "What to have ready" checklist (section 16.12) | Steps and durations {{VERIFY}} |
| Network readiness | Bandwidth calculator (section 16.10) and a simple VLAN and QoS diagram | Switches, VLAN and QoS, SIP firewall, DNS and SSL |
| Fax and alarm lines | Before-and-after diagram: copper line → analog adapter → network | Analog line conversion |
| Mobile and desktop apps | A phone mockup showing a desk call forwarded to a cell phone | App names and stores {{VERIFY}} |
| Training | Session outline and a downloadable quick-reference card | Formats {{VERIFY}} |
| Support plans | Plan comparison table, or a "What's covered" list until plans are confirmed | All details {{VERIFY}} |

Suggested H1s (sentence case, one idea each):
- Hosted: "A phone system that sends every call where it should go"
- On-premise: "A phone system in your building, installed and maintained by us"
- Number porting: "Keep the numbers your customers already know"
- Network readiness: "Is your network ready for voice?"
- Fax and alarm lines: "Keep your fax machine and alarm panel working"
- Apps: "Answer your desk line from anywhere"
- Training: "Day-one training for your whole team"
- Support plans: "Monthly support from people who pick up"

### 15.7 How it works (`/how-it-works`)
- H1: "From walkthrough to first call".
- The five steps from section 15.1.6, each as its own full-width section with a large numeral in the display face, the step title (H2), a paragraph and a two-column list: "You do" and "We do". Durations as readouts {{VERIFY}}.
- Ends with "What happens after install" (support, changes, adding phones) and the closing panel.

### 15.8 About (`/about`)
- H1: "A Fort Wayne phone company, run by network people." {{VERIFY: tone with leadership}}
- Editorial layout: the story (founded {{VERIFY: 2014}}, why the 4EOS team started Midwest VoIP {{VERIFY}}), values, the family of companies with links, a team grid (1:1 portraits, name and role, only real people who agreed), the service-area map and the closing panel.

### 15.9 Support (`/support`)
- H1: "Support for Midwest VoIP customers". No closing panel; the support actions are the page.
- Action area: one large panel "Call support" with the number in the display face and an hours readout; two smaller panels "Start a remote session" {{VERIFY: link}} and "Email support" {{VERIFY: address}}. After-hours instructions {{VERIFY}}.
- "Find your phone's guide": a searchable list (`GuideSearch` island; filter by brand or model) linking to user guides and quick-start PDFs. Without JavaScript, the full list shows.
- "Quick how-tos": guides collection entries such as transferring a call, parking a call, checking voicemail and setting up call forwarding, each {{VERIFY: steps per platform}}.
- "Before you call" checklist: is the phone powered, is the network cable seated, what does the screen say {{VERIFY: with the technical team}}.

### 15.10 Learn (`/learn`)
- H1: "VoIP, explained in plain English".
- Glossary: every term from the glossary collection with an anchor (for example `/learn#poe`). This is the fallback target for glossary popovers.
- Articles: only real, reviewed content. Starter topics for Midwest VoIP to approve: "What VoIP means for a small business", "Can I keep my business number?", "What PoE is and whether you need it", "How much internet VoIP needs" and "911 and your business phone system". The 911 article needs legal review and must cover direct 911 dialing and on-site notification (Kari's Law), dispatchable location (RAY BAUM'S Act) and the limits of VoIP 911 during power or internet outages.

### 15.11 Contact (`/contact`)
- H1: "Talk to us".
- A 7/5 split: the form on the left (section 18.2); on the right, direct lines as a readout (sales and support), the address with a "Get directions" link, hours and a static map image.
- Above the form: "Prefer to talk? Call (260) 203-9875."

### 15.12 Quote thanks (`/quote/thanks`)
- `noindex`. H1 "Your request is in."
- "What happens next" as a three-step list: we review it, we call to confirm details, you get an itemized quote. Each timing {{VERIFY}}.
- A summary of what was sent (read from the client store before it is cleared) and "Call us if anything changes: (260) 203-9875."

### 15.13 Not in service (404)
- H1: "The page you have dialed is not in service."
- Visual: three ascending bars, like the three-tone signal phone networks play before an intercept message, drawn in ink with the last bar in amber. Silent; no audio.
- Copy: "Check the address and try again, or start from one of these:" followed by links to Home, IP phones, Phone finder and Support.
- Returns HTTP 404.

### 15.14 Legal and accessibility pages
- `/privacy`, `/terms` and `/accessibility` use a reading layout at the 68ch measure, with a table of contents on long pages.
- All text {{VERIFY: legal review}}. The privacy policy covers form submissions, email delivery, analytics (if any) and cookies (none by default).
- The accessibility statement names WCAG 2.2 AA as the target and gives a way to report problems.

---

## 16. Interactive features

### 16.1 Phone finder (`/phone-finder`, island `PhoneFinder`)
Intro screen: H1 "Find the right phone in about a minute", lead "Four questions about who will use it. We'll suggest a phone and tell you why.", primary button "Start".

Questions (one per screen; "Question 2 of 4" in a polite live region; Back and Next buttons; answers mirrored in the URL, for example `?r=front-desk&l=16&w=desk&m=bt,usb&p=no&s=teams`):
1. "Who will use this phone?" (single choice): the seven roles from section 15.1.3.
2. "How many coworkers or lines do they need to watch?" (single): "Just their own line" (1), "A few, 2 to 6" (6), "A team, 7 to 16" (16), "Everyone, 17 or more" (17+).
3. "Where do they take calls?" (single): "At a desk", "Walking around the building", "Around a conference table". Skipped and inferred when the role is `mobile` or `conference`.
4. "Anything they can't do without?" (multiple, optional): Bluetooth headset, USB headset, Wi-Fi instead of a network cable, color screen, touchscreen, video calls, a computer that plugs in through the phone (gigabit).

Optional extras on one skippable screen titled "Two quick extras":
5. "Do your network switches power phones (PoE)?" Yes, No, Not sure.
6. "Which phone system will they use?" Midwest VoIP phone system, Microsoft Teams, Something else, Not sure. {{VERIFY: options}}

Algorithm (`src/lib/finder.ts`, a pure function with full unit tests):
1. Candidates: active products whose category matches question 3 (desk, cordless or conference).
2. Platform filter: if question 6 is answered and not "Not sure", drop products that do not list a matching platform. If that leaves nothing, keep all candidates and add the note "We'll confirm compatibility with your system."
3. Must-haves: drop products missing any must-have. If that leaves nothing, restore the candidates, treat must-haves as weighted preferences and say which must-have no phone meets.
4. Score each candidate:
   - Role match: +40 if `roles` includes the chosen role.
   - Lines: +20 if `lineKeys` covers the need. For 17 or more, or any shortfall, +10 if `expansionModule` is true, and flag "add an expansion module".
   - Each must-have met: +8.
   - Each attribute the role usually wants (table below) that the product has: +4.
   - Overkill penalty: −10 when the product's tier is outside the role's appropriate tiers by two levels (for example a `best` phone for `light-use`). Recommend what people need, not the most expensive phone.
5. Sort by score. Ties go to the lower tier, then to `mostChosen`, then alphabetical.
6. Output: top pick, runner-up, 2–4 reasons built from the matched rules (for example "Has 16 line keys, enough for your team"), accessories needed (section 16.3.3) and any notes.

Role defaults (used for the +4 scoring and the overkill check):

| Role | Usually wants | Appropriate tiers |
|---|---|---|
| front-desk | color screen, many line keys, expansion module, headset port | better, best |
| office | color screen, gigabit, headset port | good, better |
| manager | Bluetooth, USB headset, Wi-Fi, color screen | better |
| executive | touchscreen, Bluetooth, Wi-Fi, video | best |
| mobile | DECT, long battery life (from real specs) | good, better |
| conference | wide pickup, expansion microphones | better, best |
| light-use | durable, simple, PoE | good |

Results screen:
- H2 "Our pick for your front desk" (role-specific), product image, name, the reasons as a list with green LEDs, and price display.
- Primary "Add to quote" adds the product and any needed accessories (quantity 1, editable). Secondary "Compare with {runner-up}". Text link "Ask us about this".
- "Also good: {runner-up}" with one reason.
- "You'll also need" list with an "Add" button per item.
- "Start over" and "Pick a phone for another role" (keeps earlier picks in the quote list and restarts at question 1).
- When no phone meets every must-have: "No phone has everything on your list. This one comes closest: it doesn't have {feature}."
- Focus moves to the result heading when it renders.

### 16.2 Compare (`CompareTray`, `CompareTable`, `/compare`)
- Store: `compareIds` (maximum 3), persisted in `localStorage` and mirrored to `/compare?ids=a,b,c`.
- Toggle on tiles and product pages: a checkbox-style button "Compare" with `aria-pressed`. When three are selected, the other toggles are disabled with the hint "You can compare up to 3 phones."
- Tray: appears from the bottom when one or more are selected (motion moment 6). Shows thumbnails with remove buttons, the count and "Compare 2 phones" (disabled until two are chosen). It is a region labelled "Compare tray"; additions and removals are announced politely; Esc collapses it.
- Compare page: a table with products as columns and spec rows grouped by spec group. Product images and "Add to quote" sit in a sticky header row. A toggle "Show only differences" hides identical rows. Rows that differ get a subtle `--surface-sunken` background and visually hidden text "differs" for screen readers.
- Narrow screens: the label column stays sticky and the products scroll horizontally inside a labelled container.
- Empty state: "Pick two or three phones to compare." with a link to the catalog.

### 16.3 Quote list and request (`QuoteBadge`, `QuoteList`, `QuoteForm`, `/quote`)

#### 16.3.1 Store
A `quote` nanostore persisted in `localStorage` under the key `mv-quote-v1`:

```ts
type QuoteLine = { id: string; kind: 'product' | 'accessory'; qty: number; note?: string };
type QuoteService = 'install' | 'porting' | 'network-check' | 'training' | 'support-plan';
type QuoteState = {
  lines: QuoteLine[];
  services: QuoteService[];
  portingNumbers?: number;
  finder?: Record<string, string>; // last finder answers, for prefill and context
  updatedAt: string;               // ISO timestamp
};
```

- Version the key. When the shape changes, migrate old data or reset it safely; never crash on bad data.
- Adding an item already in the list increases its quantity.
- Every change updates the header badge and announces "Yealink T54W added to your quote list. 3 items in total." (real product name) in a polite live region.

#### 16.3.2 Page layout
- H1 "Your quote list". Lead: "Add phones and services, tell us about your office, and we'll send an itemized quote."
- Left (7 columns): line items with image, name, a quantity stepper (minimum 1, maximum 500, buttons plus typed input), a remove button, and price display when prices exist. Show a subtotal only when every line has an exact price.
- Services as labelled checkboxes, each with a one-line explanation: installation and configuration (checked by default), number porting (asks "How many numbers?"), network readiness check, end-user training and monthly support agreement.
- An "Add more phones" link.
- Right (5 columns, sticky): the request form (section 18.2) with a summary readout (phones, accessories, services).
- Empty state: "Your quote list is empty. Find a phone in about a minute, or browse all phones." with both links.
- Print stylesheet: a clean one-page summary with the Midwest VoIP header, lines, services and contact block.

#### 16.3.3 Accessory rules (`src/lib/accessories.ts`, shared by the finder, product pages and quote)
- PoE answer "No": add one power supply per phone that `needsPowerSupplyWithoutPoe`; when 8 or more phones need power, suggest a PoE switch instead with the note "A PoE switch can power every phone through its network cable." {{VERIFY: threshold and wording with the technical team}}
- PoE answer "Not sure": add the note "We'll check your switches during the walkthrough."
- Front desk needing 17 or more lines: suggest the product's `expansionModuleId`.
- Must-have Bluetooth or USB headset: suggest compatible headsets from `accessoryIds`.
- Never add an accessory silently; show it in "You'll also need" with its reason and let the visitor add or skip it.

### 16.4 Catalog filters (`CatalogFilters`)
- Filters: Who's using it (roles), Screen (basic, color, touchscreen), Wireless (Wi-Fi, Bluetooth), Line keys (up to 4, 5–12, 13 or more), Headset (corded jack, USB, Bluetooth), Video and Brand. Show a filter or option only when at least one product has it.
- Each option shows how many results it would produce. Options that would produce zero are disabled, not hidden.
- State lives in the URL (`?role=office&screen=color&wifi=1`), updates with `history.replaceState`, and restores on load and on back or forward navigation.
- Sort: Recommended (tier order, then `mostChosen`), Screen size, Line keys, and Price (only when every product has an exact price).
- "Clear all" resets filters and moves focus to the first filter group.
- Mobile: "Filters (n)" opens a bottom-sheet `<dialog>` whose apply button reads "Show 6 phones".

### 16.5 Open now (`OpenNow`, `src/lib/hours.ts`)
- Inputs: weekly hours, holiday closures (ISO dates) and special hours from `site.ts`; time zone `America/Indiana/Indianapolis`.
- Output: `{ state: 'open' | 'closing-soon' | 'closed', label: string, nextChange: Date }`. "Closing soon" when 30 minutes or less remain (amber LED).
- Use `Intl.DateTimeFormat` with the business time zone; never the visitor's zone. Label times in ET.
- Render after hydration only, to avoid a server and client mismatch; the server renders the static hours text.
- Re-evaluate every minute while the tab is visible.
- Unit tests: weekday open, before opening, after closing, weekend, holiday, the exact minutes of opening and closing, and both daylight-saving transitions.

### 16.6 Line-key scene (home)
- Structure: one ink section containing the hero and five panels. At 1024 px and wider the phone column is `position: sticky` (top: header height plus 5vh; height about 80vh) while the left column scrolls through the hero copy and then five panels, each at least 70vh tall with its text vertically centered.
- State: the scene element carries `data-key` from 0 to 5. 0 is the hero (only the power LED lit). Each panel sets its key when its center crosses the viewport center.
- When a key activates: its LED turns green over 160 ms; previously lit keys stay lit at 60% brightness (a growing set of ready lines); the LCD swaps to the panel's message with a 120 ms crossfade; the label strip highlights the active key's label.
- Scroll-linked extra (GSAP ScrollTrigger with `scrub`, desktop and motion allowed only): across the whole scene the phone turns from a three-quarter view (rotateY −18°) to nearly front-on (−4°) and moves down 24 px. Transform and opacity only. Pinning uses CSS sticky, not GSAP; never change scroll speed.
- GSAP setup: register ScrollTrigger once; wrap everything in `gsap.matchMedia()` for `(min-width: 1024px) and (prefers-reduced-motion: no-preference)`; revert on cleanup; call `ScrollTrigger.refresh()` after fonts load and after the 3D swap.
- Below 1024 px or with reduced motion: no sticky column and no scrub. Each panel shows a compact static phone graphic with its own key lit above the text.
- Accessibility: panels are normal headings and paragraphs in reading order. The phone, keys and LCD are `aria-hidden`. Nothing important exists only in the animation.
- Performance: GSAP and ScrollTrigger load only on the home page, through a dynamic import when the scene approaches the viewport.

### 16.7 Hero phone and 3D (`HeroPhone`, `Phone3D`)
- Default for everyone: a layered 2.5D phone. A base image (AVIF and WebP) of a stylized, brand-neutral desk phone, with the LCD and line-key LEDs as real DOM elements positioned over it, so they can light up and show live text. On fine pointers, a gentle tilt follows the pointer (maximum 4°, eased), disabled under reduced motion.
- Progressive 3D upgrade (`Phone3D`, `client:only="preact"`), only when all of these are true: WebGL2 is available; `prefers-reduced-motion: no-preference`; no Save-Data; `navigator.hardwareConcurrency` is 4 or more; device memory is 4 GB or more where reported; the viewport is at least 1024 px wide; and the hero has been visible for one second.
- Model source, in order of preference (decision D7):
  1. A licensed GLB of the flagship phone Midwest VoIP sells, compressed with Draco or Meshopt.
  2. A procedural Three.js model generated from a product photo with the img2threejs skill (section 25), kept stylized and brand-neutral.
  3. A hand-built procedural phone: a rounded body (`RoundedBoxGeometry`), an angled screen plane, a handset from an extruded or lathed profile, and keys as instanced boxes.
- Rendering: clamp device pixel ratio to 1.75; physically based materials (matte body, glossy screen); one key light, one rim light and a soft environment; a contact shadow on the plinth.
- LCD: a `CanvasTexture` drawn in the text face, mirroring the DOM LCD messages from section 16.6.
- Line keys: emissive materials switched per key state.
- Interaction: drag to rotate within ±35° horizontally and ±10° vertically; eases back to the default pose after two seconds idle; no zoom; never captures scroll. Buttons below the canvas: "Rotate left", "Rotate right", "Reset view" and "Pause motion".
- Hotspots: four DOM buttons positioned over the model (screen, line keys, handset, network ports). Each opens a small popover with one sentence, for example "Line keys: programmable buttons for lines, coworkers and shortcuts." A visually hidden list repeats the same information.
- Lifecycle: render only while the canvas is visible (IntersectionObserver) and the tab is visible. Idle sway of at most 1.5°, paused under the same conditions. Dispose geometries, materials, textures and the renderer on unmount.
- Swap: fade the canvas in over the 2.5D image only after its first frame renders, with identical framing.
- Budget: section 12.

### 16.8 Call-flow explorer (hosted phone system page)
- An inline SVG diagram of a call's path: Caller → Auto attendant ("Press 1 for sales") → Ring group (three phones) → Call queue (hold message) → Voicemail → Voicemail to email. After-hours branch: Auto attendant → Forward to cell.
- A segmented control toggles "Business hours" and "After hours". The active route draws along its path (motion moment 12) and its nodes light green.
- Every node is a `<button>`. Selecting one shows a plain-English explanation in a side panel (below the diagram on mobile) and links the matching glossary term.
- A text version of both routes sits in a `<details>` element beneath the diagram.
- Only features Midwest VoIP actually configures appear {{VERIFY}}.

### 16.9 Glossary terms (`GlossaryTerm`)
- Wrap the first use of a glossary term on each page: `<GlossaryTerm id="poe">PoE</GlossaryTerm>`.
- It renders a `<button>` styled as dotted-underline text that opens a native `popover` with the term, a one-sentence definition and a "More in Learn" link.
- Without popover support or JavaScript, it renders as a link to `/learn#<id>`.
- Never wrap a term inside a heading, a link or a button.
- Definitions come from the glossary collection (Appendix D).

### 16.10 Bandwidth calculator (network readiness page)
- Inputs: "Calls happening at the same time" (slider plus number input, 1–200), and optional "Internet upload speed (Mbps)" and "Internet download speed (Mbps)".
- Planning number: about 100 kbps per call in each direction (standard voice quality including overhead), plus 20% headroom. {{VERIFY: planning number with the technical team}}
- Output readout, for example for 20 calls: "Voice needs about 2.4 Mbps up and 2.4 Mbps down."
- If speeds are entered, a verdict with an LED, based on the slower direction: Comfortable (voice uses under 25%), Tight (25–50%), Talk to us (over 50%).
- Under the result: "This is a planning estimate. Video calls, backups and streaming share the same connection. We measure your real usage during the walkthrough."
- Math lives in `src/lib/bandwidth.ts` with unit tests.

### 16.11 Hear the difference (optional audio demo)
- Behind the feature flag `AUDIO_DEMO`; off until Midwest VoIP records real samples.
- Two short clips of the same sentence: a standard phone call and an HD voice call. Buttons "Play standard call" and "Play HD voice call" with `aria-pressed`; only one plays at a time; nothing autoplays.
- A transcript below. Clips are Opus with an AAC fallback, loaded on first press.

### 16.12 Porting timeline (number porting page)
- A real, numbered sequence: Gather your details (account number, PIN or passcode, a recent bill, the authorized contact's name) → We submit the port request → Your current carrier confirms a date → Switch-over, with us on standby → Done, with test calls.
- Each step has a duration readout {{VERIFY}} and a "What you do" line.
- A "What to have ready" checklist the visitor can tick (saved locally) and print.

---

## 17. Content model and data

### 17.1 Collections (`src/content.config.ts`)

```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

export const roles = ['front-desk', 'office', 'manager', 'executive', 'mobile', 'conference', 'light-use'] as const;
export const platforms = ['midwest-hosted', 'on-premise-pbx', 'microsoft-teams', 'zoom-phone', 'generic-sip'] as const;
const priceDisplay = z.enum(['exact', 'from', 'included', 'quote']);

const products = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/products' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),                       // "{Brand} {Model}"
      brand: z.string(),
      model: z.string(),
      category: z.enum(['desk', 'cordless', 'conference', 'headset', 'paging', 'network']),
      tier: z.enum(['good', 'better', 'best']).optional(),
      featured: z.boolean().default(false),
      mostChosen: z.boolean().default(false),
      bestFor: z.string().max(90),
      summary: z.string().max(280),
      roles: z.array(z.enum(roles)).min(1),
      platforms: z.array(z.enum(platforms)).default([]),
      attributes: z.object({
        lineKeys: z.number().int().nonnegative().optional(),
        sipAccounts: z.number().int().nonnegative().optional(),
        display: z.enum(['none', 'mono', 'color', 'touch']).optional(),
        displaySizeIn: z.number().positive().optional(),
        wifi: z.boolean().default(false),
        bluetooth: z.boolean().default(false),
        usbHeadset: z.boolean().default(false),
        headsetJack: z.boolean().default(false),
        gigabit: z.boolean().default(false),
        poe: z.boolean().default(false),
        video: z.boolean().default(false),
        dect: z.boolean().default(false),
        expansionModule: z.boolean().default(false),
        hdVoice: z.boolean().default(false),
        rugged: z.boolean().default(false),
      }),
      specs: z
        .array(
          z.object({
            group: z.enum(['Display', 'Audio', 'Lines and keys', 'Connectivity', 'Power', 'Headsets', 'Physical', 'In the box']),
            label: z.string(),
            value: z.string(),
          }),
        )
        .default([]),
      price: z.number().nonnegative().optional(),
      priceDisplay: priceDisplay.default('quote'),
      needsPowerSupplyWithoutPoe: z.boolean().default(true),
      powerSupplyId: z.string().optional(),
      expansionModuleId: z.string().optional(),
      accessoryIds: z.array(z.string()).default([]),
      images: z.array(z.object({ src: image(), alt: z.string(), credit: z.string().optional() })).default([]),
      spinFrames: z.array(image()).optional(),
      model3d: z.string().optional(),         // path under /public/models
      documents: z
        .array(
          z.object({
            title: z.string(),
            href: z.string(),
            kind: z.enum(['datasheet', 'quick-start', 'user-guide', 'other']),
            sizeKb: z.number().optional(),
          }),
        )
        .default([]),
      legacyUrl: z.string().optional(),
      status: z.enum(['active', 'discontinued', 'draft']).default('active'),
      verified: z.boolean().default(false),   // true only after Midwest VoIP confirms specs and availability
    }),
});

const accessories = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/accessories' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      kind: z.enum(['power-supply', 'poe-switch', 'expansion-module', 'headset', 'wall-mount', 'other']),
      reason: z.string().max(120),            // "Powers the phone if your switch doesn't"
      compatibleWith: z.array(z.string()).default([]),
      price: z.number().nonnegative().optional(),
      priceDisplay: priceDisplay.default('quote'),
      image: image().optional(),
      verified: z.boolean().default(false),
    }),
});

const services = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    navLabel: z.string(),
    summary: z.string().max(160),
    order: z.number(),
    interactive: z.enum(['call-flow', 'closet', 'porting', 'bandwidth', 'analog', 'apps', 'training', 'plans']).optional(),
    seoTitle: z.string().max(60),
    seoDescription: z.string().min(110).max(160),
    legacyUrl: z.string().optional(),
    verified: z.boolean().default(false),
  }),
});

const faqs = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/faqs' }),
  schema: z.object({
    question: z.string(),
    answer: z.string(),                       // Markdown allowed
    tags: z.array(z.enum(['home', 'phones', 'porting', 'network', 'support', 'hosted', 'on-premise', 'pricing'])),
    order: z.number().default(0),
    verified: z.boolean().default(false),
  }),
});

const glossary = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/glossary' }),
  schema: z.object({
    term: z.string(),
    short: z.string().max(180),
    aliases: z.array(z.string()).default([]),
  }),
});

const guides = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/guides' }),
  schema: z.object({
    title: z.string(),
    platform: z.string().optional(),
    models: z.array(z.string()).default([]),
    order: z.number().default(0),
    verified: z.boolean().default(false),
  }),
});

const team = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/team' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      role: z.string(),
      photo: image(),
      bio: z.string().max(300).optional(),
      order: z.number().default(0),
      consent: z.literal(true),               // a person appears only with their agreement
    }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/testimonials' }),
  schema: z.object({
    quote: z.string().max(300),
    name: z.string(),
    title: z.string(),
    company: z.string(),
    permissionDate: z.string(),               // ISO date the customer approved publication
    source: z.string(),                       // where the quote came from (email, review, call notes)
    approved: z.literal(true),                // entries without approval fail the build
  }),
});

export const collections = { products, accessories, services, faqs, glossary, guides, team, testimonials };
```

Product file conventions:
- File name is the slug: `src/content/products/<brand>-<model>.json`, lowercase with hyphens.
- Values the import could not confirm use `{{VERIFY: …}}` in string fields and are left out of optional number or boolean fields.
- If the legacy import yields no products, create six draft products named "Sample desk phone A" to "Sample desk phone F" with `status: "draft"` so layouts can be built. Drafts never render in production.

Shape example (not real data; never ship it):

```json
{
  "name": "Brand Model",
  "brand": "Brand",
  "model": "Model",
  "category": "desk",
  "tier": "better",
  "featured": true,
  "bestFor": "{{VERIFY: one line, e.g. managers who live on a headset}}",
  "summary": "{{VERIFY: two sentences written from confirmed specs}}",
  "roles": ["manager", "office"],
  "platforms": [],
  "attributes": { "display": "color", "bluetooth": true, "wifi": true, "usbHeadset": true, "gigabit": true, "poe": true },
  "specs": [
    { "group": "Display", "label": "Screen", "value": "{{VERIFY: size and type}}" },
    { "group": "Lines and keys", "label": "Line keys", "value": "{{VERIFY}}" }
  ],
  "priceDisplay": "quote",
  "images": [],
  "documents": [],
  "status": "draft",
  "verified": false
}
```

### 17.2 Site configuration (`src/config/site.ts`)

```ts
type Checked<T> = { value: T; verified: boolean };

export const site = {
  name: 'Midwest VoIP',
  legalName: { value: 'Midwest VoIP LLC', verified: false } as Checked<string>,
  url: 'https://www.midwestvoip.com',
  phone: { value: { display: '(260) 203-9875', e164: '+12602039875' }, verified: false },
  supportPhone: { value: { display: '{{VERIFY: support phone}}', e164: '' }, verified: false },
  email: { sales: '{{VERIFY: sales email}}', support: '{{VERIFY: support email}}' },
  address: {
    value: { street: '9809 Dawsons Creek Blvd', city: 'Fort Wayne', region: 'IN', postalCode: '46825', country: 'US' },
    verified: false,
  },
  geo: { lat: null as number | null, lng: null as number | null }, // {{VERIFY: coordinates}}
  timeZone: 'America/Indiana/Indianapolis',
  hours: [
    // {{VERIFY: hours}} days use ISO weekday numbers 1 (Mon) to 7 (Sun); times are 24 h local
    { days: [1, 2, 3, 4, 5], open: '08:00', close: '17:00', verified: false },
  ],
  holidays: [] as string[],                   // ISO dates closed, {{VERIFY}}
  specialHours: [] as { date: string; open: string; close: string }[],
  family: [
    { name: '4EOS', url: 'https://www.4eos.com', description: 'Managed IT services in Fort Wayne' },
    { name: 'SafeHouse DataCenter', url: '{{VERIFY: URL}}', description: '{{VERIFY: one line}}' },
  ],
  links: {
    remoteSupport: '{{VERIFY: remote support link}}',
    customerPortal: '', // leave empty to hide
    bookings: '',       // optional Microsoft Bookings page for walkthroughs
  },
  social: [] as { name: string; url: string }[],
  serviceArea: { value: ['Fort Wayne', 'Allen County', 'Northeast Indiana'], verified: false },
  founded: { value: 2014, verified: false },
};
```

The 08:00–17:00 hours above are a layout placeholder only and are flagged by `verified: false`.

### 17.3 Navigation configuration (`src/config/nav.ts`)
- One tree defines every key, mega-menu group, footer column and breadcrumb label.
- Category entries are generated from the products collection, so empty categories never appear.
- Each item: `label`, `href`, optional `description` (one line), optional `children`, optional `match` (path prefixes that light the item's LED).

---

## 18. Forms, actions and email

### 18.1 Principles
- Forms work without JavaScript: Astro Actions with `accept: 'form'` and a normal POST; JavaScript only enhances (inline validation, no page reload).
- Validate on the client for speed and on the server for truth, with the same Zod schema.
- Errors appear next to each field and in a summary at the top of the form ("Please fix 2 things before sending:") with links to the fields. Focus moves to the summary.
- No user data is stored on the server. Submissions are delivered by email (or webhook) and then discarded.

### 18.2 Fields
Quote request (`/quote`):

| Label | Name | Type | Required | Autocomplete | Notes |
|---|---|---|---|---|---|
| Your name | `name` | text | yes | `name` | |
| Company | `company` | text | yes | `organization` | |
| Work email | `email` | email | yes | `email` | |
| Phone | `phone` | tel | yes | `tel` | Hint: "We'll only call about this quote." |
| How many desks or users? | `desks` | number | yes | `off` | Prefilled from the quote list total |
| How many locations? | `locations` | number | no | `off` | Default 1 |
| When do you want to switch? | `timeline` | select | yes | `off` | As soon as possible, Within 30 days, Within 90 days, Just researching |
| Current phone provider | `currentProvider` | text | no | `off` | |
| Anything else we should know? | `notes` | textarea | no | `off` | 2,000 characters maximum, with a live counter |
| You can contact me about this quote | `consent` | checkbox | yes | | |

Hidden fields: `items` (JSON of the quote lines), `services`, `portingNumbers`, `finderAnswers`, the honeypot `website`, `startedAt` (timestamp when the form first rendered) and `source` (page path and UTM parameters).

Contact (`/contact`):

| Label | Name | Type | Required |
|---|---|---|---|
| Your name | `name` | text | yes |
| Email | `email` | email | yes |
| Phone | `phone` | tel | no |
| Company | `company` | text | no |
| What can we help with? | `topic` | select | yes: New phone system, Phones only, Support for an existing system, Billing, Something else |
| Message | `message` | textarea | yes |
| You can contact me about this | `consent` | checkbox | yes |

When `topic` is "Support for an existing system", show: "For urgent problems, call (260) 203-9875."

Field error messages:
- name: "Enter your name."
- company: "Enter your company name."
- email: "Enter an email address like name@company.com."
- phone: "Enter a 10-digit phone number, like (260) 555-0100."
- desks: "Enter how many desks or users, from 1 to 5,000."
- timeline: "Choose when you want to switch."
- message: "Tell us a little about what you need."
- consent: "Check this box so we can contact you."

### 18.3 Actions (`src/actions/index.ts`)

```ts
import { defineAction, ActionError } from 'astro:actions';
import { z } from 'astro:schema';

const quoteInput = z.object({
  name: z.string().trim().min(2).max(100),
  company: z.string().trim().min(1).max(150),
  email: z.string().trim().email(),
  phone: z.string().trim().min(10).max(25),
  desks: z.coerce.number().int().min(1).max(5000),
  locations: z.coerce.number().int().min(1).max(200).default(1),
  timeline: z.enum(['asap', '30-days', '90-days', 'researching']),
  currentProvider: z.string().max(150).optional(),
  notes: z.string().max(2000).optional(),
  items: z.string().max(20000),               // re-parsed and checked against the catalog
  services: z.array(z.string()).default([]),
  portingNumbers: z.coerce.number().int().min(0).max(1000).optional(),
  finderAnswers: z.string().max(2000).optional(),
  consent: z.literal('on'),
  website: z.string().max(0).optional(),      // honeypot: must stay empty
  startedAt: z.coerce.number(),
  source: z.string().max(500).optional(),
});

export const server = {
  requestQuote: defineAction({
    accept: 'form',
    input: quoteInput,
    handler: async (input, context) => {
      // 1. Honeypot filled or submitted under 3 seconds after render: return a fake success; send nothing.
      // 2. Rate limit: 10 submissions per hour per hashed IP (trust X-Forwarded-For only from the known proxy).
      //    Over the limit: throw new ActionError({ code: 'TOO_MANY_REQUESTS', message: '…' }).
      // 3. Optional Turnstile verification when TURNSTILE_SECRET_KEY is set.
      // 4. Parse `items`; drop unknown ids; clamp quantities to 1–500; require at least one line or one service.
      // 5. Build plain-text and HTML emails (Appendix E); escape all user input; strip line breaks from subjects.
      // 6. Send through the configured provider with a 10-second timeout and one retry.
      // 7. On failure: throw ActionError with "We couldn't send your request. Please call (260) 203-9875 or try again."
      //    Log an error id only; never log personal data.
      // 8. On success: return { ref } (a short random reference shown on the thanks page).
    },
  }),
  contact: defineAction({ accept: 'form', input: /* contact schema */ quoteInput.pick({ name: true, email: true }), handler: async () => ({ ref: '' }) }),
};
```

The `contact` action above is a stub; build its full schema from section 18.2 with the same protections.

### 18.4 Spam protection
- Honeypot field `website`, hidden from people and assistive technology (`aria-hidden`, `tabindex="-1"`, off-screen positioning, `autocomplete="off"`).
- Time trap: reject submissions under 3 seconds after render.
- Rate limit per hashed IP with an in-memory store (sufficient for one Node instance; switch to a shared store if scaled out).
- Optional Cloudflare Turnstile (decision D3) when spam appears; never a puzzle CAPTCHA.

### 18.5 Delivery providers (`src/lib/mail/`)
Selected by `MAIL_PROVIDER`:
- `graph` (production default): Microsoft Graph `sendMail` with client credentials. Token from `https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token` with scope `https://graph.microsoft.com/.default`; send with `POST https://graph.microsoft.com/v1.0/users/{sender}/sendMail` and `saveToSentItems: false`. The Entra app gets `Mail.Send` (application) and must be restricted to the single sender mailbox with Exchange Online application access controls.
- `webhook`: POST the JSON payload to `QUOTE_WEBHOOK_URL` (for example a Power Automate flow that posts to Teams and email) with an `X-Signature: sha256=<hmac>` header using `QUOTE_WEBHOOK_SECRET`.
- `smtp`: Nodemailer, only if neither of the above is possible (SMTP authentication may be disabled in the Microsoft 365 tenant).
- `log` (development default): print to the console and write JSON files to `.data/outbox/` (gitignored).

Environment variables (`.env.example` lists names only, never values):

```text
SITE_URL=https://www.midwestvoip.com
ALLOW_PLACEHOLDERS=false
MAIL_PROVIDER=log            # graph | webhook | smtp | log
GRAPH_TENANT_ID=
GRAPH_CLIENT_ID=
GRAPH_CLIENT_SECRET=
GRAPH_SENDER=                # {{VERIFY: sender mailbox}}
SALES_INBOX=                 # {{VERIFY}}
SUPPORT_INBOX=               # {{VERIFY}}
SEND_CUSTOMER_CONFIRMATION=false
QUOTE_WEBHOOK_URL=
QUOTE_WEBHOOK_SECRET=
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
ANALYTICS_PROVIDER=none      # none | plausible | ga4
PLAUSIBLE_DOMAIN=
GA4_ID=
RATE_LIMIT_PER_HOUR=10
AUDIO_DEMO=false
```

---

## 19. SEO, structured data and AI readability

### 19.1 Titles and descriptions
- Patterns: Home "Business phone systems in Fort Wayne, Indiana | Midwest VoIP"; catalog "IP phones for business | Midwest VoIP, Fort Wayne"; product "{Brand} {Model} IP phone | Midwest VoIP"; service "{Service} | Midwest VoIP, Fort Wayne"; article "{Title} | Midwest VoIP".
- Titles 60 characters or fewer where possible; descriptions 110–160 characters, unique per page, written as a plain answer to the page's main question.
- A unit test fails on duplicate titles or descriptions and warns on length.

### 19.2 Canonicals and indexing
- Every page sets a canonical URL (lowercase, no query string, trailing-slash policy from section 6.3).
- `noindex` on `/quote/thanks`, `/dev/*` and filtered catalog URLs (canonical points to the unfiltered page).
- Staging sends `X-Robots-Tag: noindex` and its `robots.txt` disallows everything.

### 19.3 Structured data (`src/lib/schema.ts`)
- Home and contact: `LocalBusiness` with name, url, logo, image, telephone, address (`PostalAddress`), geo (when verified), `openingHoursSpecification`, `areaServed` and `sameAs` (when profiles exist). `WebSite` on the home page.
- Products: `Product` with name, brand, model, image and description; `offers` only with a real exact price.
- Services: `Service` with `serviceType`, `provider` (the LocalBusiness) and `areaServed`.
- FAQ blocks: `FAQPage` with verified answers only.
- Every page below the top level: `BreadcrumbList`.
- Only include facts that appear on the page and are verified. Validate with the Schema.org validator and Google's Rich Results Test in Phase 8.

### 19.4 Social images
- `scripts/og-images.mjs` renders 1200 × 630 images at build time with `satori` and `@resvg/resvg-js`: ink background, the page title in the display face, a small line-key motif and the Midwest VoIP logo. Product pages use the product photo on the plinth.
- Every page sets `og:title`, `og:description`, `og:image`, `og:url` and `twitter:card="summary_large_image"`.

### 19.5 Sitemap and robots
- `@astrojs/sitemap` with a filter excluding `/quote/thanks`, `/dev/*` and `/healthz`.
- Production `robots.txt` allows everything except `/dev/` and `/api/`, and points to the sitemap.

### 19.6 AI readability
- Publish `/llms.txt` (Appendix F) with a plain summary of the company, key pages and contact facts.
- Put key facts in real text (not images): what Midwest VoIP does, where, for whom and how to reach it.
- Each page answers its main question in its first paragraph.
- Specs live in real HTML tables. Headings describe content.

### 19.7 Local SEO
- Name, address and phone are identical on the site, Google Business Profile, Bing Places and directories {{VERIFY}}.
- Service pages mention Fort Wayne and Northeast Indiana where it reads naturally. No doorway pages per town.

---

## 20. Analytics
- Provider chosen by `ANALYTICS_PROVIDER` (decision D4); `none` by default.
- `track(event, props)` in `src/lib/analytics.ts` does nothing when analytics is off or when the browser sends Global Privacy Control (`navigator.globalPrivacyControl`).
- Plausible needs no cookie banner. GA4 requires Consent Mode and a minimal consent prompt.
- Never send personal data in events.

| Event | When | Properties |
|---|---|---|
| `finder_started` | First finder answer | `role` |
| `finder_completed` | Results shown | `role`, `top_pick` |
| `quote_item_added` | Any "Add to quote" | `product_id`, `source` (tile, product, finder, compare, add-on) |
| `quote_submitted` | Quote action succeeds | `lines`, `services`, `desks` |
| `click_to_call` | Any `tel:` link | `location` (utility, hero, panel, footer, action-bar, support) |
| `compare_opened` | Compare page viewed | `count` |
| `filter_applied` | Filter change (debounced 1 s) | `filter`, `value` |
| `phone_3d_interacted` | First drag or hotspot | none |
| `guide_opened` | Support guide opened | `model` |
| `remote_support_clicked` | Remote help link | `location` |

---

## 21. Security and privacy
- Headers (set by the proxy and mirrored in `src/middleware.ts` for other environments): `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`, `Cross-Origin-Opener-Policy: same-origin`.
- Content Security Policy: start as `Content-Security-Policy-Report-Only`, then enforce. `default-src 'self'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'`; allow the analytics and Turnstile origins only when enabled. Avoid inline scripts, or use hashes if Astro generates them.
- Secrets only in environment variables. Commit `.env.example`, never `.env`.
- Escape all user input in emails; remove line breaks from anything used in a subject or header.
- Rate limiting, honeypot and time trap (section 18.4).
- `npm audit --omit=dev` in CI fails on high or critical issues. Dependabot or Renovate opens weekly update pull requests.
- Logs hold request id, route, status and timing only.
- No third-party embeds by default. Maps are static images or links.

---

## 22. Testing and QA

### 22.1 Scripts (`package.json`)

```json
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro build && node scripts/og-images.mjs",
    "preview": "node ./dist/server/entry.mjs",
    "check": "astro check && eslint . && prettier --check .",
    "test": "vitest run",
    "test:e2e": "playwright test",
    "lhci": "lhci autorun",
    "lint:copy": "node scripts/copy-lint.mjs",
    "lint:slop": "node scripts/slop-scan.mjs",
    "lint:contrast": "node scripts/check-contrast.mjs",
    "verify:list": "node scripts/verify-placeholders.mjs --list",
    "verify:strict": "node scripts/verify-placeholders.mjs --strict",
    "crawl:legacy": "node scripts/crawl-legacy.mjs",
    "redirects": "node scripts/build-redirects.mjs",
    "qa": "npm run check && npm run test && npm run lint:copy && npm run lint:slop && npm run lint:contrast && npm run build && npm run test:e2e && npm run lhci"
  }
}
```

### 22.2 Unit tests (Vitest)
- `finder.ts`: every role, the line-key thresholds, must-have fallback, platform fallback, overkill penalty, tie-breaks.
- `hours.ts`: open, closed, closing soon, weekends, holidays, special hours, opening and closing minutes, both daylight-saving changes.
- `bandwidth.ts`: the 20-call example (2.4 Mbps each way), boundaries of each verdict, invalid input.
- `accessories.ts`: PoE yes, no and not sure; the switch threshold; expansion modules; headsets.
- `stores.ts`: add, merge, remove, clamp, and migration from an older key version.
- `seo.ts`: duplicate titles and descriptions, lengths.
- `PriceDisplay` formatting for each mode.
- `copy-lint` and `slop-scan` against fixture files that should pass and fail.

### 22.3 End-to-end tests (Playwright: Chromium, WebKit, Firefox)
1. Home loads with no console errors; the hero `tel:` link is `tel:+12602039875`.
2. Phone finder: front desk, a team of 7 to 16, at a desk, Bluetooth → a result with enough line keys (or an expansion module) and reasons; "Add to quote" updates the badge to 1.
3. Catalog: choose Touchscreen → only touchscreen phones; the URL updates; reload keeps the filter; "Clear all" resets and moves focus.
4. Compare: add three phones; the fourth toggle is disabled with the hint; the compare page shows three columns; "Show only differences" hides identical rows.
5. Quote: change a quantity, add services, submit valid data (`MAIL_PROVIDER=log`) → thanks page with a reference; an invalid email shows an inline error and the summary; a filled honeypot sends nothing.
6. Mobile (375 px): the action bar is visible and never covers a focused input.
7. Reduced motion (emulated): the scene renders static panels; no transform transitions run.
8. An unknown path returns 404 with the not-in-service page.
9. Every legacy URL in `docs/redirects.csv` returns the expected status and destination.
10. Keyboard: Tab to "Phones", Enter opens the mega menu, Esc closes it and focus returns to the key.
11. Open now: with the Playwright clock set to a Tuesday at 10:00 ET the bar reads "Open now"; on a Sunday it reads "Closed".

### 22.4 Accessibility
- axe on every sitemap URL, plus states: mega menu open, mobile menu open, finder on each step, compare tray open, quote form with errors.
- Zero violations allowed; any `incomplete` results are reviewed by hand and noted in the phase report.

### 22.5 Visual review
- Playwright screenshots of every template at 375, 768, 1024 and 1440 px, stored as snapshots and reviewed at every gate.

### 22.6 Lighthouse CI (`lighthouserc.json`)

```json
{
  "ci": {
    "collect": {
      "startServerCommand": "npm run preview",
      "url": [
        "http://localhost:4321/",
        "http://localhost:4321/products/ip-phones",
        "http://localhost:4321/phone-finder",
        "http://localhost:4321/quote",
        "http://localhost:4321/phone-systems/network-readiness",
        "http://localhost:4321/support"
      ],
      "numberOfRuns": 3
    },
    "assert": {
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.9 }],
        "categories:accessibility": ["error", { "minScore": 1 }],
        "categories:best-practices": ["error", { "minScore": 0.95 }],
        "categories:seo": ["error", { "minScore": 1 }],
        "largest-contentful-paint": ["error", { "maxNumericValue": 2500 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }],
        "total-blocking-time": ["error", { "maxNumericValue": 200 }]
      }
    }
  }
}
```

Add one product detail URL once real products exist.

### 22.7 Manual checks at every gate
- Keyboard-only pass of every flow touched in the phase.
- VoiceOver with Safari and NVDA with Firefox or Chrome: headings list, landmarks, forms, finder, compare tray.
- 200% and 400% zoom; 320 px width.
- Windows high contrast (forced colors).
- Reduced motion on and off.
- Throttled network (slow 4G) sanity check.
- A real iPhone and a real Android phone when available.

---

## 23. CI, deployment and hosting

### 23.1 Environments
- Local: `ALLOW_PLACEHOLDERS=true`, `MAIL_PROVIDER=log`.
- Staging: placeholders allowed, `X-Robots-Tag: noindex`, basic authentication, mail to a test inbox.
- Production: `npm run verify:strict` must pass; real mail provider; analytics per decision D4.

### 23.2 GitHub Actions (`.github/workflows/ci.yml`)

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]
jobs:
  qa:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4          # or the current major version
      - uses: actions/setup-node@v4
        with:
          node-version: lts/*
          cache: npm
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run check
      - run: npm run test
      - run: npm run lint:copy && npm run lint:slop && npm run lint:contrast
      - run: npm run build
        env:
          ALLOW_PLACEHOLDERS: ${{ github.ref != 'refs/heads/main' }}
      - run: npm run verify:strict
        if: github.ref == 'refs/heads/main'
      - run: npm audit --omit=dev --audit-level=high
      - run: npm run test:e2e
      - run: npm run lhci
```

### 23.3 Docker (`Dockerfile`)

```dockerfile
FROM node:lts-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:lts-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
USER node
EXPOSE 4321
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:4321/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "./dist/server/entry.mjs"]
```

### 23.4 Reverse proxy (`Caddyfile.example`)

```text
www.midwestvoip.com {
  encode zstd gzip
  import redirects.caddy
  header {
    Strict-Transport-Security "max-age=31536000; includeSubDomains"
    X-Content-Type-Options "nosniff"
    Referrer-Policy "strict-origin-when-cross-origin"
    Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=()"
    Cross-Origin-Opener-Policy "same-origin"
  }
  @assets path /_astro/* /fonts/*
  header @assets Cache-Control "public, max-age=31536000, immutable"
  reverse_proxy 127.0.0.1:4321
}

midwestvoip.com {
  redir https://www.midwestvoip.com{uri} permanent
}
```

### 23.5 Other hosts
If decision D1 picks a managed host (Netlify, Vercel or Cloudflare), swap the adapter, move headers and redirects into that platform's configuration and keep everything else unchanged. Record the change in `docs/DECISIONS.md`.

### 23.6 Monitoring
- Uptime checks on `/` and `/healthz` every minute.
- A weekly synthetic quote submission to a test inbox, flagged so it never reaches sales.
- Container logs retained 30 days. Optional error tracking only if decided.

---

## 24. Build phases and gates

Phase report template (post at the end of every phase, then stop):

```text
## Phase N report
Built: what now exists, in plain words.
Pages to look at: URL and what to check on each.
Checks run: each command and its summary line (pass or fail counts).
Screenshots: paths to the 375 / 768 / 1024 / 1440 captures.
New VERIFY items: the count, plus the five that matter most.
Decisions and deviations: what changed from the brief and why (also in docs/DECISIONS.md).
Risks or blockers: anything that could slip.
Questions for Midwest VoIP: numbered, each answerable in one line.
Next phase plan: 3 to 6 bullets.
```

### Phase 0: Foundations and legacy inventory
Tasks:
1. Scaffold Astro (minimal template, TypeScript strict). Add `@astrojs/preact`, `@astrojs/node` (standalone) and `@astrojs/sitemap`. Set `site`, `output`, `trailingSlash` and hover prefetch.
2. Add ESLint, Prettier, Vitest, Playwright, `.editorconfig`, `.nvmrc` (current Node LTS), `.env.example` and `.gitignore` (including `legacy/`, `.env`, `.data/`).
3. Create the `.cursor/rules/` files from Appendix A.
4. Write and run `scripts/crawl-legacy.mjs`: read `https://www.midwestvoip.com/sitemap.xml` if present; otherwise crawl same-host links from the home page (depth up to 4, at most 300 pages, one request per second, honoring `robots.txt`). Save HTML and assets to `legacy/`. Extract each page's title, H1, meta description, headings, body text, images (source and alt), PDFs, product data and contact details.
5. Write `docs/content-inventory.md` (legacy URL, title, type, keep, merge or drop, new URL, notes) and `docs/redirects.csv`.
6. Create draft product JSON files from the import (or the six sample drafts).
7. List every fact found that differs from section 2.
8. Start `docs/DECISIONS.md` with the dependency table and decisions D1–D13 (section 27).

Gate: `npm run check` passes; crawl summary (pages, images, PDFs and products found); inventory and redirects files exist; facts diff listed.

### Phase 1: Design system
Tasks:
1. Write `PRODUCT.md` (audience, purpose, jobs, constraints, voice, anti-references) and `DESIGN.md` (concept, tokens, components, motion, do and don't, contrast table with hex equivalents).
2. Build `tokens.css`, `reset.css`, `base.css`, `layout.css` and `print.css` with cascade layers (`reset, tokens, base, layout, components, utilities`).
3. Self-host, subset and preload the fonts; tune fallback metrics.
4. Build the base components: Button, LinkButton, Chip, StatusLed, Readout, Verify, PhotoNeeded, SectionHeading, Field, FieldError, ErrorSummary, Disclosure, PriceDisplay and a static GlossaryTerm.
5. Build `/dev/kitchen-sink` showing every token and every component state (default, hover, focus, active, disabled, error, on paper and on ink).
6. Write `check-contrast.mjs`, `slop-scan.mjs`, `copy-lint.mjs` and `verify-placeholders.mjs`.

Gate: kitchen-sink screenshots at 375 and 1440 px; contrast report with every pair passing; all lint scripts pass.

### Phase 2: Layout shell
Tasks: utility bar with `OpenNow` and `hours.ts` (with tests), header with the line-key nav, mega menus, mobile menu, mobile action bar, closing call panel, footer, breadcrumbs, skip link, `<Seo>`, `BaseLayout` and `PageLayout`, and the not-in-service 404 page.

Gate: keyboard walkthrough of the header, menus and mobile menu; axe clean on the shell; `hours.ts` tests pass; screenshots at all four widths.

### Phase 3: Content model
Tasks: `content.config.ts`, `site.ts` and `nav.ts`; populate products, accessories, services, FAQs (Appendix C), glossary (Appendix D), guides and team from the import and this brief; generate `docs/VERIFY.md`.

Gate: `astro check` passes with all collections; the verify register grouped by owner.

### Phase 4: Catalog and product pages
Tasks: `/products/ip-phones` and any confirmed categories, product detail pages, ProductTile, ProductGallery, SpecSheet, TierTrio, AddOnRail, WorksWithBand, the `CatalogFilters` island, view transitions and `Product` JSON-LD.

Gate: e2e test 3 passes; screenshots; no layout shift from images; filters work without JavaScript as grouped lists.

### Phase 5: Tools
Tasks: phone finder (library, island, page, tests), compare (store, tray, table, page), quote (store, badge, list, form, actions, mail providers with `log`, thanks page, email templates from Appendix E), accessory rules.

Gate: e2e tests 2, 4 and 5 pass; unit tests for finder, accessories and stores pass; keyboard and screen reader pass of all three tools.

### Phase 6: Home page and signature moments
Tasks: hero with the 2.5D phone, the line-key scene with GSAP, the `Phone3D` progressive upgrade (decision D7), role rail, tier trio, work order, process, local proof, home FAQ and closing panel.

Gate: home page within the performance budgets; reduced motion verified; 3D does not load with low-end emulation, Save-Data or reduced motion; e2e tests 1 and 7 pass.

### Phase 7: Phone systems and company pages
Tasks: the phone systems hub, every confirmed service page with its interactive element (call-flow explorer, network closet, porting timeline, bandwidth calculator), how it works, about, support with `GuideSearch`, learn and glossary, contact with its action, and legal and accessibility pages with VERIFY text.

Gate: every route renders; axe clean; bandwidth tests pass; contact form e2e passes.

### Phase 8: SEO and discoverability
Tasks: titles and descriptions, canonicals, `noindex` rules, JSON-LD builders, social images, sitemap, `robots.txt`, `llms.txt`, redirects (Astro config and Caddy include) and legacy URL tests.

Gate: e2e test 9 passes; JSON-LD validated; no duplicate titles or descriptions.

### Phase 9: Quality pass
Tasks: run `npm run qa`; fix everything; cross-browser runs; the manual checks in section 22.7; print stylesheets for the quote and product pages.

Gate: a QA report with every check's result and the list of fixes.

### Phase 10: Design review and polish
Tasks: run the review loop in section 25, fix every high and medium finding, re-run `npm run qa`.

Gate: before and after screenshots of each change and the review log in `docs/DECISIONS.md`.

### Phase 11: Deployment and handoff
Tasks: Dockerfile, `Caddyfile.example`, CI workflow, staging deployment instructions, README, CONTENT-GUIDE, LAUNCH-CHECKLIST and the final VERIFY register.

Gate: a clean staging deployment (or exact instructions if access is not available), all documents complete, and the list of items still blocking launch.

---

## 25. Design review loop (optional skills)
These open-source agent skills can sharpen the result. Install only what you will use, run one at a time on narrow targets (one section or one component beats a whole page), and re-check section 9 after each. This brief always wins over a skill's defaults. Check each repository's README for the current install command before running it.

| Skill | Install | Use it for | When |
|---|---|---|---|
| Impeccable (github.com/pbakaus/impeccable) | `npx impeccable install`, then `/impeccable init` (it reads `PRODUCT.md` and `DESIGN.md`) | `critique` and `audit` per template; `polish`, `harden` (forms and edge cases), `adapt` (mobile) and `optimize`; `live` to try variants of the hero and product tiles in the browser | After Phase 6 for the home page; Phase 10 for everything |
| Hallmark (github.com/nutlope/hallmark) | `npx skills add nutlope/hallmark` | `audit` on each template for a ranked list of AI-looking patterns, with no edits. Do not run `redesign`; this brief defines the design | Phase 10 |
| Taste Skill (github.com/Leonxlnx/taste-skill) | `npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend"` | A second opinion on section rhythm and composition. Ignore any rule that conflicts with this brief | Optional, Phase 10 |
| Frontend design (github.com/anthropics/skills) | Reference only: read its SKILL.md | Guidance for avoiding generic defaults; already reflected in section 9 | Reference |
| GSAP skills (github.com/greensock/gsap-skills) | `npx skills add https://github.com/greensock/gsap-skills` | Correct ScrollTrigger setup, cleanup and performance for the line-key scene | Phase 6 |
| Emil Kowalski skills (github.com/emilkowalski/skills) | `npx skills@latest add emilkowalski/skills` | `review-animations` on every motion moment; `find-animation-opportunities` and `remove-animations` to check the inventory; `animation-performance`; `break-ui` on product tiles and the quote list with worst-case data; `mobile-native` for the action bar and sheets | Phases 6 and 10 |
| Jakub Krehel skills (github.com/jakubkrehel/skills) | `npx skills add jakubkrehel/skills` | `better-interface` for one ranked review across accessibility, layout, writing, type, color and motion; `interface-review` on each phase's changes | Phase 10 |
| img2threejs (github.com/img2threejs/img2threejs) | `npx --yes img2threejs@latest install` (not officially listed for Cursor; you may need to run it in another coding agent) | Build the procedural 3D phone from a product photo (section 16.7, option 2) | Phase 6, if decision D7 picks it |
| UI/UX Pro Max (github.com/nextlevelbuilder/ui-ux-pro-max-skill) | See its README | Its pre-delivery checklist and UX guidelines as an extra QA pass. Do not adopt its generated palette or fonts | Phase 9 |
| Awesome DESIGN.md (github.com/VoltAgent/awesome-design-md) | Reference only | Studying how strong brands document their systems. Never copy another brand's design | Reference |

Record every finding and fix in the "Design review log" section of `docs/DECISIONS.md`: date, skill, target, finding, severity, fix, screenshot paths.

---

## 26. Documentation to produce
- `README.md`: what the project is, requirements, setup, every script, environment variables, deployment, where things live.
- `docs/CONTENT-GUIDE.md` for non-developers, with step-by-step instructions to: add or edit a phone, mark a product verified, change hours, holidays and special hours, add an FAQ, add a testimonial with permission, swap a photo, update a datasheet, and publish a change.
- `docs/DECISIONS.md`: dependency table, decisions D1–D13 with outcomes, deviations from this brief, and the design review log.
- `docs/VERIFY.md`: generated register of open questions.
- `docs/content-inventory.md` and `docs/redirects.csv`.
- `PRODUCT.md` and `DESIGN.md`.
- `docs/LAUNCH-CHECKLIST.md`:
  - DNS TTL lowered 48 hours before launch.
  - Staging signed off by Midwest VoIP.
  - `docs/VERIFY.md` empty and `npm run verify:strict` passing.
  - Legal pages approved.
  - Redirects tested against production.
  - Quote and contact forms deliver to the right inboxes; customer confirmations (if enabled) arrive.
  - Every `tel:` link tested on a real phone.
  - Name, address and phone match Google Business Profile and Bing Places.
  - Google Search Console and Bing Webmaster Tools verified; sitemap submitted.
  - Analytics events firing (if enabled).
  - 404 returns a 404 status.
  - HTTPS and HSTS working on www and the apex domain.
  - Uptime monitoring on.
  - The old site kept available read-only for 30 days.
  - Search Console coverage reviewed 1 week and 4 weeks after launch.

---

## 27. Decisions Midwest VoIP must make

| ID | Decision | Options | Default until decided |
|---|---|---|---|
| D1 | Hosting | SafeHouse DataCenter (Docker and Caddy) or a managed host (Netlify, Vercel, Cloudflare) | Docker build ready for SafeHouse |
| D2 | Price visibility | Exact prices, "From" prices, or priced with the quote | Priced with the quote; recommend at least "From" prices, since buyers consistently ask for visible pricing |
| D3 | Form delivery | Microsoft Graph, webhook (Power Automate or Teams) or SMTP; customer confirmation email on or off; Turnstile on or off | `log` in development, Graph in production, confirmation off, Turnstile off |
| D4 | Analytics | None, Plausible or GA4 with consent | None |
| D5 | Catalog scope | Which brands, models and categories to show | From the legacy import |
| D6 | Phone system offers | Hosted, on-premise, Microsoft Teams support | On-premise confirmed; others VERIFY |
| D7 | Hero 3D | Licensed GLB, procedural model via img2threejs, hand-built stylized model, or 2.5D only | 2.5D only until approved |
| D8 | Photography | Commission a shoot (shot list in section 8.6) or use existing photos | `PhotoNeeded` placeholders |
| D9 | Testimonials and logos | Which customers approve a quote or logo | None shown |
| D10 | Brand | Existing colors and fonts from the brand guide; three-rivers motif yes or no | Line Status palette and fonts, no motif |
| D11 | Support links | Remote support tool, customer portal, after-hours process | VERIFY |
| D12 | Domain and email | www or apex as canonical; form sender and recipient addresses | www canonical |
| D13 | Legal | Privacy policy, terms, 911 language | VERIFY with counsel |

---

## 28. Final acceptance checklist
- [ ] Every page in section 13.1 that applies exists and renders at 320, 375, 768, 1024 and 1440 px with no horizontal scrolling.
- [ ] The line-key nav, mega menus, mobile menu and mobile action bar work by mouse, touch and keyboard.
- [ ] Phone finder, compare and quote flows pass their e2e tests and a screen reader pass.
- [ ] Quote and contact submissions arrive at the right inboxes in staging.
- [ ] `npm run qa` passes: types, lint, unit, copy-lint, slop-scan, contrast, build, e2e and Lighthouse.
- [ ] Zero axe violations on every URL and state.
- [ ] Lighthouse mobile: Performance 90+, Accessibility 100, Best Practices 95+, SEO 100 on every template.
- [ ] LCP 2.5 s or less, INP 200 ms or less, CLS 0.1 or less on the home, catalog and product pages.
- [ ] JavaScript on first load is 90 KB gzip or less on every page.
- [ ] Reduced motion removes all movement; the 3D phone never loads on low-end devices, with Save-Data, or with reduced motion.
- [ ] Every motion moment is in the section 10.4 inventory.
- [ ] No banned pattern from section 9 and no banned word from section 5.3.
- [ ] Every legacy URL returns 200 or a 301 to the right page; the 404 page returns 404.
- [ ] JSON-LD validates and contains only verified facts.
- [ ] `robots.txt`, the sitemap and `llms.txt` are correct for production.
- [ ] Security headers present; CSP enforced without console violations.
- [ ] `npm run verify:strict` passes: no placeholders, drafts or unverified facts in production.
- [ ] README, CONTENT-GUIDE, DECISIONS, LAUNCH-CHECKLIST, PRODUCT.md and DESIGN.md are complete.
- [ ] Midwest VoIP has signed off on staging.

---

## Appendix A: Cursor rules files
Create these in Phase 0, exactly as written.

### A.1 `.cursor/rules/00-project.mdc`

```text
---
description: Midwest VoIP site - project context and working agreement
alwaysApply: true
---
- Project: new website for Midwest VoIP (business phones, Fort Wayne, Indiana). The full brief is BUILD_PROMPT.md; read the relevant section before changing anything.
- Stack: Astro (static-first, Node adapter), TypeScript strict, Preact islands, nanostores, modern CSS with tokens, GSAP only for the home scene, Three.js only for the hero 3D upgrade.
- Work in the phases of BUILD_PROMPT.md section 24. Stop at each gate with the phase report.
- After any UI change, look at the rendered page at 375, 768, 1024 and 1440 px and fix problems before reporting.
- Log every new dependency and every deviation from the brief in docs/DECISIONS.md.
- Run npm run check and npm run test before saying something is done.
```

### A.2 `.cursor/rules/10-truth.mdc`

```text
---
description: Never invent facts; use VERIFY placeholders
alwaysApply: true
---
- Never invent prices, specs, hours, response times, guarantees, statistics, testimonials, client names or logos, certifications, team details, 911 capabilities or legal text.
- Unknown facts: {{VERIFY: what is needed}} in content, <Verify note="..."> in components, verified: false for third-party-sourced config values, <PhotoNeeded subject="..."> for missing photos.
- Testimonials need approved: true, a permission date and a source. Without them, omit the section.
- Production builds fail while any placeholder remains (npm run verify:strict).
```

### A.3 `.cursor/rules/20-design.mdc`

```text
---
description: Line Status design system rules
globs: src/**/*.{astro,css,tsx,ts}
alwaysApply: false
---
- Use semantic tokens from src/styles/tokens.css only. No raw colors, no off-scale spacing (multiples of 4 from the scale), no new radii or shadows.
- Fonts: Big Shoulders Display for display, Atkinson Hyperlegible Next for text. Never one family for both. Never Inter, Roboto, Arial, Open Sans, Poppins, Montserrat or Space Grotesk as display.
- Amber (--action) is a fill for the single primary action per viewport and for "ringing" states; never text on paper. Green = available/open/ready. Red = busy/error/closed. Always pair color with text or an icon.
- Paper surfaces for reading; ink surfaces for the hero scene, the closing call panel and the footer.
- Left-aligned, asymmetric layouts (7/5, 5/7, 8/4). Break symmetry at least once per page. Each page type keeps its own macrostructure (BUILD_PROMPT.md section 15).
- Readouts (LCD-style panels with tabular numerals, not monospace) for specs and live information.
- Sentence case everywhere. No eyebrow labels. No all caps.
```

### A.4 `.cursor/rules/30-anti-slop.mdc`

```text
---
description: Banned AI-template patterns
alwaysApply: true
---
Never produce: purple, blue or pink gradients or any gradient background, button or text; glassmorphism or backdrop blur; pure black or untinted gray; gray text on color; cream-and-terracotta or near-black-and-acid-green palettes; centered-everything layouts; the same hero, three cards, call to action and footer on every page; identical rounded cards with the same soft shadow; cards inside cards; icon tiles above headings; the generic nav (logo left, centered links, pill button right); two filled buttons side by side; a big-number stats hero; 01/02/03 markers on non-sequences; one accented word in a headline; tracked-out capital labels; an arrow on every link; emoji icons; fade-up on every section; hover effects on everything; bounce or elastic easing; scroll-jacking; autoplay video; rotating carousels; fake testimonials, logos or statistics; lorem ipsum; the banned words in BUILD_PROMPT.md section 5.3.
Run npm run lint:slop and npm run lint:copy before finishing any UI task.
```

### A.5 `.cursor/rules/40-a11y-perf.mdc`

```text
---
description: Accessibility and performance bars
alwaysApply: true
---
- WCAG 2.2 AA: contrast 4.5:1 for text and 3:1 for large text and UI; visible focus; full keyboard support; Esc closes overlays and returns focus; targets at least 24 px (44 px for primary touch); visible labels on every field; errors next to fields and announced; live regions for dynamic updates; reduced-motion support; never color alone.
- Sticky UI never covers the focused element (scroll-padding).
- Performance on mobile: LCP 2.5 s or less, INP 200 ms or less, CLS 0.1 or less; first-load JS 90 KB gzip or less per page; images through astro:assets with sizes; lazy below the fold; fonts self-hosted, subset, two preloads at most; no third-party scripts on first load.
- Islands hydrate with the laziest directive that works (client:visible by default).
```

### A.6 `.cursor/rules/50-motion.mdc`

```text
---
description: Motion rules
globs: src/**/*.{astro,css,tsx,ts}
alwaysApply: false
---
- Only the motion moments in BUILD_PROMPT.md section 10.4 exist. Adding one needs a DECISIONS.md entry.
- Enter with --ease-out, leave with --ease-in about 30% faster, move with --ease-in-out. Durations come from tokens.
- Animate transform and opacity only (plus color for state). Never transition: all. Never start from scale(0); use 0.96 plus opacity.
- Buttons scale to 0.97 on :active. Popovers grow from their trigger; dialogs and sheets do not scale.
- Frequent or keyboard-driven actions change instantly or within --dur-fast.
- prefers-reduced-motion removes movement but keeps opacity and color changes. No infinite loops except the 3D idle sway, which pauses off-screen, in hidden tabs and on request.
- GSAP: register plugins once, use gsap.matchMedia(), revert on cleanup, transforms only, no ScrollSmoother, no GSAP pinning (CSS sticky instead).
```

---

## Appendix B: Copy deck (microcopy not already given above)

Global:
- Skip link: "Skip to main content"
- Menu button: "Menu" / "Close menu"
- Mobile action bar: "Call", "Find a phone", "Quote"
- Quote key accessible name: "Quote list, 3 items" (live count)
- Breadcrumb root: "Home"

Product tiles and pages:
- "Add to quote"; after adding, the button reads "Added" for 2 seconds while the live region announces the full message.
- Compare toggle: "Compare" (off) and "Comparing" (on).
- Compare limit: "You can compare up to 3 phones."
- Gallery: "View larger image", "Close", "360° view", "View in 3D".
- Quantity stepper: "Decrease quantity", "Increase quantity", label "Quantity for {product name}".
- Documents: "Download datasheet (PDF, {size})", "Download quick start guide (PDF, {size})".

Catalog:
- Filters button: "Filters" or "Filters (2)".
- Apply in the sheet: "Show {n} phones".
- "Clear all".
- Result count: "Showing {n} of {total} phones".
- Sort label: "Sort by".

Phone finder:
- Progress: "Question {n} of 4".
- Buttons: "Back", "Next", "Skip these", "See my phone".
- Results: "Our pick for your {role}", "Also good", "You'll also need", "Compare with {runner-up}", "Ask us about this", "Start over", "Pick a phone for another role".

Quote:
- Services legend: "Services".
- "Installation and configuration": "We program, label, install and test every phone."
- "Number porting": "Move your existing numbers to your new system." Follow-up label: "How many numbers?"
- "Network readiness check": "We check switches, VLANs, QoS and your firewall before install day."
- "End-user training": "Hands-on training for your team on day one."
- "Monthly support agreement": "Ongoing help, changes and fixes for your phone system."
- Submit: "Send my quote request"; while sending: "Sending…".
- Error summary heading: "Please fix {n} things before sending:" (singular: "Please fix 1 thing before sending:").
- Failure: "We couldn't send your request. Please call (260) 203-9875 or try again."

Support:
- "Call support", "Start a remote session", "Email support".
- Guide search label: "Search by brand or model".
- No results: "No guides match “{query}”. Call us and we'll send the right one."

Open now:
- "Open now, until {time} ET"
- "Closing soon, until {time} ET"
- "Closed, opens {day} at {time} ET"
- "Closed today for {holiday name}" when a holiday has a name

---

## Appendix C: FAQ drafts
Answers marked VERIFY need Midwest VoIP's confirmation before `verified: true`.

| # | Question | Draft answer | Tags |
|---|---|---|---|
| 1 | Can I keep my current phone number? | In most cases, yes. We handle the transfer, called porting, from your current carrier and schedule the switch-over with you. {{VERIFY: exceptions and typical timeline}} | home, porting |
| 2 | Do I need new wiring? | Usually not. IP phones use the same network cables as computers. If your switches can't power phones, we add power adapters or a PoE switch. {{VERIFY}} | home, phones, network |
| 3 | What happens if our internet goes down? | {{VERIFY: failover options, for example forwarding calls to cell phones automatically}} | home, hosted |
| 4 | How long does installation take? | {{VERIFY: typical timeline by office size}} | home |
| 5 | Do you train our staff? | Yes. End-user training is part of what we do on install day. {{VERIFY: format and length}} | support |
| 6 | What does a monthly support agreement cover? | {{VERIFY}} | home, support, pricing |
| 7 | Can I use the phones I already have? | {{VERIFY: policy on customer-owned phones}} | phones |
| 8 | What's the difference between line keys and phone numbers? | A line key is a button on the phone. It can hold a phone line, a coworker's extension with a busy light, or a shortcut. Most people have one phone number and use several line keys. | phones |
| 9 | What is PoE, and do I need it? | PoE (Power over Ethernet) lets the network cable power the phone, so there's no adapter at the desk. If your switches don't support it, we add adapters or a PoE switch. | phones, network |
| 10 | Will our fax machine and alarm still work? | Usually, through an analog adapter that connects them to the new system. We test them during the install. {{VERIFY}} | porting, network |
| 11 | What about 911? | {{VERIFY: legal-reviewed answer covering direct 911 dialing, location information and limitations}} | phones, hosted, on-premise |
| 12 | How much does it cost? | {{VERIFY: pricing approach}} | home, pricing |

---

## Appendix D: Glossary

| Id | Term | Plain-English definition |
|---|---|---|
| `voip` | VoIP | Phone calls that travel over your internet connection instead of traditional copper phone lines. |
| `ip-phone` | IP phone | A desk phone that plugs into your network and connects to your phone system over it. |
| `sip` | SIP | The common standard IP phones and phone systems use to set up calls with each other. |
| `pbx` | PBX | The phone system that routes calls between extensions and the outside world. It can run in your building (on-premise) or in the cloud (hosted). |
| `poe` | PoE | Power over Ethernet: the network cable powers the phone, so there's no separate adapter at the desk. |
| `blf` | Busy lamp field (BLF) | Lights on a phone's keys that show whether a coworker is free, on a call or ringing. |
| `line-key` | Line key | A programmable button for a line, a coworker's extension or a shortcut. |
| `expansion-module` | Expansion module | A side panel of extra keys for receptionists who watch many extensions. |
| `dect` | DECT | A cordless phone standard with its own base station, built for clear range across a building. |
| `ring-group` | Ring group | Several phones that ring together, or in turn, for one number such as "Sales". |
| `call-queue` | Call queue | Holds callers in line, with music or messages, until someone is free. |
| `auto-attendant` | Auto attendant | The "Press 1 for sales" greeting that sends callers to the right place. |
| `porting` | Number porting | Moving your existing phone numbers from your old carrier to your new system. |
| `vlan` | VLAN | A separate lane on your network, so voice traffic doesn't compete with everything else. |
| `qos` | QoS | Quality of service: rules that give voice traffic priority, so calls stay clear when the network is busy. |
| `sip-firewall` | SIP firewall | Security rules that protect your phone system from fraud and unwanted traffic. |
| `hd-voice` | HD voice | A wider audio range that makes voices sound more natural than a standard phone call. |
| `ata` | Analog adapter (ATA) | A small box that connects older devices, like fax machines and alarm panels, to an IP phone system. |
| `e911` | E911 | Enhanced 911, which sends your location to emergency services with the call. |
| `softphone` | Softphone | A phone app on your computer or cell phone that works like your desk phone. |

---

## Appendix E: Email templates

### E.1 Sales notification (quote)
Subject: `New quote request: {company}, {phoneCount} phones, {timeline}`

```text
New quote request {ref}
Received {date and time ET}

CONTACT
{name}, {company}
{email}
{phone}
Desks or users: {desks}
Locations: {locations}
Timeline: {timeline}
Current provider: {currentProvider or "Not given"}

PHONES AND ACCESSORIES
{qty} x {name} ({id})
...

SERVICES
{each selected service; porting shows "({portingNumbers} numbers)"}

PHONE FINDER ANSWERS
Role: {role}
Lines: {lines}
Where: {where}
Must-haves: {list or "None"}
PoE: {poe}
Phone system: {system}

NOTES
{notes or "None"}

Source: {page path} {utm parameters}
```

The HTML version uses the same content in a single-column table layout with the Midwest VoIP logo, system fonts and no images other than the logo. (Capitalized section labels are allowed in email only.)

### E.2 Customer confirmation (only if `SEND_CUSTOMER_CONFIRMATION=true`)
Subject: `We got your quote request, {first name}`

```text
Hi {first name},

Thanks for sending your quote request to Midwest VoIP. Here's what happens next:

1. We review your list and your notes.
2. We call you to confirm the details. {{VERIFY: timing}}
3. You get an itemized quote by email. {{VERIFY: timing}}

What you sent:
{qty} x {name}
...
Services: {services}

Questions or changes? Call (260) 203-9875 or reply to this email.

Midwest VoIP
Fort Wayne, Indiana
```

### E.3 Contact notification
Subject: `Website message: {topic} from {name}`. Body: name, company, email, phone, topic, message, source page.

---

## Appendix F: `llms.txt` draft

```text
# Midwest VoIP

> Business phone company in Fort Wayne, Indiana. Sells IP desk, cordless and conference phones, and installs, configures and supports business phone systems, including number porting, network readiness (VLAN and QoS, PoE switching, SIP firewall), fax and alarm line conversion, mobile and desktop apps and end-user training. Run by the team behind 4EOS and SafeHouse DataCenter.

## Key pages
- [IP phones](https://www.midwestvoip.com/products/ip-phones): desk phone catalog with specs
- [Phone finder](https://www.midwestvoip.com/phone-finder): recommends a phone by role
- [Phone systems](https://www.midwestvoip.com/phone-systems): services overview
- [Number porting](https://www.midwestvoip.com/phone-systems/number-porting)
- [Network readiness](https://www.midwestvoip.com/phone-systems/network-readiness)
- [How it works](https://www.midwestvoip.com/how-it-works)
- [Support](https://www.midwestvoip.com/support)
- [Contact](https://www.midwestvoip.com/contact)

## Contact
- Phone: (260) 203-9875 {{VERIFY}}
- Address: 9809 Dawsons Creek Blvd, Fort Wayne, IN 46825 {{VERIFY}}
- Hours: {{VERIFY}}
```

---

End of brief. Start with Phase 0.
