import { BasePage } from './BasePage.js';
import { mailosaurConfig } from '../data/testData.js';

export class SignupPage extends BasePage {
  constructor(page) {
    super(page);

    // Registration form
    this.registerLink = page.getByRole('link', { name: 'Register' });
    this.countryDropdown = page.locator('.css-lez8p9');
    this.countryInput = page.locator('#react-select-2-input');
    this.emailInput = page.getByRole('textbox', { name: 'Enter your Email' });
    this.phoneInput = page.getByRole('textbox', { name: 'Phone number' });

    // Terms & Conditions modal
    this.termsModalHeader = page.getByRole('dialog');
    this.termsCheckbox = page.locator('.chakra-checkbox__control');
    this.scrollDownText = page.getByText('Scroll Down');
    this.agreeButton = page.getByRole('button', { name: 'Agree' });

    // OTP
    this.otpInputs = page.getByRole('textbox', { name: 'Please enter your pin code' });
  }

  // --- Navigation ---

  async goto() {
    await this.page.goto('/en/login');
  }

  async clickRegister() {
    await this.registerLink.click();
  }

  // --- Form Methods ---

  async selectCountry(country) {
    await this.countryDropdown.click();
    await this.countryInput.fill(country);
    await this.page.getByText(country, { exact: true }).click();
  }

  async enterEmail(email) {
    await this.emailInput.click();
    await this.emailInput.fill(email);
  }

  async enterPhone(phone) {
    await this.phoneInput.click();
    await this.phoneInput.fill(phone);
  }

  // --- Terms & Conditions ---

  async acceptTermsAndConditions() {
    await this.termsCheckbox.click();
    await this.scrollDownText.click();
    await this.agreeButton.click();
  }

  // --- OTP Methods ---

  async enterOTP(otp) {
    await this.otpInputs.first().click();
    for (let i = 0; i < otp.length; i++) {
      await this.otpInputs.nth(i).fill(otp[i]);
    }
  }

  async fetchOTPFromMailosaur(email, serverId, apiKey) {
    const authHeader = 'Basic ' + Buffer.from(`${apiKey}:`).toString('base64');

    let messageId = null;

    for (let attempt = 1; attempt <= 10; attempt++) {
      console.log(`Checking Mailosaur for OTP email (attempt ${attempt}/10)...`);

      const searchResponse = await fetch(
        `https://mailosaur.com/api/messages/search?server=${serverId}`,
        {
          method: 'POST',
          headers: {
            'Authorization': authHeader,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ sentTo: email }),
        }
      );

      if (!searchResponse.ok) {
        throw new Error(`Mailosaur search error: ${searchResponse.status} ${searchResponse.statusText}`);
      }

      const searchResult = await searchResponse.json();

      if (searchResult.items && searchResult.items.length > 0) {
        messageId = searchResult.items[0].id;
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, 5000));
    }

    if (!messageId) {
      throw new Error('OTP email not received in Mailosaur after 10 attempts');
    }

    const messageResponse = await fetch(
      `https://mailosaur.com/api/messages/${messageId}`,
      {
        headers: { 'Authorization': authHeader },
      }
    );

    if (!messageResponse.ok) {
      throw new Error(`Mailosaur get message error: ${messageResponse.status} ${messageResponse.statusText}`);
    }

    const message = await messageResponse.json();

    // Use Mailosaur's built-in code extraction
    const codes = message.html?.codes || [];
    if (codes.length > 0) {
      console.log(`OTP fetched successfully: ${codes[0].value}`);
      return codes[0].value;
    }

    // Fallback: extract OTP from subject line
    const subjectMatch = message.subject?.match(/\b(\d{6})\b/);
    if (subjectMatch) {
      console.log(`OTP fetched from subject: ${subjectMatch[1]}`);
      return subjectMatch[1];
    }

    throw new Error('Could not find OTP in Mailosaur email');
  }

  // --- Signup Flow ---

  static generateEmail() {
    const timestamp = Date.now();
    return `bitdelta_test_${timestamp}@${mailosaurConfig.serverId}.mailosaur.net`;
  }

  async fillSignupForm(email, phone, password, country) {
    await this.selectCountry(country);
    await this.enterEmail(email);
    await this.enterPhone(phone);
    await this.enterPassword(password);
    await this.clickContinue();
  }

  async completeSignup(email, phone, password, country = 'India') {
    await this.clickRegister();
    await this.fillSignupForm(email, phone, password, country);
    await this.acceptTermsAndConditions();

    const otp = await this.fetchOTPFromMailosaur(email, mailosaurConfig.serverId, mailosaurConfig.apiKey);
    await this.enterOTP(otp);

    await this.page.waitForURL('**/pre-config**', { timeout: 30000 }).catch(() => {});
    console.log('Signup completed, current URL:', this.page.url());
  }
}
