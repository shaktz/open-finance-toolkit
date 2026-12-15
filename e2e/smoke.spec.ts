import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { pages } from '../src/data/pages';
import { toolPath, tools } from '../src/data/tools';

const base = '/tools';
const ready = tools.filter((tool) => tool.status === 'available');
const paths = [
  '/',
  ...ready.map(toolPath),
  ...pages.map((page) => `/${page.slug}/`),
  '/beta-calculator/',
  '/no-such-page/',
];

/** Records console errors and any request to another site. */
function watch(page: Page, origin: string) {
  const problems: string[] = [];
  const requests: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('request', (request) => {
    requests.push(`${request.url()} ${request.postData() ?? ''}`);
    if (!request.url().startsWith(origin)) problems.push(request.url());
  });
  return { problems, requests };
}

const result = (page: Page) => page.locator('[aria-live="polite"]');

test.use({ timezoneId: 'America/New_York', locale: 'en-US' });

for (const path of paths) {
  test(`${path} loads directly, is accessible and fits the screen`, async ({ page, baseURL }) => {
    const { problems } = watch(page, baseURL ?? '');
    await page.goto(base + path);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Loading the calculator')).toHaveCount(0);
    for (const summary of await page.locator('summary').all()) await summary.click();

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual(
      [],
    );
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    expect(problems).toEqual([]);
  });
}

test('each finished page has its own title and address for search engines', async ({ page }) => {
  for (const tool of ready) {
    const html = await (await page.request.get(base + toolPath(tool))).text();
    expect(html).toContain(`<title>${tool.name.replaceAll('&', '&amp;')} |`);
    expect(html).toContain(`href="https://meedhimoney.com/tools${toolPath(tool)}"`);
  }
});

test('search and category filters narrow the list', async ({ page }) => {
  await page.goto(`${base}/`);
  await page.getByLabel('Find a tool').fill('vat');
  await expect(page.getByRole('heading', { level: 3 })).toHaveText([
    'GST, VAT & Sales Tax Calculator',
  ]);
  await page.getByRole('button', { name: 'Personal Finance' }).click();
  await expect(page.getByRole('status')).toContainText('No tools match');
  await page.getByLabel('Find a tool').fill('');
  await expect(page.getByRole('heading', { level: 3 })).toHaveCount(4);
  await page.getByRole('link', { name: 'Loan EMI & Prepayment Calculator' }).click();
  await expect(page).toHaveURL(`${base}/loan-emi-and-prepayment-calculator/`);
  await expect(page.getByRole('main')).toBeFocused();
  await page.goBack();
  await expect(page.getByLabel('Find a tool')).toBeVisible();
});

test('percentage', async ({ page }) => {
  await page.goto(`${base}/percentage-calculator/`);
  await expect(result(page)).toContainText('225');
  await page
    .getByLabel('What do you want')
    .selectOption({ label: 'Percentage increase or decrease' });
  await page.getByLabel('Starting value').fill('100');
  await page.getByLabel('New value').fill('80');
  await expect(result(page)).toContainText('20% decrease');
  await page.getByLabel('Starting value').fill('0');
  await expect(result(page)).toContainText('cannot be zero');
});

test('discount', async ({ page }) => {
  await page.goto(`${base}/discount-calculator/`);
  await page.getByLabel('Extra discount').fill('10');
  await page.getByLabel('Tax added').fill('5');
  await expect(result(page)).toContainText('$1,512.00');
  await page.getByLabel('Fixed amount').check();
  await page.getByLabel('Discount', { exact: true }).fill('9999');
  await expect(result(page)).toContainText('cannot be more than the price');
});

test('sales tax follows the chosen country', async ({ page }) => {
  await page.goto(`${base}/gst-vat-sales-tax-calculator/`);
  // No national rate in the US, so no result until one is typed.
  await expect(result(page)).toContainText('Fix the marked fields');
  await page.getByLabel('Country').selectOption('IN');
  await expect(result(page)).toContainText('₹1,180.00');
  await page.getByLabel('Within one state').check();
  await expect(result(page)).toContainText('CGST');
  await expect(result(page)).toContainText('₹90.00');
  await page.getByLabel('Country').selectOption('GB');
  await page.getByLabel('Take tax out').check();
  await page.getByLabel('Amount').fill('120');
  await expect(result(page)).toContainText('£100.00');
  await page.getByLabel('Country').selectOption('AU');
  await expect(result(page)).toContainText('$1,100.00');
  await page.getByLabel('Country').selectOption('CA');
  await page.getByRole('button', { name: 'Ontario 13%' }).click();
  await expect(result(page)).toContainText('$1,130.00');
});

test('compound interest', async ({ page }) => {
  await page.goto(`${base}/compound-interest-calculator/`);
  await expect(result(page)).toContainText('$220,803.97');
  await page.getByLabel('Added every month').fill('1,000');
  await expect(result(page)).toContainText('$403,212.64');
});

test('SIP and lumpsum', async ({ page }) => {
  await page.goto(`${base}/sip-and-lumpsum-calculator/`);
  await expect(result(page)).toContainText('$224,036');
  await page.getByLabel('Rate ÷ 12 each month').check();
  await expect(result(page)).toContainText('$232,339');
});

test('loan with extra payments', async ({ page }) => {
  await page.goto(`${base}/loan-emi-and-prepayment-calculator/`);
  await expect(result(page)).toContainText('$1,550.60');
  await page.getByLabel('Extra payments').selectOption('once');
  await expect(result(page)).toContainText('$129,627.48');
  await expect(result(page)).toContainText('3 years 4 months sooner');
  await page.getByLabel('Lower the monthly payment').check();
  await expect(result(page)).toContainText('$1,387.50');
});

test('bad input shows a message, no result, and reset restores the example', async ({ page }) => {
  await page.goto(`${base}/loan-emi-and-prepayment-calculator/`);
  const amount = page.getByLabel('Loan amount');
  await amount.fill('1,5');
  await expect(amount).toHaveAccessibleDescription(/Use a dot for decimals/);
  await expect(result(page)).not.toContainText('$');
  await page.getByRole('button', { name: 'Reset to example' }).click();
  await expect(amount).toHaveValue('200000');
});

test('typed numbers never leave the page', async ({ page, baseURL }) => {
  const { problems, requests } = watch(page, baseURL ?? '');
  for (const tool of ready) {
    await page.goto(base + toolPath(tool));
    await page.getByRole('button', { name: 'Reset to example' }).waitFor();
    const before = requests.length;
    const url = page.url();
    const inputs = page.locator('main input[type="text"]');
    await inputs.first().fill('73519');
    await inputs.first().press('Enter');
    for (const summary of await page.locator('summary').all()) await summary.click();
    await page.waitForTimeout(300);

    expect(requests.slice(before)).toEqual([]);
    expect(page.url()).toBe(url);
  }
  expect(requests.join(' ')).not.toContain('73519');
  const stored = await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    cookies: document.cookie,
    databases: (await indexedDB.databases()).length,
  }));
  expect(stored).toEqual({ local: 0, session: 0, cookies: '', databases: 0 });
  expect(problems).toEqual([]);
});

test('security policy refuses outbound connections', async ({ page }) => {
  await page.goto(`${base}/`);
  // Same-origin, so only the policy (not CORS or DNS) can make this fail.
  const outcome = await page.evaluate(async () => {
    const violation = new Promise<string>((resolve) => {
      document.addEventListener('securitypolicyviolation', (e) => resolve(e.effectiveDirective));
    });
    const fetched = await fetch('/tools/icon.svg').then(
      () => true,
      () => false,
    );
    return { fetched, directive: fetched ? null : await violation };
  });
  expect(outcome).toEqual({ fetched: false, directive: 'connect-src' });
});
