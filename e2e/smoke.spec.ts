import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { pages } from '../src/data/pages';
import { toolPageTitle, toolPath, tools } from '../src/data/tools';

const base = '/tools';
const ready = tools.filter((tool) => tool.status === 'available');
const paths = [
  '/',
  ...ready.map(toolPath),
  ...pages.map((page) => `/${page.slug}/`),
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

test('country tools are accessible in every country', async ({ page }) => {
  test.slow(); // 28 accessibility scans in one test
  for (const slug of [
    'income-tax-calculator',
    'take-home-pay-calculator',
    'brokerage-trading-charges-calculator',
    'gst-vat-sales-tax-calculator',
  ]) {
    await page.goto(`${base}/${slug}/`);
    for (const country of ['IN', 'US', 'GB', 'CA', 'AU', 'EU', 'OTHER']) {
      await page.getByLabel('Country').selectOption(country);
      const { violations } = await new AxeBuilder({ page }).include('main').analyze();
      expect(violations.map((v) => `${slug} ${country} ${v.id}`)).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    }
  }
});

test('each finished page has its own title and address for search engines', async ({ page }) => {
  for (const tool of ready) {
    const html = await (await page.request.get(base + toolPath(tool))).text();
    expect(html).toContain(`<title>${toolPageTitle(tool).replaceAll('&', '&amp;')}</title>`);
    expect(html).toContain(`href="https://meedhimoney.com/tools${toolPath(tool)}"`);
  }
});

test('search and category filters narrow the list', async ({ page }) => {
  await page.goto(`${base}/`);
  await page.getByLabel('Find a tool').fill('vat');
  await expect(page.getByRole('heading', { level: 3 })).toHaveText([
    'GST, VAT & Sales Tax Calculator',
    'Invoice Maker',
  ]);
  await page.getByRole('button', { name: 'Personal Finance' }).click();
  await expect(page.getByRole('status')).toContainText('No tools match');
  await page.getByLabel('Find a tool').fill('');
  await expect(page.getByRole('heading', { level: 3 })).toHaveCount(8);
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

const defaults: [slug: string, expected: string[]][] = [
  ['emergency-fund-planner', ['$12,000.00', '$750.00']],
  ['inflation-and-purchasing-power-calculator', ['$1,790.85', '$558.39']],
  ['cagr-and-xirr-calculator', ['13.99%']],
  ['asset-allocation-calculator', ['$100,000.00', '60% (10% above)', '25% (10% below)']],
  ['retirement-planning-calculator', ['shortfall', 'Extra to invest']],
  ['position-size-calculator', ['100', '$50,000.00']],
  ['risk-to-reward-calculator', ['1 : 3', '25%']],
  ['drawdown-and-recovery-calculator', ['42.86%', '30%']],
  ['options-payoff-calculator', ['$350.00', '$105.00', 'No limit']],
  ['fd-rd-term-deposit-calculator', ['$114,888.18']],
  ['net-worth-calculator', ['$143,000.00']],
  ['debt-payoff-planner', ['1 year 9 months', '$1,256.15', '$1,518.60']],
  ['rent-vs-buy-calculator', ['$178,139', '$190,270', '$1,439']],
  ['bond-yield-calculator', ['6.694%', '6.316%']],
  ['dividend-income-calculator', ['$1,200.00', '5%']],
  ['portfolio-correlation-tool', ['Equity and Bonds', 'small sample']],
  ['beta-calculator', ['1.07', '0.9']],
  ['sharpe-ratio-calculator', ['1.38']],
  ['sortino-ratio-calculator', ['3.04']],
  ['ppf-calculator', ['₹40,68,208', '₹22,50,000', '₹43,57,051']],
  ['epf-calculator', ['₹1,37,19,134', '₹4,800', '₹2,717', '₹2,083']],
  ['nps-calculator', ['₹1,64,62,539', '₹32,925']],
  ['sukanya-samriddhi-calculator', ['₹71,82,127', 'when she is 24']],
  ['gratuity-calculator', ['₹1,38,462']],
  ['hra-calculator', ['₹1,56,000', '₹84,000']],
  ['loan-affordability-calculator', ['$219,270', '$1,700.00', '$188,946']],
  ['loan-refinance-calculator', ['$17,457', '$1,911.30', '$1,797.66', '2 years 3 months']],
  ['car-buy-vs-lease-calculator', ['leasing costs less', '$678', '$17,378', '$16,700']],
  ['monthly-budget-planner', ['$650.00', '51.3%', '$50 above plan']],
  ['bill-and-trip-splitter', ['$450.00', 'Chris pays Asha', '$100.00', 'Ben pays Asha', '$70.00']],
  ['regular-withdrawal-calculator', ['20 years 3 months', '$2,630.10']],
  ['early-retirement-calculator', ['51', '$1,000,000', '21 years 1 month']],
  ['average-share-price-calculator', ['$46.77', '$1,220.00', '17.39%']],
  ['life-insurance-calculator', ['$639,204', '$599,204']],
  ['freelance-rate-calculator', ['$74.78', '$86,000']],
  ['profit-margin-and-break-even-calculator', ['334', '534']],
  ['invoice-maker', ['$1,000.00']],
  ['portfolio-rebalancing-tool', ['Reduce by $10,000.00', 'Add $8,000.00', 'Add $2,000.00']],
];

for (const [slug, expected] of defaults) {
  test(`${slug} shows its worked result`, async ({ page }) => {
    await page.goto(`${base}/${slug}/`);
    for (const text of expected) await expect(result(page)).toContainText(text);
  });
}

test('savings goal and education loan examples', async ({ page }) => {
  await page.goto(`${base}/savings-goal-calculator/`);
  await page.getByLabel('Goal amount').fill('500000');
  await page.getByLabel('Saved so far').fill('50000');
  await page.getByLabel('Assumed return').fill('8');
  await expect(result(page)).toContainText('$5,847.36');

  await page.goto(`${base}/education-loan-calculator/`);
  await page.getByLabel('Loan amount').fill('1000000');
  await page.getByLabel('Interest rate').fill('10');
  await expect(result(page)).toContainText('$16,518.84');
  await page.getByLabel('Interest before repayment').selectOption('paid');
  await expect(result(page)).toContainText('$13,215.07');
});

test('second modes: XIRR, value list, recurring deposit', async ({ page }) => {
  await page.goto(`${base}/cagr-and-xirr-calculator/`);
  await page.getByLabel('Several dated amounts').check();
  await expect(result(page)).toContainText('$19,500.00');
  await page.getByRole('button', { name: 'Remove cash flow 4' }).click();
  await page.getByLabel('Amount', { exact: true }).nth(2).fill('-5');
  await expect(result(page)).toContainText('at least one');

  await page.goto(`${base}/drawdown-and-recovery-calculator/`);
  await page.getByLabel('A list of values').check();
  await expect(result(page)).toContainText('18.75%');

  await page.goto(`${base}/fd-rd-term-deposit-calculator/`);
  await page.getByLabel('Monthly deposits').check();
  await expect(result(page)).toContainText('$129,098.90');
});

test('currency needs a typed rate and drops it when the pair changes', async ({ page }) => {
  await page.goto(`${base}/currency-converter/`);
  await expect(result(page)).toContainText('Enter today’s exchange rate');
  await page.getByLabel('Exchange rate').fill('90');
  await expect(result(page)).toContainText(/INR\s9,000\.00/);
  await page.getByLabel('From').selectOption('GBP');
  await expect(page.getByLabel('Exchange rate')).toHaveValue('');
});

test('rows can be added and bad rows block the result', async ({ page }) => {
  await page.goto(`${base}/portfolio-rebalancing-tool/`);
  await page.getByRole('button', { name: 'Add holding' }).click();
  await expect(result(page)).toContainText('Fix the marked fields');
  const row = page.getByRole('group', { name: 'Holding 4' });
  await row.getByLabel('Name').fill('Cash');
  await row.getByLabel('Value now').fill('0');
  await row.getByLabel('Target').fill('5');
  await expect(result(page)).toContainText('They add up to 105%');
});

test('Monte Carlo runs on request and marks old results', async ({ page }) => {
  await page.goto(`${base}/monte-carlo-retirement-simulator/`);
  await expect(result(page)).toContainText('Run the simulation');
  const run = page.getByRole('button', { name: 'Run simulation' });
  await run.click();
  await expect(result(page)).toContainText(/\d+%/);
  const first = await result(page).innerText();
  await page.getByLabel('Savings now').fill('5');
  await expect(result(page)).toContainText('numbers changed');
  await page.getByLabel('Savings now').fill('100000');
  await run.click();
  expect(await result(page).innerText()).toBe(first);
});

test('files are read and saved on the device without any request', async ({ page, baseURL }) => {
  const { problems, requests } = watch(page, baseURL ?? '');
  await page.goto(`${base}/beta-calculator/`);
  await page.getByLabel('Returns in %').waitFor();
  const before = requests.length;
  await page.getByLabel('open a CSV file').setInputFiles({
    name: 'returns.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Date,Mine,Index\n2025-01,2,1\n2025-02,4,2\n2025-03,-6,-3\n2025-04,,1\n'),
  });
  await expect(result(page)).toContainText('1 incomplete rows');
  await expect(result(page)).toContainText('moved about 2%');
  expect(requests.slice(before)).toEqual([]);

  await page.goto(`${base}/net-worth-calculator/`);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save as a CSV file' }).click();
  expect((await download).suggestedFilename()).toBe('net-worth.csv');
  expect(problems.filter((problem) => !problem.startsWith('blob:'))).toEqual([]);
});

test('income tax uses each country’s rules', async ({ page }) => {
  await page.goto(`${base}/income-tax-calculator/`);
  await page.getByLabel('Income for the year').fill('121800');
  await expect(result(page)).toContainText('$17,966.00');
  await page.getByLabel('Country').selectOption('IN');
  await page.getByLabel('Old', { exact: true }).check();
  await page.getByLabel('Salary or pension').fill('0');
  await page.getByLabel('Other income').fill('5100000');
  await expect(result(page)).toContainText('₹14,69,000.00');
  await page.getByLabel('Country').selectOption('GB');
  await page.getByLabel('Income for the year').fill('60000');
  await expect(result(page)).toContainText('£11,432.00');
  await page.getByLabel('Country').selectOption('CA');
  await expect(result(page)).toContainText('Federal income tax');
  await page.getByLabel('Country').selectOption('AU');
  await page.getByLabel('Income for the year').fill('100000');
  await expect(result(page)).toContainText('$22,520.00');
  await page.getByLabel('Country').selectOption('EU');
  await expect(page.getByText('This calculator covers India')).toBeVisible();
});

test('take-home pay', async ({ page }) => {
  await page.goto(`${base}/take-home-pay-calculator/`);
  // 75,000 single: 7,670 federal tax, 4,650 Social Security, 1,087.50 Medicare.
  await expect(result(page)).toContainText('$61,592.50');
  await page.getByLabel('Country').selectOption('IN');
  await expect(result(page)).toContainText('₹85,596');
  await page.getByLabel('Country').selectOption('GB');
  await page.getByLabel('Yearly pay').fill('60000');
  await expect(result(page)).toContainText('£45,357.40');
  for (const country of ['CA', 'AU']) {
    await page.getByLabel('Country').selectOption(country);
    await expect(result(page)).toContainText('Share of pay you keep');
  }
});

test('trading charges', async ({ page }) => {
  await page.goto(`${base}/brokerage-trading-charges-calculator/`);
  await page.getByLabel('From 1 January 2027').check();
  await expect(result(page)).toContainText('SEC fee');
  await page.getByLabel('Country').selectOption('IN');
  await page.getByLabel('No brokerage').check();
  await expect(result(page)).toContainText('₹232.86');
  await expect(result(page)).toContainText('₹9,767.14');
  await page.getByLabel('What are you trading?').selectOption('options');
  await expect(page.getByLabel('Exchange charge')).toHaveValue('0.03553');
  await page.getByLabel('Country').selectOption('GB');
  await expect(result(page)).toContainText('£500.00');
  await page.getByLabel('Country').selectOption('AU');
  await expect(result(page)).toContainText('only the fees and taxes you type');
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

for (const tool of ready) {
  test(`${tool.slug} keeps typed numbers on the page`, async ({ page, baseURL }) => {
    const { problems, requests } = watch(page, baseURL ?? '');
    await page.goto(base + toolPath(tool));
    await page.getByRole('button', { name: 'Reset to example' }).waitFor();
    const before = requests.length;
    const url = page.url();
    const input = page.locator('main input[type="text"], main textarea').first();
    await input.fill('73519');
    await input.press('Enter');
    for (const summary of await page.locator('summary').all()) await summary.click();
    await page.waitForTimeout(300);

    expect(requests.slice(before)).toEqual([]);
    expect(page.url()).toBe(url);
    const stored = await page.evaluate(async () => ({
      local: localStorage.length,
      session: sessionStorage.length,
      cookies: document.cookie,
      databases: (await indexedDB.databases()).length,
    }));
    expect(stored).toEqual({ local: 0, session: 0, cookies: '', databases: 0 });
    expect(problems).toEqual([]);
  });
}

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

test('the coffee button is at the top of each page and under each result', async ({ page }) => {
  const coffee = page.getByRole('link', { name: /Buy me a coffee.*new tab/ });
  await page.goto(`${base}/`);
  await expect(page.getByRole('banner').getByRole('link', { name: /coffee/ })).toHaveAttribute(
    'href',
    'https://buymeacoffee.com/shaktz',
  );
  await page.goto(`${base}/percentage-calculator/`);
  await expect(page.getByRole('main').getByRole('link', { name: /coffee/ })).toBeVisible();
  await expect(coffee).toHaveCount(2);
});

test('the goal finder leads through the tools in order', async ({ page }) => {
  await page.goto(`${base}/`);
  await page.getByRole('button', { name: 'Buy a home' }).click();
  await expect(page.getByText('Should I rent or buy?')).toBeInViewport();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.getByRole('listitem').getByRole('link', { name: 'Rent vs Buy' }).first().click();
  const steps = page.getByRole('navigation', { name: 'Your steps' });
  await expect(steps).toContainText('step 1 of 5');
  await steps.getByRole('link', { name: 'Loan Affordability Calculator' }).click();
  await expect(steps).toContainText('step 2 of 5');
  await steps.getByRole('link', { name: 'Buy a home' }).click();
  await expect(page.getByRole('button', { name: 'Buy a home' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('link', { name: 'Percentage Calculator' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Percentage Calculator');
  await expect(steps).toHaveCount(0);
});

test('splitter follows who shares each cost', async ({ page }) => {
  await page.goto(`${base}/bill-and-trip-splitter/`);
  const dinner = page.getByRole('group', { name: 'Cost 2' });
  for (const name of ['Asha', 'Ben', 'Chris']) await dinner.getByLabel(name).uncheck();
  await expect(result(page)).toContainText('at least one person');
  await dinner.getByLabel('Ben').check();
  await dinner.getByLabel('Paid by').selectOption({ label: 'Ben' });
  // Hotel 100 each, museum 30 for Ben and Chris, and Ben's dinner is his own.
  await expect(result(page)).toContainText('$130.00');
  await page.getByRole('button', { name: 'Remove person 1' }).click();
  await expect(dinner.getByLabel('Asha')).toHaveCount(0);
  await expect(result(page)).toContainText('$450.00');
});

test('share average, margin and budget modes', async ({ page }) => {
  await page.goto(`${base}/average-share-price-calculator/`);
  await page.getByLabel('How many more to buy').check();
  await expect(result(page)).toContainText('102.1429');
  await page.getByLabel('Average price you want').fill('60');
  await expect(result(page)).toContainText('Choose a target between');
  await page.goto(`${base}/profit-margin-and-break-even-calculator/`);
  await page.getByLabel('What do you want').selectOption('margin');
  await expect(result(page)).toContainText('60%');
  await page.getByLabel('What do you want').selectOption('price');
  await expect(result(page)).toContainText('$16.67');
  await page.goto(`${base}/monthly-budget-planner/`);
  await page.getByLabel('Savings', { exact: true }).fill('10');
  await expect(result(page)).toContainText('adds up to 90%');
});

test('the invoice adds tax by country and prints alone', async ({ page }) => {
  await page.goto(`${base}/invoice-maker/`);
  await page.getByLabel('Country').selectOption('IN');
  for (const index of [0, 1]) await page.getByLabel('Tax rate').nth(index).fill('18');
  await page.getByLabel('Discount on everything').fill('10');
  const sheet = page.getByRole('region', { name: 'Invoice preview' });
  await expect(sheet).toContainText('GST 18% on ₹900.00');
  await expect(sheet).toContainText('₹1,062.00');
  const printed = await page.evaluate(() => {
    let title = '';
    window.print = () => {
      title = document.title;
    };
    [...document.querySelectorAll('button')]
      .find((button) => button.textContent.includes('PDF'))
      ?.click();
    return { title, after: document.title };
  });
  expect(printed.title).toBe('Invoice INV-001');
  expect(printed.after).toContain('Invoice Maker');
  await page.emulateMedia({ media: 'print' });
  await expect(sheet).toBeVisible();
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(page.getByRole('contentinfo')).toBeHidden();
  await expect(page.getByLabel('Invoice number')).toBeHidden();
});

test('India tools follow the choices and their limits', async ({ page }) => {
  await page.goto(`${base}/ppf-calculator/`);
  await page.getByLabel('When do you deposit?').selectOption('march');
  await expect(result(page)).toContainText('₹37,98,514');
  await page.goto(`${base}/epf-calculator/`);
  await page.getByLabel('PF is taken on').selectOption('ceiling');
  await expect(result(page)).toContainText('₹51,50,303');
  await page.goto(`${base}/nps-calculator/`);
  await page.getByLabel('Share used to buy a pension').fill('20');
  await expect(result(page)).toContainText('taxable');
  await page.getByLabel('Government', { exact: true }).check();
  await expect(result(page)).toContainText('At least 40%');
  await page.goto(`${base}/gratuity-calculator/`);
  await page.getByLabel('Full years worked').fill('3');
  await expect(result(page)).toContainText('at least 5 years');
  await page.getByLabel('Why is the job ending?').selectOption('fixed-term');
  await expect(result(page)).toContainText('₹69,231');
});

test('each result mentions the app once, and the tab keeps the search title', async ({ page }) => {
  await page.goto(`${base}/debt-payoff-planner/`);
  const app = page.getByRole('main').getByRole('link', { name: 'Try Meedhimoney for Windows' });
  await expect(app).toHaveCount(1);
  await expect(app).toHaveAttribute('href', 'https://meedhimoney.com/');
  await expect(page).toHaveTitle('Debt Payoff Calculator: Snowball vs Avalanche | Meedhimoney');
});
