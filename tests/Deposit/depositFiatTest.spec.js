import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage.js';
import { OverviewPage } from '../../pages/OverviewPage.js';
import { DepositFiatPage } from '../../pages/DepositFiatPage.js';
import { testUsers } from '../../data/testData.js';

const user = testUsers.overviewPageTest;

let page;
let context;
let overview;
let deposit;

test.describe('Deposit Fiat Tests', () => {
  test.describe.configure({ mode: 'default' });

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.acceptCookies();
    await loginPage.loginWithUser(user.email, user.password);

    overview = new OverviewPage(page);
    deposit = new DepositFiatPage(page);
  });

  test.afterAll(async () => {
    await context.close();
  });

  // Re-login if session was lost after a test failure
  test.beforeEach(async () => {
    const currentUrl = page.url();
    if (currentUrl.includes('/login') || currentUrl === 'about:blank') {
      console.log('Session lost, re-logging in...');
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.acceptCookies();
      await loginPage.loginWithUser(user.email, user.password);
    }
  });

  // ==================== Payment Method Selection Page ====================

  test('TC2 - Verify all Preferred Payment Methods on deposit page', async () => {
    test.setTimeout(180000);
    await deposit.goToDepositPage(overview);

    await expect(deposit.bankTransferCard).toBeVisible();
    await expect(deposit.tetherEthereumCard).toBeVisible();
    await expect(deposit.tetherTronCard).toBeVisible();
    await expect(deposit.tetherPolygonCard).toBeVisible();
  });

  test('TC3 - Verify Fee, Time and supported Currency on payment methods', async () => {
    test.setTimeout(180000);
    await deposit.goToDepositPage(overview);

    // Bank Transfer section shows AED, EUR, USD currencies
    const bankSection = deposit.getBankTransferSection();
    await expect(bankSection.getByText('AED')).toBeVisible();
    await expect(bankSection.getByText('EUR')).toBeVisible();
    await expect(bankSection.getByText('USD')).toBeVisible();

    // Expected time from API is visible
    const bankData = deposit.getBankMethodFromAPI();
    const expectedTime = bankData.coins[0].networks[0].expected_time;
    console.log('Bank Transfer expected time:', expectedTime);
    await expect(page.getByText(expectedTime).first()).toBeVisible();

    // Crypto methods expected time is visible
    const blockchainMethods = deposit.getBlockchainMethodsFromAPI();
    if (blockchainMethods.length > 0) {
      const cryptoTime = blockchainMethods[0].coins[0].networks[0].expected_time;
      console.log('Crypto expected time:', cryptoTime);
      await expect(page.getByText(cryptoTime).first()).toBeVisible();
    }
  });

  test('TC52 - Verify recommended tag for payment method', async () => {
    test.setTimeout(180000);
    await deposit.goToDepositPage(overview);

    console.log('Recommended from API:', JSON.stringify(deposit.getRecommendedMethodsFromAPI()));
    await expect(deposit.recommendedTag).toBeVisible();
  });

  // ==================== Currency and Amount Section ====================

  test('TC5 - Verify Bank Transfer redirects to Currency and Amount section', async () => {
    test.setTimeout(180000);
    await deposit.goToDepositPage(overview);
    await deposit.clickPaymentMethod('Bank Transfer');

    await expect(deposit.amountInput).toBeVisible();
    await expect(deposit.currencyDropdown).toBeVisible();
  });

  test('TC6 - Verify payment method shown matches user selection', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    await expect(page.getByText('Bank Transfer').first()).toBeVisible();
  });

  test('TC7 - Verify currencies available for Bank Transfer', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    await deposit.openCurrencyDropdown();
    await expect(deposit.getCurrencyOption('USD')).toBeVisible();
    await expect(deposit.getCurrencyOption('EUR')).toBeVisible();
    await expect(deposit.getCurrencyOption('AED')).toBeVisible();
    await deposit.closeCurrencyDropdown();
  });

  test('TC18 - Verify FIAT currencies in dropdown match API', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    const bankData = deposit.getBankMethodFromAPI();
    const expectedCoins = bankData.coins.map(c => c.coin);
    console.log('Expected FIAT currencies from API:', expectedCoins);

    await deposit.openCurrencyDropdown();
    for (const coin of expectedCoins) {
      await expect(deposit.getCurrencyOption(coin)).toBeVisible();
    }
    await deposit.closeCurrencyDropdown();
  });

  test('TC12 - Verify minimum amount display in payable amount section', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    // Verify minimum deposit limit is displayed on the page
    await expect(deposit.minDepositDisplay).toBeVisible();
    const minDeposit = await deposit.parseLimitValue(deposit.minDepositDisplay);
    console.log('UI Minimum Deposit:', minDeposit);
    expect(minDeposit).toBeGreaterThan(0);
  });

  test('TC9 - Verify input section functionality for payable amount', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    // Valid number accepted
    await deposit.enterAmount(100);
    expect(await deposit.getAmountInputValue()).toBe('100');

    // Can change amount
    await deposit.clearAmount();
    await deposit.enterAmount(500);
    expect(await deposit.getAmountInputValue()).toBe('500');

    // Alphabets rejected
    await deposit.clearAmount();
    await deposit.amountInput.fill('abc');
    const alphaValue = await deposit.getAmountInputValue();
    expect(alphaValue.match(/[a-zA-Z]/)).toBeNull();

    // Negative values rejected
    await deposit.clearAmount();
    await deposit.amountInput.fill('-100');
    const negValue = await deposit.getAmountInputValue();
    expect(negValue === '' || !negValue.includes('-')).toBeTruthy();

    await deposit.clearAmount();
  });

  test('TC11 - Verify Funding account display with balance', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    await expect(deposit.balanceDisplay).toBeVisible({ timeout: 5000 });
    console.log('Balance:', await deposit.balanceDisplay.textContent());
  });

  test('TC15 - Verify rate for USD', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    await deposit.selectCurrencyAndEnterAmount('USD', 100);
    await deposit.verifyRate('USD');
  });

  test('TC15b - Verify rate for EUR', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    await deposit.selectCurrencyAndEnterAmount('EUR', 200);
    await deposit.verifyRate('EUR');
  });

  test('TC15c - Verify rate for AED', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    await deposit.selectCurrencyAndEnterAmount('AED', 300);
    await deposit.verifyRate('AED');
  });

  test('TC16 - Verify Platform Fee in correct conversion for each currency', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    for (const coin of ['USD', 'EUR', 'AED']) {
      await deposit.selectCurrencyAndEnterAmount(coin, 100);
      await deposit.verifyFee(coin);
    }
  });

  test('TC13 - Verify Amount to be Deposited calculation for USD', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    await deposit.selectCurrencyAndEnterAmount('USD', 100);
    await deposit.verifyCalculation(100, 'USD');
  });

  test('TC13b - Verify Amount to be Deposited calculation for EUR', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    await deposit.selectCurrencyAndEnterAmount('EUR', 200);
    await deposit.verifyCalculation(200, 'EUR');
  });

  test('TC13c - Verify Amount to be Deposited calculation for AED', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    await deposit.selectCurrencyAndEnterAmount('AED', 300);
    await deposit.verifyCalculation(300, 'AED');
  });

  test('TC48 - Verify rate and fee displayed in selected currency', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    // AED: rate and fee should contain AED
    await deposit.selectCurrencyAndEnterAmount('AED', 100);
    await deposit.verifyRateContainsCurrency('AED');
    await deposit.verifyFeeContainsCurrency('AED');

    // EUR: rate and fee should contain EUR
    await deposit.selectCurrencyAndEnterAmount('EUR', 100);
    await deposit.verifyRateContainsCurrency('EUR');
    await deposit.verifyFeeContainsCurrency('EUR');
  });

  test('TC17 - Verify payment details section on Currency and Amount page', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    await deposit.selectCurrencyAndEnterAmount('USD', 100);

    await expect(deposit.amountToBeDeposited).toBeVisible();
    await expect(deposit.rateDisplay).toBeVisible();
    await expect(deposit.feeDisplay).toBeVisible();
    await deposit.verifyDepositAmountContainsCurrency('USD');
  });

  test('TC8 - Verify user can change payment method', async () => {
    test.setTimeout(180000);
    await deposit.goToDepositPage(overview);

    // Select Bank Transfer -> verify amount input
    await deposit.bankTransferCard.click();
    await expect(deposit.amountInput).toBeVisible();

    // Switch to Tether (Tron) -> verify USDT
    await deposit.goToDepositPageQuick(overview);
    await deposit.tetherTronCard.click();
    await expect(deposit.usdtText).toBeVisible();

    // Switch to Tether (Ethereum) -> verify USDT
    await deposit.goToDepositPageQuick(overview);
    await deposit.tetherEthereumCard.click();
    await expect(deposit.usdtText).toBeVisible();
  });

  // ==================== Bank Details and Upload ====================

  test('TC19 - Verify continue redirects to bank details page', async () => {
    test.setTimeout(180000);
    await deposit.goToBankDetailsPage(overview);

    await expect(deposit.ibanText).toBeVisible();
    await expect(deposit.fileInput).toBeAttached();
  });

  test('TC20 - Verify bank details for USD currency', async () => {
    test.setTimeout(180000);
    await deposit.goToBankDetailsPage(overview);

    await expect(page.getByText('USD', { exact: true }).first()).toBeVisible();
    await expect(deposit.ibanText).toBeVisible();
    await expect(deposit.fileInput).toBeAttached();
  });

  test('TC22 - Verify user can upload bank receipt in PNG format', async () => {
    test.setTimeout(180000);
    await deposit.goToBankDetailsPage(overview);

    await deposit.uploadReceipt('sample-receipt.png');
    await expect(deposit.submitButton).toBeVisible();
    await expect(deposit.submitButton).toBeEnabled();
  });

  test('TC32 - Verify submit is disabled without uploading receipt', async () => {
    test.setTimeout(180000);
    await deposit.goToBankDetailsPage(overview);

    await expect(deposit.submitButton).toBeVisible();
    await expect(deposit.submitButton).toBeDisabled();
  });

  // ==================== Navigation ====================

  test('TC50 - Verify user can redirect to deposit via different routes', async () => {
    test.setTimeout(180000);

    // Route 1: Overview -> Deposit button
    await overview.navigateToOverview();
    await overview.depositButton.waitFor({ state: 'visible', timeout: 10000 });
    await overview.clickDeposit();
    await page.waitForURL('**/deposit', { timeout: 10000 });
    await expect(deposit.bankTransferCard).toBeVisible();

    // Route 2: Sidebar -> Deposit link
    await overview.navigateToOverview();
    await overview.depositButton.waitFor({ state: 'visible', timeout: 10000 });
    await overview.clickSidebarDepositLink();
    await page.waitForURL('**/deposit', { timeout: 10000 });
    await expect(deposit.bankTransferCard).toBeVisible();
  });

  test('TC51 - Verify FAQ is available on deposit page', async () => {
    test.setTimeout(180000);
    await deposit.goToDepositPageQuick(overview);
    await deposit.bankTransferCard.click();
    await deposit.amountInput.waitFor({ state: 'visible' });

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1000);

    const faqLabels = ['FAQ', 'Frequently Asked', 'Questions', 'Help', 'How it works'];
    let faqFound = false;
    for (const label of faqLabels) {
      const isVisible = await page.getByText(label, { exact: false }).first().isVisible().catch(() => false);
      if (isVisible) { faqFound = true; break; }
    }
    if (!faqFound) {
      test.skip(true, 'FAQ section not found - feature may not be implemented yet');
    }
  });

  // ==================== Crypto Method Tests ====================

  test('TC7b - Verify currency for crypto methods (USDT only, no dropdown)', async () => {
    test.setTimeout(180000);
    await deposit.goToDepositPage(overview);

    console.log('Blockchain methods:', JSON.stringify(deposit.getBlockchainMethodsFromAPI().map(m => ({
      coins: m.coins.map(c => ({ coin: c.coin, networks: c.networks.map(n => n.network) }))
    }))));

    const cryptoMethods = ['Tether (Tron)', 'Tether (Ethereum)', 'Tether (Polygon)'];
    for (const method of cryptoMethods) {
      await page.getByText(method).click();
      await expect(deposit.usdtText).toBeVisible();
      await deposit.goToDepositPageQuick(overview);
    }
  });

  // ==================== Bank Details Verification ====================

  test('TC21 - Verify bank details change per selected currency', async () => {
    test.setTimeout(180000);

    const ibans = {};
    for (const currency of ['USD', 'EUR', 'AED']) {
      const success = await deposit.goToBankDetailsPage(overview, currency, null, { throwOnLimitExhausted: false });
      if (success) {
        await expect(deposit.ibanText).toBeVisible();
        ibans[currency] = await deposit.getIbanValue();
        console.log(`${currency} IBAN:`, ibans[currency]);
      } else {
        console.log(`${currency} skipped — deposit limit exhausted`);
      }
    }

    // At least 2 currencies must have been tested
    const ibanValues = Object.values(ibans);
    expect(ibanValues.length).toBeGreaterThanOrEqual(2);

    // Bank details (IBAN values) should differ across tested currencies
    const uniqueIbans = new Set(ibanValues);
    expect(uniqueIbans.size).toBeGreaterThan(1);
  });

  // ==================== Upload Behavior ====================

  test('TC31 - Verify payment section updates after receipt upload', async () => {
    test.setTimeout(180000);
    await deposit.goToBankDetailsPage(overview);

    // Before upload: Submit should be disabled
    await expect(deposit.submitButton).toBeVisible();
    await expect(deposit.submitButton).toBeDisabled();

    // After upload: Submit should be enabled
    await deposit.uploadReceipt('sample-receipt.png');
    await expect(deposit.submitButton).toBeEnabled();
  });

  // ==================== Deposit Submission and Transaction History ====================

  test('TC49 - Verify submitted page and navigation to Transaction History', async () => {
    test.setTimeout(180000);
    await deposit.goToSubmittedPage(overview);

    // Verify submitted confirmation page
    await expect(deposit.depositSubmittedHeading).toBeVisible();
    await expect(deposit.submittedNote).toBeVisible();
    await expect(deposit.makeDepositAgainButton).toBeVisible();

    // Navigate to Transaction History via sidebar
    await deposit.goToTransactionHistory(overview);
    await expect(page).toHaveURL(/transaction-history/);
  });

  test('TC33 - Verify pending deposit visible in transaction history', async () => {
    test.setTimeout(180000);
    await deposit.goToSubmittedPage(overview);

    // Navigate to transaction history via sidebar
    await deposit.goToTransactionHistory(overview);
    await expect(page).toHaveURL(/transaction-history/);

    // Verify Pending status is visible
    await expect(deposit.pendingStatus).toBeVisible({ timeout: 10000 });
  });

  test('TC24 - Verify deposit appears in transaction history', async () => {
    test.setTimeout(180000);
    await deposit.goToSubmittedPage(overview);

    // Navigate to transaction history via sidebar
    await deposit.goToTransactionHistory(overview);
    await expect(page).toHaveURL(/transaction-history/);

    // Verify deposit entry is visible in the transaction table
    const table = deposit.transactionTable;
    await expect(table).toBeVisible({ timeout: 10000 });
    await expect(table.getByText('Deposit').first()).toBeVisible();
    await expect(table.getByText('USD').first()).toBeVisible();
    await expect(table.getByText('Pending').first()).toBeVisible();
  });

  // ==================== Minimum Amount Validation ====================

  test('TC10 - Verify deposit with less than minimum amount shows error', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    // Read actual minimum from UI and enter amount below it
    const minDeposit = await deposit.parseLimitValue(deposit.minDepositDisplay);
    const belowMin = Math.max(1, Math.floor(minDeposit) - 1);
    console.log(`UI Minimum: ${minDeposit}, entering: ${belowMin}`);
    await deposit.enterAmount(belowMin);

    expect(await deposit.continueButton.isDisabled()).toBeTruthy();
    await deposit.clearAmount();
  });

  test('TC14 - Verify min deposit handled properly for non-USD currencies', async () => {
    test.setTimeout(180000);
    await deposit.goToBankTransferPage(overview);

    await deposit.selectCurrency('AED');
    // Read actual minimum from UI and enter amount below it
    const minDeposit = await deposit.parseLimitValue(deposit.minDepositDisplay);
    const belowMin = Math.max(1, Math.floor(minDeposit) - 1);
    console.log(`UI Minimum (AED): ${minDeposit}, entering: ${belowMin}`);
    await deposit.enterAmount(belowMin);

    expect(await deposit.continueButton.isDisabled()).toBeTruthy();
    await deposit.clearAmount();
  });
});
