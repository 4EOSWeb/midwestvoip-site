import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

const count = (page: Page) => page.getByTestId('catalog-count');
const visibleTiles = (page: Page) =>
  page.locator('#catalog-grid > [data-product-id]:not([hidden])');

test.describe('desk phone catalog', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('role chips filter, update the URL and survive a reload', async ({ page }) => {
    await page.goto('/products/ip-phones');
    await expect(count(page)).toContainText('14 of 14 phones');
    await page.getByRole('checkbox', { name: 'Front desk' }).check();
    await expect(count(page)).toContainText('of 14 phones');
    await expect(visibleTiles(page)).not.toHaveCount(14);
    await expect(page).toHaveURL(/\?role=front-desk$/);
    const n = await visibleTiles(page).count();
    await page.reload();
    await expect(page.getByRole('checkbox', { name: 'Front desk' })).toBeChecked();
    await expect(visibleTiles(page)).toHaveCount(n);
    await page.getByRole('button', { name: 'Clear all' }).click();
    await expect(visibleTiles(page)).toHaveCount(14);
    await expect(page).toHaveURL(/\/products\/ip-phones$/);
    await expect(page.locator('.chip input').first()).toBeFocused();
  });

  test('options that would return nothing are disabled', async ({ page }) => {
    await page.goto('/products/ip-phones');
    await page.getByRole('checkbox', { name: 'Video calls' }).check();
    await expect(visibleTiles(page)).toHaveCount(1);
    await expect(page.getByRole('checkbox', { name: 'Break rooms and lobbies' })).toBeDisabled();
  });

  test('sorting by line keys puts the 29-key phones first', async ({ page }) => {
    await page.goto('/products/ip-phones');
    await page.getByLabel('Sort by').selectOption('lines');
    await expect(page).toHaveURL(/sort=lines/);
    const first = visibleTiles(page).first();
    await expect(first).toContainText(/T48|T49|T57/);
  });

  test('the finder inset follows the fourth visible phone', async ({ page }) => {
    await page.goto('/products/ip-phones');
    const cells = page.locator('#catalog-grid > li:not([hidden])');
    await expect(cells.nth(4)).toHaveAttribute('data-finder-inset', '');
  });

  test('adding to quote updates the badge and compare stops at three', async ({ page }) => {
    await page.goto('/products/ip-phones/yealink-t48s');
    await page.getByRole('button', { name: 'Increase quantity' }).click();
    await page.getByRole('button', { name: 'Add to quote' }).first().click();
    await expect(page.locator('.quote-badge[data-variant="key"]').first()).toHaveAttribute(
      'data-count',
      '2',
    );
    await page.goto('/products/ip-phones');
    const toggle = (id: string) => page.locator(`[data-product-id="${id}"] .compare-toggle`);
    for (const id of ['yealink-t40g', 'yealink-t41p', 'yealink-t42g']) {
      await expect(toggle(id)).toBeEnabled();
      await toggle(id).scrollIntoViewIfNeeded();
      await toggle(id).click();
      await expect(toggle(id)).toHaveAttribute('aria-pressed', 'true');
    }
    await toggle('yealink-t42s').scrollIntoViewIfNeeded();
    await expect(toggle('yealink-t42s')).toHaveAttribute('aria-disabled', 'true');
  });

  test('axe is clean on the catalog, a product page and accessories', async ({ page }) => {
    for (const path of [
      '/products/ip-phones',
      '/products/ip-phones/yealink-t46g',
      '/products/accessories',
      '/products/conference-phones',
    ]) {
      await page.goto(path);
      await expectNoAxeViolations(page, path);
    }
  });
});

test.describe('catalog on a phone', () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test('filters open in a sheet that reports the result count', async ({ page }) => {
    await page.goto('/products/ip-phones');
    await page.getByRole('button', { name: /^Filters/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Filters' });
    await expect(sheet).toBeVisible();
    await sheet.getByRole('checkbox', { name: 'Touchscreen' }).check();
    await expect(sheet.getByRole('button', { name: /^Show \d+ phones$/ })).toBeVisible();
    await sheet.getByRole('button', { name: /^Show/ }).click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/screen=touch/);
    const scroll = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(scroll).toBeLessThanOrEqual(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every phone is listed and linked', async ({ page }) => {
    await page.goto('/products/ip-phones');
    await expect(page.locator('#catalog-grid > [data-product-id]')).toHaveCount(14);
    await expect(page.getByRole('link', { name: 'Yealink SIP-T48S' }).first()).toHaveAttribute(
      'href',
      '/products/ip-phones/yealink-t48s',
    );
    await expect(page.getByRole('link', { name: 'Add to quote' }).first()).toHaveAttribute(
      'href',
      /^\/quote\?add=/,
    );
  });
});
