#!/usr/bin/env node
/**
 * SEO audit over the built site (BUILD_PROMPT 19 and the Phase 8 gate).
 *   node scripts/check-seo.mjs [--quiet]
 * Set BASE (for example http://127.0.0.1:4321) to include on-demand pages.
 * Errors fail the run. Length problems are warnings.
 */
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const DIST = 'dist/client';
const quiet = process.argv.includes('--quiet');
const TITLE_MAX = 60;
const DESC_MIN = 110;
const DESC_MAX = 160;
const SKIP_DIRS = new Set(['_astro', 'data', 'docs', 'fonts', 'og', 'dev']);

const errors = [];
const warnings = [];

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) out.push(...(await walk(full)));
    } else if (e.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const attr = (html, re) => html.match(re)?.[1];
const decode = (s = '') =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<');

function pathFor(file) {
  const rel = file
    .slice(DIST.length)
    .replace(/\\/g, '/')
    .replace(/index\.html$/, '');
  const p = rel.replace(/\.html$/, '').replace(/\/$/, '');
  return p === '' ? '/' : p;
}

function parsePage(path, html) {
  return {
    path,
    title: decode(attr(html, /<title>([^<]*)<\/title>/)),
    description: decode(attr(html, /<meta name="description" content="([^"]*)"/)),
    canonical: attr(html, /<link rel="canonical" href="([^"]*)"/),
    robots: attr(html, /<meta name="robots" content="([^"]*)"/),
    ogImage: attr(html, /<meta property="og:image" content="([^"]*)"/),
    ogTitle: attr(html, /<meta property="og:title" content="([^"]*)"/),
    twitter: attr(html, /<meta name="twitter:card" content="([^"]*)"/),
    h1: (html.match(/<h1[\s>]/g) ?? []).length,
    ld: [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
      (m) => m[1],
    ),
  };
}

function checkLd(page, raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    errors.push(`${page.path}: JSON-LD does not parse`);
    return;
  }
  if (data['@context'] !== 'https://schema.org')
    errors.push(`${page.path}: JSON-LD missing @context`);
  if (/VERIFY/.test(raw)) errors.push(`${page.path}: JSON-LD contains an unverified placeholder`);
  const need = {
    LocalBusiness: ['name', 'url'],
    WebSite: ['name', 'url'],
    Product: ['name', 'brand', 'description'],
    Service: ['serviceType', 'provider', 'name'],
    FAQPage: ['mainEntity'],
    BreadcrumbList: ['itemListElement'],
  }[data['@type']];
  if (!need) errors.push(`${page.path}: unexpected JSON-LD type ${data['@type']}`);
  for (const key of need ?? []) {
    if (data[key] === undefined || (Array.isArray(data[key]) && data[key].length === 0)) {
      errors.push(`${page.path}: ${data['@type']} is missing ${key}`);
    }
  }
  if (data['@type'] === 'BreadcrumbList') {
    data.itemListElement.forEach((item, i) => {
      if (item.position !== i + 1)
        errors.push(`${page.path}: breadcrumb positions are out of order`);
      if (!/^https?:\/\//.test(item.item))
        errors.push(`${page.path}: breadcrumb item is not absolute`);
    });
  }
  if (data['@type'] === 'Product' && data.offers && typeof data.offers.price !== 'number') {
    errors.push(`${page.path}: Product offer has no exact price`);
  }
}

const pages = [];
for (const file of await walk(DIST)) {
  const path = pathFor(file);
  if (path === '/404') continue;
  const html = await readFile(file, 'utf8');
  if (/http-equiv="refresh"/.test(html)) continue;
  pages.push(parsePage(path, html));
}

if (process.env.BASE) {
  for (const path of ['/contact', '/quote']) {
    const res = await fetch(`${process.env.BASE}${path}`);
    pages.push(parsePage(path, await res.text()));
  }
}

const sitemapUrls = new Set();
for (const file of ['sitemap-0.xml']) {
  const xml = await readFile(join(DIST, file), 'utf8').catch(() => '');
  for (const m of xml.matchAll(/<loc>([^<]*)<\/loc>/g)) sitemapUrls.add(m[1]);
}

for (const p of pages) {
  if (!p.title) errors.push(`${p.path}: missing title`);
  else if (p.title.length > TITLE_MAX)
    warnings.push(`${p.path}: title is ${p.title.length} characters`);
  if (!p.description) errors.push(`${p.path}: missing description`);
  else if (p.description.length < DESC_MIN || p.description.length > DESC_MAX) {
    warnings.push(`${p.path}: description is ${p.description.length} characters`);
  }
  if (!p.canonical) errors.push(`${p.path}: missing canonical`);
  else {
    const url = new URL(p.canonical);
    if (url.search || url.hash) errors.push(`${p.path}: canonical has a query or hash`);
    if (url.pathname !== p.path && !(p.path === '/' && url.pathname === '/')) {
      errors.push(`${p.path}: canonical points to ${url.pathname}`);
    }
    if (url.pathname !== url.pathname.toLowerCase())
      errors.push(`${p.path}: canonical is not lowercase`);
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      errors.push(`${p.path}: canonical has a trailing slash`);
    }
  }
  if (!p.ogImage || !p.ogTitle || p.twitter !== 'summary_large_image') {
    errors.push(`${p.path}: incomplete Open Graph or Twitter tags`);
  } else {
    const file = join(DIST, new URL(p.ogImage).pathname);
    await readFile(file).catch(() => errors.push(`${p.path}: ${p.ogImage} was not generated`));
  }
  if (p.h1 !== 1) errors.push(`${p.path}: ${p.h1} h1 elements`);
  p.ld.forEach((raw) => checkLd(p, raw));

  const noindex = /noindex/.test(p.robots ?? '');
  const inMap = [...sitemapUrls].some((u) => new URL(u).pathname === p.path);
  if (noindex && inMap) errors.push(`${p.path}: noindex page is in the sitemap`);
  if (!noindex && !inMap) errors.push(`${p.path}: indexable page is missing from the sitemap`);
}

for (const key of ['title', 'description']) {
  const seen = new Map();
  for (const p of pages) {
    const value = (p[key] ?? '').trim().toLowerCase();
    if (!value) continue;
    if (seen.has(value)) errors.push(`duplicate ${key} on ${seen.get(value)} and ${p.path}`);
    else seen.set(value, p.path);
  }
}

if (!quiet) {
  for (const w of warnings) console.warn(`warn  ${w}`);
  for (const e of errors) console.error(`error ${e}`);
}
console.log(
  `check-seo: ${pages.length} pages, ${errors.length} error(s), ${warnings.length} warning(s)`,
);
process.exit(errors.length ? 1 : 0);
