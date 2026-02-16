import { AdminBasePage } from './AdminBasePage.js';

export class AdminDepositListPage extends AdminBasePage {
  constructor(page) {
    super(page);

    // === Page Heading ===
    this.pageHeading = page.getByRole('heading', { name: 'Bank Deposit List' });

    // === Filter Controls ===
    // Use .first() to avoid matching pagination combobox or modal spinbutton
    this.userIdInput = page.locator('table').first().locator('..').getByRole('spinbutton').first();
    this.statusFilter = page.getByRole('combobox').first();
    this.dateInput = page.getByRole('textbox', { name: 'Datepicker input' });
    this.goButton = page.getByRole('button', { name: 'Go' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.exportButton = page.getByRole('button', { name: 'Export' });

    // === Deposit Table ===
    this.depositTable = page.locator('table').first();
    this.tableRows = page.locator('table tbody tr');

    // === Pagination ===
    this.paginationCombobox = page.getByRole('combobox').last();

    // === Approve/Reject Modal (opened by Action button on PENDING rows) ===
    this.depositModalHeading = page.getByRole('heading', { name: 'Deposit', exact: true });
    this.modalSubmitButton = page.getByRole('button', { name: 'Submit' });
    this.modalCancelButton = page.getByRole('button', { name: 'Cancel' });

    // === Upload Receipt Modal (opened by Edit button) ===
    this.uploadReceiptHeading = page.getByRole('heading', { name: 'Upload New Receipt' });
    this.chooseFileButton = page.getByRole('button', { name: 'Choose File' });
    this.uploadButton = page.getByRole('button', { name: 'Upload' });
  }

  // ==================== Navigation ====================

  async goToDepositList() {
    await this.navigateToDepositList();
    await this.depositTable.waitFor({ state: 'visible', timeout: 15000 });
    // Reset filters to ensure clean state (sidebar nav doesn't reset filters in SPA)
    await this.resetButton.click();
    await this.page.waitForTimeout(2000);
  }

  // ==================== Filters ====================

  async filterByStatus(status) {
    await this.statusFilter.selectOption(status);
    await this.goButton.click();
    await this.page.waitForTimeout(2000);
  }

  async filterByUserId(userId) {
    // The User ID spinbutton is above the table in the filter section
    const filterInput = this.page.getByRole('spinbutton').first();
    await filterInput.fill(userId.toString());
    await this.goButton.click();
    await this.page.waitForTimeout(2000);
  }

  async filterByDate(date) {
    await this.dateInput.click();
    await this.dateInput.fill(date);
    await this.goButton.click();
    await this.page.waitForTimeout(2000);
  }

  async resetFilters() {
    await this.resetButton.click();
    await this.page.waitForTimeout(2000);
  }

  // ==================== Table Helpers ====================

  async getRowCount() {
    return await this.tableRows.count();
  }

  getRow(index) {
    return this.tableRows.nth(index);
  }

  async getRowCellText(rowIndex, cellIndex) {
    const row = this.getRow(rowIndex);
    const cell = row.getByRole('cell').nth(cellIndex);
    return (await cell.textContent()).trim();
  }

  // Column indexes:
  // 0: User ID, 1: Order ID, 2: Email, 3: Account ID, 4: Wallet Type
  // 5: Transaction Type, 6: Payable Amount, 7: Fee, 8: Applied Rate
  // 9: Markup %, 10: Markup Fee, 11: Received Amount, 12: Bank Receipt
  // 13: Status, 14: Initiated by, 15: Comment, 16: Approved/Rejected By
  // 17: Created At, 18: Updated At, 19: Upload Logs, 20: Edit, 21: Action

  async getRowUserId(index) {
    return await this.getRowCellText(index, 0);
  }

  async getRowOrderId(index) {
    return await this.getRowCellText(index, 1);
  }

  async getRowEmail(index) {
    return await this.getRowCellText(index, 2);
  }

  async getRowWalletType(index) {
    return await this.getRowCellText(index, 4);
  }

  async getRowPayableAmount(index) {
    return await this.getRowCellText(index, 6);
  }

  async getRowStatus(index) {
    return await this.getRowCellText(index, 13);
  }

  async getRowCreatedAt(index) {
    return await this.getRowCellText(index, 17);
  }

  // ==================== Row Actions ====================

  async clickEditOnRow(index) {
    const row = this.getRow(index);
    await row.getByRole('button', { name: 'Edit' }).click();
    await this.page.waitForTimeout(1000);
  }

  async clickViewLogsOnRow(index) {
    const row = this.getRow(index);
    await row.getByRole('button', { name: 'View Logs' }).click();
    await this.page.waitForTimeout(1000);
  }

  async clickReceiptOnRow(index) {
    const row = this.getRow(index);
    await row.getByRole('img', { name: 'receipt' }).click();
    await this.page.waitForTimeout(1000);
  }

  // Click the unnamed action button (last column) on a row
  async clickActionOnRow(index) {
    const row = this.getRow(index);
    const cells = row.getByRole('cell');
    const lastCell = cells.last();
    await lastCell.getByRole('button').click();
    await this.page.waitForTimeout(1000);
  }

  // ==================== Approve/Reject Modal Methods ====================

  async waitForDepositModal() {
    await this.depositModalHeading.waitFor({ state: 'visible', timeout: 5000 });
  }

  async getModalField(labelText) {
    const modal = this.page.locator('#dataModal');
    const label = modal.getByText(labelText, { exact: true });
    const container = label.locator('..');
    const spinbutton = container.getByRole('spinbutton');
    const textbox = container.getByRole('textbox');
    // Try spinbutton first (most fields are spinbuttons), then textbox
    if (await spinbutton.count() > 0) {
      return await spinbutton.inputValue();
    }
    if (await textbox.count() > 0) {
      return await textbox.inputValue();
    }
    return null;
  }

  async getModalDetails() {
    return {
      userId: await this.getModalField('USER ID'),
      walletType: await this.getModalField('Wallet Type'),
      requestedAmount: await this.getModalField('Requested amount'),
      amountToApproved: await this.getModalField('Amount to approved'),
      rate: await this.getModalField('Rate'),
      appliedRate: await this.getModalField('Applied Rate'),
      fee: await this.getModalField('Fee'),
    };
  }

  async setModalAmountToApproved(amount) {
    const input = this.page.getByText('Amount to approved', { exact: true }).locator('..').getByRole('spinbutton');
    await input.clear();
    await input.fill(amount.toString());
  }

  async selectModalAction(action) {
    // action = 'APPROVE' or 'REJECT'
    // The action combobox is the only one with APPROVE/REJECT options
    const actionSelect = this.page.getByRole('combobox').filter({
      has: this.page.locator('option', { hasText: 'APPROVE' }),
    });
    await actionSelect.selectOption(action);
    await this.page.waitForTimeout(500);
  }

  async enterModalComment(comment) {
    // APPROVE shows "Comment" label, REJECT shows "Reason" label
    // Wait for the UI to settle after action selection
    await this.page.waitForTimeout(1000);

    // Use the modal's DOM ID to scope within it
    const modal = this.page.locator('#dataModal');
    const textboxes = modal.getByRole('textbox');
    const count = await textboxes.count();

    // Find the last enabled textbox in the modal (comment/reason field)
    for (let i = count - 1; i >= 0; i--) {
      const isDisabled = await textboxes.nth(i).isDisabled();
      if (!isDisabled) {
        await textboxes.nth(i).fill(comment);
        return;
      }
    }
  }

  async submitModal() {
    await this.modalSubmitButton.click();
    // Wait for the modal to close
    const closed = await this.depositModalHeading
      .waitFor({ state: 'hidden', timeout: 15000 })
      .then(() => true)
      .catch(() => false);

    if (!closed) {
      // Retry submit if modal didn't close
      if (await this.isVisible(this.modalSubmitButton, 1000)) {
        await this.modalSubmitButton.click();
        await this.depositModalHeading.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
      }
    }
    await this.page.waitForTimeout(2000);
  }

  async cancelModal() {
    await this.modalCancelButton.click();
    await this.page.waitForTimeout(1000);
  }

  async isModalReceiptVisible() {
    const receiptText = this.page.getByText('Receipt', { exact: true });
    return await this.isVisible(receiptText, 3000);
  }

  // ==================== Approve/Reject Workflows ====================

  async approveDeposit(rowIndex, comment = 'Approved via automated test') {
    await this.clickActionOnRow(rowIndex);
    await this.waitForDepositModal();
    await this.selectModalAction('APPROVE');
    await this.enterModalComment(comment);
    await this.submitModal();
  }

  async rejectDeposit(rowIndex, comment = 'Rejected via automated test') {
    await this.clickActionOnRow(rowIndex);
    await this.waitForDepositModal();
    await this.selectModalAction('REJECT');
    await this.enterModalComment(comment);
    await this.submitModal();
  }

  // ==================== Search Helpers ====================

  async findRowByEmail(email) {
    const rowCount = await this.getRowCount();
    for (let i = 0; i < rowCount; i++) {
      const rowEmail = await this.getRowEmail(i);
      if (rowEmail.includes(email)) return i;
    }
    return -1;
  }

  async findRowByOrderId(orderId) {
    const rowCount = await this.getRowCount();
    for (let i = 0; i < rowCount; i++) {
      const rowOrderId = await this.getRowOrderId(i);
      if (rowOrderId === orderId.toString()) return i;
    }
    return -1;
  }
}
