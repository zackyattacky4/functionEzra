import { Page, Locator, expect } from '@playwright/test';
import { TIMEOUTS } from './test-data';

/**
 * Utility functions for Ezra booking automation
 */

/**
 * Wait for element to be visible and clickable
 */
export async function waitForElement(page: Page, selector: string, timeout = TIMEOUTS.medium): Promise<Locator> {
  const element = page.locator(selector);
  await element.waitFor({ state: 'visible', timeout });
  await element.waitFor({ state: 'attached', timeout });
  return element;
}

/**
 * Click element with retry logic
 */
export async function clickWithRetry(
  page: Page, 
  selector: string, 
  maxRetries = 3,
  timeout = TIMEOUTS.medium
): Promise<void> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const element = await waitForElement(page, selector, timeout);
      await element.scrollIntoViewIfNeeded();
      await element.click();
      return;
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await page.waitForTimeout(1000);
    }
  }
}

/**
 * Fill form field with validation
 */
export async function fillFormField(
  page: Page,
  selector: string,
  value: string,
  clearFirst = true
): Promise<void> {
  const element = await waitForElement(page, selector);
  if (clearFirst) {
    await element.clear();
  }
  await element.fill(value);
  
  // Verify the value was set correctly
  const actualValue = await element.inputValue();
  expect(actualValue).toBe(value);
}

/**
 * Select dropdown option
 */
export async function selectDropdownOption(
  page: Page,
  dropdownSelector: string,
  optionText: string
): Promise<void> {
  await clickWithRetry(page, dropdownSelector);
  
  // Wait for dropdown options to appear
  await page.waitForTimeout(500);
  
  // Click the option by text
  const optionSelector = `${dropdownSelector} option:has-text("${optionText}")`;
  await clickWithRetry(page, optionSelector);
}

/**
 * Wait for page load completion
 */
export async function waitForPageLoad(page: Page, timeout = TIMEOUTS.long): Promise<void> {
  // Wait for DOM content to load first
  await page.waitForLoadState('domcontentloaded', { timeout });
  
  // Then wait for network to be mostly idle (less strict than networkidle)
  try {
    await page.waitForLoadState('networkidle', { timeout: timeout / 2 });
  } catch (error) {
    // If networkidle times out, continue anyway - page is likely functional
    console.log('Network idle timeout reached, continuing with page load');
  }
}

/**
 * Take screenshot with timestamp
 */
export async function takeScreenshot(page: Page, testName: string, step?: string): Promise<string> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = step 
    ? `${testName}_${step}_${timestamp}.png`
    : `${testName}_${timestamp}.png`;
  
  await page.screenshot({ 
    path: `test-results/screenshots/${filename}`,
    fullPage: true 
  });
  
  return filename;
}

/**
 * Generate random string for unique test data
 */
export function generateRandomString(length = 8): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Generate random email for testing
 */
export function generateRandomEmail(): string {
  return `test_${generateRandomString()}@example.com`;
}

/**
 * Check if element exists
 */
export async function elementExists(page: Page, selector: string, timeout = TIMEOUTS.short): Promise<boolean> {
  try {
    await page.locator(selector).waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

/**
 * Wait for API response
 */
export async function waitForApiResponse(
  page: Page,
  urlPattern: string,
  timeout = TIMEOUTS.long
): Promise<any> {
  return page.waitForResponse(response => 
    response.url().includes(urlPattern), 
    { timeout }
  );
}

/**
 * Handle file upload
 */
export async function uploadFile(page: Page, selector: string, filePath: string): Promise<void> {
  const element = await waitForElement(page, selector);
  await element.setInputFiles(filePath);
}

/**
 * Get current URL with query parameters
 */
export function getCurrentUrlWithParams(page: Page): string {
  return page.url();
}

/**
 * Wait for navigation to complete
 */
export async function waitForNavigation(
  page: Page,
  timeout = TIMEOUTS.long
): Promise<void> {
  await page.waitForNavigation({ 
    waitUntil: 'networkidle',
    timeout 
  });
}

/**
 * Scroll element into view
 */
export async function scrollIntoView(page: Page, selector: string): Promise<void> {
  const element = page.locator(selector);
  await element.scrollIntoViewIfNeeded();
}

/**
 * Get text content of element
 */
export async function getElementText(page: Page, selector: string): Promise<string> {
  const element = await waitForElement(page, selector);
  return await element.textContent() || '';
}

/**
 * Check if element is visible
 */
export async function isElementVisible(page: Page, selector: string): Promise<boolean> {
  try {
    const element = page.locator(selector);
    return await element.isVisible();
  } catch {
    return false;
  }
}

/**
 * Wait for multiple elements to be visible
 */
export async function waitForElements(page: Page, selectors: string[]): Promise<void> {
  await Promise.all(
    selectors.map(selector => waitForElement(page, selector))
  );
}

/**
 * Clear browser cookies and storage
 */
export async function clearBrowserData(page: Page): Promise<void> {
  await page.context().clearCookies();
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

/**
 * Handle modal dialogs
 */
export async function handleModal(page: Page, action: 'accept' | 'dismiss' = 'accept'): Promise<void> {
  page.on('dialog', async dialog => {
    if (action === 'accept') {
      await dialog.accept();
    } else {
      await dialog.dismiss();
    }
  });
}

/**
 * Get current timestamp for test logging
 */
export function getCurrentTimestamp(): string {
  return new Date().toISOString();
}

/**
 * Log test step with timestamp
 */
export function logTestStep(testName: string, step: string, message?: string): void {
  const timestamp = getCurrentTimestamp();
  console.log(`[${timestamp}] ${testName} - ${step}${message ? ': ' + message : ''}`);
}
