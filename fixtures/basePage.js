import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { testUsers } from '../data/testData.js';

export const test = base.extend({
  loggedInPage: async ({ browser }, use) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    // Login once
    const loginPage = new LoginPage(page);
    const user = testUsers.loginPageTest;
    await loginPage.goto();
    await loginPage.acceptCookies();
    await loginPage.loginWithUser(user.email, user.password);

    await use(page);
    await context.close();
  },
});

export { expect } from '@playwright/test';
