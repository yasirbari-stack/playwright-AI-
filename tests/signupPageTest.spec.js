import { test, expect } from '@playwright/test';
import { SignupPage } from '../pages/SignupPage.js';
import { signupData } from '../data/testData.js';

test.describe('Signup Page Tests', () => {
  test('Verify user can signup successfully', async ({ page }) => {
    test.setTimeout(180000);

    const signupPage = new SignupPage(page);
    const email = SignupPage.generateEmail();

    console.log(`Signing up with email: ${email}`);

    // Navigate to login page and start signup
    await signupPage.goto();
    await signupPage.acceptCookies();
    await signupPage.completeSignup(email, signupData.phone, signupData.password, signupData.country);


    // Navigate to overview page after signup
    await page.goto('/en/wallet/overview');
    await expect(page.locator('body')).toContainText('Complete identity verification to unlock all features. Verify Now');
  });

  
});
