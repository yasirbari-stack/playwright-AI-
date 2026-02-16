import { test, expect } from '@playwright/test';

test('test', async ({ page }) => {
  await page.getByRole('button', { name: 'Deposit' }).click();
  await page.locator('.css-y5kmmo > div:nth-child(2)').click();
  const amountColumn = page.getByRole('textbox', { name: 'Enter amount' });

  await amountColumn.click();
  await amountColumn.fill('100');
  const amountToBeDeposited = page.locator("(//p[text()='Amount to be Deposited']/following::p)[1]");

  const rate = page.locator("(//p[text()='Amount to be Deposited']/following::p)[3]");

  const fee = page.locator("(//p[text()='Amount to be Deposited']/following::p)[5]");


  
});  
