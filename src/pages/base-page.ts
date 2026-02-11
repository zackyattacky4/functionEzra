import { Page, expect, Locator } from '@playwright/test';
import { takeScreenshot, logTestStep, waitForPageLoad, clearBrowserData } from '../utils/helpers';
import { TIMEOUTS } from '../utils/test-data';

/**
 * Base Page class implementing Page Object Model pattern
 * 
 * This class provides common functionality and methods that are shared
 * across all pages in the Ezra booking flow. It implements the Page Object
 * Model pattern for maintainable and scalable test automation.
 */
export abstract class BasePage {
  protected page: Page;
  protected pageName: string;

  constructor(page: Page, pageName: string) {
    this.page = page;
    this.pageName = pageName;
  }

  /**
   * Navigate to a specific URL
   */
  async navigate(url?: string): Promise<void> {
    const targetUrl = url || this.getPageUrl();
    logTestStep(this.pageName, 'Navigate', `Going to ${targetUrl}`);
    
    await this.page.goto(targetUrl);
    await waitForPageLoad(this.page);
    
    // Handle cookie consent dialog if present
    await this.handleCookieConsent();
    
    // Verify we're on the correct page
    await this.verifyPageLoaded();
  }

  /**
   * Get the URL for this specific page
   * Should be implemented by each page class
   */
  protected abstract getPageUrl(): string;

  /**
   * Verify that the page has loaded correctly
   * Should be implemented by each page class
   */
  protected abstract verifyPageLoaded(): Promise<void>;

  /**
   * Wait for element to be visible and return it
   */
  protected async waitForElement(selector: string, timeout = TIMEOUTS.medium): Promise<Locator> {
    const element = this.page.locator(selector);
    await element.waitFor({ state: 'visible', timeout });
    return element;
  }

  /**
   * Click element with error handling and logging
   */
  protected async clickElement(selector: string, elementName?: string): Promise<void> {
    const name = elementName || selector;
    logTestStep(this.pageName, 'Click', `Clicking ${name}`);
    
    const element = await this.waitForElement(selector);
    await element.scrollIntoViewIfNeeded();
    await element.click();
  }

  /**
   * Fill form field with validation
   */
  protected async fillField(selector: string, value: string, fieldName?: string): Promise<void> {
    const name = fieldName || selector;
    logTestStep(this.pageName, 'Fill', `Filling ${name} with ${value}`);
    
    const element = await this.waitForElement(selector);
    await element.clear();
    await element.fill(value);
    
    // Verify the value was set
    const actualValue = await element.inputValue();
    expect(actualValue).toBe(value);
  }

  /**
   * Select dropdown option
   */
  protected async selectOption(dropdownSelector: string, optionText: string, fieldName?: string): Promise<void> {
    const name = fieldName || dropdownSelector;
    logTestStep(this.pageName, 'Select', `Selecting ${optionText} from ${name}`);
    
    await this.clickElement(dropdownSelector);
    await this.page.waitForTimeout(500); // Wait for dropdown to open
    
    const optionSelector = `${dropdownSelector} option:has-text("${optionText}")`;
    await this.clickElement(optionSelector, `Option: ${optionText}`);
  }

  /**
   * Get text content of element
   */
  protected async getElementText(selector: string): Promise<string> {
    const element = await this.waitForElement(selector);
    return await element.textContent() || '';
  }

  /**
   * Check if element is visible
   */
  protected async isElementVisible(selector: string, timeout = TIMEOUTS.short): Promise<boolean> {
    try {
      const element = this.page.locator(selector);
      return await element.isVisible({ timeout });
    } catch {
      return false;
    }
  }

  /**
   * Wait for element to disappear
   */
  protected async waitForElementToDisappear(selector: string, timeout = TIMEOUTS.medium): Promise<void> {
    const element = this.page.locator(selector);
    await element.waitFor({ state: 'hidden', timeout });
  }

  /**
   * Take screenshot with automatic naming
   */
  protected async takeScreenshot(step?: string): Promise<string> {
    return await takeScreenshot(this.page, this.pageName, step);
  }

  /**
   * Verify element contains expected text
   */
  protected async verifyTextContains(selector: string, expectedText: string): Promise<void> {
    const element = await this.waitForElement(selector);
    const actualText = await element.textContent();
    expect(actualText).toContain(expectedText);
  }

  /**
   * Verify element has exact text
   */
  protected async verifyTextEquals(selector: string, expectedText: string): Promise<void> {
    const element = await this.waitForElement(selector);
    const actualText = await element.textContent();
    expect(actualText?.trim()).toBe(expectedText);
  }

  /**
   * Verify element is visible
   */
  protected async verifyElementVisible(selector: string): Promise<void> {
    const element = this.page.locator(selector);
    await expect(element).toBeVisible();
  }

  /**
   * Verify element is hidden
   */
  protected async verifyElementHidden(selector: string): Promise<void> {
    const element = this.page.locator(selector);
    await expect(element).toBeHidden();
  }

  /**
   * Wait for navigation to complete
   */
  protected async waitForNavigation(timeout = TIMEOUTS.long): Promise<void> {
    try {
      await this.page.waitForNavigation({ 
        waitUntil: 'domcontentloaded',
        timeout 
      });
    } catch (error) {
      // If navigation times out, continue anyway
      logTestStep(this.pageName, 'Navigation', 'Navigation timeout reached, continuing');
    }
  }

  /**
   * Handle file upload
   */
  protected async uploadFile(selector: string, filePath: string): Promise<void> {
    const element = await this.waitForElement(selector);
    await element.setInputFiles(filePath);
  }

  /**
   * Get current URL
   */
  protected getCurrentUrl(): string {
    return this.page.url();
  }

  /**
   * Reload the page
   */
  protected async reloadPage(): Promise<void> {
    logTestStep(this.pageName, 'Reload', 'Reloading current page');
    await this.page.reload();
    await waitForPageLoad(this.page);
    await this.verifyPageLoaded();
  }

  /**
   * Clear all browser data (cookies, storage)
   */
  protected async clearBrowserData(): Promise<void> {
    logTestStep(this.pageName, 'Clear Data', 'Clearing browser cookies and storage');
    await clearBrowserData(this.page);
  }

  /**
   * Wait for specific timeout
   */
  protected async wait(milliseconds: number): Promise<void> {
    await this.page.waitForTimeout(milliseconds);
  }

  /**
   * Handle JavaScript alerts/modals
   */
  protected async handleModal(action: 'accept' | 'dismiss' = 'accept'): Promise<void> {
    this.page.on('dialog', async dialog => {
      if (action === 'accept') {
        await dialog.accept();
      } else {
        await dialog.dismiss();
      }
    });
  }

  /**
   * Execute JavaScript in the page context
   */
  protected async executeScript(script: string, ...args: any[]): Promise<any> {
    return await this.page.evaluate(script, ...args);
  }

  /**
   * Get page title
   */
  protected async getPageTitle(): Promise<string> {
    return await this.page.title();
  }

  /**
   * Check if page contains specific text
   */
  protected async pageContainsText(text: string): Promise<boolean> {
    return await this.page.textContent(`text=${text}`) !== null;
  }

  /**
   * Scroll to top of page
   */
  protected async scrollToTop(): Promise<void> {
    await this.page.evaluate(() => window.scrollTo(0, 0));
  }

  /**
   * Scroll to bottom of page
   */
  protected async scrollToBottom(): Promise<void> {
    await this.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  }

  /**
   * Handle cookie consent dialog if present
   */
  protected async handleCookieConsent(): Promise<void> {
    try {
      // Try multiple cookie consent selectors
      const cookieSelectors = [
        '#termly-code-snippet-support button:has-text("Accept")',
        'button:has-text("Accept")',
        'button:has-text("Accept All")',
        'button:has-text("Accept Cookies")',
        'button:has-text("I Agree")',
        'button[aria-label*="Accept"]',
        '.cookie-consent button',
        '[data-testid="accept-cookies"]'
      ];

      let dismissed = false;
      for (const selector of cookieSelectors) {
        const element = this.page.locator(selector);
        if (await element.isVisible({ timeout: 2000 })) {
          logTestStep(this.pageName, 'Cookie Consent', `Clicking ${selector}`);
          await element.click();
          await this.wait(1000);
          dismissed = true;
          break;
        }
      }

      // Fallback: forcibly remove Termly overlay via JS if still present
      await this.page.evaluate(() => {
        const termly = document.querySelector('#termly-code-snippet-support');
        if (termly) termly.remove();
      });
      if (!dismissed) {
        logTestStep(this.pageName, 'Cookie Consent', 'Removed Termly overlay via JS fallback');
      }
    } catch (error) {
      // Cookie consent not found or not clickable - continue
      logTestStep(this.pageName, 'Cookie Consent', 'No cookie dialog found or handled');
    }
  }
}
