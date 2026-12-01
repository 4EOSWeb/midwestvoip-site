import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

const outbox = join(process.cwd(), '.data', 'outbox');
const outboxFor = (needle: string) =>
  existsSync(outbox)
    ? readdirSync(outbox).filter((f) => readFileSync(join(outbox, f), 'utf8').includes(needle))
    : [];

async function hydrated(page: Page, selector: string) {
  const island = page.locator('astro-island', { has: page.locator(selector) });
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', /.*/);
}

const pages = [
  '/phone-systems',
  '/phone-systems/hosted',
  '/phone-systems/on-premise',
  '/phone-systems/number-porting',
  '/phone-systems/network-readiness',
  '/phone-systems/fax-and-alarm-lines',
  '/phone-systems/mobile-and-desktop-apps',
  '/phone-systems/training',
  '/phone-systems/support-plans',
  '/how-it-works',
  '/about',
  '/contact',
  '/support',
  '/support/guides/park-a-call',
  '/learn',
  '/privacy',
  '/terms',
  '/accessibility',
];

test.describe('axe on service and company pages', () => {
  for (const path of pages) {
    test(`no violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('h1')).toHaveCount(1);
      await expectNoAxeViolations(page, path);
    });
  }
});

test.describe('service interactives', () => {
  test('call flow toggles between business hours and after hours', async ({ page }) => {
    await page.goto('/phone-systems/hosted');
    await hydrated(page, '.callflow');
    const forward = page.locator('.flow-node[data-node="cell"]');
    await expect(forward).toHaveAttribute('data-on', 'false');
    await page.getByRole('button', { name: 'After hours', exact: true }).click();
    await expect(forward).toHaveAttribute('data-on', 'true');
    await expect(page.locator('.flow-node[data-node="queue"]')).toHaveAttribute('data-on', 'false');
    await page.getByRole('button', { name: 'Business hours', exact: true }).click();
    await expect(forward).toHaveAttribute('data-on', 'false');
  });

  test('network closet shows a panel per unit', async ({ page }) => {
    await page.goto('/phone-systems/on-premise');
    await hydrated(page, '.closet');
    await page.locator('.rack-unit[data-unit="switch"]').click();
    await expect(page.locator('.closet__panel h3')).toContainText(/switch/i);
  });

  test('bandwidth calculator answers for 20 calls', async ({ page }) => {
    await page.goto('/phone-systems/network-readiness');
    await hydrated(page, '.bandwidth');
    await page.locator('#bw-calls').fill('20');
    await expect(page.locator('.bandwidth__need')).toContainText('Voice needs about 2.4 Mbps');
    await page.locator('#bw-up').fill('1');
    await expect(page.locator('.bandwidth__verdict')).toBeVisible();
  });

  test('porting checklist ticks persist across reloads', async ({ page }) => {
    await page.goto('/phone-systems/number-porting');
    await hydrated(page, '.checklist');
    const first = page.locator('.checklist .check input').first();
    await first.check();
    await expect(page.locator('.checklist__count')).toContainText('1 of');
    await page.reload();
    await hydrated(page, '.checklist');
    await expect(page.locator('.checklist .check input').first()).toBeChecked();
  });
});

test.describe('support', () => {
  test('guide search filters by model', async ({ page }) => {
    await page.goto('/support');
    const rows = page.locator('.guide-list__row');
    const all = await rows.count();
    expect(all).toBeGreaterThan(5);
    await page.locator('#guide-q').fill('T46S');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('T46S');
    await page.locator('#guide-q').fill('zzzz');
    await expect(page.locator('.guide-list')).toHaveCount(0);
  });

  test('how-to guides open', async ({ page }) => {
    await page.goto('/support');
    await page.getByRole('link', { name: 'How to park a call' }).click();
    await expect(page).toHaveURL(/\/support\/guides\/park-a-call$/);
    await expect(page.locator('h1')).toHaveText('How to park a call');
  });
});

test.describe('learn', () => {
  test('glossary term links land on an anchor', async ({ page }) => {
    await page.goto('/phone-systems/hosted');
    await page.getByRole('link', { name: /What is an auto attendant/ }).click();
    await expect(page).toHaveURL(/\/learn#auto-attendant$/);
    await expect(page.locator('#auto-attendant')).toBeInViewport();
  });
});

test.describe('contact', () => {
  test('topic and product query strings prefill the form', async ({ page }) => {
    await page.goto('/contact?topic=support');
    await expect(page.locator('#f-topic')).toHaveValue('support');
    await page.goto('/contact?topic=nonsense');
    await expect(page.locator('#f-topic')).toHaveValue('');
    await page.goto('/contact?product=yealink-t46s');
    await expect(page.locator('#f-message')).toHaveValue(/I'm interested in the Yealink SIP-T46S/);
    await expect(page.locator('#f-topic')).toHaveValue('phones-only');
  });

  test('sending a message writes mail and shows the thanks state', async ({ page }) => {
    const company = `Contact E2E ${Date.now()}`;
    await page.goto('/contact');
    await page.locator('#f-name').fill('Pat Smith');
    await page.locator('#f-email').fill('pat@acme.test');
    await page.locator('#f-company').fill(company);
    await page.locator('#f-topic').selectOption({ index: 1 });
    await page.locator('#f-message').fill('We would like to talk about moving to VoIP.');
    await page.locator('#f-consent').check();
    await page.waitForTimeout(3500);
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page).toHaveURL(/\/contact\?sent=/, { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: /Thanks/ })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    expect(outboxFor(company)).toHaveLength(1);
  });

  test('empty submit shows an error summary', async ({ page }) => {
    await page.goto('/contact');
    await page.waitForTimeout(3500);
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByRole('alert').filter({ hasText: /Please fix/ })).toBeVisible();
    await expectNoAxeViolations(page);
  });
});
