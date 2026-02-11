import { test, expect } from '@playwright/test';
import { LoginPage } from '../src/pages/login-page';
import { BookingPage } from '../src/pages/booking-page';
import { PaymentPage } from '../src/pages/payment-page';
import { TEST_USERS, getTestCard, getRandomFutureDate, getRandomTimeSlot } from '../src/utils/test-data';
import { logTestStep } from '../src/utils/helpers';

/**
 * Test Case 2: Payment Failure Handling
 * 
 * Why this test was chosen for automation:
 * 
 * Business Impact:
 * - Payment failures are common user experience issues
 * - Proper error handling prevents customer abandonment
 * - Clear error messages reduce support ticket volume
 * - Recovery paths are critical for conversion rates
 * 
 * Risk Assessment:
 * - Poor failure handling causes lost revenue and customer churn
 * - Confusing error messages damage brand reputation
 * - Inadequate retry mechanisms frustrate users
 * - State management issues can cause duplicate charges
 * 
 * Technical Complexity:
 * - Tests Stripe error code handling and mapping
 * - Validates user-friendly error message display
 * - Ensures booking state management (no partial bookings)
 * - Tests retry flow functionality and data persistence
 * 
 * Trade-offs:
 * + High impact on user experience and conversion
 * + Tests critical error handling pathways
 * + Validates robustness of payment integration
 * - Requires multiple test scenarios for different failure types
 * - Error message content may change frequently
 * - More complex test data management
 */

test.describe('Payment Failure Handling', () => {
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

  test('should handle declined payment gracefully', async ({ page }) => {
    logTestStep('Test Suite', 'Start', 'Testing declined payment handling');
    
    // Test data
    const testUser = TEST_USERS.validMember;
    const declinedCard = getTestCard('declined');
    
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
    const cookieBtn1 = page.locator('button:has-text("Accept")');
    if (await cookieBtn1.isVisible({ timeout: 3000 }).catch(() => false)) {
      await cookieBtn1.click();
      await page.waitForTimeout(1500);
    }
    await page.evaluate(() => { const t = document.querySelector('#termly-code-snippet-support'); if (t) t.remove(); });
    
    // Start booking process
    await page.locator('role=button[name="Book a scan"]').click();
    await page.waitForLoadState('load');
    
    // Step 2: Complete booking flow up to payment
    logTestStep('Test Flow', 'Step 2', 'Completing booking details');
    
    const bookingDetails = await bookingPage.completeBookingFlow(
      '1990-01-01',
      'male',
      'MRI Scan',
      'California',
      getRandomFutureDate(7),
      getRandomTimeSlot()
    );
    
    await bookingPage.proceedToPayment();
    
    // Step 3: Attempt payment with declined card
    logTestStep('Test Flow', 'Step 3', 'Attempting payment with declined card');
    
    const paymentResult = await paymentPage.completePayment(declinedCard);
    
    // Verify payment failed
    expect(paymentResult.success).toBe(false);
    expect(paymentResult.message).toBeTruthy();
    
    logTestStep('Test Flow', 'Step 3', '✅ Payment properly declined');

    // Step 4: Verify error handling
    logTestStep('Test Flow', 'Step 4', 'Verifying error handling');
    
    // Check for clear error message
    const hasError = await paymentPage.hasError();
    expect(hasError).toBe(true);
    
    const errorMessage = await paymentPage.getErrorMessage();
    expect(errorMessage).toBeTruthy();
    expect(errorMessage.length).toBeGreaterThan(0);
    
    // Verify error message is user-friendly (not technical)
    const technicalTerms = ['api', '500', 'exception', 'null', 'undefined'];
    const hasTechnicalTerms = technicalTerms.some(term => 
      errorMessage.toLowerCase().includes(term)
    );
    expect(hasTechnicalTerms).toBe(false);
    
    logTestStep('Test Flow', 'Step 4', '✅ Error message is user-friendly');

    // Step 5: Verify retry functionality
    logTestStep('Test Flow', 'Step 5', 'Testing retry functionality');
    
    // Check if user can retry payment
    const retryButton = 'button:has-text("Retry"), button:has-text("Try Again"), .retry-button';
    const canRetry = await page.locator(retryButton).isVisible();
    
    if (canRetry) {
      await page.locator(retryButton).first().click();
      await page.waitForTimeout(2000);
      
      // Verify payment form is still available
      const paymentFormReady = await paymentPage.waitForPaymentFormReady();
      expect(paymentFormReady).toBe(true);
      
      logTestStep('Test Flow', 'Step 5', '✅ Retry functionality works');
    } else {
      // Check if user is redirected back to payment form
      const currentUrl = page.url();
      const stillOnPaymentPage = currentUrl.includes('/payment') || currentUrl.includes('checkout') || currentUrl.includes('book-scan');
      expect(stillOnPaymentPage).toBe(true);
      
      logTestStep('Test Flow', 'Step 5', '✅ User can attempt payment again');
    }

    // Step 6: Verify booking state
    logTestStep('Test Flow', 'Step 6', 'Verifying booking state');
    
    // Check that no booking was created
    // This would typically involve checking for booking confirmation elements
    const confirmationElements = [
      '.booking-confirmation',
      '.confirmation-number',
      '[data-testid="confirmation"]'
    ];
    
    let confirmationFound = false;
    for (const selector of confirmationElements) {
      if (await page.locator(selector).isVisible()) {
        confirmationFound = true;
        break;
      }
    }
    
    expect(confirmationFound).toBe(false);
    
    logTestStep('Test Flow', 'Step 6', '✅ No booking created after payment failure');

    // Take screenshot for documentation
    await page.screenshot({ 
      path: 'test-results/screenshots/payment-failure-declined.png',
      fullPage: true 
    });

    logTestStep('Test Suite', 'Complete', '✅ Declined payment test completed successfully');
  });

  test('should handle insufficient funds error', async ({ page }) => {
    logTestStep('Test Suite', 'Start', 'Testing insufficient funds handling');
    
    const testUser = TEST_USERS.validMember;
    const insufficientFundsCard = getTestCard('insufficient_funds');
    
    // Complete booking flow up to payment
    await page.goto(process.env.BASE_URL || 'https://myezra-staging.ezra.com');
    
    if (!await loginPage.isLoggedIn()) {
      await loginPage.navigate();
      await loginPage.login(testUser);
    }
    
    // Handle cookie consent
    const cookieBtn2 = page.locator('button:has-text("Accept")');
    if (await cookieBtn2.isVisible({ timeout: 3000 }).catch(() => false)) {
      await cookieBtn2.click();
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
    
    // Attempt payment with insufficient funds card
    const paymentResult = await paymentPage.completePayment(insufficientFundsCard);
    
    expect(paymentResult.success).toBe(false);
    
    // Verify specific insufficient funds handling
    const errorMessage = await paymentPage.getErrorMessage();
    const isInsufficientFundsError = errorMessage.toLowerCase().includes('insufficient') ||
                                   errorMessage.toLowerCase().includes('funds') ||
                                   errorMessage.toLowerCase().includes('declined');
    
    expect(isInsufficientFundsError).toBe(true);
    
    logTestStep('Test Suite', 'Complete', '✅ Insufficient funds test completed');
  });

  test('should handle expired card error', async ({ page }) => {
    logTestStep('Test Suite', 'Start', 'Testing expired card handling');
    
    const testUser = TEST_USERS.validMember;
    const expiredCard = getTestCard('expired');
    
    // Complete booking flow up to payment
    await page.goto(process.env.BASE_URL || 'https://myezra-staging.ezra.com');
    
    if (!await loginPage.isLoggedIn()) {
      await loginPage.navigate();
      await loginPage.login(testUser);
    }
    
    // Handle cookie consent
    const cookieBtn3 = page.locator('button:has-text("Accept")');
    if (await cookieBtn3.isVisible({ timeout: 3000 }).catch(() => false)) {
      await cookieBtn3.click();
      await page.waitForTimeout(1500);
    }
    await page.evaluate(() => { const t = document.querySelector('#termly-code-snippet-support'); if (t) t.remove(); });
    
    await page.locator('role=button[name="Book a scan"]').click();
    await page.waitForLoadState('load');
    
    await bookingPage.completeBookingFlow(
      '1992-03-15',
      'male',
      'Lungs CT Scan',
      'California',
      getRandomFutureDate(5),
      getRandomTimeSlot()
    );
    
    await bookingPage.proceedToPayment();
    
    // Attempt payment with expired card
    const paymentResult = await paymentPage.completePayment(expiredCard);
    
    expect(paymentResult.success).toBe(false);
    
    // Verify specific expired card handling
    const errorMessage = await paymentPage.getErrorMessage();
    const isExpiredError = errorMessage.toLowerCase().includes('expir') ||
                          errorMessage.toLowerCase().includes('invalid') ||
                          errorMessage.toLowerCase().includes('declined');
    
    expect(isExpiredError).toBe(true);
    
    logTestStep('Test Suite', 'Complete', '✅ Expired card test completed');
  });

  test('should handle multiple payment failures gracefully', async ({ page }) => {
    test.setTimeout(240000);
    logTestStep('Test Suite', 'Start', 'Testing multiple payment failures');
    
    const testUser = TEST_USERS.validMember;
    const failedCards = [
      getTestCard('declined'),
      getTestCard('insufficient_funds')
    ];
    
    // Complete booking flow up to payment
    await page.goto(process.env.BASE_URL || 'https://myezra-staging.ezra.com');
    
    if (!await loginPage.isLoggedIn()) {
      await loginPage.navigate();
      await loginPage.login(testUser);
    }
    
    // Handle cookie consent
    const cookieBtn4 = page.locator('button:has-text("Accept")');
    if (await cookieBtn4.isVisible({ timeout: 3000 }).catch(() => false)) {
      await cookieBtn4.click();
      await page.waitForTimeout(1500);
    }
    await page.evaluate(() => { const t = document.querySelector('#termly-code-snippet-support'); if (t) t.remove(); });
    
    await page.locator('role=button[name="Book a scan"]').click();
    await page.waitForLoadState('load');
    
    await bookingPage.completeBookingFlow(
      '1988-08-20',
      'female',
      'Heart CT Scan',
      'California',
      getRandomFutureDate(8),
      getRandomTimeSlot()
    );
    
    await bookingPage.proceedToPayment();
    
    // Attempt multiple failed payments
    for (let i = 0; i < failedCards.length; i++) {
      logTestStep('Test Flow', `Attempt ${i + 1}`, `Testing ${failedCards[i].name}`);
      
      const paymentResult = await paymentPage.completePayment(failedCards[i]);
      expect(paymentResult.success).toBe(false);
      
      // Verify error handling after each failure
      const hasError = await paymentPage.hasError();
      expect(hasError).toBe(true);
      
      // Check if user can try again
      const retryButton = 'button:has-text("Retry"), button:has-text("Try Again")';
      const canRetry = await page.locator(retryButton).isVisible();
      
      if (canRetry) {
        await page.locator(retryButton).first().click();
        await page.waitForTimeout(2000);
      }
      
      // Verify payment form is still available
      const paymentFormReady = await paymentPage.waitForPaymentFormReady();
      expect(paymentFormReady).toBe(true);
    }
    
    logTestStep('Test Suite', 'Complete', '✅ Multiple payment failures test completed');
  });

  test('should preserve booking data during payment retry', async ({ page }) => {
    logTestStep('Test Suite', 'Start', 'Testing data preservation during retry');
    
    const testUser = TEST_USERS.validMember;
    const declinedCard = getTestCard('declined');
    const successCard = getTestCard('success');
    
    // Complete booking flow up to payment
    await page.goto(process.env.BASE_URL || 'https://myezra-staging.ezra.com');
    
    if (!await loginPage.isLoggedIn()) {
      await loginPage.navigate();
      await loginPage.login(testUser);
    }
    
    // Handle cookie consent
    const cookieBtn5 = page.locator('button:has-text("Accept")');
    if (await cookieBtn5.isVisible({ timeout: 3000 }).catch(() => false)) {
      await cookieBtn5.click();
      await page.waitForTimeout(1500);
    }
    await page.evaluate(() => { const t = document.querySelector('#termly-code-snippet-support'); if (t) t.remove(); });
    
    await page.locator('role=button[name="Book a scan"]').click();
    await page.waitForLoadState('load');
    
    const bookingDetails = await bookingPage.completeBookingFlow(
      '1990-01-01',
      'male',
      'MRI Scan with Spine',
      'California',
      getRandomFutureDate(7),
      '10:00'
    );
    
    await bookingPage.proceedToPayment();
    
    // Store original booking details
    const originalAmount = await paymentPage.getOrderTotal();
    
    // Attempt payment with declined card
    await paymentPage.completePayment(declinedCard);
    
    // Verify error and retry
    const retryButton = 'button:has-text("Retry"), button:has-text("Try Again")';
    if (await page.locator(retryButton).isVisible()) {
      await page.locator(retryButton).first().click();
      await page.waitForTimeout(2000);
    }
    
    // Verify booking details are preserved
    const preservedAmount = await paymentPage.getOrderTotal();
    expect(preservedAmount).toBe(originalAmount);
    
    // Complete with successful payment
    const finalPaymentResult = await paymentPage.completePayment(successCard);
    expect(finalPaymentResult.success).toBe(true);
    
    logTestStep('Test Suite', 'Complete', '✅ Data preservation test completed');
  });
});
