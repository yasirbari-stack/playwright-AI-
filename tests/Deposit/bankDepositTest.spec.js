import { test, expect } from '@playwright/test';

import { LoginPage } from '../../pages/LoginPage.js';
import { OverviewPage } from '../../pages/OverviewPage.js';
import { testUsers } from '../../data/testData.js';
import { DepositPage } from '../../pages/DepositPage.js';

const user = testUsers.overviewPageTest;

let page;
let context;

test.describe('bank Page Tests', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.acceptCookies();
    await loginPage.loginWithUser(user.email, user.password);
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('Verify AED, EUR, USD labels are displayed on Bank Transfer button', async () => {
    test.setTimeout(180000);

    const overview = new OverviewPage(page);

    // Navigate: Overview → Deposit
    await overview.clickDeposit();

    // Verify currency labels on the Bank Transfer button
    const bankTransferSection = page.getByText('Bank Transfer', { exact: true }).locator('..');
    await expect(bankTransferSection.getByText('AED')).toBeVisible();
    await expect(bankTransferSection.getByText('EUR')).toBeVisible();
    await expect(bankTransferSection.getByText('USD')).toBeVisible();
  });

  test('Verify Amount to be deposit calculation for bank deposit  for USD', async () => {
    test.setTimeout(180000);

    const overview = new OverviewPage(page);
    const depositPage = new DepositPage(page);

    // Navigate back to overview first
    await overview.navigateToOverview();
    await page.waitForTimeout(1000);

    // Set up API interception BEFORE navigation triggers the call
    const ratesPromise = depositPage.captureRatesFromAPI();

    // Navigate: Overview → Deposit → Bank Transfer
    await overview.clickDeposit();
    await page.getByText('Bank Transfer', { exact: true }).click();

    await ratesPromise;

    // --- USD ---
    await depositPage.selectCoin('USD');
    await depositPage.enterAmount(100);
    await depositPage.verifyCalculation();
  });

  test('Verify Amount to be deposit calculation for bank deposit  for EUR', async () => {
    test.setTimeout(180000);

    const overview = new OverviewPage(page);
    const depositPage = new DepositPage(page);

    // Navigate back to overview first
    await overview.navigateToOverview();
    await page.waitForTimeout(1000);

    // Set up API interception BEFORE navigation triggers the call
    const ratesPromise = depositPage.captureRatesFromAPI();

    // Navigate: Overview → Deposit → Bank Transfer
    await overview.clickDeposit();
    await page.getByText('Bank Transfer', { exact: true }).click();

    await ratesPromise;

    // --- EUR ---
    await depositPage.selectCoin('EUR');
    await depositPage.enterAmount(200);
    await depositPage.verifyCalculation();
  });

  test('Verify Amount to be deposit calculation for bank deposit  for AED', async () => {
    test.setTimeout(180000);

    const overview = new OverviewPage(page);
    const depositPage = new DepositPage(page);

    // Navigate back to overview first
    await overview.navigateToOverview();
    await page.waitForTimeout(1000);

    // Set up API interception BEFORE navigation triggers the call
    const ratesPromise = depositPage.captureRatesFromAPI();

    // Navigate: Overview → Deposit → Bank Transfer
    await overview.clickDeposit();
    await page.getByText('Bank Transfer', { exact: true }).click();

    await ratesPromise;

    // --- AED ---
    await depositPage.selectCoin('AED');
    await depositPage.enterAmount(300);
    await depositPage.verifyCalculation();
  });

  
  
});
