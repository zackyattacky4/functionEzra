import { Page, expect } from '@playwright/test';
import { BasePage } from './base-page';
import { PaymentDetails, TestCard } from '../types';
import { TIMEOUTS } from '../utils/test-data';
import { logTestStep } from '../utils/helpers';

/**
 * Payment Page Object
 * 
 * Handles payment processing including Stripe integration,
 * payment form filling, and payment status verification
 */
export class PaymentPage extends BasePage {
  // Selectors
  private readonly selectors = {
    // Payment form elements
    cardNumberInput: 'input[name="cardnumber"], input[placeholder*="Card"], #card-number',
    expiryInput: 'input[name="exp-date"], input[placeholder*="MM/YY"], #expiry',
    cvvInput: 'input[name="cvc"], input[placeholder*="CVV"], #cvv',
    cardholderNameInput: 'input[name="name"], input[placeholder*="Name"], #cardholder-name',
    
    // Stripe specific elements
    stripeElement: '.StripeElement, [data-testid="stripe-element"]',
    cardNumberElement: '#card-number-element, [data-elements="cardNumber"]',
    expiryElement: '#card-expiry-element, [data-elements="cardExpiry"]',
    cvvElement: '#card-cvc-element, [data-elements="cardCvc"]',
    
    // Payment buttons
    submitPaymentButton: 'button:has-text("Pay"), button:has-text("Submit Payment"), button:has-text("Continue"), button[type="submit"]',
    cancelButton: 'button:has-text("Cancel"), .cancel-button',
    
    // Payment status
    paymentSuccess: '.payment-success, .success-message, [data-testid="payment-success"]',
    paymentError: '.payment-error, .error-message, [data-testid="payment-error"]',
    processingIndicator: '.processing, .loading, [data-testid="processing"]',
    
    // Order summary
    orderSummary: '.order-summary, .booking-summary, [data-testid="order-summary"]',
    totalAmount: '.total, .amount, [data-testid="total"]',
    
    // Security elements
    secureBadge: '.secure-badge, .ssl-badge, [data-testid="secure"]',
    savedCards: '.saved-cards, [data-testid="saved-cards"]',
    
    // Common elements
    errorMessage: '.error-message, .alert-danger, [data-testid="error"]',
    successMessage: '.success-message, .alert-success, [data-testid="success"]'
  };

  constructor(page: Page) {
    super(page, 'PaymentPage');
  }

  /**
   * Get the payment page URL
   */
  protected getPageUrl(): string {
    return '/payment';
  }

  /**
   * Verify payment page has loaded correctly
   */
  protected async verifyPageLoaded(): Promise<void> {
    // Wait for page to load
    await this.page.waitForLoadState('load', { timeout: TIMEOUTS.long });
    
    // Check if we're on payment page
    const currentUrl = this.getCurrentUrl();
    const isPaymentPage = currentUrl.includes('/payment') || currentUrl.includes('checkout');
    expect(isPaymentPage).toBe(true);
    
    // Wait for Stripe elements to load
    await this.waitForStripeElements();
    
    // Verify payment form is present
    await this.waitForElement(this.selectors.submitPaymentButton, TIMEOUTS.medium);
  }

  /**
   * Wait for Stripe elements to load
   */
  private async waitForStripeElements(): Promise<void> {
    // Stripe Elements uses iframes with various naming conventions
    await this.page.waitForSelector(
      'iframe[src*="stripe"], iframe[name*="__privateStripeFrame"], iframe[title*="payment"], .StripeElement, iframe[src*="js.stripe.com"]',
      { timeout: TIMEOUTS.long }
    );
    // Additional wait for Stripe JS to initialize inputs inside iframes
    await this.wait(3000);
  }

  /**
   * Fill payment form with test card details
   */
  async fillPaymentForm(paymentDetails: PaymentDetails): Promise<void> {
    logTestStep(this.pageName, 'Fill Payment', 'Filling payment form');
    
    // Ezra uses Stripe Payment Element — fill iframes directly
    await this.fillStripeElements(paymentDetails);
    
    // Take screenshot after filling form
    await this.takeScreenshot('payment-form-filled');
  }

  /**
   * Fill Stripe payment elements
   */
  private async fillStripeElements(paymentDetails: PaymentDetails): Promise<void> {
    await this.waitForStripeElements();
    
    // Diagnostic: log all iframe attributes to find the right ones
    const iframeInfo = await this.page.evaluate(() => {
      const frames = Array.from(document.querySelectorAll('iframe'));
      return frames.map((f, i) => ({ idx: i, name: f.name, src: f.src?.substring(0, 100), title: f.title }));
    });
    logTestStep(this.pageName, 'Stripe', `Found ${iframeInfo.length} iframes: ${JSON.stringify(iframeInfo)}`);
    
    // Stripe iframes have titles like "Secure card number input frame", "Secure expiration date input frame", etc.
    // Match by title keywords
    const fillByTitle = async (titlePattern: RegExp, value: string, fieldName: string): Promise<boolean> => {
      // Try title-based matching first
      for (const info of iframeInfo) {
        if (titlePattern.test(info.title || '')) {
          const frame = this.page.frameLocator(`iframe[title="${info.title}"]`);
          await frame.locator('input').first().fill(value);
          logTestStep(this.pageName, 'Stripe', `Filled ${fieldName} via title: "${info.title}"`);
          return true;
        }
      }
      return false;
    };
    
    // Find the main payment iframe — "Secure payment input frame" (Stripe Payment Element)
    const paymentFrame = iframeInfo.find(f => /payment.*input|secure.*payment/i.test(f.title || ''));
    
    if (paymentFrame) {
      // Stripe Payment Element: single iframe with all fields
      const frameSel = `iframe[title="${paymentFrame.title}"]`;
      const frame = this.page.frameLocator(frameSel);
      logTestStep(this.pageName, 'Stripe', `Using Payment Element iframe: "${paymentFrame.title}"`);
      
      // Dump all inputs inside the iframe for diagnostics
      const inputInfo = await frame.locator('input').evaluateAll(inputs =>
        inputs.map(inp => ({ name: (inp as HTMLInputElement).name, id: inp.id, placeholder: (inp as HTMLInputElement).placeholder, type: (inp as HTMLInputElement).type }))
      );
      logTestStep(this.pageName, 'Stripe', `Inputs in payment iframe: ${JSON.stringify(inputInfo)}`);
      
      // Card number — try multiple possible names
      let cardFilled = false;
      for (const sel of ['input[name="cardnumber"]', 'input[name="number"]', 'input[autocomplete="cc-number"]', 'input[placeholder*="number"]']) {
        try {
          const el = frame.locator(sel);
          if (await el.isVisible({ timeout: 1000 })) {
            await el.fill(paymentDetails.cardNumber);
            cardFilled = true;
            logTestStep(this.pageName, 'Stripe', `Filled card number with ${sel}`);
            break;
          }
        } catch { /* try next */ }
      }
      
      // Expiry — try multiple possible names
      let expiryFilled = false;
      for (const sel of ['input[name="exp-date"]', 'input[name="expiry"]', 'input[autocomplete="cc-exp"]', 'input[placeholder*="MM"]']) {
        try {
          const el = frame.locator(sel);
          if (await el.isVisible({ timeout: 1000 })) {
            await el.fill(paymentDetails.expiryDate);
            expiryFilled = true;
            logTestStep(this.pageName, 'Stripe', `Filled expiry with ${sel}`);
            break;
          }
        } catch { /* try next */ }
      }
      
      // CVC
      let cvcFilled = false;
      for (const sel of ['input[name="cvc"]', 'input[name="cvv"]', 'input[autocomplete="cc-csc"]', 'input[placeholder*="CVC"]']) {
        try {
          const el = frame.locator(sel);
          if (await el.isVisible({ timeout: 1000 })) {
            await el.fill(paymentDetails.cvv);
            cvcFilled = true;
            logTestStep(this.pageName, 'Stripe', `Filled CVC with ${sel}`);
            break;
          }
        } catch { /* try next */ }
      }
      
      // ZIP/Postal code — required by Stripe Payment Element
      try {
        const postalInput = frame.locator('input[name="postalCode"], input[name="postal"], input[autocomplete="postal-code"]');
        if (await postalInput.isVisible({ timeout: 1000 })) {
          await postalInput.fill('10001');
          logTestStep(this.pageName, 'Stripe', 'Filled postal code');
        }
      } catch { /* optional field */ }
      
      if (!cardFilled || !expiryFilled || !cvcFilled) {
        logTestStep(this.pageName, 'Stripe', `Incomplete: card=${cardFilled}, expiry=${expiryFilled}, cvc=${cvcFilled}`);
        throw new Error(`Failed to fill Stripe Payment Element. Card: ${cardFilled}, Expiry: ${expiryFilled}, CVC: ${cvcFilled}`);
      }
    } else {
      // Try title-based matching for separate Stripe Card Element iframes
      let cardFilled = await fillByTitle(/card\s*number/i, paymentDetails.cardNumber, 'card number');
      let expiryFilled = await fillByTitle(/expir|exp.*date/i, paymentDetails.expiryDate, 'expiry');
      let cvcFilled = await fillByTitle(/cvc|cvv|security/i, paymentDetails.cvv, 'CVC');
      
      if (!cardFilled || !expiryFilled || !cvcFilled) {
        throw new Error(`Failed to fill Stripe fields. Card: ${cardFilled}, Expiry: ${expiryFilled}, CVC: ${cvcFilled}`);
      }
    }
    
    // Fill cardholder name if present (usually outside iframe)
    if (await this.isElementVisible(this.selectors.cardholderNameInput, TIMEOUTS.short)) {
      await this.fillField(this.selectors.cardholderNameInput, paymentDetails.cardholderName, 'Cardholder Name');
    }
  }

  /**
   * Fill regular payment form (non-Stripe)
   */
  private async fillRegularForm(paymentDetails: PaymentDetails): Promise<void> {
    await this.fillField(this.selectors.cardNumberInput, paymentDetails.cardNumber, 'Card Number');
    await this.fillField(this.selectors.expiryInput, paymentDetails.expiryDate, 'Expiry Date');
    await this.fillField(this.selectors.cvvInput, paymentDetails.cvv, 'CVV');
    
    if (await this.isElementVisible(this.selectors.cardholderNameInput, TIMEOUTS.short)) {
      await this.fillField(this.selectors.cardholderNameInput, paymentDetails.cardholderName, 'Cardholder Name');
    }
  }

  /**
   * Submit payment
   */
  async submitPayment(): Promise<void> {
    logTestStep(this.pageName, 'Submit Payment', 'Submitting payment');
    
    // Click submit button
    await this.clickElement(this.selectors.submitPaymentButton, 'Submit Payment');
    
    // Wait for payment processing
    await this.waitForPaymentProcessing();
  }

  /**
   * Wait for payment processing to complete
   */
  private async waitForPaymentProcessing(): Promise<void> {
    // Wait for processing indicator to appear and disappear
    if (await this.isElementVisible(this.selectors.processingIndicator, TIMEOUTS.short)) {
      await this.waitForElementToDisappear(this.selectors.processingIndicator, TIMEOUTS.extraLong);
    }
    
    // Wait for network to settle
    await this.page.waitForLoadState('load', { timeout: TIMEOUTS.extraLong });
    
    // Additional wait for payment confirmation
    await this.wait(3000);
  }

  /**
   * Complete payment with test card
   */
  async completePayment(testCard: TestCard): Promise<{ success: boolean; message?: string }> {
    logTestStep(this.pageName, 'Complete Payment', `Using test card: ${testCard.name}`);
    
    const paymentDetails: PaymentDetails = {
      cardNumber: testCard.number,
      expiryDate: testCard.expiry,
      cvv: testCard.cvv,
      cardholderName: 'Test User'
    };
    
    // Fill payment form
    await this.fillPaymentForm(paymentDetails);
    
    // Submit payment
    await this.submitPayment();
    
    // Check payment result
    const paymentResult = await this.verifyPaymentResult();
    
    // Take screenshot of result
    await this.takeScreenshot(`payment-${paymentResult.success ? 'success' : 'failure'}`);
    
    return paymentResult;
  }

  /**
   * Verify payment result
   */
  async verifyPaymentResult(): Promise<{ success: boolean; message?: string }> {
    // Wait for the page to react to the payment submission
    await this.wait(5000);
    
    const currentUrl = this.getCurrentUrl();
    logTestStep(this.pageName, 'Verify', `Post-payment URL: ${currentUrl}`);
    
    // Success: URL navigated away from payment/reserve page (e.g. to scan-confirm, questionnaire)
    if (currentUrl.includes('scan-confirm') || currentUrl.includes('confirmation') || 
        currentUrl.includes('success') || currentUrl.includes('questionnaire')) {
      return { success: true, message: 'Payment successful — navigated to confirmation' };
    }
    
    // Still on payment page — check for error messages on the page
    const errorText = await this.page.evaluate(() => {
      // Look for visible error-like elements
      const selectors = [
        '[class*="error"]', '[class*="alert"]', '[class*="decline"]',
        '[role="alert"]', '.text-red-500', '.text-danger',
        '[class*="warning"]', '[class*="fail"]'
      ];
      for (const sel of selectors) {
        const els = Array.from(document.querySelectorAll(sel));
        for (const el of els) {
          const text = (el as HTMLElement).textContent?.trim() || '';
          if (text.length > 5 && text.length < 200) return text;
        }
      }
      // Also check for Stripe error text
      const allText = document.body.innerText;
      const declineMatch = allText.match(/(declined|insufficient|expired|invalid|failed|error)[^.]{0,100}/i);
      return declineMatch ? declineMatch[0] : '';
    });
    
    if (errorText) {
      logTestStep(this.pageName, 'Verify', `Payment error detected: ${errorText.substring(0, 100)}`);
      return { success: false, message: errorText };
    }
    
    // If still on the same payment page URL with no clear error, treat as failure
    // (successful payments always navigate away)
    if (currentUrl.includes('book-scan') || currentUrl.includes('reserve') || currentUrl.includes('payment')) {
      logTestStep(this.pageName, 'Verify', 'Still on payment page — treating as failure');
      return { success: false, message: 'Payment did not complete — still on payment page' };
    }
    
    // Default: navigated somewhere unexpected — assume success
    return { success: true, message: 'Payment completed' };
  }

  /**
   * Get order total amount
   */
  async getOrderTotal(): Promise<string> {
    // First try the CSS selector
    if (await this.isElementVisible(this.selectors.totalAmount, TIMEOUTS.short)) {
      return await this.getElementText(this.selectors.totalAmount);
    }
    
    // Fallback: use JS to find price text near "Total" on the page
    try {
      const total = await this.page.evaluate(() => {
        const allElements = Array.from(document.querySelectorAll('*'));
        for (const el of allElements) {
          const text = (el as HTMLElement).textContent?.trim() || '';
          // Look for elements containing both "Total" and a dollar amount
          if (/Total/i.test(text) && /\$\d+/.test(text) && text.length < 50) {
            const match = text.match(/\$[\d,.]+/);
            return match ? match[0] : text;
          }
        }
        // Fallback: just find any dollar amount
        for (const el of allElements) {
          const text = (el as HTMLElement).textContent?.trim() || '';
          if (/^\$\d+/.test(text) && text.length < 20) {
            return text;
          }
        }
        return '';
      });
      if (total) return total;
    } catch { /* continue */ }
    
    return '';
  }

  /**
   * Check if payment form is secure
   */
  async isPaymentSecure(): Promise<boolean> {
    // Check for HTTPS
    const currentUrl = this.getCurrentUrl();
    const isHttps = currentUrl.startsWith('https://');
    
    // Check for security badges
    const hasSecurityBadge = await this.isElementVisible(this.selectors.secureBadge, TIMEOUTS.short);
    
    return isHttps || hasSecurityBadge;
  }

  /**
   * Check if saved cards are available
   */
  async hasSavedCards(): Promise<boolean> {
    return await this.isElementVisible(this.selectors.savedCards, TIMEOUTS.short);
  }

  /**
   * Cancel payment
   */
  async cancelPayment(): Promise<void> {
    if (await this.isElementVisible(this.selectors.cancelButton, TIMEOUTS.short)) {
      await this.clickElement(this.selectors.cancelButton, 'Cancel Payment');
      await this.waitForNavigation();
    }
  }

  /**
   * Wait for payment form to be ready
   */
  async waitForPaymentFormReady(): Promise<boolean> {
    try {
      // Wait for Stripe elements or regular form to be ready
      try {
        await this.waitForStripeElements();
      } catch (error) {
        await this.waitForElement(this.selectors.cardNumberInput, TIMEOUTS.medium);
      }
      
      // Ensure submit button is enabled
      const submitButton = this.page.locator(this.selectors.submitPaymentButton);
      await submitButton.waitFor({ state: 'visible', timeout: TIMEOUTS.medium });
      
      // Check if button is enabled
      const isEnabled = await submitButton.isEnabled();
      if (!isEnabled) {
        // Wait a bit more for form validation
        await this.wait(2000);
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if a payment error is displayed
   */
  async hasError(): Promise<boolean> {
    // Check CSS selectors first
    if (await this.isElementVisible(this.selectors.paymentError, TIMEOUTS.short) ||
        await this.isElementVisible(this.selectors.errorMessage, TIMEOUTS.short)) {
      return true;
    }
    // Fallback: check page text for error keywords
    const hasErrorText = await this.page.evaluate(() => {
      const text = document.body.innerText;
      return /declined|insufficient|expired|invalid card|payment failed|error occurred/i.test(text);
    });
    return hasErrorText;
  }

  /**
   * Get the payment error message text
   */
  async getErrorMessage(): Promise<string> {
    if (await this.isElementVisible(this.selectors.paymentError, TIMEOUTS.short)) {
      return await this.getElementText(this.selectors.paymentError);
    }
    if (await this.isElementVisible(this.selectors.errorMessage, TIMEOUTS.short)) {
      return await this.getElementText(this.selectors.errorMessage);
    }
    // Fallback: extract error text from page
    const errorText = await this.page.evaluate(() => {
      const allText = document.body.innerText;
      const match = allText.match(/(Your card was declined|Your card's expir|declined|insufficient funds|expir(?:ed|ation)|invalid|payment failed|error occurred)[^.\n]{0,100}/i);
      return match ? match[0].trim() : '';
    });
    return errorText;
  }

  /**
   * Get current payment status
   */
  async getPaymentStatus(): Promise<'pending' | 'processing' | 'success' | 'error'> {
    if (await this.isElementVisible(this.selectors.processingIndicator, TIMEOUTS.short)) {
      return 'processing';
    }
    
    if (await this.isElementVisible(this.selectors.paymentSuccess, TIMEOUTS.short)) {
      return 'success';
    }
    
    if (await this.isElementVisible(this.selectors.paymentError, TIMEOUTS.short)) {
      return 'error';
    }
    
    return 'pending';
  }

  /**
   * Verify payment amount matches expected
   */
  async verifyPaymentAmount(expectedAmount: string): Promise<boolean> {
    const actualAmount = await this.getOrderTotal();
    return actualAmount.includes(expectedAmount) || expectedAmount.includes(actualAmount);
  }
}
