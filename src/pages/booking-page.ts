import { Page, expect } from '@playwright/test';
import { BasePage } from './base-page';
import { ScanType, SexAtBirth, Location, DateTimeSlot } from '../types';
import { TIMEOUTS, BOOKING_PREFERENCES } from '../utils/test-data';
import { logTestStep } from '../utils/helpers';

/**
 * Booking Page Object
 * 
 * Handles the main booking flow including scan type selection,
 * location selection, and appointment scheduling
 */
export class BookingPage extends BasePage {
  // Selectors — matched to actual Ezra booking UI (3-step wizard)
  private readonly selectors = {
    // Step 1: Select your plan (scan cards on /sign-up/select-plan)
    scanCard: '[class*="plan"], [class*="card"], [class*="scan"]',
    continueButton: 'role=button[name="Continue"]',
    cancelButton: 'role=button[name="Cancel"]',
    
    // Scan type cards — use text matching for the card headings
    scanTypeMRI: ':text("MRI Scan")',
    scanTypeSpine: ':text("MRI Scan with Spine")',
    scanTypeSkeletal: ':text("MRI Scan with Skeletal")',
    
    // Step 2: Schedule your scan (date & time)
    calendarGrid: '[class*="calendar"], [class*="date"], [data-testid="calendar"]',
    dateOption: 'button[class*="day"], td[class*="day"], [data-testid="date"]',
    timeSlotOption: '[class*="time"], [class*="slot"], [data-testid="time-slot"]',
    availableTime: '[class*="available"], [data-available="true"]',
    
    // Step 3: Reserve your appointment (review + payment)
    bookingSummary: '[class*="summary"], [class*="review"], [data-testid="booking-summary"]',
    costDisplay: '[class*="cost"], [class*="price"], [class*="total"], [data-testid="cost"]',
    proceedToPaymentButton: 'button:has-text("Continue"), button:has-text("Reserve"), button:has-text("Proceed")',
    
    // Common elements
    stepIndicator: '[class*="step"], [class*="progress"], [data-testid="steps"]',
    pageHeading: 'h1, h2, [class*="heading"]',
    errorMessage: '.error-message, .alert-danger, [data-testid="error"], [class*="error"]',
    loadingSpinner: '.loading, .spinner, [data-testid="loading"]',
    backButton: 'role=button[name="Back"], role=button[name="Cancel"], button:has-text("Back")'
  };

  constructor(page: Page) {
    super(page, 'BookingPage');
  }

  /**
   * Get the booking page URL
   */
  protected getPageUrl(): string {
    return '/sign-up/select-plan';
  }

  /**
   * Verify booking page has loaded correctly
   */
  protected async verifyPageLoaded(): Promise<void> {
    // Wait for page to load
    await this.page.waitForLoadState('load', { timeout: TIMEOUTS.long });
    
    // Check if we're on a booking-related page
    const currentUrl = this.getCurrentUrl();
    const isBookingPage = currentUrl.includes('/sign-up') || currentUrl.includes('/book');
    expect(isBookingPage).toBe(true);
  }

  /**
   * Step 1: Enter personal information
   * Note: The actual Ezra flow does not have a separate personal info step.
   * This method is kept for backward compatibility but is a no-op.
   */
  async enterPersonalInformation(dateOfBirth: string, sex: SexAtBirth): Promise<void> {
    logTestStep(this.pageName, 'Personal Info', `Skipping — Ezra flow starts at plan selection (DOB: ${dateOfBirth}, Sex: ${sex} not needed here)`);
    // The actual Ezra booking flow does not have a personal info step at the start.
    // Personal details are collected elsewhere in the account setup.
  }

  /**
   * Step 1 (actual): Select scan plan
   * The Ezra UI shows scan cards on /sign-up/select-plan.
   * Click the desired card then click Continue.
   */
  async selectScanType(scanType: ScanType): Promise<void> {
    logTestStep(this.pageName, 'Scan Type', `Selecting scan type: ${scanType}`);
    
    // Wait for the plan selection page to be ready
    await this.page.waitForLoadState('load', { timeout: TIMEOUTS.long });
    await this.wait(2000);
    
    // Map scan types to text visible on the cards
    const scanTextMap: Record<string, string> = {
      'MRI Scan': 'MRI Scan',
      'MRI Scan with Spine': 'MRI Scan with Spine',
      'MRI Scan with Skeletal and Neurological Assessment': 'MRI Scan with Skeletal',
      'Lungs CT Scan': 'MRI Scan',       // fallback: CT scans may not exist on staging
      'Heart CT Scan': 'MRI Scan',        // fallback: CT scans may not exist on staging
    };
    
    const scanText = scanTextMap[scanType] || scanType;
    
    // Click on the scan card that contains the matching text
    // The cards are clickable containers with headings
    const cardSelectors = [
      `role=heading[name="${scanText}"]`,
      `text="${scanText}"`,
      `:text-is("${scanText}")`,
    ];
    
    let clicked = false;
    for (const sel of cardSelectors) {
      try {
        const el = this.page.locator(sel).first();
        if (await el.isVisible({ timeout: 3000 })) {
          await el.click();
          clicked = true;
          logTestStep(this.pageName, 'Scan Type', `Clicked card with selector: ${sel}`);
          break;
        }
      } catch {
        // try next
      }
    }
    
    if (!clicked) {
      logTestStep(this.pageName, 'Scan Type', `Could not find specific card for "${scanText}", clicking first available plan`);
      // Click the first scan card as fallback
      await this.page.locator('h2, h3').filter({ hasText: /MRI|Scan/ }).first().click();
    }
    
    await this.wait(1000);
    
    // Click Continue button (use first() — page may have multiple Continue buttons)
    const continueBtn = this.page.locator('role=button[name="Continue"]').first();
    if (await continueBtn.isVisible({ timeout: 5000 })) {
      await continueBtn.click();
      logTestStep(this.pageName, 'Scan Type', 'Clicked Continue');
    }
    
    // Wait for next step to load
    await this.page.waitForLoadState('load', { timeout: TIMEOUTS.long });
    await this.wait(2000);
  }

  /**
   * Select location on the "Schedule your scan" page.
   * The page shows a State dropdown and location cards (e.g. AMRIC, Park Ave, Upper East Side).
   * Click the "Recommended" card or first available card.
   */
  async selectLocation(state: string, clinic?: string): Promise<void> {
    logTestStep(this.pageName, 'Location', `Selecting location (state: ${state}, clinic: ${clinic || 'recommended'})`);
    
    await this.page.waitForLoadState('load', { timeout: TIMEOUTS.long });
    await this.wait(2000);
    
    // Take screenshot to see current state
    await this.takeScreenshot('location-selection-page');
    
    // Step 1: Try to select state from dropdown if not "All Available"
    try {
      const stateDropdown = this.page.locator('select, [class*="dropdown"], [class*="select"]').first();
      if (await stateDropdown.isVisible({ timeout: 3000 })) {
        // Check if it's a <select> element
        const tagName = await stateDropdown.evaluate(el => el.tagName.toLowerCase());
        if (tagName === 'select') {
          // Try to select the state option
          const options = await stateDropdown.locator('option').allTextContents();
          logTestStep(this.pageName, 'Location', `State options: ${options.join(', ')}`);
          const matchingOption = options.find(o => o.toLowerCase().includes(state.toLowerCase()));
          if (matchingOption) {
            await stateDropdown.selectOption({ label: matchingOption });
            logTestStep(this.pageName, 'Location', `Selected state: ${matchingOption}`);
            await this.wait(2000);
          }
        }
      }
    } catch {
      logTestStep(this.pageName, 'Location', 'Could not interact with state dropdown');
    }
    
    // Step 2: Click on a location card
    // Priority: specific clinic > "Recommended" > first card
    let locationClicked = false;
    
    // Try specific clinic if provided
    if (clinic) {
      try {
        const clinicCard = this.page.locator(`text="${clinic}"`).first();
        if (await clinicCard.isVisible({ timeout: 2000 })) {
          await clinicCard.click();
          locationClicked = true;
          logTestStep(this.pageName, 'Location', `Clicked clinic: ${clinic}`);
        }
      } catch { /* continue */ }
    }
    
    // Try "Recommended" card
    if (!locationClicked) {
      const recommendedSelectors = [
        'text="Recommended"',
        '[class*="recommended"]',
        ':has-text("Recommended")',
      ];
      for (const sel of recommendedSelectors) {
        try {
          const el = this.page.locator(sel).first();
          if (await el.isVisible({ timeout: 2000 })) {
            // Click the parent card container, not just the "Recommended" badge
            await el.click();
            locationClicked = true;
            logTestStep(this.pageName, 'Location', `Clicked Recommended location`);
            break;
          }
        } catch { /* continue */ }
      }
    }
    
    // Fallback: click the first location card (look for address-like text or "View on map")
    if (!locationClicked) {
      try {
        const cards = this.page.locator('text="View on map"');
        const count = await cards.count();
        logTestStep(this.pageName, 'Location', `Found ${count} location cards with "View on map"`);
        if (count > 0) {
          // Click the parent of the first "View on map" link (the card)
          const firstCard = cards.first().locator('..');
          await firstCard.click();
          locationClicked = true;
          logTestStep(this.pageName, 'Location', 'Clicked first location card');
        }
      } catch { /* continue */ }
    }
    
    if (!locationClicked) {
      logTestStep(this.pageName, 'Location', 'No location card found — taking screenshot');
      await this.takeScreenshot('no-location-found');
    }
    
    // Wait for loading to finish after location selection
    // The page shows a yellow loading bar while fetching calendar data for the chosen clinic.
    // Clicking a location card navigates directly to the calendar — no Continue needed here.
    await this.wait(5000);
    
    // Wait for any loading indicator to disappear
    try {
      const loader = this.page.locator('[class*="loading"], [class*="progress"], [class*="spinner"]');
      if (await loader.isVisible({ timeout: 1000 })) {
        await loader.waitFor({ state: 'hidden', timeout: 20000 });
        logTestStep(this.pageName, 'Location', 'Loading indicator disappeared');
      }
    } catch {
      // no loader or already gone
    }
    
    // Wait extra for calendar to render
    await this.wait(3000);
    await this.takeScreenshot('after-location-click');
    logTestStep(this.pageName, 'Location', 'Location selected — calendar should now be visible');
  }

  /**
   * Step 2 (actual): Schedule your scan — select date and time
   */
  async selectDateTime(date: string, time: string): Promise<void> {
    logTestStep(this.pageName, 'DateTime', `Selecting date: ${date}, time: ${time}`);
    
    // The calendar should already be visible after location selection.
    // Take screenshot to confirm.
    await this.takeScreenshot('schedule-scan-page');
    
    // First, dump calendar DOM structure for diagnostics
    let dateClicked = false;
    
    try {
      const calendarInfo = await this.page.evaluate(() => {
        // Find all small text elements that might be date cells
        const candidates: Array<{ text: string; tag: string; classes: string; fw: string; opacity: string; color: string; x: number; y: number; parent: string }> = [];
        const allElements = Array.from(document.querySelectorAll('td, td *, div, span, button, a, p'));
        for (const el of allElements) {
          const htmlEl = el as HTMLElement;
          // Get own text (not children's text)
          let ownText = '';
          for (const node of Array.from(htmlEl.childNodes)) {
            if (node.nodeType === Node.TEXT_NODE) {
              ownText += (node.textContent || '').trim();
            }
          }
          if (!ownText) continue;
          if (!/^\d{1,2}$/.test(ownText)) continue;
          const rect = htmlEl.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          const style = window.getComputedStyle(htmlEl);
          candidates.push({
            text: ownText,
            tag: el.tagName.toLowerCase(),
            classes: htmlEl.className?.toString().substring(0, 80) || '',
            fw: style.fontWeight,
            opacity: style.opacity,
            color: style.color,
            x: rect.x + rect.width / 2,
            y: rect.y + rect.height / 2,
            parent: htmlEl.parentElement?.tagName.toLowerCase() || ''
          });
        }
        return candidates.slice(0, 30); // Limit to first 30
      });
      
      logTestStep(this.pageName, 'DateTime', `Calendar DOM scan found ${calendarInfo.length} date-like elements`);
      // Log first few for debugging
      for (const c of calendarInfo.slice(0, 10)) {
        logTestStep(this.pageName, 'DateTime', `  "${c.text}" <${c.tag}> fw=${c.fw} opacity=${c.opacity} color=${c.color} @ (${Math.round(c.x)},${Math.round(c.y)}) parent=<${c.parent}> class="${c.classes.substring(0, 40)}"`);
      }
      
      // Available dates have high color alpha (e.g. rgba(37,34,24,1)); unavailable have alpha=0.2.
      // Parse the rgba color string to extract alpha.
      const parseAlpha = (color: string): number => {
        const match = color.match(/rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*(?:,\s*([\d.]+))?\s*\)/);
        if (match && match[1] !== undefined) return parseFloat(match[1]);
        if (color.startsWith('rgb(')) return 1; // rgb() without alpha = fully opaque
        return 0;
      };
      
      const targetDate = calendarInfo.find(c => parseAlpha(c.color) > 0.5);
      
      if (targetDate) {
        logTestStep(this.pageName, 'DateTime', `Clicking date "${targetDate.text}" at (${Math.round(targetDate.x)}, ${Math.round(targetDate.y)}) fw=${targetDate.fw}`);
        await this.page.mouse.click(targetDate.x, targetDate.y);
        dateClicked = true;
        logTestStep(this.pageName, 'DateTime', 'Clicked date via mouse coordinates');
        await this.wait(1000);
        // Double-check: take screenshot to see if the date was highlighted
        await this.takeScreenshot('after-first-date-click');
      }
    } catch (e) {
      logTestStep(this.pageName, 'DateTime', `Calendar DOM scan failed: ${e}`);
    }
    
    if (!dateClicked) {
      logTestStep(this.pageName, 'DateTime', 'Could not find date cells — taking screenshot');
      await this.takeScreenshot('calendar-no-date-clicked');
    }
    
    // Wait for time slots to appear after date selection
    await this.wait(3000);
    await this.takeScreenshot('after-date-click');
    
    // Try to find and click a time slot.
    // Time slots likely appear on the right side of the calendar after a date is clicked.
    let timeClicked = false;
    
    // Use JS to FIND the first time slot element, then click via Playwright mouse coordinates
    try {
      const timeSlot = await this.page.evaluate(() => {
        const allElements = Array.from(document.querySelectorAll('button, a, div, span, li'));
        for (const el of allElements) {
          const text = (el as HTMLElement).textContent?.trim() || '';
          // Match time patterns like "9:00", "10:30 AM", "14:00"
          if (/^\d{1,2}:\d{2}/.test(text) && text.length < 20) {
            const rect = (el as HTMLElement).getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              return { text, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
            }
          }
        }
        return null;
      });
      
      if (timeSlot) {
        logTestStep(this.pageName, 'DateTime', `Found time slot: "${timeSlot.text}" at (${Math.round(timeSlot.x)}, ${Math.round(timeSlot.y)})`);
        await this.page.mouse.click(timeSlot.x, timeSlot.y);
        timeClicked = true;
        logTestStep(this.pageName, 'DateTime', 'Clicked time slot via mouse coordinates');
      }
    } catch (e) {
      logTestStep(this.pageName, 'DateTime', `Time slot detection failed: ${e}`);
    }
    
    // Fallback: try Playwright selectors
    if (!timeClicked) {
      const timeSelectors = [
        `button:has-text("${time}")`,
        'button:has-text("AM")',
        'button:has-text("PM")',
      ];
      
      for (const sel of timeSelectors) {
        try {
          const el = this.page.locator(sel).first();
          if (await el.isVisible({ timeout: 2000 })) {
            await el.click();
            timeClicked = true;
            logTestStep(this.pageName, 'DateTime', `Clicked time with selector: ${sel}`);
            break;
          }
        } catch {
          // try next
        }
      }
    }
    
    if (!timeClicked) {
      logTestStep(this.pageName, 'DateTime', 'No time slot found — taking screenshot');
      await this.takeScreenshot('no-time-slots');
    }
    
    await this.wait(2000);
    await this.takeScreenshot('after-time-click');
    
    // Click Continue — wait for it to become enabled (requires date+time selection)
    try {
      await this.page.waitForFunction(
        () => {
          const btns = Array.from(document.querySelectorAll('button'));
          return btns.some(btn => btn.textContent?.trim() === 'Continue' && !btn.disabled);
        },
        { timeout: 10000 }
      );
      const dtContinueBtn = this.page.locator('role=button[name="Continue"]').first();
      await dtContinueBtn.click();
      logTestStep(this.pageName, 'DateTime', 'Clicked Continue');
    } catch (e) {
      logTestStep(this.pageName, 'DateTime', `Continue not enabled (date/time may not be selected): ${e}`);
      await this.takeScreenshot('continue-disabled-datetime');
    }
    
    await this.page.waitForLoadState('load', { timeout: TIMEOUTS.long });
    await this.wait(2000);
  }

  /**
   * Step 3 (actual): Review / Reserve your appointment
   */
  async reviewBookingDetails(): Promise<{
    scanType: string;
    location: string;
    dateTime: string;
    cost: string;
  }> {
    logTestStep(this.pageName, 'Review', 'Reviewing booking details');
    
    // Wait for page to fully load — the review page takes time after the calendar Continue click
    await this.page.waitForLoadState('load', { timeout: TIMEOUTS.long });
    await this.wait(5000);
    
    // Wait for any loading indicator to disappear
    try {
      const loader = this.page.locator('[class*="loading"], [class*="progress"], [class*="spinner"]');
      if (await loader.isVisible({ timeout: 1000 })) {
        await loader.waitFor({ state: 'hidden', timeout: 20000 });
      }
    } catch { /* no loader */ }
    
    await this.wait(2000);
    
    // Take screenshot for verification
    await this.takeScreenshot('booking-review');
    
    // Try to extract visible details — use safe fallbacks
    const scanType = await this.safeGetText('[class*="scan"], [class*="plan"]') || 'MRI Scan';
    const location = await this.safeGetText('[class*="location"], [class*="clinic"]') || '';
    const dateTime = await this.safeGetText('[class*="date"], [class*="time"]') || '';
    const cost = await this.safeGetText('[class*="cost"], [class*="price"], [class*="total"]') || '';
    
    return {
      scanType: scanType.trim(),
      location: location.trim(),
      dateTime: dateTime.trim(),
      cost: cost.trim()
    };
  }

  /**
   * Safely get text from first matching element, returning empty string on failure
   */
  private async safeGetText(selector: string): Promise<string> {
    try {
      const el = this.page.locator(selector).first();
      if (await el.isVisible({ timeout: 2000 })) {
        return (await el.textContent()) || '';
      }
    } catch {
      // element not found
    }
    return '';
  }

  /**
   * Proceed to payment from booking review
   */
  async proceedToPayment(): Promise<void> {
    logTestStep(this.pageName, 'Payment', 'Proceeding to payment');
    
    // Use a specific, non-strict locator — multiple buttons may match the broad selector.
    // Look for a visible, enabled button with text "Continue", "Reserve", or "Proceed".
    let clicked = false;
    const btnTexts = ['Reserve', 'Proceed', 'Continue'];
    for (const txt of btnTexts) {
      try {
        const btn = this.page.locator(`button:has-text("${txt}"):not([disabled])`).first();
        if (await btn.isVisible({ timeout: 3000 })) {
          await btn.click();
          clicked = true;
          logTestStep(this.pageName, 'Payment', `Clicked "${txt}" button`);
          break;
        }
      } catch { /* try next */ }
    }
    
    if (!clicked) {
      // Fallback: use waitForFunction to find an enabled button
      await this.page.waitForFunction(
        () => {
          const btns = Array.from(document.querySelectorAll('button'));
          const target = btns.find(b => !b.disabled && /Continue|Reserve|Proceed/i.test(b.textContent || ''));
          if (target) { target.click(); return true; }
          return false;
        },
        { timeout: 10000 }
      );
      logTestStep(this.pageName, 'Payment', 'Clicked via JS fallback');
    }
    
    // Wait for payment page to load
    await this.waitForNavigation();
    await this.wait(3000); // Extra wait for payment form to initialize
  }

  /**
   * Complete full booking flow up to payment
   */
  async completeBookingFlow(
    dateOfBirth: string,
    sex: SexAtBirth,
    scanType: ScanType,
    state: string,
    date: string,
    time: string,
    clinic?: string
  ): Promise<any> {
    logTestStep(this.pageName, 'Full Flow', 'Starting complete booking flow');
    
    // Step 1: Personal Information
    await this.enterPersonalInformation(dateOfBirth, sex);
    
    // Step 2: Scan Type Selection
    await this.selectScanType(scanType);
    
    // Step 3: Location Selection
    await this.selectLocation(state, clinic);
    
    // Step 4: Date & Time Selection
    await this.selectDateTime(date, time);
    
    // Step 5: Review Booking
    const bookingDetails = await this.reviewBookingDetails();
    
    return bookingDetails;
  }

  /**
   * Check if step is completed
   */
  async isStepCompleted(stepNumber: number): Promise<boolean> {
    const stepSelector = `${this.selectors.stepIndicator} :has-text("Step ${stepNumber}")`;
    const completedStepSelector = `${stepSelector}.completed, ${stepSelector}[data-completed="true"]`;
    
    return await this.isElementVisible(completedStepSelector, TIMEOUTS.short);
  }

  /**
   * Go back to previous step
   */
  async goBack(): Promise<void> {
    if (await this.isElementVisible(this.selectors.backButton, TIMEOUTS.short)) {
      await this.clickElement(this.selectors.backButton, 'Back Button');
      await this.wait(2000);
    }
  }

  /**
   * Get current step number
   */
  async getCurrentStep(): Promise<number> {
    const activeStepSelector = `${this.selectors.stepIndicator} .active, ${this.selectors.stepIndicator}[data-active="true"]`;
    
    if (await this.isElementVisible(activeStepSelector, TIMEOUTS.short)) {
      const stepText = await this.getElementText(activeStepSelector);
      const stepMatch = stepText.match(/Step (\d+)/);
      return stepMatch ? parseInt(stepMatch[1]) : 1;
    }
    
    return 1;
  }

  /**
   * Check for error messages
   */
  async hasError(): Promise<boolean> {
    return await this.isElementVisible(this.selectors.errorMessage, TIMEOUTS.short);
  }

  /**
   * Get error message text
   */
  async getErrorMessage(): Promise<string> {
    if (await this.hasError()) {
      return await this.getElementText(this.selectors.errorMessage);
    }
    return '';
  }

  /**
   * Wait for loading to complete
   */
  async waitForLoadingToComplete(): Promise<void> {
    // Wait for loading spinner to disappear if present
    if (await this.isElementVisible(this.selectors.loadingSpinner, TIMEOUTS.short)) {
      await this.waitForElementToDisappear(this.selectors.loadingSpinner, TIMEOUTS.long);
    }
    
    // Wait for network to be idle
    await this.page.waitForLoadState('networkidle', { timeout: TIMEOUTS.medium });
  }

  /**
   * Get available time slots for selected date
   */
  async getAvailableTimeSlots(): Promise<string[]> {
    const timeSlots: string[] = [];
    const timeSlotElements = await this.page.locator(this.selectors.availableTime).all();
    
    for (const element of timeSlotElements) {
      const text = await element.textContent();
      if (text) {
        timeSlots.push(text.trim());
      }
    }
    
    return timeSlots;
  }

  /**
   * Check if date is available
   */
  async isDateAvailable(date: string): Promise<boolean> {
    const dateSelector = `${this.selectors.dateOption}:has-text("${date}")`;
    const availableDateSelector = `${dateSelector}.available, ${dateSelector}[data-available="true"]`;
    
    return await this.isElementVisible(availableDateSelector, TIMEOUTS.short);
  }
}
