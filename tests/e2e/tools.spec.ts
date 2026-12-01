import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './helpers';

test.use({ viewport: { width: 1280, height: 900 } });

const badge = (page: Page) => page.locator('.quote-badge[data-variant="key"]').first();

async function chooseRadio(page: Page, name: string | RegExp) {
  await page.getByRole('radio', { name }).check();
}

test.describe('phone finder', () => {
  test('front desk, 7 to 16 lines, desk, Bluetooth gives a pick with reasons', async ({ page }) => {
    await page.goto('/phone-finder');
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByRole('heading', { name: 'Who will use this phone?' })).toBeFocused();
    await expectNoAxeViolations(page);
    await chooseRadio(page, /Front desk/);
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.locator('.finder-progress', { hasText: 'Question 2 of 4' })).toBeVisible();
    await chooseRadio(page, /A team, 7 to 16/);
    await page.getByRole('button', { name: 'Next' }).click();
    await chooseRadio(page, /At a desk/);
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('checkbox', { name: 'Bluetooth headset' }).check();
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Show my phone' }).click();

    const heading = page.getByRole('heading', { name: 'Our pick for your front desk' });
    await expect(heading).toBeVisible();
    await expect(heading).toBeFocused();
    await expect(page.locator('.reason-list li').first()).toBeVisible();
    expect(await page.locator('.reason-list li').count()).toBeGreaterThanOrEqual(2);
    await expect(page).toHaveURL(/r=front-desk&l=16&w=desk&m=bt/);
    await expectNoAxeViolations(page);

    await page.locator('.finder-pick').getByRole('button', { name: 'Add to quote' }).click();
    await expect(badge(page)).toHaveAttribute('data-count', '1');
  });

  test('a shared URL resumes at the first unanswered question', async ({ page }) => {
    await page.goto('/phone-finder?r=office');
    await expect(page.locator('.finder-progress', { hasText: 'Question 2 of 4' })).toBeVisible();
    await page.goto('/phone-finder?r=conference&l=1&m=&x=1');
    await expect(
      page.getByRole('heading', { name: 'Our pick for your conference room' }),
    ).toBeVisible();
  });

  test('a role with no catalog says so and offers a next step', async ({ page }) => {
    await page.goto('/phone-finder?r=mobile&l=1&m=&x=1');
    await expect(page.getByRole('heading', { name: /talk this one through/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ask us about this' })).toBeVisible();
  });
});

test.describe('compare', () => {
  test('three phones, a fourth is blocked, the table shows differences', async ({
    page,
    browserName,
  }) => {
    await page.goto('/products/ip-phones');
    const toggle = (id: string) => page.locator(`[data-product-id="${id}"] .compare-toggle`);
    for (const id of ['yealink-t42s', 'yealink-t46s', 'yealink-t48s']) {
      await expect(toggle(id)).toBeEnabled();
      await toggle(id).scrollIntoViewIfNeeded();
      await toggle(id).click();
    }
    const tray = page.getByRole('region', { name: 'Compare tray' });
    await expect(tray).toBeVisible();
    await expect(tray.getByText('3 of 3 chosen')).toBeVisible();
    await toggle('yealink-t41s').scrollIntoViewIfNeeded();
    await expect(toggle('yealink-t41s')).toHaveAttribute('aria-disabled', 'true');
    // Firefox 159 crashes the page when axe inspects names and roles with the fixed tray open.
    if (browserName !== 'firefox') await expectNoAxeViolations(page);

    await tray.getByRole('link', { name: 'Compare 3 phones' }).click();
    await expect(page).toHaveURL(/\/compare\?ids=yealink-t42s,yealink-t46s,yealink-t48s/);
    const table = page.getByRole('table');
    await expect(table.locator('thead th[scope="col"]')).toHaveCount(4);
    const allRows = await table
      .locator('tbody tr[data-differs], tbody tr:not(.compare-group)')
      .count();
    await page.getByRole('checkbox', { name: 'Show only differences' }).check();
    const diffRows = await table.locator('tbody tr:not(.compare-group)').count();
    expect(diffRows).toBeGreaterThan(0);
    expect(diffRows).toBeLessThanOrEqual(allRows);
    await expect(table.locator('tbody tr:not(.compare-group):not([data-differs])')).toHaveCount(0);
    await expectNoAxeViolations(page);
  });

  test('two phones from the URL, and the empty state', async ({ page }) => {
    await page.goto('/compare?ids=yealink-t46s,yealink-t48s');
    await expect(page.getByRole('table').locator('thead th[scope="col"]')).toHaveCount(3);
    await page.evaluate(() => localStorage.clear());
    await page.goto('/compare');
    await expect(page.getByText('Pick two or three phones to compare.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Browse IP phones' })).toBeVisible();
  });

  test('Esc collapses the tray', async ({ page }) => {
    await page.goto('/products/ip-phones/yealink-t46s');
    await page
      .getByRole('button', { name: /Compare/ })
      .first()
      .click();
    const tray = page.getByRole('region', { name: 'Compare tray' });
    await expect(tray.getByRole('button', { name: 'Hide tray' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tray.getByRole('button', { name: /Show compare tray/ })).toBeVisible();
  });
});

const outbox = join(process.cwd(), '.data', 'outbox');
const outboxFor = (needle: string) =>
  existsSync(outbox)
    ? readdirSync(outbox).filter((f) => readFileSync(join(outbox, f), 'utf8').includes(needle))
    : [];

async function fillContact(page: Page, company: string) {
  const form = page.locator('#quote-form');
  await form.getByLabel(/Your name/).fill('Pat Smith');
  await form.getByLabel(/^Company/).fill(company);
  await form.getByLabel(/Work email/).fill('pat@acme.test');
  await form.getByLabel(/^Phone/).fill('(260) 555-0100');
  await form.getByLabel(/How many desks/).fill('12');
  await form.getByLabel(/When do you want to switch/).selectOption('30-days');
  await form.getByLabel(/You can contact me/).check();
}

test.describe('quote', () => {
  test.describe.configure({ mode: 'serial' });

  test('change quantity, pick services, send and land on the thanks page', async ({ page }) => {
    const company = `Acme E2E ${Date.now()}`;
    await page.goto('/products/ip-phones/yealink-t46s');
    await page.getByRole('button', { name: 'Add to quote' }).first().click();
    await page.goto('/quote');
    await expect(page.getByRole('heading', { name: 'Your quote list' })).toBeVisible();
    const line = page.locator('.quote-line').first();
    await expect(line).toContainText('T46S');
    await line.getByRole('button', { name: /Increase quantity/ }).click();
    await line.getByRole('button', { name: /Increase quantity/ }).click();
    await expect(line.locator('.stepper-input')).toHaveValue('3');
    await expect(page.locator('#f-desks')).toHaveValue('3');
    await expect(
      page.getByRole('checkbox', { name: /Installation and configuration/ }),
    ).toBeChecked();
    await page.getByRole('checkbox', { name: /Number porting/ }).check();
    await page.getByLabel('How many numbers?').fill('12');
    await fillContact(page, company);
    await page.getByRole('button', { name: 'Send my quote request' }).click();
    await expect(page).toHaveURL(/\/quote\/thanks\?ref=MV-[A-Z2-9]{6}/, { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: /Thanks/ })).toBeVisible();
    await expect(page.getByText('3 x Yealink SIP-T46S')).toBeVisible();
    await expect(badge(page)).toHaveAttribute('data-count', '0');

    const files = outboxFor(company);
    expect(files.length).toBe(1);
    const mail = JSON.parse(readFileSync(join(outbox, files[0] as string), 'utf8')) as {
      text: string;
      subject: string;
    };
    expect(mail.text).toContain('3 x Yealink SIP-T46S (yealink-t46s)');
    expect(mail.text).toContain('Number porting (12 numbers)');
    expect(mail.subject).toContain(company);
  });

  test('invalid email shows an inline error and a summary with focus', async ({ page }) => {
    await page.goto('/quote');
    await fillContact(page, 'Acme');
    await page.locator('#f-email').fill('pat@acme');
    await page.getByRole('checkbox', { name: /Installation and configuration/ }).check();
    await page.getByRole('button', { name: 'Send my quote request' }).click();
    const summary = page
      .getByRole('alert')
      .filter({ hasText: 'Please fix 1 thing before sending:' });
    await expect(summary).toBeVisible();
    await expect(summary).toBeFocused();
    await expect(page.locator('#f-email-error')).toHaveText(
      'Enter an email address like name@company.com.',
    );
    await expect(page.locator('#f-email')).toHaveAttribute('aria-invalid', 'true');
    await expectNoAxeViolations(page);
    await summary.getByRole('link').click();
    await expect(page.locator('#f-email')).toBeFocused();
  });

  test('a filled honeypot looks like success but sends nothing', async ({ page }) => {
    const company = `Bot Co ${Date.now()}`;
    await page.goto('/quote');
    await page.getByRole('checkbox', { name: /Installation and configuration/ }).check();
    await fillContact(page, company);
    await page.locator('input[name="website"]').evaluate((el: HTMLInputElement) => {
      el.value = 'http://spam.test';
    });
    await page.getByRole('button', { name: 'Send my quote request' }).click();
    await expect(page).toHaveURL(/\/quote\/thanks\?ref=MV-/, { timeout: 15_000 });
    expect(outboxFor(company)).toHaveLength(0);
  });

  test('works without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const company = `NoJS Co ${Date.now()}`;
    await page.goto('http://127.0.0.1:4321/quote');
    const form = page.locator('#quote-form');
    await form.getByLabel(/Your name/).fill('Pat Smith');
    await form.getByLabel(/^Company/).fill(company);
    await form.getByLabel(/Work email/).fill('pat@acme.test');
    await form.getByLabel(/^Phone/).fill('(260) 555-0100');
    await form.getByLabel(/How many desks/).fill('4');
    await form.getByLabel(/When do you want to switch/).selectOption('asap');
    await form.getByLabel(/You can contact me/).check();
    await page.waitForTimeout(3500);
    await page.getByRole('button', { name: 'Send my quote request' }).click();
    await expect(page).toHaveURL(/\/quote\/thanks\?ref=MV-/, { timeout: 15_000 });
    expect(outboxFor(company)).toHaveLength(1);

    await page.goto('http://127.0.0.1:4321/quote');
    await page.locator('#f-name').fill('P');
    await page.getByRole('button', { name: 'Send my quote request' }).click();
    await expect(page.getByText(/Please fix \d things? before sending/)).toBeVisible();
    await expect(page.getByText('Enter your name.').first()).toBeVisible();
    await context.close();
  });
});
