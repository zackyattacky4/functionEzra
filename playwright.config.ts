import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright Configuration for Ezra Booking Automation
 * 
 * This configuration is optimized for healthcare booking flow testing with:
 * - Parallel execution for efficiency
 * - Mobile and desktop viewport testing
 * - Comprehensive reporting
 * - Environment-specific settings
 */
export default defineConfig({
  testDir: './tests',
  
  // Run tests in parallel for faster execution
  fullyParallel: true,
  
  // Fail the build on CI if you accidentally left test.only in the source code
  forbidOnly: !!process.env.CI,
  
  // Retry on CI only
  retries: process.env.CI ? 2 : 0,
  
  // Serial execution — all tests share a single test account, so parallel runs cause conflicts
  workers: 1,
  
  // Reporter configuration for comprehensive test reporting
  reporter: [
    ['html', { outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results.json' }],
    ['junit', { outputFile: 'test-results.xml' }],
    ['line'],
    ['list']
  ],
  
  // Global timeout for each test (120 seconds for multi-step healthcare booking flows)
  timeout: 120000,
  
  // Global setup and teardown
  globalSetup: require.resolve('./global-setup.ts'),
  
  use: {
    // Base URL for Ezra staging environment
    baseURL: process.env.BASE_URL || 'https://myezra-staging.ezra.com',
    
    // Collect trace when retrying the failed test
    trace: 'on-first-retry',
    
    // Take screenshot on failure
    screenshot: 'only-on-failure',
    
    // Record video on failure
    video: 'retain-on-failure',
    
    // Action timeout
    actionTimeout: 10000,
    
    // Navigation timeout
    navigationTimeout: 15000,
    
    // Ignore HTTPS errors for staging environment
    ignoreHTTPSErrors: true,
    
    // User agent for consistent testing
    userAgent: 'Ezra-Automation-Playwright/1.0.0'
  },

  // Configure projects for major browsers and mobile devices
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    },
  ],

  // Run your local dev server before starting the tests
  // webServer: {
  //   command: 'echo "No local server needed - testing external staging environment"',
  //   port: 3000,
  //   reuseExistingServer: !process.env.CI,
  // },
});
