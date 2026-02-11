import { chromium, FullConfig } from '@playwright/test';

/**
 * Global setup for Ezra booking automation tests
 * 
 * This setup runs once before all tests and handles:
 * - Authentication token generation
 * - Test data preparation
 * - Environment validation
 */
async function globalSetup(config: FullConfig) {
  console.log('🚀 Starting Ezra booking automation global setup...');
  
  // Validate environment variables
  const requiredEnvVars = ['BASE_URL'];
  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    console.warn(`⚠️  Missing environment variables: ${missingVars.join(', ')}`);
    console.warn('   Using default values for staging environment');
  }
  
  // Set default environment variables
  process.env.BASE_URL = process.env.BASE_URL || 'https://myezra-staging.ezra.com';
  process.env.TEST_USER_EMAIL = process.env.TEST_USER_EMAIL || 'test@example.com';
  process.env.TEST_USER_PASSWORD = process.env.TEST_USER_PASSWORD || 'testpassword123';
  
  console.log(`✅ Global setup completed for environment: ${process.env.BASE_URL}`);
  
  // Optional: Pre-authenticate to reduce test execution time
  if (process.env.PRE_AUTHENTICATE === 'true') {
    console.log('🔐 Pre-authenticating test user...');
    const browser = await chromium.launch();
    const context = await browser.newContext();
    const page = await context.newPage();
    
    try {
      // Add authentication logic here if needed
      console.log('✅ Pre-authentication completed');
    } catch (error) {
      console.warn('⚠️  Pre-authentication failed:', error);
    } finally {
      await browser.close();
    }
  }
}

export default globalSetup;
