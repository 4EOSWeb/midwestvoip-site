import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

interface Row {
  from: string;
  to: string;
  status: number;
}

function legacyRows(): Row[] {
  const lines = readFileSync('docs/redirects.csv', 'utf8').trim().split('\n').slice(1);
  return lines.map((line) => {
    const cells: string[] = [];
    let cur = '';
    let quoted = false;
    for (const ch of line) {
      if (ch === '"') quoted = !quoted;
      else if (ch === ',' && !quoted) {
        cells.push(cur);
        cur = '';
      } else cur += ch;
    }
    cells.push(cur);
    return { from: cells[0] as string, to: cells[1] as string, status: Number(cells[2]) };
  });
}

test.describe('legacy URLs', () => {
  for (const row of legacyRows()) {
    test(`${row.from} answers ${row.status}`, async ({ request }) => {
      const res = await request.get(row.from, { maxRedirects: 0 });
      if (row.status === 410) {
        expect(res.status()).toBe(410);
        return;
      }
      // Node's static handler answers 308 for files; both are permanent.
      expect([row.status, 308]).toContain(res.status());
      expect(new URL(res.headers()['location'] as string, 'http://x').pathname).toBe(row.to);
    });
  }
});

test('an unknown path returns 404 with the not-in-service page', async ({ page }) => {
  const res = await page.goto('/no-such-page');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveCount(1);
});

test.describe('discovery files', () => {
  test('robots.txt allows the site, blocks dev and api, and names the sitemap', async ({
    request,
  }) => {
    const text = await (await request.get('/robots.txt')).text();
    expect(text).toContain('Allow: /');
    expect(text).toContain('Disallow: /dev/');
    expect(text).toContain('Disallow: /api/');
    expect(text).toMatch(/Sitemap: https?:\/\/.+\/sitemap-index\.xml/);
  });

  test('llms.txt states facts and links key pages, with no placeholders', async ({ request }) => {
    const res = await request.get('/llms.txt');
    expect(res.headers()['content-type']).toContain('text/plain');
    const text = await res.text();
    expect(text).toMatch(/^# Midwest VoIP/);
    expect(text).toContain('Fort Wayne, Indiana');
    expect(text).toContain('/phone-finder');
    expect(text).toContain('(260) 203-9875');
    expect(text).not.toMatch(/VERIFY/);
  });

  test('sitemap lists indexable pages and omits noindex ones', async ({ request }) => {
    const xml = await (await request.get('/sitemap-0.xml')).text();
    expect(xml).toContain('/phone-systems/number-porting');
    expect(xml).toContain('/contact');
    expect(xml).toContain('/quote<');
    expect(xml).not.toContain('/quote/thanks');
    expect(xml).not.toContain('/compare');
    expect(xml).not.toContain('/dev/');
  });
});

test.describe('head tags', () => {
  test('on-demand pages have unique titles, a canonical and a social image', async ({ page }) => {
    const titles = new Set<string>();
    for (const path of ['/contact', '/quote']) {
      await page.goto(`${path}?utm_source=test`);
      const title = await page.title();
      expect(titles.has(title)).toBe(false);
      titles.add(title);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        new RegExp(`${path}$`),
      );
      const og = await page.locator('meta[property="og:image"]').getAttribute('content');
      const img = await page.request.get(new URL(og as string).pathname);
      expect(img.status()).toBe(200);
    }
  });

  test('the home page is a LocalBusiness with a verified phone and no placeholders', async ({
    page,
  }) => {
    await page.goto('/');
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    const data = blocks.map((b) => JSON.parse(b) as { '@type': string; telephone?: string });
    const business = data.find((d) => d['@type'] === 'LocalBusiness');
    expect(business?.telephone).toBe('+12602039875');
    expect(blocks.join('')).not.toContain('VERIFY');
  });

  test('a service page carries Service and breadcrumb data', async ({ page }) => {
    await page.goto('/phone-systems/number-porting');
    const types = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(
      (b) => (JSON.parse(b) as { '@type': string })['@type'],
    );
    expect(types).toContain('Service');
    expect(types).toContain('BreadcrumbList');
  });
});
