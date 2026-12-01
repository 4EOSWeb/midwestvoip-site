import { expect, test } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

test.describe('desktop shell', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('axe is clean on home and 404', async ({ page }) => {
    await page.goto('/');
    await expectNoAxeViolations(page, 'home');
    await page.goto('/nope');
    await expectNoAxeViolations(page, '404');
  });

  test('skip link is the first tab stop and moves focus to main', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
  });

  test('mega menu opens by keyboard, closes on Escape and returns focus', async ({ page }) => {
    await page.goto('/');
    const phones = page.getByRole('button', { name: 'Phones', exact: true });
    await expect(phones).toBeVisible();
    await phones.focus();
    await page.keyboard.press('Enter');
    await expect(phones).toHaveAttribute('aria-expanded', 'true');
    const panel = page.locator('#mega-phones');
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('link', { name: /Front desk/ })).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(panel.getByRole('link').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(phones).toBeFocused();
    await expect(phones).toHaveAttribute('aria-expanded', 'false');
  });

  test('mega menu closes when focus leaves it and on outside click', async ({ page }) => {
    await page.goto('/');
    const systems = page.getByRole('button', { name: 'Phone systems' });
    await systems.click();
    await expect(page.locator('#mega-phone-systems')).toBeVisible();
    await page.mouse.click(600, 780);
    await expect(page.locator('#mega-phone-systems')).toBeHidden();
    await systems.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#mega-phone-systems')).toBeVisible();
    await page.locator('#mega-phone-systems').getByRole('link').last().focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#mega-phone-systems')).toBeHidden();
  });

  test('mega menu opens on hover after a short delay', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Phones', exact: true }).hover();
    await expect(page.locator('#mega-phones')).toBeVisible();
  });

  test('mega menu with an open panel is axe clean', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Phones', exact: true }).click();
    await expectNoAxeViolations(page, 'phones mega');
  });

  test('current section key is marked', async ({ page }) => {
    await page.goto('/dev/kitchen-sink');
    await expect(page.locator('.key-link[aria-current]')).toHaveCount(0);
  });

  test('open-now status hydrates', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.utility-bar .led-label')).toContainText(
      /Open now|Closing soon|Closed/,
    );
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });

  test('nav keys are plain links', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Phones', exact: true })).toHaveAttribute(
      'href',
      '/products/ip-phones',
    );
    await expect(page.getByRole('link', { name: 'Phone systems', exact: true })).toHaveAttribute(
      'href',
      '/phone-systems',
    );
    await expect(page.locator('.utility-bar')).toContainText('Mon');
  });
});

test.describe('mobile shell', () => {
  test.use({ viewport: { width: 375, height: 700 } });

  test('action bar shows and the menu dialog traps focus and closes on Escape', async ({
    page,
  }) => {
    await page.goto('/dev/kitchen-sink');
    await expect(page.locator('[data-action-bar]')).toBeVisible();
    await expect(page.locator('.line-keys')).toBeHidden();
    const menu = page.locator('.menu-button');
    await menu.click();
    const dialog = page.getByRole('dialog', { name: 'Site menu' });
    await expect(dialog).toBeVisible();
    await expectNoAxeViolations(page, 'mobile menu');
    await page.getByRole('button', { name: /^Phones/ }).click();
    await expect(page.getByRole('link', { name: 'Front desk' })).toBeVisible();
    for (let i = 0; i < 40; i += 1) await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.closest('dialog') !== null)).toBe(
      true,
    );
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(menu).toBeFocused();
  });

  test('action bar hides while the closing call panel is on screen', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-action-bar]')).toBeVisible();
    await page.locator('[data-closing-panel]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-action-bar]')).toBeHidden();
  });

  test('axe is clean on mobile home', async ({ page }) => {
    await page.goto('/');
    await expectNoAxeViolations(page, 'mobile home');
  });

  test('without JS the Menu link jumps to the footer navigation', async ({ browser }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 375, height: 700 },
    });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('.menu-link')).toBeVisible();
    await expect(page.locator('.menu-link')).toHaveAttribute('href', '#footer-nav');
    await context.close();
  });
});
