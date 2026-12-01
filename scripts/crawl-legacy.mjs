#!/usr/bin/env node
/**
 * Mirrors the legacy site into legacy/ (gitignored) and writes legacy/crawl-summary.json.
 * Depth up to 4, at most 300 pages, one request per second, honors robots.txt.
 * Usage: node scripts/crawl-legacy.mjs [--origin https://www.midwestvoip.com]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import * as cheerio from 'cheerio';

const originArg = process.argv.indexOf('--origin');
const ORIGIN = new URL(
  originArg > -1 ? process.argv[originArg + 1] : 'https://www.midwestvoip.com',
);
const OUT = 'legacy';
const MAX_PAGES = 300;
const MAX_DEPTH = 4;
const DELAY_MS = 1000;
const UA = 'MidwestVoIP-rebuild-crawler/1.0 (+site migration inventory)';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastRequest = 0;

async function politeFetch(url) {
  const wait = lastRequest + DELAY_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequest = Date.now();
  return fetch(url, {
    headers: { 'user-agent': UA },
    redirect: 'manual',
    signal: AbortSignal.timeout(20000),
  });
}

function parseRobots(text) {
  const rules = [];
  let applies = false;
  for (const raw of text.split('\n')) {
    const line = raw.split('#')[0].trim();
    if (!line) continue;
    const [k, ...rest] = line.split(':');
    const key = k.trim().toLowerCase();
    const val = rest.join(':').trim();
    if (key === 'user-agent') applies = val === '*';
    else if (applies && key === 'disallow' && val) rules.push(val);
  }
  return rules;
}

const toLocal = (pathname) => {
  const clean = pathname.replace(/\/+$/, '') || '/index';
  return join(OUT, 'pages', `${clean}.html`);
};

async function save(path, data) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
}

function normalize(href, base) {
  try {
    const u = new URL(href, base);
    if (u.hostname.replace(/^www\./, '') !== ORIGIN.hostname.replace(/^www\./, '')) return null;
    u.hash = '';
    if (u.searchParams.has('format') || u.searchParams.has('type')) return null;
    return u;
  } catch {
    return null;
  }
}

function extractPage($, url) {
  const text = (el) => $(el).text().replace(/\s+/g, ' ').trim();
  const main = $('#content, main, .item-page, .category-list, body').first();
  return {
    url,
    title: $('title').text().trim(),
    description: $('meta[name="description"]').attr('content') ?? '',
    h1: $('h1').toArray().map(text),
    headings: $('h2,h3,h4').toArray().map(text),
    text: main.text().replace(/\s+/g, ' ').trim().slice(0, 6000),
    images: $('img')
      .toArray()
      .map((i) => ({ src: $(i).attr('src'), alt: $(i).attr('alt') ?? '' })),
    pdfs: $('a[href$=".pdf"]')
      .toArray()
      .map((a) => ({ href: $(a).attr('href'), text: text(a) })),
    tel: $('a[href^="tel:"]')
      .toArray()
      .map((a) => $(a).attr('href')),
    mailto: $('a[href^="mailto:"]')
      .toArray()
      .map((a) => $(a).attr('href')),
  };
}

async function main() {
  const summary = { origin: ORIGIN.origin, pages: [], assets: [], failures: [], redirects: [] };
  let disallow = [];
  try {
    const robots = await politeFetch(new URL('/robots.txt', ORIGIN));
    if (robots.ok) disallow = parseRobots(await robots.text());
  } catch {
    /* no robots.txt */
  }
  const allowed = (u) => !disallow.some((d) => u.pathname.startsWith(d));

  const queue = [{ url: new URL('/', ORIGIN), depth: 0 }];
  const seen = new Set(['/']);
  const assetSeen = new Set();

  // sitemap.xml seeds, when present
  try {
    const res = await politeFetch(new URL('/sitemap.xml', ORIGIN));
    if (res.ok && (res.headers.get('content-type') ?? '').includes('xml')) {
      const xml = await res.text();
      for (const m of xml.matchAll(/<loc>(.*?)<\/loc>/g)) {
        const u = normalize(m[1], ORIGIN);
        if (u && !seen.has(u.pathname + u.search)) {
          seen.add(u.pathname + u.search);
          queue.push({ url: u, depth: 1 });
        }
      }
    }
  } catch {
    /* no sitemap */
  }

  while (queue.length && summary.pages.length < MAX_PAGES) {
    const { url, depth } = queue.shift();
    if (!allowed(url)) continue;
    let res;
    try {
      res = await politeFetch(url);
    } catch (err) {
      summary.failures.push({ url: url.href, error: String(err) });
      continue;
    }
    if (res.status >= 300 && res.status < 400) {
      summary.redirects.push({
        from: url.pathname,
        status: res.status,
        to: res.headers.get('location'),
      });
      continue;
    }
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('html')) {
      summary.failures.push({ url: url.href, status: res.status });
      continue;
    }
    const html = await res.text();
    await save(toLocal(url.pathname), html);
    const $ = cheerio.load(html);
    const page = extractPage($, url.pathname + url.search);
    page.depth = depth;
    summary.pages.push(page);

    if (depth < MAX_DEPTH) {
      for (const a of $('a[href]').toArray()) {
        const href = $(a).attr('href');
        if (!href || /^(mailto|tel|javascript):/.test(href)) continue;
        const u = normalize(href, url);
        if (!u) continue;
        if (/\.(pdf|jpg|jpeg|png|gif|webp|svg|zip|docx?|xlsx?)$/i.test(u.pathname)) {
          assetSeen.add(u.pathname);
          continue;
        }
        const key = u.pathname + u.search;
        if (
          seen.has(key) ||
          /^\/(administrator|component|templates|media|modules)\b/.test(u.pathname)
        )
          continue;
        seen.add(key);
        queue.push({ url: u, depth: depth + 1 });
      }
    }
    for (const img of $('img[src]').toArray()) {
      const u = normalize($(img).attr('src'), url);
      if (u) assetSeen.add(u.pathname);
    }
  }

  for (const path of assetSeen) {
    try {
      const res = await politeFetch(new URL(path, ORIGIN));
      if (!res.ok) {
        summary.failures.push({ url: path, status: res.status });
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      await save(join(OUT, 'assets', path), buf);
      summary.assets.push({ path, bytes: buf.length, type: res.headers.get('content-type') });
    } catch (err) {
      summary.failures.push({ url: path, error: String(err) });
    }
  }

  await save(join(OUT, 'crawl-summary.json'), JSON.stringify(summary, null, 2));
  const pdfs = summary.assets.filter((a) => a.path.endsWith('.pdf')).length;
  const images = summary.assets.length - pdfs;
  console.log(
    `Crawled ${summary.pages.length} pages, ${images} images, ${pdfs} PDFs, ${summary.redirects.length} redirects, ${summary.failures.length} failures.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
