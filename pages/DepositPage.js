import { expect } from '@playwright/test';

export class DepositPage {
  constructor(page) {
    this.page = page;

    // Locators
    this.menuButton = page.locator('button[aria-haspopup="menu"]');
    this.amountColumn = page.getByRole('textbox', { name: 'Enter amount' });
    this.amountToBeDeposited = page.locator("(//p[text()='Amount to be Deposited']/following::p)[1]");
    this.rate = page.locator("(//p[text()='Amount to be Deposited']/following::p)[3]");
    this.fee = page.locator("(//p[text()='Amount to be Deposited']/following::p)[5]");

    // API rates storage: { USD: { rate, fee }, EUR: { rate, fee }, ... }
    this.apiRates = {};
    this.selectedCoin = null;
  }

  // Set up interception for deposit/methods API response (call BEFORE navigation)
  captureRatesFromAPI() {
    return this.page.waitForResponse(
      resp => resp.url().includes('deposit/methods') && resp.status() === 200
    ).then(async (response) => {
      const json = await response.json();
      const bankMethod = json.data.find(m => m.method_name === 'BANK');
      if (bankMethod) {
        for (const coin of bankMethod.coins) {
          this.apiRates[coin.coin] = {
            rate: coin.rate,
            fee: coin.networks[0].fee_value,
          };
        }
      }
      console.log('API Rates captured:', JSON.stringify(this.apiRates));
    });
  }

  // Select coin from dropdown menu
  async selectCoin(coinName) {
    // Click elsewhere first to dismiss any lingering popups/focus
    await this.page.locator('body').click({ position: { x: 0, y: 0 } });
    await this.page.waitForTimeout(500);

    await this.menuButton.click();
    const coinOption = this.page.getByRole('menuitem', { name: coinName, exact: true });
    await coinOption.waitFor({ state: 'visible' });
    await coinOption.click();
    this.selectedCoin = coinName;
  }

  // Enter amount in textbox
  async enterAmount(amount) {
    await this.amountColumn.fill(amount.toString());
  }

  // Calculate expected amount using precise API rate
  async getCalculatedAmount() {
    const amountText = await this.amountColumn.inputValue();
    const amount = parseFloat(amountText);

    const coinData = this.apiRates[this.selectedCoin];
    if (!coinData) throw new Error(`No API rate found for ${this.selectedCoin}`);

    const rate = coinData.rate;
    const fee = coinData.fee;

    console.log(`Amount: ${amount}, API Rate: ${rate}, API Fee: ${fee} (${this.selectedCoin})`);
    return (amount / rate) - fee;
  }

  // Grab displayed amount
  async getDisplayedAmount() {
    const text = await this.amountToBeDeposited.textContent();
    const match = text.match(/[\d.]+/);
    if (!match) throw new Error(`Could not parse deposit amount from: "${text}"`);
    return parseFloat(match[0]);
  }

  // Verify calculation
  async verifyCalculation() {
    const calculated = await this.getCalculatedAmount();
    const displayed = await this.getDisplayedAmount();
    console.log('Calculated:', calculated, 'Displayed:', displayed);
    expect(displayed).toBeCloseTo(calculated, 2);
  }
}
