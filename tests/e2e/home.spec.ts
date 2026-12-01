import { expect, test } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

test.describe('home page', () => {
  test('loads without console errors and exposes the tel link', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Business phones');
    await expect(page.locator('.scene-hero a[href="tel:+12602039875"]')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Find the right phone' })).toHaveAttribute(
      'href',
      '/phone-finder',
    );
    expect(errors).toEqual([]);
  });

  test('has no axe violations', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expectNoAxeViolations(page);
  });

  test('reduced motion: scene is static and nothing animates', async ({ browser }) => {
    const ctx = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 1440, height: 900 },
    });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const position = await page
      .locator('.scene-phone')
      .evaluate((el) => getComputedStyle(el).position);
    expect(position).not.toBe('sticky');
    await expect(page.locator('.mini-phone').first()).toBeVisible();
    await expect(page.locator('.scene-phone canvas')).toHaveCount(0);
    const moving = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => {
          const effect = a.effect as KeyframeEffect | null;
          return effect?.getKeyframes().some((k) => 'transform' in k || 'translate' in k);
        })
        .map((a) => a.id),
    );
    expect(moving).toEqual([]);
    await ctx.close();
  });

  test('desktop with motion: scene is sticky and keys light as you scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const position = await page
      .locator('.scene-phone')
      .evaluate((el) => getComputedStyle(el).position);
    expect(position).toBe('sticky');
    await page.locator('[data-panel]').nth(2).scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 200));
    await expect(page.locator('[data-scene]')).toHaveAttribute('data-key', /^[3-5]$/);
  });

  test('3D phone is skipped on low-power and save-data devices', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 });
    });
    const page = await ctx.newPage();
    const chunks: string[] = [];
    page.on('request', (r) => {
      if (/phone3d/.test(r.url())) chunks.push(r.url());
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    expect(chunks).toEqual([]);
    await expect(page.locator('.scene-phone canvas')).toHaveCount(0);
    await expect(page.locator('[data-scene]')).not.toHaveAttribute('data-3d', 'on');
    await ctx.close();
  });

  test('mobile: no horizontal overflow, static phone per panel', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 800 } });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.locator('.mini-phone').first()).toBeVisible();
    await ctx.close();
  });
});
