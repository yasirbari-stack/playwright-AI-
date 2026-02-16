import { BasePage } from './BasePage.js';

export class LoginPage extends BasePage {
  constructor(page) {
    super(page);

    // Login-specific locators
    this.emailInput = page.getByRole('textbox', { name: 'Email' });
    this.captcha = page.locator('div.geetest_slice_bg');
    this.captchaSuccess = page.locator('.geetest_success_radar_tip_content');
    this.twoFaheading = page.getByRole('heading', { name: 'Two Factor Verification' });
    this.twoFaPinInput = page.getByRole('textbox', { name: 'Please enter your pin code' });
    this.emailOtpHeading = page.getByRole('heading', { name: 'Email Verification' });
    this.verifyButton = page.getByRole('button', { name: 'Verify' });
  }

  async goto() {
    await this.page.goto('/en/login');
  }

  async enterEmail(email) {
    await this.emailInput.click();
    await this.emailInput.fill(email);
  }

  async verifyCaptcha(maxRetries = 25) {
    console.log('Checking if captcha appears...');

    if (!(await this.isVisible(this.captcha, 10000))) {
      console.log('Captcha did not appear, continuing test...');
      return;
    }

    console.log('Captcha appeared, starting verification...');

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      console.log(`Captcha verification attempt #${attempt}`);

      const box = await this.captcha.boundingBox();
      if (!box) {
        await this.page.waitForTimeout(1000);
        continue;
      }

      const startX = box.x + box.width / 2;
      const startY = box.y + box.height / 2;

      await this.page.mouse.move(startX, startY);
      await this.page.mouse.down();
      await this.page.mouse.move(startX + 200, startY, { steps: 25 });
      await this.page.mouse.up();

      if (await this.isVisible(this.captchaSuccess, 3000)) {
        console.log('Captcha verification successful!');
        return;
      }

      console.log('Captcha verification failed, retrying...');
      await this.page.waitForTimeout(1500);
    }

    throw new Error('Captcha appeared but could not be verified after retries');
  }

  async verify2FA() {
    if (!(await this.isVisible(this.twoFaheading, 10000))) {
      console.log('2FA did not appear, continuing...');
      return;
    }

    console.log('2FA appeared, entering pin...');
    const pin = '123456';
    await this.twoFaPinInput.first().click();
    for (let i = 0; i < pin.length; i++) {
      await this.twoFaPinInput.nth(i).fill(pin[i]);
    }
  }

  async verifyEmailOTP() {
    if (!(await this.isVisible(this.emailOtpHeading, 5000))) {
      console.log('Email OTP did not appear, continuing...');
      return;
    }

    console.log('Email OTP appeared, entering code...');
    const otp = '123456';
    const pinInputs = this.page.getByRole('textbox', { name: 'Please enter your pin code' });
    await pinInputs.first().click();
    for (let i = 0; i < otp.length; i++) {
      await pinInputs.nth(i).fill(otp[i]);
    }
    await this.verifyButton.click();
    await this.page.waitForTimeout(2000);
  }

  async verifyOverviewPage() {
    await this.page.waitForURL('**/wallet/overview', { timeout: 2000 });
    console.log('Successfully navigated to overview page!');
  }

  async loginWithUser(email, password) {
    await this.enterEmail(email);
    await this.clickContinue();
    await this.enterPassword(password);
    await this.clickContinue();
   // await this.verifyCaptcha();
    await this.verifyEmailOTP();
    await this.verify2FA();
    await this.dismissAllPopups();
    await this.verifyOverviewPage();
  }
}
