import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage.js';
import { OverviewPage } from '../../pages/OverviewPage.js';
import { DepositFiatPage } from '../../pages/DepositFiatPage.js';
import { AdminLoginPage } from '../../pages/admin/AdminLoginPage.js';
import { AdminDepositListPage } from '../../pages/admin/AdminDepositListPage.js';
import { testUsers, adminUser } from '../../data/testData.js';

const user = testUsers.overviewPageTest;

let userContext;
let userPage;
let adminContext;
let adminPage;

let loginPage;
let overview;
let deposit;
let adminLogin;
let depositList;

test.describe('Cross-System: User Deposit + Admin Action Tests', () => {
  test.describe.configure({ mode: 'default', timeout: 300000 });

  test.beforeAll(async ({ browser }) => {
    // Create two browser contexts: one for user, one for admin
    userContext = await browser.newContext();
    userPage = await userContext.newPage();

    // Login as user first
    loginPage = new LoginPage(userPage);
    await loginPage.goto();
    await loginPage.acceptCookies();
    await loginPage.loginWithUser(user.email, user.password);
    overview = new OverviewPage(userPage);
    deposit = new DepositFiatPage(userPage);
    console.log('User login completed');

    // Then login as admin in a separate context
    adminContext = await browser.newContext();
    adminPage = await adminContext.newPage();
    adminLogin = new AdminLoginPage(adminPage);
    await adminLogin.loginAsAdmin(adminUser.baseUrl, adminUser.email, adminUser.password);
    depositList = new AdminDepositListPage(adminPage);
    console.log('Admin login completed');
  });

  test.afterAll(async () => {
    await userContext.close();
    await adminContext.close();
  });

  // Helper: read user's USD balance from the deposit currency page
  async function getUserBalance() {
    // Navigate to deposit page to read balance
    await deposit.goToBankTransferPage(overview);
    await deposit.selectCurrency('USD');
    await userPage.waitForTimeout(1000);
    // Read the balance display
    const balanceText = await deposit.balanceDisplay.textContent({ timeout: 5000 }).catch(() => null);
    if (!balanceText) return null;
    const match = balanceText.match(/([\d,.]+)/);
    return match ? parseFloat(match[1].replace(/,/g, '')) : null;
  }

  // Helper: submit a deposit from user side and return to overview
  async function submitUserDeposit() {
    await deposit.goToSubmittedPage(overview, 'USD');
    await userPage.waitForTimeout(2000);
    console.log('User deposit submitted successfully');
  }

  // Helper: find the most recent PENDING deposit from the user in admin panel
  async function findUserPendingDeposit() {
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');
    await adminPage.waitForTimeout(1000);

    // Find the most recent deposit from this user's email
    const rowIndex = await depositList.findRowByEmail(user.email);
    if (rowIndex === -1) {
      console.log(`No PENDING deposit found for ${user.email}`);
      return null;
    }

    const orderId = await depositList.getRowOrderId(rowIndex);
    console.log(`Found PENDING deposit: Order ${orderId} at row ${rowIndex}`);
    return { rowIndex, orderId };
  }

  test('TC42 - Admin approves deposit and user balance increases', async () => {
    test.setTimeout(180000);

    // Step 1: Read user's current balance
    const balanceBefore = await getUserBalance();
    console.log(`TC42: User balance before deposit = ${balanceBefore}`);

    // Step 2: User submits a deposit
    await submitUserDeposit();

    // Step 3: Admin finds and approves the deposit
    const depositInfo = await findUserPendingDeposit();
    expect(depositInfo).not.toBeNull();

    console.log(`TC42: Admin approving Order ${depositInfo.orderId}`);
    await depositList.approveDeposit(depositInfo.rowIndex);

    // Step 4: Verify deposit is no longer PENDING
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');
    const stillPending = await depositList.findRowByOrderId(depositInfo.orderId);
    expect(stillPending).toBe(-1);

    // Step 5: Read user's balance after approval
    await userPage.waitForTimeout(3000); // Wait for balance to update
    const balanceAfter = await getUserBalance();
    console.log(`TC42: User balance after approval = ${balanceAfter}`);

    // Balance should have increased (or at least not decreased)
    if (balanceBefore !== null && balanceAfter !== null) {
      expect(balanceAfter).toBeGreaterThan(balanceBefore);
      console.log(`TC42: Balance increased from ${balanceBefore} to ${balanceAfter}`);
    }
  });

  test('TC43 - Admin rejects deposit and user balance stays the same', async () => {
    test.setTimeout(180000);

    // Step 1: Read user's current balance
    const balanceBefore = await getUserBalance();
    console.log(`TC43: User balance before deposit = ${balanceBefore}`);

    // Step 2: User submits a deposit
    await submitUserDeposit();

    // Step 3: Admin finds and rejects the deposit
    const depositInfo = await findUserPendingDeposit();
    expect(depositInfo).not.toBeNull();

    console.log(`TC43: Admin rejecting Order ${depositInfo.orderId}`);
    await depositList.rejectDeposit(depositInfo.rowIndex);

    // Step 4: Verify deposit is now CANCELLED
    await depositList.goToDepositList();
    await depositList.filterByStatus('CANCELLED');
    const cancelledIndex = await depositList.findRowByOrderId(depositInfo.orderId);
    console.log(`TC43: Order ${depositInfo.orderId} in CANCELLED list at index ${cancelledIndex}`);
    expect(cancelledIndex).toBeGreaterThanOrEqual(0);

    // Step 5: Read user's balance after rejection
    await userPage.waitForTimeout(3000);
    const balanceAfter = await getUserBalance();
    console.log(`TC43: User balance after rejection = ${balanceAfter}`);

    // Balance should remain the same
    if (balanceBefore !== null && balanceAfter !== null) {
      expect(balanceAfter).toBe(balanceBefore);
      console.log(`TC43: Balance unchanged at ${balanceAfter}`);
    }
  });

  test('TC47 - Admin approves deposit and action is recorded', async () => {
    test.setTimeout(180000);

    // Step 1: User submits a deposit
    await submitUserDeposit();

    // Step 2: Admin finds and approves
    const depositInfo = await findUserPendingDeposit();
    expect(depositInfo).not.toBeNull();

    console.log(`TC47: Admin approving Order ${depositInfo.orderId}`);
    await depositList.approveDeposit(depositInfo.rowIndex);

    // Step 3: Verify the deposit in COMPLETED list has admin info recorded
    await depositList.goToDepositList();
    await depositList.filterByStatus('COMPLETED');
    const completedIndex = await depositList.findRowByOrderId(depositInfo.orderId);
    console.log(`TC47: Order ${depositInfo.orderId} in COMPLETED list at index ${completedIndex}`);
    expect(completedIndex).toBeGreaterThanOrEqual(0);

    // Step 4: Verify "Approved/Rejected By" column has admin email
    // Column 16 = Approved/Rejected By
    const approvedBy = await depositList.getRowCellText(completedIndex, 16);
    console.log(`TC47: Approved/Rejected By = "${approvedBy}"`);
    expect(approvedBy).toBeTruthy();
    // The admin email should be recorded
    expect(approvedBy).toContain(adminUser.email.split('@')[0]); // partial match on username part
  });
});
