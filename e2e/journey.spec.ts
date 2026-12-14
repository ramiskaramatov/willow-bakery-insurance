import { test, expect } from '@playwright/test';
import { STORAGE_KEY, acceptAndGoToCheckout, armFailure, changeEmployees, fillCard, getFirstQuote, ledger, openQuote } from './helpers';

test('landing: only the film until Get a quote, which opens step 1', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Business insurance' })).toBeAttached();
  await expect(page.getByRole('progressbar', { name: 'Step 1 of 6' })).toHaveCount(0);
  await page.getByRole('button', { name: /Get a quote/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Business activity' })).toBeFocused();
});

const main = (page: import('@playwright/test').Page) => page.locator('.layout-main, main').first();

test('happy path: quote at 2, correct to 4, accept, pay, get the policy', async ({ page }) => {
  await getFirstQuote(page);

  await changeEmployees(page, '4');
  await expect(page.getByRole('heading', { level: 1, name: 'Your quote is updated' })).toBeVisible({ timeout: 10_000 });
  await expect(main(page)).toContainText('£82');

  await acceptAndGoToCheckout(page);
  await fillCard(page, '4242 4242 4242 4242');
  await page.getByRole('button', { name: /Authorise payment/ }).click();

  await expect(page.getByRole('heading', { level: 1, name: /You’re covered, Alex/ })).toBeVisible({ timeout: 10_000 });
  for (const text of ['DEMO-WB-001', '7 December 2026', '6 December 2027']) {
    await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
  }

  const l = await ledger(page);
  expect(l.charges).toHaveLength(1);
  expect(l.policies).toHaveLength(1);

  // Card details stay in memory only.
  const saved = await page.evaluate(k => localStorage.getItem(k) ?? '', STORAGE_KEY);
  expect(saved).not.toContain('4242 4242');
  expect(saved).not.toContain('12/28');
  expect(JSON.parse(saved).card).toMatchObject({ number: '', expiry: '', cvc: '' });
});

test('validation: an empty step lists what needs fixing', async ({ page }) => {
  await openQuote(page);
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(page.getByText('Required field.')).toHaveCount(2);
  await expect(page.locator('#f-trade')).toBeFocused();
  await expect(page.getByRole('progressbar', { name: 'Step 1 of 6' })).toBeVisible();
});

test('edit sheet rejects invalid employee counts and Cancel keeps the quote', async ({ page }) => {
  await getFirstQuote(page);
  await page.getByRole('button', { name: 'Change answers' }).click();
  const sheet = page.getByRole('dialog');
  for (const bad of ['', '-1', '2.5']) {
    await sheet.getByLabel('Employees').fill(bad);
    await sheet.getByRole('button', { name: 'Update my quote' }).click();
    await expect(sheet.locator('.field-error')).toBeVisible();
  }
  await sheet.getByLabel('Employees').fill('4');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(main(page)).toContainText('£65');
  expect((await ledger(page)).quotes).toHaveLength(1);
});

test('quote failure: answers are kept and retry creates one quote', async ({ page }) => {
  await openQuote(page);
  await armFailure(page, 'Fail the next quote');
  for (let i = 1; i <= 5; i++) {
    await page.getByRole('button', { name: /Fill with Willow Bakery/ }).click();
    await page.getByRole('button', { name: /^Continue/ }).click();
  }
  await page.getByRole('button', { name: /Get my quote/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'We couldn’t finish your quote' })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: /Try again/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Here’s your quote' })).toBeVisible({ timeout: 15_000 });
  expect((await ledger(page)).quotes).toHaveLength(1);
});

test('reprice failure: old price is locked until repriced', async ({ page }) => {
  await getFirstQuote(page);
  await armFailure(page, 'Fail the next reprice');
  await changeEmployees(page, '4');
  await expect(page.getByText('Your price is out of date.')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('button', { name: /Review and accept/ })).toBeDisabled();

  await page.getByRole('button', { name: 'Try repricing again' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your quote is updated' })).toBeVisible({ timeout: 10_000 });
  await expect(main(page)).toContainText('£82');
  await expect(page.getByRole('button', { name: /Review and accept/ })).toBeEnabled();
});

test('declined card, then retry with a good card charges once', async ({ page }) => {
  await getFirstQuote(page);
  await changeEmployees(page, '4');
  await expect(page.getByRole('heading', { level: 1, name: 'Your quote is updated' })).toBeVisible({ timeout: 10_000 });
  await acceptAndGoToCheckout(page);

  await fillCard(page, '4000 0000 0000 0002');
  await page.getByRole('button', { name: /Authorise payment/ }).click();
  await expect(page.getByRole('button', { name: /^Try again/ })).toBeVisible({ timeout: 10_000 });
  expect((await ledger(page)).charges ?? []).toHaveLength(0);

  await page.getByLabel('Card number').fill('4242 4242 4242 4242');
  await page.getByRole('button', { name: /^Try again/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /You’re covered/ })).toBeVisible({ timeout: 10_000 });
  const l = await ledger(page);
  expect(l.charges).toHaveLength(1);
  expect(l.policies).toHaveLength(1);
});

test('resume: a reload returns to the next unfinished step', async ({ page }) => {
  await openQuote(page);
  for (let i = 1; i <= 2; i++) {
    await page.getByRole('button', { name: /Fill with Willow Bakery/ }).click();
    await page.getByRole('button', { name: /^Continue/ }).click();
  }
  await expect(page.getByRole('progressbar', { name: 'Step 3 of 6' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('progressbar', { name: 'Step 3 of 6' })).toBeVisible();
  await page.getByRole('button', { name: /Back/ }).first().click();
  await expect(page.getByLabel('Address line 1')).toHaveValue('24 Willow Lane');
});

test('browser Back on the first step never shows a blank page', async ({ page }) => {
  await openQuote(page);
  await page.getByRole('button', { name: /Fill with Willow Bakery/ }).click();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Step 2 of 6' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('progressbar', { name: 'Step 1 of 6' })).toBeVisible();
  // One more Back either leaves the app (the entry before it) or shows a real screen, never a blank app page.
  await page.goBack();
  if (page.url().startsWith('http://localhost')) {
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
});

test('a corrupt or outdated saved state starts fresh instead of a blank page', async ({ page }) => {
  await openQuote(page);
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ version: 1, view: 'questions', step: 'x', answers: {}, card: {} })), STORAGE_KEY);
  await page.reload();
  // Starting fresh means the landing film again, then step 1.
  await page.getByRole('button', { name: /Get a quote/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Step 1 of 6' })).toBeVisible();
  await page.evaluate(k => localStorage.setItem(k, '{not json'), STORAGE_KEY);
  await page.reload();
  await page.getByRole('button', { name: /Get a quote/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Step 1 of 6' })).toBeVisible();
});

test('employees must be a plain number (0x2 and 2e0 are rejected)', async ({ page }) => {
  await getFirstQuote(page);
  await page.getByRole('button', { name: 'Change answers' }).click();
  const sheet = page.getByRole('dialog');
  for (const bad of ['0x2', '2e0']) {
    await sheet.getByLabel('Employees').fill(bad);
    await sheet.getByRole('button', { name: 'Update my quote' }).click();
    await expect(sheet.locator('.field-error')).toBeVisible();
  }
});

test('activity search: typing shows exact and suggested matches, and a pick moves on', async ({ page }) => {
  await openQuote(page);
  const search = page.getByRole('combobox', { name: 'Business activity' });
  await search.fill('bak');
  const list = page.getByRole('listbox', { name: 'Business activities' });
  await expect(list.getByRole('group', { name: 'Exact' }).getByRole('option', { name: 'Bakery', exact: true })).toBeVisible();
  await expect(list.getByRole('group', { name: 'Suggested' }).getByRole('option', { name: 'Patisserie' })).toBeVisible();
  await search.press('Enter');
  await expect(search).toHaveValue('Bakery');
  await page.getByLabel('Business name').fill('Willow Bakery');
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Step 2 of 6' })).toBeVisible();
});

test('a field left empty shows its error when you click away, and clears when you go back to a field', async ({ page }) => {
  await openQuote(page);
  const name = page.getByLabel('Business name');
  await name.click();
  await page.locator('.build-head').click({ position: { x: 5, y: 5 } });
  await expect(page.getByText('Required field.')).toBeVisible();
  await page.getByLabel('What you sell').click();
  await expect(page.getByText('Required field.')).toHaveCount(0);
});

test('Not now on the first question returns to the landing mosaic and keeps what was typed; later steps say Back', async ({ page }) => {
  await openQuote(page);
  await page.getByLabel('Business name').fill('Willow Bakery');
  await page.getByRole('button', { name: 'Not now' }).click();
  await page.getByRole('button', { name: /Get a quote/ }).first().click();
  await expect(page.getByRole('progressbar', { name: 'Step 1 of 6' })).toBeVisible();
  await expect(page.getByLabel('Business name')).toHaveValue('Willow Bakery');
  await page.getByRole('button', { name: /Fill with Willow Bakery/ }).click();
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Step 2 of 6' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Not now' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeVisible();
});

test('the progress bar follows the page you are on, going back too', async ({ page }) => {
  await openQuote(page);
  for (let i = 1; i <= 2; i++) {
    await page.getByRole('button', { name: /Fill with Willow Bakery/ }).click();
    await page.getByRole('button', { name: /^Continue/ }).click();
  }
  await expect(page.getByRole('progressbar', { name: 'Step 3 of 6' })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('progressbar', { name: 'Step 2 of 6' })).toBeVisible();
  await expect(page.getByText('2/6')).toBeVisible();
});
