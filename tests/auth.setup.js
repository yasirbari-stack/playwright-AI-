import { test as setup } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { testUsers } from '../data/testData.js';

const AUTH_FILE = 'auth/session.json';
const user = testUsers.loginPageTest;

setup.setTimeout(120000);

setup('Login and save session', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.acceptCookies();
  await loginPage.loginWithUser(user.email, user.password);
 
  // Save session state
  await page.context().storageState({ path: AUTH_FILE });
});
