import { expect, test } from '@playwright/test';

const PAGES = [
  '/',
  '/products/ip-phones',
  '/products/ip-phones/yealink-t46s',
  '/phone-finder',
  '/compare',
  '/quote',
  '/phone-systems',
  '/phone-systems/network-readiness',
  '/how-it-works',
  '/support',
  '/contact',
];

test.describe('reflow at 320 CSS pixels (WCAG 1.4.10, equal to 400 percent zoom)', () => {
  test.use({ viewport: { width: 320, height: 640 } });
  for (const path of PAGES) {
    test(`no horizontal scroll on ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(overflow.scroll).toBeLessThanOrEqual(overflow.client);
    });
  }
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('home page shows no running animation and no 3D canvas', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(await page.locator('canvas').count()).toBe(0);
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (a) =>
              a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity,
          ).length,
    );
    expect(running).toBe(0);
  });
});

test.describe('forced colors', () => {
  test.use({ colorScheme: 'light', forcedColors: 'active' });

  test('primary controls keep a visible border and focus ring', async ({ page }) => {
    await page.goto('/');
    const button = page.locator('main .btn:visible').first();
    await expect(button).toBeVisible();
    const border = await button.evaluate((el) => getComputedStyle(el).borderTopStyle);
    expect(border).not.toBe('none');
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();
  });
});

test.describe('keyboard', () => {
  test('first tab stop is the skip link and it moves focus to main', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.locator('.skip-link');
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
  });

  test('every focused element in the header shows an outline', async ({ page }) => {
    await page.goto('/');
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      const ok = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return true;
        const style = getComputedStyle(el);
        return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
      });
      expect(ok).toBe(true);
    }
  });
});

test.describe('print', () => {
  for (const path of ['/quote', '/products/ip-phones/yealink-t46s']) {
    test(`chrome is hidden and the page fits on paper: ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await page.emulateMedia({ media: 'print' });
      for (const sel of ['.utility-bar', '.site-header', '.action-bar', '.skip-link']) {
        await expect(page.locator(sel).first()).toBeHidden();
      }
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(wide).toBe(false);
    });
  }
});
