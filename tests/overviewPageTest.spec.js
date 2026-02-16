import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { OverviewPage } from '../pages/OverviewPage.js';
import { testUsers } from '../data/testData.js';

const user = testUsers.overviewPageTest;

let page;
let context;

test.describe('Overview Page Tests', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.acceptCookies();
    await loginPage.loginWithUser(user.email, user.password);

  });

  test.afterAll(async () => {
    await context.close();
  });

  test('Verify overview page display after login', async () => {
    await expect(page).toHaveURL(/.*wallet\/overview/);
  });

  test('Verify overview page elements', async () => {
    const overviewPage = new OverviewPage(page);
    await expect(page.locator('body')).toContainText('Overview');
    await expect(page.locator('body')).toContainText('Dashboard OverviewFunding AccountTrading AccountsBitDelta TerminalMT5DepositWithdrawTransaction HistoryTrade HistoryBitDelta TerminalMT5Trade NowBitDelta TerminalMT5 PlatformCopy TradingResources Tutorial');
    await expect(page.locator('body')).toContainText('Funding Account');
    await expect(page.locator('body')).toContainText('My Accounts');
    await expect(page.locator('body')).toContainText('Primary');
    await expect(page.locator('body')).toContainText('Deposit');
    await expect(page.locator('body')).toContainText('Withdraw');
    await expect(page.locator('body')).toContainText('Transfer');
    await expect(page.locator('body')).toContainText('Transaction History');
    await expect(page.locator('body')).toContainText('Create Account');
    await expect(page.locator('body')).toContainText('Transfer funds');
    await expect(page.locator('body')).toContainText('Refresh');
  });

  test('Verify all button redirections on overview page', async () => {
  
    const overview = new OverviewPage(page);

    // Deposit button → deposit page
    await overview.clickDeposit();
    await expect(overview.progressLabel).toContainText('Select deposit method');
    await overview.navigateToOverview();

    // Withdraw button → withdraw page
    await overview.clickWithdraw();
    await expect(overview.progressLabel).toContainText('Select withdraw method');
    await overview.navigateToOverview();

    // Transfer button → opens transfer modal
    await overview.clickTransfer();
    await expect(overview.modalDialog).toContainText('Transfer funds between accounts');
    await overview.closeModal();

    // Transaction History button → transaction history page
    await overview.clickTransactionHistory();
    await expect(overview.body).toContainText('Transaction History');
    await overview.navigateToOverview();

    // Create Account button → opens create account modal
    await overview.clickCreateAccount();
    await expect(overview.modalDialog).toContainText('Create Account');
    await overview.closeModal();

    // Transfer funds button → opens transfer modal
    await overview.clickTransferFunds();
    await expect(overview.modalDialog).toContainText('Transfer funds between accounts');
    await overview.closeModal();

    // Sidebar: Funding Account link
    await overview.clickFundingAccountLink();
    await expect(overview.body).toContainText('Funding Account');
    await overview.navigateToOverview();

    // Sidebar: Trading Accounts → BitDelta Terminal
    await overview.expandTradingAccounts();
    await overview.clickBitDeltaTerminalLink();
    await expect(overview.body).toContainText('BitDelta Terminal');

    // Sidebar: MT5
    await overview.clickMT5Link();
    await expect(overview.body).toContainText('MT5');

    // Sidebar: Deposit link
    await overview.clickSidebarDepositLink();
    await expect(overview.body).toContainText('Deposit');

    // Sidebar: Withdraw link
    await overview.clickSidebarWithdrawLink();
    await expect(overview.body).toContainText('Withdraw');

    // Sidebar: Transaction History link
    await overview.clickSidebarTransactionHistoryLink();
    await expect(overview.body).toContainText('Transaction History');

    // Sidebar: Trade History → BitDelta Terminal
    await overview.expandTradeHistory();
    await overview.clickTradeHistoryBitDeltaLink();
    await expect(overview.body).toContainText('BitDelta Terminal Trade History');

    // Sidebar: Trade History → MT5
    await overview.clickTradeHistoryMT5Link();
    await expect(overview.body).toContainText('MT5 Trade History');

    // Navigate back to overview for remaining tests
    await overview.navigateToOverview();

    // Tutorial → opens welcome modal
    await overview.clickTutorial();
    await expect(overview.modalDialog).toContainText('Welcome!');
    await overview.closeModal();

    // Demo mode toggle
    await overview.clickDemo();
    await expect(overview.body).toContainText('Demo Mode');

    // Back to Live mode
    await overview.clickLive();
  });



});
