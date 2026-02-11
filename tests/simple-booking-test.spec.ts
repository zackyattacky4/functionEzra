import { test, expect } from '@playwright/test';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });

test.describe('Simple Ezra Booking Test', () => {
  test('should login and find book scan button', async ({ page }) => {
    console.log('🚀 Starting simple Ezra booking test');
    
    // Auto-remove Termly cookie overlay on every page load to prevent click interception
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        const termly = document.querySelector('#termly-code-snippet-support');
        if (termly) termly.remove();
      });
      if (document.documentElement) {
        observer.observe(document.documentElement, { childList: true, subtree: true });
      } else {
        document.addEventListener('DOMContentLoaded', () => {
          observer.observe(document.documentElement, { childList: true, subtree: true });
        });
      }
    });
    
    // Step 1: Navigate to site
    await page.goto(process.env.BASE_URL || 'https://myezra-staging.ezra.com');
    console.log('✅ Navigated to site');
    
    // Step 2: Handle cookie consent (Termly)
    try {
      const acceptButton = page.locator('button:has-text("Accept")');
      if (await acceptButton.isVisible({ timeout: 5000 })) {
        await acceptButton.click();
        await page.waitForTimeout(2000);
        console.log('✅ Handled cookie consent');
      }
    } catch (error) {
      console.log('ℹ️ No cookie consent button found');
    }
    // Fallback: forcibly remove Termly overlay if still present
    await page.evaluate(() => {
      const termly = document.querySelector('#termly-code-snippet-support');
      if (termly) termly.remove();
    });
    
    // Step 3: Check if already logged in using positive detection
    const currentUrl = page.url();
    console.log(`📍 Current URL: ${currentUrl}`);
    
    // Positively detect auth: look for elements only visible when logged in
    let isLoggedIn = false;
    const loggedInIndicators = [
      'button:has-text("Book a scan")',
      'a:has-text("Book a scan")',
      '[data-testid="book-scan-btn"]',
      'button:has-text("Logout")',
      'button:has-text("Sign Out")',
      'a:has-text("My Account")',
      '.user-menu',
      '.user-avatar'
    ];
    
    for (const selector of loggedInIndicators) {
      try {
        if (await page.locator(selector).first().isVisible({ timeout: 500 })) {
          isLoggedIn = true;
          console.log(`✅ Already logged in (found: ${selector})`);
          break;
        }
      } catch {
        // continue
      }
    }
    
    if (!isLoggedIn) {
      console.log('🔐 Need to login');
      
      // Navigate to sign-in page explicitly if not already there
      if (!currentUrl.includes('/sign-in') && !currentUrl.includes('/login')) {
        await page.goto((process.env.BASE_URL || 'https://myezra-staging.ezra.com') + '/sign-in');
        await page.waitForTimeout(2000);
      }
      
      // Fill login form
      await page.fill('input[name="email"], input[type="email"]', 'zack.s.clayton@gmail.com');
      await page.fill('input[name="password"], input[type="password"]', 'zackclaytonEzraTest!');
      
      // Click login button
      const loginButton = page.locator('button[type="submit"], button:has-text("Submit"), button:has-text("Sign In")');
      await loginButton.click();
      
      // Wait for login to complete
      await page.waitForTimeout(5000);
      
      const newUrl = page.url();
      console.log(`📍 After login URL: ${newUrl}`);
      
      if (newUrl.includes('/sign-in') || newUrl.includes('/login')) {
        throw new Error('Login failed - still on login page');
      }
      
      console.log('✅ Login successful');
    }
    
    // Step 3b: Handle cookie consent again (may reappear after login redirect)
    try {
      const acceptButton = page.locator('button:has-text("Accept")');
      if (await acceptButton.isVisible({ timeout: 3000 })) {
        await acceptButton.click();
        await page.waitForTimeout(2000);
        console.log('✅ Handled cookie consent (post-login)');
      }
    } catch (error) {
      console.log('ℹ️ No cookie consent found (post-login)');
    }
    // Fallback: forcibly remove Termly overlay if still present
    await page.evaluate(() => {
      const termly = document.querySelector('#termly-code-snippet-support');
      if (termly) termly.remove();
    });
    
    // Step 4: Look for book scan button
    console.log('🔍 Looking for book scan button...');
    
    const bookScanSelectors = [
      '[data-testid="book-scan-btn"]',
      'text="Book a scan"',
      'role=link[name="Book a scan"]',
      'role=button[name="Book a scan"]',
      ':text("Book a scan")',
      'button:has-text("Book a scan")',
      'a:has-text("Book a scan")',
      '*:has-text("Book a scan"):not(:has(*:has-text("Book a scan")))',
      'button:has-text("Book")',
      'a:has-text("Book")',
      'nav button:has-text("Book")',
      'header button:has-text("Book")'
    ];
    
    let buttonFound = false;
    for (const selector of bookScanSelectors) {
      try {
        const element = page.locator(selector);
        if (await element.isVisible({ timeout: 2000 })) {
          console.log(`✅ Found book scan button with selector: ${selector}`);
          await element.first().click();
          buttonFound = true;
          break;
        }
      } catch (error) {
        // Continue to next selector
      }
    }
    
    if (!buttonFound) {
      // Take screenshot for debugging
      await page.screenshot({ 
        path: 'test-results/simple-test-debug.png',
        fullPage: true 
      });
      
      const pageTitle = await page.title();
      const pageUrl = page.url();
      console.log(`❌ Book scan button not found. Page: ${pageTitle}, URL: ${pageUrl}`);
      console.log('📸 Screenshot saved to test-results/simple-test-debug.png');
      
      throw new Error('Book a scan button not found on the page');
    }
    
    // Step 5: Wait for navigation
    await page.waitForTimeout(3000);
    
    const finalUrl = page.url();
    console.log(`📍 Final URL after clicking book scan: ${finalUrl}`);
    
    // Take screenshot of success
    await page.screenshot({ 
      path: 'test-results/simple-test-success.png',
      fullPage: true 
    });
    
    console.log('🎉 Test completed successfully!');
  });
});
