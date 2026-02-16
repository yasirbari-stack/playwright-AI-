export class AdminBasePage {
  constructor(page) {
    this.page = page;

    // Admin sidebar navigation (scoped to nav element to avoid matching page headings)
    this.sidebarNav = page.getByRole('navigation');
    this.transactionReportsLink = this.sidebarNav.getByText('Transaction Reports');
    this.bankDepositListLink = this.sidebarNav.getByText('Bank Deposit List');
  }

  async isVisible(locator, timeout = 5000) {
    return await locator
      .waitFor({ state: 'visible', timeout })
      .then(() => true)
      .catch(() => false);
  }

  async dismissModalIfOpen() {
    // If a modal is blocking the page, dismiss it via Cancel button or Escape key
    const cancelBtn = this.page.getByRole('button', { name: 'Cancel' });
    if (await this.isVisible(cancelBtn, 1000)) {
      await cancelBtn.click();
      await this.page.waitForTimeout(500);
    }
  }

  async navigateToDepositList() {
    // Dismiss any open modal first
    await this.dismissModalIfOpen();

    // Check if submenu is already expanded (Bank Deposit List link visible)
    const subLinkVisible = await this.isVisible(this.bankDepositListLink, 2000);
    if (!subLinkVisible) {
      // Need to expand Transaction Reports submenu first
      await this.transactionReportsLink.click();
      await this.bankDepositListLink.waitFor({ state: 'visible', timeout: 5000 });
    }
    await this.bankDepositListLink.click();
    // Wait for the deposit list heading to confirm page loaded
    await this.page.getByRole('heading', { name: 'Bank Deposit List' }).waitFor({ state: 'visible', timeout: 10000 });
  }
}
