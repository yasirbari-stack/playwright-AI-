export class BasePage {
  constructor(page) {
    this.page = page;
    this.body = page.locator('body');

    // Cookie banner
    this.allowAllButton = page.getByRole('button', { name: 'Allow all' });

    // Common buttons
    this.closeButton = page.getByRole('button', { name: 'Close' });
    this.continueButton = page.getByRole('button', { name: 'Continue' });

    // Common form fields
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });

    // Notification elements
    this.notificationText = page.getByText("You won't receive real-time");
    this.notificationCloseIcon = page.locator('.css-1yji2ig > svg');

    // Navigation
    this.logoLink = page.getByRole('link', { name: 'logo' });
  }

  // --- Utility ---

  async isVisible(locator, timeout = 5000) {
    return await locator
      .waitFor({ state: 'visible', timeout })
      .then(() => true)
      .catch(() => false);
  }

  // --- Shared Methods ---

  async acceptCookies() {
    if (await this.isVisible(this.allowAllButton)) {
      await this.allowAllButton.click();
    }
  }

  async enterPassword(password) {
    await this.passwordInput.click();
    await this.passwordInput.fill(password);
  }

  async clickContinue() {
    await this.continueButton.click();
  }

  async closeModal() {
    await this.closeButton.click();
  }

  async navigateToOverview() {
    await this.logoLink.click();
  }

  // --- Popup Methods ---

  async closeFirstPopup() {
    await this.closeButton.click();
  }

  async closeSecondPopup() {
    const welcomeText = this.page.getByText('Welcome!');
    if (await this.isVisible(welcomeText, 5000)) {
      await this.page.locator('[aria-label="Close"]').last().click();
    }
  }

  async closeClientPortalPopup() {
    const portalText = this.page.getByLabel('Our new client portal is live!');
    if (await this.isVisible(portalText)) {
      await portalText.getByLabel('Close').click();
    }
  }

  async closeNotificationPopup() {
    if (await this.isVisible(this.notificationText)) {
      await this.notificationCloseIcon.click();
    }
  }

  async dismissAllPopups() {
    await this.closeFirstPopup();
    await this.closeSecondPopup();
    // await this.closeClientPortalPopup();
    // await this.closeNotificationPopup();
  }
}
