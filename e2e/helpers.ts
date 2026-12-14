import { expect, type Page } from '@playwright/test';

export const STORAGE_KEY = 'willow-quote:v1';

/** Open the site and start from the landing film's Get a quote, as a visitor would. */
export async function openQuote(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Get a quote/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Step 1 of 5' })).toBeVisible();
}

/** Fill the page you're on with the quick button beside Demo. */
export async function fillDemo(page: Page) {
  await page.getByRole('button', { name: 'Fill with answers', exact: true }).click();
}

/** Fill every step with the demo answers and get the first quote (2 employees, £65). */
export async function getFirstQuote(page: Page) {
  await openQuote(page);
  for (let i = 1; i <= 4; i++) {
    await expect(page.getByRole('progressbar', { name: `Step ${i} of 5` })).toBeVisible();
    await fillDemo(page);
    await page.getByRole('button', { name: /^Continue/ }).click();
  }
  await page.getByRole('button', { name: /Get my quote/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your quote is ready' })).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.price-hero, main').first()).toContainText('£65');
}

/** Open the edit sheet from the quote and set the employee count. */
export async function changeEmployees(page: Page, value: string) {
  await page.getByRole('button', { name: 'Change answers' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Employees').fill(value);
  await sheet.getByRole('button', { name: 'Update my quote' }).click();
}

export async function armFailure(page: Page, label: string) {
  await page.getByRole('button', { name: /^Demo/ }).click();
  await page.getByRole('switch', { name: new RegExp(label) }).check();
  await page.getByRole('button', { name: /^Demo/ }).click();
}

export async function acceptAndGoToCheckout(page: Page) {
  await page.getByRole('button', { name: /Review and accept/ }).click();
  await page.getByRole('checkbox', { name: /accept this quote/ }).check();
  await page.getByRole('button', { name: /Continue to payment/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Pay your first/ })).toBeVisible();
}

export async function fillCard(page: Page, number: string) {
  await page.getByLabel('Name on card').fill('Alex Morgan');
  await page.getByLabel('Card number').fill(number);
  await page.getByLabel('Expiry').fill('12/28');
  await page.getByLabel('CVC').fill('123');
}

export async function ledger(page: Page) {
  return page.evaluate(k => JSON.parse(localStorage.getItem(k) ?? '{}').ledger, STORAGE_KEY);
}
