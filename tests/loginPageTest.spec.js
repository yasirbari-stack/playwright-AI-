import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { testUsers } from '../data/testData.js';

const user = testUsers.loginPageTest;

test('Login with user', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.acceptCookies();
  await loginPage.loginWithUser(user.email, user.password);

});

