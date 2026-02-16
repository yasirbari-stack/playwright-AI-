import { AdminBasePage } from './AdminBasePage.js';

export class AdminLoginPage extends AdminBasePage {
  constructor(page) {
    super(page);

    // Login form (single page: email + password + Login button)
    this.emailInput = page.getByRole('textbox', { name: 'Email' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: 'Login' });

    // 2FA (admin panel uses "Two Fa" heading and plain textbox inputs)
    this.twoFaHeading = page.getByRole('heading', { name: 'Two Fa' });
    this.twoFaPinInput = page.getByRole('textbox');
    this.submitButton = page.getByRole('button', { name: 'Submit' });

    // Email OTP
    this.emailOtpHeading = page.getByRole('heading', { name: 'Email Verification' });
    this.verifyButton = page.getByRole('button', { name: 'Verify' });
  }

  async goto(adminBaseUrl) {
    await this.page.goto(adminBaseUrl);
  }

  async enterEmail(email) {
    await this.emailInput.click();
    await this.emailInput.fill(email);
  }

  async enterPassword(password) {
    await this.passwordInput.click();
    await this.passwordInput.fill(password);
  }

  async clickLogin() {
    await this.loginButton.click();
  }

  async verifyEmailOTP() {
    if (!(await this.isVisible(this.emailOtpHeading, 5000))) {
      console.log('Admin Email OTP did not appear, continuing...');
      return;
    }
    console.log('Admin Email OTP appeared, entering code...');
    const otp = '123456';
    const pinInputs = this.page.getByRole('textbox', { name: 'Please enter your pin code' });
    await pinInputs.first().click();
    for (let i = 0; i < otp.length; i++) {
      await pinInputs.nth(i).fill(otp[i]);
    }
    await this.verifyButton.click();
    await this.page.waitForTimeout(2000);
  }

  async verify2FA() {
    if (!(await this.isVisible(this.twoFaHeading, 10000))) {
      console.log('Admin 2FA did not appear, continuing...');
      return;
    }
    console.log('Admin 2FA appeared, entering pin...');
    const pin = '123456';
    // Admin 2FA has plain textbox inputs (no name attribute)
    const inputs = this.page.locator('input[type="text"], input:not([type])').filter({ hasNot: this.page.locator('[name="email"], [name="password"]') });
    await inputs.first().click();
    for (let i = 0; i < pin.length; i++) {
      await inputs.nth(i).fill(pin[i]);
    }
    await this.submitButton.click();
    await this.page.waitForTimeout(3000);
  }

  async loginAsAdmin(adminBaseUrl, email, password) {
    await this.goto(adminBaseUrl);
    await this.emailInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.enterEmail(email);
    await this.enterPassword(password);
    await this.clickLogin();
    await this.verifyEmailOTP();
    await this.verify2FA();
    // Wait for admin dashboard to load
    await this.page.waitForTimeout(5000);
    console.log('Admin login completed, URL:', this.page.url());
  }
}
