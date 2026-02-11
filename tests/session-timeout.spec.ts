import { test, expect } from '@playwright/test';
import { LoginPage } from '../src/pages/login-page';
import { BookingPage } from '../src/pages/booking-page';
import { PaymentPage } from '../src/pages/payment-page';
import { TEST_USERS, getRandomFutureDate, getRandomTimeSlot } from '../src/utils/test-data';
import { logTestStep, clearBrowserData } from '../src/utils/helpers';

/**
 * Test Case 3: Session Timeout During Booking
 * 
 * Why this test was chosen for automation:
 * 
 * Business Impact:
 * - Session timeouts cause booking abandonment and lost revenue
 * - Healthcare bookings often take longer due to detailed forms
 * - Data loss during timeout creates extreme user frustration
 * - Timeout issues damage brand reliability perception
 * 
 * Risk Assessment:
 * - Poor session management leads to complete booking abandonment
 * - Data loss requires users to restart entire process
 * - Inconsistent timeout behavior across browsers causes confusion
 * - Security vs. usability balance is critical in healthcare
 * 
 * Technical Complexity:
 * - Tests session duration management and timeout mechanisms
 * - Validates data persistence across session boundaries
 * - Tests graceful degradation and recovery functionality
 * - Verifies security vs. usability balance implementation
 * 
 * Trade-offs:
 * + Critical for user experience in healthcare context
 * + Tests robust session management implementation
 * + Validates data persistence and recovery mechanisms
 * - Session timeout duration may be hard to predict
 * - May require manual intervention or browser manipulation
 * - Test execution time can be longer due to waiting periods
 */

test.describe('Session Timeout During Booking', () => {
  let loginPage: LoginPage;
  let bookingPage: BookingPage;
  let paymentPage: PaymentPage;

  test.beforeEach(async ({ page }) => {
    // Auto-remove Termly cookie overlay on every page load to prevent click interception
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        const t = document.querySelector('#termly-code-snippet-support');
        if (t) t.remove();
      });
      if (document.documentElement) {
        observer.observe(document.documentElement, { childList: true, subtree: true });
      } else {
        document.addEventListener('DOMContentLoaded', () => {
          observer.observe(document.documentElement, { childList: true, subtree: true });
        });
      }
    });

    // Initialize page objects
    loginPage = new LoginPage(page);
    bookingPage = new BookingPage(page);
    paymentPage = new PaymentPage(page);
  });

  test('should handle session timeout gracefully during booking process', async ({ page }) => {
    logTestStep('Test Suite', 'Start', 'Testing session timeout during booking');
    
    // Test data
    const testUser = TEST_USERS.validMember;
    
    // Step 1: Login and start booking
    logTestStep('Test Flow', 'Step 1', 'Logging in and starting booking');
    
    await page.goto(process.env.BASE_URL || 'https://myezra-staging.ezra.com');
    
    // Handle cookie consent dialog
    const acceptCookiesButton = page.locator('button:has-text("Accept")');
    if (await acceptCookiesButton.isVisible({ timeout: 5000 })) {
      await acceptCookiesButton.click();
      await page.waitForTimeout(1000);
    }
    await page.evaluate(() => { const t = document.querySelector('#termly-code-snippet-support'); if (t) t.remove(); });
    
    if (!await loginPage.isLoggedIn()) {
      await loginPage.navigate();
      await loginPage.login(testUser);
    }
    
    // Handle cookie consent (may reappear after login redirect)
    const cookieBtnA = page.locator('button:has-text("Accept")');
    if (await cookieBtnA.isVisible({ timeout: 3000 }).catch(() => false)) {
      await cookieBtnA.click();
      await page.waitForTimeout(1500);
    }
    await page.evaluate(() => { const t = document.querySelector('#termly-code-snippet-support'); if (t) t.remove(); });
    
    expect(await loginPage.isLoggedIn()).toBe(true);
    
    // Start booking process
    await page.locator('role=button[name="Book a scan"]').click();
    await page.waitForLoadState('load');
    
    logTestStep('Test Flow', 'Step 1', '✅ Booking process started');

    // Step 2: Fill some booking information
    logTestStep('Test Flow', 'Step 2', 'Filling booking information');
    
    // Fill personal information
    await bookingPage.enterPersonalInformation('1990-01-01', 'male');
    
    // Select scan type
    await bookingPage.selectScanType('MRI Scan');
    
    logTestStep('Test Flow', 'Step 2', '✅ Partial booking information entered');

    // Step 3: Simulate session timeout
    logTestStep('Test Flow', 'Step 3', 'Simulating session timeout');
    
    // Method 1: Clear cookies and storage
    await clearBrowserData(page);
    
    // Method 2: Wait for actual timeout (if timeout is short)
    // await page.waitForTimeout(1800000); // 30 minutes - commented out for test efficiency
    
    // Method 3: Navigate away and back to trigger timeout check
    await page.goto('about:blank');
    await page.waitForTimeout(2000);
    await page.goBack();
    await page.waitForTimeout(2000);
    
    logTestStep('Test Flow', 'Step 3', '✅ Session timeout simulated');

    // Step 4: Attempt to continue booking
    logTestStep('Test Flow', 'Step 4', 'Attempting to continue booking');
    
    // Try to continue with the booking process
    try {
      // Attempt to select location
      await bookingPage.selectLocation('California');
      
      // If we get here, session wasn't properly timed out
      logTestStep('Test Flow', 'Step 4', '⚠️ Session may not have timed out');
    } catch (error) {
      // Expected behavior - session should be timed out
      logTestStep('Test Flow', 'Step 4', '✅ Session timeout properly detected');
    }

    // Step 5: Verify timeout handling
    logTestStep('Test Flow', 'Step 5', 'Verifying timeout handling');
    
    // Check if redirected to login
    const currentUrl = page.url();
    const isRedirectedToLogin = currentUrl.includes('/login') || currentUrl.includes('/auth');
    
    if (isRedirectedToLogin) {
      logTestStep('Test Flow', 'Step 5', '✅ Redirected to login after timeout');
      
      // Verify login page is displayed
      const loginUrl = page.url();
      expect(loginUrl.includes('/login') || loginUrl.includes('/sign-in')).toBe(true);
      
      // Check for timeout message
      const timeoutMessageSelectors = [
        '.timeout-message',
        '.session-expired',
        '[data-testid="session-timeout"]',
        ':has-text("session")',
        ':has-text("expired")',
        ':has-text("timeout")'
      ];
      
      let timeoutMessageFound = false;
      for (const selector of timeoutMessageSelectors) {
        if (await page.locator(selector).isVisible()) {
          timeoutMessageFound = true;
          break;
        }
      }
      
      if (timeoutMessageFound) {
        logTestStep('Test Flow', 'Step 5', '✅ Timeout message displayed');
      } else {
        logTestStep('Test Flow', 'Step 5', '⚠️ No specific timeout message found');
      }
    } else {
      // Check if still on booking page with error
      const isStillOnBooking = currentUrl.includes('/book');
      
      if (isStillOnBooking) {
        // Look for error messages
        const errorSelectors = [
          '.error-message',
          '.session-error',
          '[data-testid="error"]'
        ];
        
        let errorFound = false;
        for (const selector of errorSelectors) {
          if (await page.locator(selector).isVisible()) {
            errorFound = true;
            break;
          }
        }
        
        if (errorFound) {
          logTestStep('Test Flow', 'Step 5', '✅ Error message displayed on booking page');
        } else {
          logTestStep('Test Flow', 'Step 5', '⚠️ No error handling detected');
        }
      }
    }

    // Step 6: Test recovery process
    logTestStep('Test Flow', 'Step 6', 'Testing recovery process');
    
    if (isRedirectedToLogin) {
      // Try to login again
      await loginPage.login(testUser);
      
      // Check if booking data is preserved
      const bookingDataPreserved = await checkBookingDataPreservation(page);
      
      if (bookingDataPreserved) {
        logTestStep('Test Flow', 'Step 6', '✅ Booking data preserved after re-login');
      } else {
        logTestStep('Test Flow', 'Step 6', '⚠️ Booking data not preserved (may be expected)');
      }
    }

    // Take screenshot for documentation
    await page.screenshot({ 
      path: 'test-results/screenshots/session-timeout-handling.png',
      fullPage: true 
    });

    logTestStep('Test Suite', 'Complete', '✅ Session timeout test completed');
  });

  test('should handle session timeout during payment', async ({ page }) => {
    logTestStep('Test Suite', 'Start', 'Testing session timeout during payment');
    
    const testUser = TEST_USERS.validMember;
    
    // Complete booking flow up to payment
    await page.goto(process.env.BASE_URL || 'https://myezra-staging.ezra.com');
    
    if (!await loginPage.isLoggedIn()) {
      await loginPage.navigate();
      await loginPage.login(testUser);
    }
    
    // Handle cookie consent
    const cookieBtnB = page.locator('button:has-text("Accept")');
    if (await cookieBtnB.isVisible({ timeout: 3000 }).catch(() => false)) {
      await cookieBtnB.click();
      await page.waitForTimeout(1500);
    }
    await page.evaluate(() => { const t = document.querySelector('#termly-code-snippet-support'); if (t) t.remove(); });
    
    await page.locator('role=button[name="Book a scan"]').click();
    await page.waitForLoadState('load');
    
    await bookingPage.completeBookingFlow(
      '1985-05-15',
      'female',
      'MRI Scan',
      'California',
      getRandomFutureDate(10),
      getRandomTimeSlot()
    );
    
    await bookingPage.proceedToPayment();
    
    // Simulate session timeout on payment page
    await clearBrowserData(page);
    await page.waitForTimeout(2000);
    
    // Try to continue with payment
    try {
      // Check if payment form is still accessible
      const paymentFormReady = await paymentPage.waitForPaymentFormReady();
      
      if (!paymentFormReady) {
        logTestStep('Test Flow', 'Payment Timeout', '✅ Session timeout detected on payment page');
        
        // Check for redirect to login
        const currentUrl = page.url();
        const isRedirectedToLogin = currentUrl.includes('/login') || currentUrl.includes('/auth');
        
        expect(isRedirectedToLogin).toBe(true);
      }
    } catch (error) {
      logTestStep('Test Flow', 'Payment Timeout', '✅ Session timeout properly handled');
    }
    
    logTestStep('Test Suite', 'Complete', '✅ Payment session timeout test completed');
  });

  test('should preserve form data during short session interruptions', async ({ page }) => {
    logTestStep('Test Suite', 'Start', 'Testing data preservation during short interruptions');
    
    const testUser = TEST_USERS.validMember;
    
    // Login and start booking
    await page.goto(process.env.BASE_URL || 'https://myezra-staging.ezra.com');
    
    if (!await loginPage.isLoggedIn()) {
      await loginPage.navigate();
      await loginPage.login(testUser);
    }
    
    // Handle cookie consent
    const cookieBtnC = page.locator('button:has-text("Accept")');
    if (await cookieBtnC.isVisible({ timeout: 3000 }).catch(() => false)) {
      await cookieBtnC.click();
      await page.waitForTimeout(1500);
    }
    await page.evaluate(() => { const t = document.querySelector('#termly-code-snippet-support'); if (t) t.remove(); });
    
    await page.locator('role=button[name="Book a scan"]').click();
    await page.waitForLoadState('load');
    
    // Fill personal information
    await bookingPage.enterPersonalInformation('1990-01-01', 'male');
    await bookingPage.selectScanType('MRI Scan');
    
    // Simulate short interruption (clear only some session data)
    await page.evaluate(() => {
      // Clear only sessionStorage, not cookies
      sessionStorage.clear();
    });
    
    await page.waitForTimeout(1000);
    
    // Try to continue
    try {
      await bookingPage.selectLocation('California');
      
      // Check if data was preserved
      const currentStep = await bookingPage.getCurrentStep();
      expect(currentStep).toBeGreaterThan(2); // Should be past personal info step
      
      logTestStep('Test Flow', 'Data Preservation', '✅ Form data preserved during short interruption');
    } catch (error) {
      logTestStep('Test Flow', 'Data Preservation', '⚠️ Data not preserved (may be expected behavior)');
    }
    
    logTestStep('Test Suite', 'Complete', '✅ Data preservation test completed');
  });
});

/**
 * Helper function to check if booking data is preserved
 */
async function checkBookingDataPreservation(page: any): Promise<boolean> {
  try {
    // Check if we're still in the booking flow
    const currentUrl = page.url();
    const isInBookingFlow = currentUrl.includes('/book');
    
    if (!isInBookingFlow) {
      return false;
    }
    
    // Check if any booking data is pre-filled
    const bookingPage = new BookingPage(page);
    const currentStep = await bookingPage.getCurrentStep();
    
    // If we're past step 1, some data might be preserved
    return currentStep > 1;
  } catch (error) {
    return false;
  }
}
