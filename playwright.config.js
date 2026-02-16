// @ts-check
import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

// Load environment-specific .env file based on TEST_ENV
// Usage: TEST_ENV=qa npx playwright test
//        TEST_ENV=prod npx playwright test
const env = process.env.TEST_ENV || 'staging';
dotenv.config({ path: `.env.${env}` });

console.log(`Running tests on: ${env.toUpperCase()} (${process.env.BASE_URL})`);

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 120000,
  reporter: 'html',
  use: {
    baseURL: process.env.BASE_URL,
    headless: false,
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'chrome',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
  ],
});
