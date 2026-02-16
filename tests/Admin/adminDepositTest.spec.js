import { test, expect } from '@playwright/test';
import { AdminLoginPage } from '../../pages/admin/AdminLoginPage.js';
import { AdminDepositListPage } from '../../pages/admin/AdminDepositListPage.js';
import { adminUser } from '../../data/testData.js';

let page;
let context;
let adminLogin;
let depositList;

test.describe('Admin Deposit Tests', () => {
  test.describe.configure({ mode: 'default' });

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();
    adminLogin = new AdminLoginPage(page);
    await adminLogin.loginAsAdmin(adminUser.baseUrl, adminUser.email, adminUser.password);
    depositList = new AdminDepositListPage(page);
  });

  test.afterAll(async () => {
    await context.close();
  });

  // Helper: ensure we are on admin panel (re-login if session lost)
  async function ensureAdminSession() {
    const currentUrl = page.url();
    if (currentUrl.includes('/login') || currentUrl === 'about:blank') {
      console.log('Admin session lost, re-logging in...');
      adminLogin = new AdminLoginPage(page);
      await adminLogin.loginAsAdmin(adminUser.baseUrl, adminUser.email, adminUser.password);
    }
  }

  test.beforeEach(async () => {
    await ensureAdminSession();
  });

  // ==================== View / Filter Tests ====================

  test('TC23 - Navigate to Bank Deposit List and verify table visible', async () => {
    test.setTimeout(60000);
    await depositList.goToDepositList();

    // Verify heading and table are visible
    await expect(depositList.pageHeading).toBeVisible();
    await expect(depositList.depositTable).toBeVisible();

    // Verify table has rows
    const rowCount = await depositList.getRowCount();
    console.log(`TC23: Deposit table has ${rowCount} rows`);
    expect(rowCount).toBeGreaterThan(0);
  });

  test('TC34 - Verify deposit rows show user details (email, amount, status, date)', async () => {
    test.setTimeout(60000);
    await depositList.goToDepositList();

    const rowCount = await depositList.getRowCount();
    expect(rowCount).toBeGreaterThan(0);

    // Verify first row has required fields
    const email = await depositList.getRowEmail(0);
    console.log(`TC34: Row 0 email = ${email}`);
    expect(email).toBeTruthy();
    expect(email).toContain('@');

    const amount = await depositList.getRowPayableAmount(0);
    console.log(`TC34: Row 0 payable amount = ${amount}`);
    expect(amount).toBeTruthy();

    const status = await depositList.getRowStatus(0);
    console.log(`TC34: Row 0 status = ${status}`);
    expect(['PENDING', 'COMPLETED', 'CANCELLED']).toContain(status);

    const createdAt = await depositList.getRowCreatedAt(0);
    console.log(`TC34: Row 0 created at = ${createdAt}`);
    expect(createdAt).toBeTruthy();
  });

  test('TC35 - Filter by status PENDING and verify all rows match', async () => {
    test.setTimeout(60000);
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');

    const rowCount = await depositList.getRowCount();
    console.log(`TC35: PENDING filter returned ${rowCount} rows`);
    expect(rowCount).toBeGreaterThan(0);

    // Verify first 5 rows (or fewer) all have PENDING status
    const checkCount = Math.min(rowCount, 5);
    for (let i = 0; i < checkCount; i++) {
      const status = await depositList.getRowStatus(i);
      expect(status).toBe('PENDING');
    }
  });

  test('TC36 - Filter by status COMPLETED and verify table visible', async () => {
    test.setTimeout(60000);
    await depositList.goToDepositList();
    await depositList.filterByStatus('COMPLETED');

    await expect(depositList.depositTable).toBeVisible();
    const rowCount = await depositList.getRowCount();
    console.log(`TC36: COMPLETED filter returned ${rowCount} rows`);

    if (rowCount > 0) {
      const status = await depositList.getRowStatus(0);
      expect(status).toBe('COMPLETED');
    }
  });

  test('TC37 - Filter by user ID and verify matching results', async () => {
    test.setTimeout(60000);
    await depositList.goToDepositList();

    // The table User ID column and the filter field use different IDs.
    // Table shows display ID (e.g., 18), but the user link goes to /user-detail/19.
    // The filter uses the link-based ID. Extract it from the first row's user link.
    const row = depositList.getRow(0);
    const userLink = row.getByRole('cell').first().getByRole('link');
    const href = await userLink.getAttribute('href');
    // href is like "/user-detail/19" — extract the number
    const filterUserId = href.match(/\/user-detail\/(\d+)/)?.[1];
    const targetEmail = await depositList.getRowEmail(0);
    console.log(`TC37: User link href = ${href}, filter user ID = ${filterUserId}, email = ${targetEmail}`);

    expect(filterUserId).toBeTruthy();

    // Filter by the link-based user ID
    await depositList.filterByUserId(filterUserId);

    const rowCount = await depositList.getRowCount();
    console.log(`TC37: User ID ${filterUserId} filter returned ${rowCount} rows`);
    expect(rowCount).toBeGreaterThan(0);

    // Verify all rows belong to the same user (same email)
    const filteredEmail = await depositList.getRowEmail(0);
    expect(filteredEmail).toBe(targetEmail);
  });

  test('TC53 - Verify filter controls and export button visible', async () => {
    test.setTimeout(60000);
    await depositList.goToDepositList();

    // Verify all filter controls are visible
    await expect(depositList.statusFilter).toBeVisible();
    await expect(depositList.goButton).toBeVisible();
    await expect(depositList.resetButton).toBeVisible();
    await expect(depositList.exportButton).toBeVisible();
    await expect(depositList.dateInput).toBeVisible();
    await expect(depositList.pageHeading).toBeVisible();

    console.log('TC53: All filter controls and export button are visible');
  });

  // ==================== Modal / View Detail Tests ====================

  test('TC29 - View deposit details in Action modal and verify fields', async () => {
    test.setTimeout(60000);
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');

    const rowCount = await depositList.getRowCount();
    expect(rowCount).toBeGreaterThan(0);

    // Click action button to open approve/reject modal
    await depositList.clickActionOnRow(0);
    await depositList.waitForDepositModal();

    // Verify modal heading
    await expect(depositList.depositModalHeading).toBeVisible();

    // Verify modal fields are populated
    const details = await depositList.getModalDetails();
    console.log('TC29: Modal details:', JSON.stringify(details));

    expect(details.userId).toBeTruthy();
    expect(details.walletType).toBeTruthy();
    expect(details.requestedAmount).toBeTruthy();
    expect(details.amountToApproved).toBeTruthy();
    expect(details.rate).toBeTruthy();
    expect(details.appliedRate).toBeTruthy();

    // Close modal
    await depositList.cancelModal();
  });

  test('TC30 - Verify receipt image visible in deposit modal', async () => {
    test.setTimeout(60000);
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');

    await depositList.clickActionOnRow(0);
    await depositList.waitForDepositModal();

    // Verify receipt section is visible in modal
    const receiptVisible = await depositList.isModalReceiptVisible();
    console.log(`TC30: Receipt visible in modal = ${receiptVisible}`);
    expect(receiptVisible).toBe(true);

    // Verify the receipt image element exists in the modal
    // Modal structure: heading "Deposit" is inside a container that also contains the receipt
    // Use the receipt label text to verify
    const receiptLabel = page.getByText('Receipt', { exact: true });
    await expect(receiptLabel).toBeVisible();
    // The receipt img is a sibling of the "Receipt" label inside the same container
    const receiptImg = receiptLabel.locator('..').getByRole('img', { name: 'receipt' });
    await expect(receiptImg).toBeVisible();

    // Close modal
    await depositList.cancelModal();
  });

  test('TC38 - Verify receipt image visible in table row', async () => {
    test.setTimeout(60000);
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');

    const rowCount = await depositList.getRowCount();
    expect(rowCount).toBeGreaterThan(0);

    // Verify receipt image is present in the first row (column 12)
    const row = depositList.getRow(0);
    const receiptImg = row.getByRole('img', { name: 'receipt' });
    await expect(receiptImg).toBeVisible();

    console.log('TC38: Receipt image visible in table row');
  });

  // ==================== Approve / Reject Tests ====================

  test('TC25 - Approve a PENDING deposit and verify success', async () => {
    test.setTimeout(90000);
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');

    const rowCount = await depositList.getRowCount();
    expect(rowCount).toBeGreaterThan(0);

    // Record the order ID of the deposit we'll approve
    const orderId = await depositList.getRowOrderId(0);
    const email = await depositList.getRowEmail(0);
    console.log(`TC25: Approving deposit - Order ID: ${orderId}, Email: ${email}`);

    // Approve the deposit
    await depositList.approveDeposit(0);

    // After approval, verify the deposit is no longer in PENDING list
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');
    await page.waitForTimeout(2000);

    const rowIndex = await depositList.findRowByOrderId(orderId);
    console.log(`TC25: Order ${orderId} index in PENDING list after approve = ${rowIndex}`);
    expect(rowIndex).toBe(-1); // Should not be found in PENDING anymore
  });

  test('TC26 - Verify approved deposit status is COMPLETED', async () => {
    test.setTimeout(90000);
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');

    const rowCount = await depositList.getRowCount();
    expect(rowCount).toBeGreaterThan(0);

    // Record the order ID
    const orderId = await depositList.getRowOrderId(0);
    console.log(`TC26: Approving deposit Order ID: ${orderId}`);

    // Approve
    await depositList.approveDeposit(0);

    // Switch to COMPLETED filter and find this order
    await depositList.goToDepositList();
    await depositList.filterByStatus('COMPLETED');
    await page.waitForTimeout(2000);

    const rowIndex = await depositList.findRowByOrderId(orderId);
    console.log(`TC26: Order ${orderId} index in COMPLETED list = ${rowIndex}`);
    expect(rowIndex).toBeGreaterThanOrEqual(0);

    if (rowIndex >= 0) {
      const status = await depositList.getRowStatus(rowIndex);
      console.log(`TC26: Order ${orderId} status = ${status}`);
      expect(status).toBe('COMPLETED');
    }
  });

  test('TC27 - Reject a PENDING deposit and verify success', async () => {
    test.setTimeout(90000);
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');

    const rowCount = await depositList.getRowCount();
    expect(rowCount).toBeGreaterThan(0);

    // Record the order ID
    const orderId = await depositList.getRowOrderId(0);
    const email = await depositList.getRowEmail(0);
    console.log(`TC27: Rejecting deposit - Order ID: ${orderId}, Email: ${email}`);

    // Reject the deposit
    await depositList.rejectDeposit(0);

    // Verify the deposit is no longer in PENDING list
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');
    await page.waitForTimeout(2000);

    const rowIndex = await depositList.findRowByOrderId(orderId);
    console.log(`TC27: Order ${orderId} index in PENDING list after reject = ${rowIndex}`);
    expect(rowIndex).toBe(-1); // Should not be found in PENDING anymore
  });

  test('TC28 - Verify rejected deposit status is CANCELLED', async () => {
    test.setTimeout(90000);
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');

    const rowCount = await depositList.getRowCount();
    expect(rowCount).toBeGreaterThan(0);

    // Record the order ID
    const orderId = await depositList.getRowOrderId(0);
    console.log(`TC28: Rejecting deposit Order ID: ${orderId}`);

    // Reject
    await depositList.rejectDeposit(0);

    // Switch to CANCELLED filter and find this order
    await depositList.goToDepositList();
    await depositList.filterByStatus('CANCELLED');
    await page.waitForTimeout(2000);

    const rowIndex = await depositList.findRowByOrderId(orderId);
    console.log(`TC28: Order ${orderId} index in CANCELLED list = ${rowIndex}`);
    expect(rowIndex).toBeGreaterThanOrEqual(0);

    if (rowIndex >= 0) {
      const status = await depositList.getRowStatus(rowIndex);
      console.log(`TC28: Order ${orderId} status = ${status}`);
      expect(status).toBe('CANCELLED');
    }
  });

  test('TC44 - Process multiple deposits (approve one, reject another)', async () => {
    test.setTimeout(120000);
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');

    const rowCount = await depositList.getRowCount();
    console.log(`TC44: PENDING deposits available = ${rowCount}`);
    expect(rowCount).toBeGreaterThanOrEqual(2);

    // Record order IDs of first two PENDING deposits
    const approveOrderId = await depositList.getRowOrderId(0);
    const rejectOrderId = await depositList.getRowOrderId(1);
    console.log(`TC44: Will approve Order ${approveOrderId}, reject Order ${rejectOrderId}`);

    // Approve first deposit
    await depositList.approveDeposit(0);
    console.log(`TC44: Approved Order ${approveOrderId}`);

    // Re-navigate and filter PENDING again (first row shifted after approval)
    await depositList.goToDepositList();
    await depositList.filterByStatus('PENDING');
    await page.waitForTimeout(2000);

    // Find the second deposit (should now be at a different index since first was approved)
    const rejectIndex = await depositList.findRowByOrderId(rejectOrderId);
    console.log(`TC44: Order ${rejectOrderId} now at index ${rejectIndex}`);
    expect(rejectIndex).toBeGreaterThanOrEqual(0);

    // Reject it
    await depositList.rejectDeposit(rejectIndex);
    console.log(`TC44: Rejected Order ${rejectOrderId}`);

    // Verify: approved order in COMPLETED
    await depositList.goToDepositList();
    await depositList.filterByStatus('COMPLETED');
    await page.waitForTimeout(2000);
    const approvedIndex = await depositList.findRowByOrderId(approveOrderId);
    console.log(`TC44: Order ${approveOrderId} in COMPLETED at index ${approvedIndex}`);
    expect(approvedIndex).toBeGreaterThanOrEqual(0);

    // Verify: rejected order in CANCELLED
    await depositList.goToDepositList();
    await depositList.filterByStatus('CANCELLED');
    await page.waitForTimeout(2000);
    const rejectedIndex = await depositList.findRowByOrderId(rejectOrderId);
    console.log(`TC44: Order ${rejectOrderId} in CANCELLED at index ${rejectedIndex}`);
    expect(rejectedIndex).toBeGreaterThanOrEqual(0);
  });
});
