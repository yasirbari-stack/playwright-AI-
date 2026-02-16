import { expect } from '@playwright/test';
import path from 'path';

export class DepositFiatPage {
  constructor(page) {
    this.page = page;
    this.apiData = null;
    this.selectedMethod = null;
    this.selectedCoin = null;

    // === Deposit Method Selection Page ===
    this.bankTransferCard = page.getByText('Bank Transfer', { exact: true });
    this.tetherEthereumCard = page.getByText('Tether (Ethereum)');
    this.tetherTronCard = page.getByText('Tether (Tron)');
    this.tetherPolygonCard = page.getByText('Tether (Polygon)');
    this.recommendedTag = page.getByText('Recommended').first();

    // === Currency and Amount Section ===
    this.currencyDropdown = page.locator('button[aria-haspopup="menu"]');
    this.amountInput = page.getByRole('textbox', { name: 'Enter amount' });
    this.amountToBeDeposited = page.locator("(//p[text()='Amount to be Deposited']/following::p)[1]");
    this.rateDisplay = page.locator("(//p[text()='Amount to be Deposited']/following::p)[3]");
    this.feeDisplay = page.locator("(//p[text()='Amount to be Deposited']/following::p)[5]");
    this.continueButton = page.getByRole('button', { name: 'Continue' });
    this.balanceDisplay = page.getByText(/\d+\.\d+\s*USD/).first();
    this.minAmountError = page.getByText(/minimum|min/i).first();
    this.usdtText = page.getByText('USDT').first();

    // === Deposit Limits (displayed on Currency & Amount page) ===
    this.minDepositDisplay = page.getByText(/Minimum Deposit/);
    this.maxDepositDisplay = page.getByText(/Maximum Deposit/);
    this.limitUtilizedDisplay = page.getByText(/Limit Utilized/);
    this.limitAvailableDisplay = page.getByText(/Limit Available/);

    // === Bank Details Page ===
    this.fileInput = page.locator('input[type="file"]');
    this.submitButton = page.getByRole('button', { name: 'Submit' });
    this.ibanText = page.getByText('IBAN', { exact: false }).first();

    // === Deposit Request Submitted Page ===
    this.depositSubmittedHeading = page.getByText('Deposit Request Submitted', { exact: false }).first();
    this.submittedNote = page.getByText(/visit the Transaction History/i).first();
    this.makeDepositAgainButton = page.getByRole('button', { name: 'Make deposit again' });

    // === Transaction History Page ===
    this.transactionTable = page.locator('table').first();
    this.pendingStatus = page.getByText('Pending').first();
  }

  // ==================== Dynamic Locator Helpers ====================

  getBankTransferSection() {
    return this.bankTransferCard.locator('..');
  }

  getCurrencyOption(name) {
    return this.page.getByRole('menuitem', { name, exact: true });
  }

  // Get the actual IBAN value (sibling of the "Iban" label)
  async getIbanValue() {
    const value = this.ibanText.locator('..').locator('p').nth(1);
    return await value.textContent();
  }

  // Get the bank tab name on bank details page (e.g. "First Abu Dhabi Bank PJSC (AED)")
  getSelectedBankTab() {
    return this.page.locator('tab[selected], [role="tab"][aria-selected="true"]').first();
  }

  // Get a safe deposit amount from API (above min, below max)
  getSafeDepositAmount(coinName = 'USD') {
    try {
      const coinData = this.getCoinDataFromAPI(coinName);
      const min = coinData.networks[0].min_amount || 10;
      const max = coinData.networks[0].max_amount;
      const rate = coinData.rate || 1;
      // min_amount from API is in USD — convert to local currency
      const minLocal = Math.ceil(min * rate);
      const safeAmount = minLocal + 5;
      // Ensure we don't exceed the max limit
      if (max) {
        const maxLocal = Math.floor(max * rate);
        if (safeAmount > maxLocal) return minLocal + 1;
      }
      return safeAmount;
    } catch {
      return 20;
    }
  }

  // ==================== Navigation Flows ====================

  // Overview -> Deposit page (captures API data)
  async goToDepositPage(overview) {
    await overview.navigateToOverview();
    await overview.depositButton.waitFor({ state: 'visible', timeout: 10000 });
    const apiPromise = this.captureDepositMethodsAPI();
    await overview.clickDeposit();
    await apiPromise;
    await this.bankTransferCard.waitFor({ state: 'visible' });
  }

  // Overview -> Deposit page (no API capture, for quick re-navigation)
  async goToDepositPageQuick(overview) {
    await overview.navigateToOverview();
    await overview.depositButton.waitFor({ state: 'visible', timeout: 10000 });
    await overview.clickDeposit();
    await this.bankTransferCard.waitFor({ state: 'visible' });
  }

  // Overview -> Deposit -> Bank Transfer (currency/amount page)
  async goToBankTransferPage(overview) {
    await this.goToDepositPage(overview);
    await this.bankTransferCard.click();
    await this.amountInput.waitFor({ state: 'visible' });
  }

  // Parse a numeric value from a limit display element (e.g. "Minimum Deposit: 184.00 AED" → 184.00)
  async parseLimitValue(locator) {
    try {
      const text = await locator.textContent({ timeout: 3000 });
      const match = text.match(/([\d,.]+)/);
      return match ? parseFloat(match[1].replace(/,/g, '')) : null;
    } catch {
      return null;
    }
  }

  // Read all 4 deposit limits from the Currency & Amount page
  async getDepositLimits() {
    const [minDeposit, maxDeposit, limitUtilized, limitAvailable] = await Promise.all([
      this.parseLimitValue(this.minDepositDisplay),
      this.parseLimitValue(this.maxDepositDisplay),
      this.parseLimitValue(this.limitUtilizedDisplay),
      this.parseLimitValue(this.limitAvailableDisplay),
    ]);
    return { minDeposit, maxDeposit, limitUtilized, limitAvailable };
  }

  // Get a valid deposit amount by reading UI limits. Returns amount or null if no valid amount exists.
  async getValidAmountFromUI() {
    const limits = await this.getDepositLimits();
    console.log('UI Limits:', JSON.stringify(limits));
    const { minDeposit, limitAvailable } = limits;
    if (minDeposit == null || limitAvailable == null) return null;
    if (limitAvailable < minDeposit) return null; // limit exhausted
    // Pick an amount between min and available limit
    return Math.floor(limitAvailable) > minDeposit ? Math.floor(minDeposit) + 1 : Math.floor(minDeposit);
  }

  // Overview -> Deposit -> Bank Transfer -> Enter amount -> Continue -> Bank Details
  // Returns true on success. If throwOnLimitExhausted is false, returns false when limit < minimum.
  async goToBankDetailsPage(overview, currency = 'USD', amount = null, { throwOnLimitExhausted = true } = {}) {
    await this.goToBankTransferPage(overview);
    await this.selectCurrency(currency);

    // Enter initial amount (triggers blur + validation via enterAmount)
    let safeAmount = amount || this.getSafeDepositAmount(currency);
    await this.enterAmount(safeAmount);

    // If Continue is still disabled, read the actual UI limits and adjust
    const isDisabled = await this.continueButton.isDisabled();
    if (isDisabled && !amount) {
      const validAmount = await this.getValidAmountFromUI();
      if (validAmount === null) {
        const msg = `${currency} deposit limit exhausted — available limit is below minimum`;
        console.log(msg);
        if (!throwOnLimitExhausted) return false;
        throw new Error(msg);
      }
      if (validAmount !== safeAmount) {
        console.log(`Adjusting ${currency} amount from ${safeAmount} to ${validAmount} based on UI limits`);
        await this.amountInput.clear();
        await this.enterAmount(validAmount);
      }
    }

    await this.clickContinue();
    await this.ibanText.waitFor({ state: 'visible', timeout: 10000 });
    return true;
  }

  // Overview -> Deposit -> Bank Transfer -> Amount -> Bank Details -> Upload -> Submit -> Submitted Page
  async goToSubmittedPage(overview, currency = 'USD', amount = null, receiptFile = 'sample-receipt.png') {
    await this.goToBankDetailsPage(overview, currency, amount);
    await this.uploadReceipt(receiptFile);
    await this.submitButton.click();
    await this.depositSubmittedHeading.waitFor({ state: 'visible', timeout: 15000 });
  }

  // Navigate to Transaction History via sidebar link
  async goToTransactionHistory(overview) {
    await overview.clickSidebarTransactionHistoryLink();
    await this.page.waitForURL('**/transaction-history', { timeout: 10000 });
  }

  // ==================== API Methods ====================

  captureDepositMethodsAPI() {
    return this.page.waitForResponse(
      resp => resp.url().includes('deposit/methods') && resp.status() === 200
    ).then(async (response) => {
      const json = await response.json();
      this.apiData = json.data;
      console.log('API captured:', this.apiData.length, 'entries');
      return this.apiData;
    });
  }

  getPaymentMethodsFromAPI() {
    if (!this.apiData) throw new Error('API data not captured');
    const methods = new Map();
    for (const entry of this.apiData) {
      const label = entry.method_label || entry.method_name;
      if (!methods.has(label)) {
        methods.set(label, { method_name: entry.method_name, method_label: label, coins: [] });
      }
      for (const coin of entry.coins) {
        const existing = methods.get(label);
        if (!existing.coins.find(c => c.coin === coin.coin)) {
          existing.coins.push(coin);
        }
      }
    }
    return methods;
  }

  getBankMethodFromAPI() {
    if (!this.apiData) throw new Error('API data not captured');
    const bankEntries = this.apiData.filter(m => m.method_name === 'BANK');
    if (bankEntries.length === 0) return null;
    const coins = [];
    for (const entry of bankEntries) {
      for (const coin of entry.coins) {
        if (!coins.find(c => c.coin === coin.coin)) coins.push(coin);
      }
    }
    return { ...bankEntries[0], coins };
  }

  getCoinDataFromAPI(coinName) {
    const bankMethod = this.getBankMethodFromAPI();
    if (!bankMethod) throw new Error('Bank method not found in API');
    return bankMethod.coins.find(c => c.coin === coinName);
  }

  getBlockchainMethodsFromAPI() {
    if (!this.apiData) throw new Error('API data not captured');
    return this.apiData.filter(m => m.method_name === 'BLOCKCHAIN');
  }

  getRecommendedMethodsFromAPI() {
    if (!this.apiData) throw new Error('API data not captured');
    const recommended = [];
    for (const entry of this.apiData) {
      for (const coin of entry.coins) {
        for (const network of coin.networks) {
          if (network.recommended) {
            recommended.push({ method: entry.method_name, coin: coin.coin, network: network.network });
          }
        }
      }
    }
    return recommended;
  }

  // ==================== Actions ====================

  async clickPaymentMethod(methodLabel) {
    await this.page.getByText(methodLabel, { exact: true }).click();
    this.selectedMethod = methodLabel;
  }

  async selectCurrency(currencyName) {
    await this.page.locator('body').click({ position: { x: 0, y: 0 } });
    await this.page.waitForTimeout(500);
    await this.currencyDropdown.click();
    const option = this.getCurrencyOption(currencyName);
    await option.waitFor({ state: 'visible' });
    await option.click();
    this.selectedCoin = currencyName;
  }

  async selectCurrencyAndEnterAmount(currency, amount) {
    await this.selectCurrency(currency);
    await this.enterAmount(amount);
  }

  async enterAmount(amount) {
    await this.amountInput.fill(amount.toString());
    // Click outside the input to trigger blur validation (shows errors, updates limits)
    await this.page.locator('body').click({ position: { x: 0, y: 0 } });
    await this.page.waitForTimeout(500);
  }

  async clearAmount() {
    await this.amountInput.clear();
  }

  async clickContinue() {
    await this.continueButton.click();
  }

  async openCurrencyDropdown() {
    await this.currencyDropdown.click();
  }

  async closeCurrencyDropdown() {
    await this.page.locator('body').click({ position: { x: 0, y: 0 } });
    await this.page.waitForTimeout(500);
  }

  async uploadReceipt(fileName) {
    const filePath = path.resolve('data/fixtures', fileName);
    await this.fileInput.setInputFiles(filePath);
    await this.page.waitForTimeout(2000);
  }

  // ==================== Getters ====================

  async getRateText() {
    return await this.rateDisplay.textContent();
  }

  async getFeeText() {
    return await this.feeDisplay.textContent();
  }

  async getDisplayedDepositAmount() {
    const text = await this.amountToBeDeposited.textContent();
    const match = text.match(/[\d.]+/);
    if (!match) throw new Error(`Could not parse deposit amount from: "${text}"`);
    return parseFloat(match[0]);
  }

  async getAmountInputValue() {
    return await this.amountInput.inputValue();
  }

  // ==================== Verification ====================

  calculateExpectedAmount(amount, coinName) {
    const coinData = this.getCoinDataFromAPI(coinName);
    if (!coinData) throw new Error(`No API data for ${coinName}`);
    return (amount / coinData.rate) - coinData.networks[0].fee_value;
  }

  async verifyCalculation(amount, coinName) {
    const calculated = this.calculateExpectedAmount(amount, coinName);
    const displayed = await this.getDisplayedDepositAmount();
    console.log(`Verify ${coinName}: Calculated=${calculated}, Displayed=${displayed}`);
    expect(displayed).toBeCloseTo(calculated, 2);
  }

  async verifyRate(coinName) {
    const coinData = this.getCoinDataFromAPI(coinName);
    const rateText = await this.getRateText();
    console.log(`Rate ${coinName}: API=${coinData.rate}, UI="${rateText}"`);
    const rateMatch = rateText.match(/≈\s*([\d.]+)/);
    expect(rateMatch).not.toBeNull();
    expect(parseFloat(rateMatch[1])).toBeCloseTo(coinData.rate, 1);
  }

  async verifyFee(coinName) {
    const coinData = this.getCoinDataFromAPI(coinName);
    const apiFeeUSD = coinData.networks[0].fee_value;
    const expectedFee = apiFeeUSD * coinData.rate;
    const feeText = await this.getFeeText();
    console.log(`Fee ${coinName}: API=${apiFeeUSD} USD, expected=${expectedFee}, UI="${feeText}"`);
    const feeMatch = feeText.match(/[\d.]+/);
    expect(feeMatch).not.toBeNull();
    expect(parseFloat(feeMatch[0])).toBeCloseTo(expectedFee, 1);
  }

  async verifyRateContainsCurrency(coinName) {
    const rateText = await this.getRateText();
    expect(rateText).toContain(coinName);
  }

  async verifyFeeContainsCurrency(coinName) {
    const feeText = await this.getFeeText();
    expect(feeText).toContain(coinName);
  }

  async verifyDepositAmountContainsCurrency(coinName) {
    const text = await this.amountToBeDeposited.textContent();
    expect(text).toContain(coinName);
  }
}
