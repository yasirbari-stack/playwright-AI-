// Each test file uses a different user for parallel execution
// Update credentials in .env.qa / .env.prod files
export const testUsers = {
  loginPageTest: {
    email: process.env.USER1_EMAIL,
    password: process.env.USER1_PASSWORD,
  },
  overviewPageTest: {
    email: process.env.USER2_EMAIL,
    password: process.env.USER2_PASSWORD,
  },
};

export const adminUser = {
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
  baseUrl: process.env.ADMIN_BASE_URL,
};

export const signupData = {
  country: 'India',
  phone: '0000000000',
  password: 'Pass@12345',
};

export const mailosaurConfig = {
  serverId: process.env.MAILOSAUR_SERVER_ID,
  apiKey: process.env.MAILOSAUR_API_KEY,
};

