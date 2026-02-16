import { BasePage } from './BasePage.js';

export class OverviewPage extends BasePage {
  constructor(page) {
    super(page);

    // Main action buttons
    this.depositButton = page.getByRole('button', { name: 'Deposit' });
    this.withdrawButton = page.getByRole('button', { name: 'Withdraw' });
    this.transferButton = page.getByRole('button', { name: 'Transfer', exact: true });
    this.transactionHistoryButton = page.getByRole('button', { name: 'Transaction History' });
    this.createAccountButton = page.getByRole('button', { name: 'Create Account' });
    this.transferFundsButton = page.getByRole('button', { name: 'Transfer funds' });

    // Sidebar links
    this.fundingAccountLink = page.getByRole('link', { name: 'Funding Account' });
    this.tradingAccountsExpand = page.locator('.group > div:nth-child(3)').first();
    this.bitDeltaTerminalLink = page.getByRole('link', { name: 'BitDelta Terminal' }).first();
    this.mt5Link = page.getByRole('link', { name: 'MT5' }).first();
    this.sidebarDepositLink = page.getByRole('link', { name: 'Deposit' });
    this.sidebarWithdrawLink = page.getByRole('link', { name: 'Withdraw' });
    this.sidebarTransactionHistoryLink = page.getByRole('link', { name: 'Transaction History' });
    this.tradeHistoryExpand = page.locator('div:nth-child(8) > .css-0 > .group > div:nth-child(3) > .css-1r2j9qz > svg');
    this.tradeHistoryBitDeltaLink = page.getByRole('link', { name: 'BitDelta Terminal' }).last();
    this.tradeHistoryMT5Link = page.getByRole('link', { name: 'MT5' }).last();

    // Modal elements
    this.progressLabel = page.getByLabel('Progress');
    this.modalDialog = page.getByRole('dialog');

    // Other controls
    this.tutorialButton = page.locator('div').filter({ hasText: /^Tutorial$/ }).nth(2);
    this.demoButton = page.getByRole('button', { name: 'Demo' });
    this.liveButton = page.getByRole('button', { name: 'Live' });
  }

  // --- Main Action Button Redirections ---

  async clickDeposit() {
    await this.depositButton.click();
  }

  async clickWithdraw() {
    await this.withdrawButton.click();
  }

  async clickTransfer() {
    await this.transferButton.click();
  }

  async clickTransactionHistory() {
    await this.transactionHistoryButton.click();
  }

  async clickCreateAccount() {
    await this.createAccountButton.click();
  }

  async clickTransferFunds() {
    await this.transferFundsButton.click();
  }

  // --- Sidebar Link Redirections ---

  async clickFundingAccountLink() {
    await this.fundingAccountLink.click();
  }

  async expandTradingAccounts() {
    await this.tradingAccountsExpand.click();
  }

  async clickBitDeltaTerminalLink() {
    await this.bitDeltaTerminalLink.click();
  }

  async clickMT5Link() {
    await this.mt5Link.click();
  }

  async clickSidebarDepositLink() {
    await this.sidebarDepositLink.click();
  }

  async clickSidebarWithdrawLink() {
    await this.sidebarWithdrawLink.click();
  }

  async clickSidebarTransactionHistoryLink() {
    await this.sidebarTransactionHistoryLink.click();
  }

  async expandTradeHistory() {
    await this.tradeHistoryExpand.click();
  }

  async clickTradeHistoryBitDeltaLink() {
    await this.tradeHistoryBitDeltaLink.click();
  }

  async clickTradeHistoryMT5Link() {
    await this.tradeHistoryMT5Link.click();
  }

  // --- Other Controls ---

  async clickTutorial() {
    await this.tutorialButton.click();
  }

  async clickDemo() {
    await this.demoButton.click();
  }

  async clickLive() {
    await this.liveButton.click();
  }
}
