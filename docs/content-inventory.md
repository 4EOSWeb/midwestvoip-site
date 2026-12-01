# Legacy content inventory

Source: crawl of https://www.midwestvoip.com on 2026-12-01 with `npm run crawl:legacy` (Joomla site, no `sitemap.xml`, 18 pages, 17 images, 17 PDFs, 0 failures). The raw mirror is in `legacy/` (gitignored). The legacy site uses no trailing slashes, so the new site uses `trailingSlash: 'never'`.

| Legacy URL | Title | Type | Decision | New URL | Notes |
|---|---|---|---|---|---|
| `/` | VoIP, Web Conferencing, Business Phones | Home | Keep (rewrite) | `/` | Phone (260) 203-9875 shown as "Call Us Today". Body copy is template filler ("secure software", "Internet of Things"); not reused. |
| `/about` | VoiP Communications, Mobile Communications | Company | Keep (rewrite) | `/about` | Claims "a combined 100 years" of networking experience. Kept only as a VERIFY item. |
| `/about/156-company-at-a-glance` | Company at a glance | Article | Merge | `/about` | 301 |
| `/about/155-go-mobile-with-leading-android-and-ios-voip-apps` | Go mobile with Android and iOS VoIP apps | Article | Merge | `/phone-systems/mobile-and-desktop-apps` | Describes 3CX apps. 301 |
| `/products/ip-phones` | Yealink, Video Phones, IP Phones | Catalog | Keep (rebuild) | `/products/ip-phones` | 14 Yealink models with datasheets and 250 px photos. |
| `/products/conference-phones` | Conference Phones | Catalog | Keep (rebuild) | `/products/conference-phones` | CP930W and CP960. No photos, specs or working datasheet links in the page HTML. |
| `/products/conference-phones/168-cp-960-ip-conference-phone` | CP 960 IP Conference Phone | Product | Merge | `/products/conference-phones/yealink-cp960` | 301 |
| `/products/conference-phones/169-cp930w-ip-conference-phone` | CP930W IP Conference Phone | Product | Merge | `/products/conference-phones/yealink-cp930w` | 301 |
| `/products/pbx-software` | Cloud PBX Phone System, WebRTC | Service | Merge | `/phone-systems/on-premise` | 3CX PBX software page. 301 |
| `/request-a-quote` | VoIP, Web Conference Phone Quotations | Form | Replace | `/quote` | Legacy form asked: phone count, headsets, separate voicemail system, receptionist units, number of users. 301 |
| `/contacts` | Contact Midwest VoIP | Form | Replace | `/contact` | Google map centered on 41.173371, -85.146892. No address text. 301 |
| `/privacy-policy` | Privacy policy | Legal | Replace | `/privacy` | Page body is empty. "Terms of Service" in the footer links here too. 301 |
| `/65-web-conferencing-and-phone-savings/144-slash-your-phone-bill-and-communication-costs` | Slash your phone bill | Article | Drop content | `/phone-systems` | Body is unrelated template text (cloud security, FortiMail). 301 |
| `/65-web-conferencing-and-phone-savings/145-never-miss-a-call-android-ios-apps` | Never miss a call | Article | Drop content | `/phone-systems/mobile-and-desktop-apps` | Same unrelated template text. 301 |
| `/65-web-conferencing-and-phone-savings/146-webrtc-web-conferencing` | WebRTC Web Conferencing | Article | Drop content | `/phone-systems` | Same unrelated template text. 301 |
| `/65-web-conferencing-and-phone-savings/147-status-chat-click2call-crm-integration` | Status, Chat, Click2Call, CRM Integration | Article | Drop content | `/phone-systems` | Same unrelated template text. 301 |
| `/149-your-communications-anywhere-you-have-internet` | Your Communications ANYWHERE You Have Internet | Article | Merge | `/products/ip-phones` | Yealink marketing copy (T46S, T4S series, 2019 ITSPA award). Not reused. 301 |
| `/150-mobile-communications-has-never-been-easier-with-voip` | Mobile Communications has never been easier | Article | Drop content | `/phone-systems/mobile-and-desktop-apps` | Unrelated template text. 301 |
| `/260-203-9875` | (302 to `/404`) | Stray | Drop | none | Mistyped menu link. Serves the new 404. |
| `/images/products/phones/*.pdf` (17 PDFs) | Datasheets and flyers | Documents | Keep | `/docs/*.pdf` | 301 per file (see `redirects.csv`). |
| `/products/*?format=feed` | RSS and Atom feeds | Feed | Drop | none | 404 |

## What was extracted

- Products: 14 Yealink desk phones and 2 Yealink conference phones. Specs for desk phones come from the datasheets (`scripts/import-products.mjs`).
- Images: 14 phone photos at 250 x 250 px, a 125 x 65 px logo and a 667 x 392 conference layout image. Three phone photos appear to show the wrong model (T53W, T54W, T46G) and were not imported.
- Contact facts on the legacy site: the phone number (260) 203-9875 and map coordinates. No street address, hours, email addresses, testimonials, client names or prices are published.
- Analytics: the legacy site loads Google Tag Manager (UA-151720642-1) and AddThis. Neither is carried over.
- Platform: the legacy PBX content is about 3CX (self-hosted or in your own cloud account). It is not in the brief's platform list; see `DECISIONS.md`.
