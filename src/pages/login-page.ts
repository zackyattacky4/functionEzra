import { Page, expect } from '@playwright/test';
import { BasePage } from './base-page';
import { TestUser } from '../types';
import { TIMEOUTS } from '../utils/test-data';
import { logTestStep } from '../utils/helpers';

/**
 * Login Page Object
 * 
 * Handles user authentication for the Ezra member portal
 */
export class LoginPage extends BasePage {
  // Selectors
  private readonly selectors = {
    emailInput: 'input[name="email"], input[type="email"], #email',
    passwordInput: 'input[name="password"], input[type="password"], #password',
    loginButton: 'button[type="submit"], button:has-text("Login"), button:has-text("Sign In"), button:has-text("Submit")',
    errorMessage: '.error-message, .alert-danger, [data-testid="error"]',
    successMessage: '.success-message, .alert-success, [data-testid="success"]',
    forgotPasswordLink: 'a:has-text("Forgot Password"), a:has-text("Reset Password")',
    rememberMeCheckbox: 'input[name="remember"], input[type="checkbox"]',
    loginForm: 'form[action*="login"], form[data-testid="login-form"]'
  };

  constructor(page: Page) {
    super(page, 'LoginPage');
  }

  /**
   * Get the login page URL
   */
  protected getPageUrl(): string {
    return '/sign-in';
  }

  /**
   * Verify login page has loaded correctly
   */
  protected async verifyPageLoaded(): Promise<void> {
    // Wait for one of the key elements to be visible
    await this.waitForElement(this.selectors.emailInput, TIMEOUTS.long);
    
    // Verify we're on the login page by checking URL or title
    const currentUrl = this.getCurrentUrl();
    const isLoginPage = currentUrl.includes('/login') || currentUrl.includes('/sign-in');
    expect(isLoginPage).toBe(true);
    
    // Verify key elements are present
    await this.verifyElementVisible(this.selectors.emailInput);
    await this.verifyElementVisible(this.selectors.passwordInput);
    await this.verifyElementVisible(this.selectors.loginButton);
  }

  /**
   * Login with valid credentials
   */
  async login(user: TestUser): Promise<void> {
    logTestStep(this.pageName, 'Login', `Attempting login for ${user.email}`);
    
    // Wait a moment for page to stabilize
    await this.wait(2000);
    
    // Fill in login form with better error handling
    try {
      await this.fillField(this.selectors.emailInput, user.email, 'Email');
      logTestStep(this.pageName, 'Login', 'Email field filled');
    } catch (error) {
      logTestStep(this.pageName, 'Login', `Failed to fill email: ${error}`);
      throw error;
    }
    
    try {
      await this.fillField(this.selectors.passwordInput, user.password, 'Password');
      logTestStep(this.pageName, 'Login', 'Password field filled');
    } catch (error) {
      logTestStep(this.pageName, 'Login', `Failed to fill password: ${error}`);
      throw error;
    }
    
    // Optionally check remember me
    if (await this.isElementVisible(this.selectors.rememberMeCheckbox)) {
      await this.clickElement(this.selectors.rememberMeCheckbox, 'Remember Me');
    }
    
    // Submit login form
    try {
      await this.clickElement(this.selectors.loginButton, 'Login Button');
      logTestStep(this.pageName, 'Login', 'Login button clicked');
    } catch (error) {
      logTestStep(this.pageName, 'Login', `Failed to click login button: ${error}`);
      throw error;
    }
    
    // Wait for navigation to complete
    await this.waitForNavigation();
    
    // Verify successful login (no error message, redirected away from login)
    await this.verifySuccessfulLogin();
  }

  /**
   * Attempt login with invalid credentials
   */
  async loginWithInvalidCredentials(email: string, password: string): Promise<string> {
    logTestStep(this.pageName, 'Invalid Login', `Attempting login with invalid credentials`);
    
    // Fill in login form
    await this.fillField(this.selectors.emailInput, email, 'Email');
    await this.fillField(this.selectors.passwordInput, password, 'Password');
    
    // Submit login form
    await this.clickElement(this.selectors.loginButton, 'Login Button');
    
    // Wait for error message to appear
    await this.waitForElement(this.selectors.errorMessage, TIMEOUTS.medium);
    
    // Get and return error message
    const errorMessage = await this.getElementText(this.selectors.errorMessage);
    return errorMessage;
  }

  /**
   * Verify successful login
   */
  private async verifySuccessfulLogin(): Promise<void> {
    // Wait a moment for the page to load
    await this.wait(2000);
    
    // Check that we're no longer on the login page
    const currentUrl = this.getCurrentUrl();
    const isNotLoginPage = !currentUrl.includes('/login') && !currentUrl.includes('/sign-in');
    expect(isNotLoginPage).toBe(true);
    
    // Verify no error message is displayed
    const hasError = await this.isElementVisible(this.selectors.errorMessage, TIMEOUTS.short);
    expect(hasError).toBe(false);
    
    // Take screenshot for verification
    await this.takeScreenshot('login-success');
  }

  /**
   * Check if user is already logged in
   * 
   * Uses positive detection: looks for authenticated-user UI elements
   * rather than assuming "not on login page = logged in"
   */
  async isLoggedIn(): Promise<boolean> {
    const currentUrl = this.getCurrentUrl();

    // If we're on a login/auth page, definitely not logged in
    if (currentUrl.includes('/login') || currentUrl.includes('/sign-in') || currentUrl.includes('/auth')) {
      return false;
    }

    // Positively verify auth by looking for elements only visible to logged-in users
    const loggedInIndicators = [
      '[data-testid="user-menu"]',
      '[data-testid="user-avatar"]',
      '[data-testid="logout"]',
      'button:has-text("Logout")',
      'button:has-text("Sign Out")',
      'a:has-text("Logout")',
      'a:has-text("Sign Out")',
      'a:has-text("My Account")',
      'a:has-text("My Profile")',
      '.user-menu',
      '.user-avatar',
      '.profile-menu',
      'nav :has-text("Account")',
      'header :has-text("Account")',
      // Ezra-specific: the book scan button itself indicates a logged-in dashboard
      'button:has-text("Book a scan")',
      'a:has-text("Book a scan")',
      '[data-testid="book-scan-btn"]',
      '[data-testid="book-scan"]'
    ];

    for (const selector of loggedInIndicators) {
      try {
        if (await this.page.locator(selector).first().isVisible({ timeout: 500 })) {
          logTestStep(this.pageName, 'Auth Check', `Logged in — found: ${selector}`);
          return true;
        }
      } catch {
        // continue checking
      }
    }

    // No positive auth indicator found — treat as not logged in
    logTestStep(this.pageName, 'Auth Check', 'No logged-in indicator found — assuming not authenticated');
    return false;
  }

  /**
   * Logout from the application
   */
  async logout(): Promise<void> {
    logTestStep(this.pageName, 'Logout', 'Attempting to logout');
    
    // Try common logout selectors
    const logoutSelectors = [
      'button:has-text("Logout")',
      'a:has-text("Logout")',
      'button:has-text("Sign Out")',
      'a:has-text("Sign Out")',
      '[data-testid="logout"]',
      '.logout-button'
    ];
    
    for (const selector of logoutSelectors) {
      if (await this.isElementVisible(selector, TIMEOUTS.short)) {
        await this.clickElement(selector, 'Logout');
        await this.waitForNavigation();
        break;
      }
    }
    
    // Verify we're back on the login page
    await this.verifyPageLoaded();
  }

  /**
   * Click forgot password link
   */
  async clickForgotPassword(): Promise<void> {
    logTestStep(this.pageName, 'Forgot Password', 'Clicking forgot password link');
    
    if (await this.isElementVisible(this.selectors.forgotPasswordLink)) {
      await this.clickElement(this.selectors.forgotPasswordLink, 'Forgot Password');
      await this.waitForNavigation();
    }
  }

  /**
   * Get current error message
   */
  async getErrorMessage(): Promise<string> {
    if (await this.isElementVisible(this.selectors.errorMessage)) {
      return await this.getElementText(this.selectors.errorMessage);
    }
    return '';
  }

  /**
   * Get current success message
   */
  async getSuccessMessage(): Promise<string> {
    if (await this.isElementVisible(this.selectors.successMessage)) {
      return await this.getElementText(this.selectors.successMessage);
    }
    return '';
  }

  /**
   * Clear login form
   */
  async clearForm(): Promise<void> {
    logTestStep(this.pageName, 'Clear Form', 'Clearing login form fields');
    
    await this.fillField(this.selectors.emailInput, '', 'Email');
    await this.fillField(this.selectors.passwordInput, '', 'Password');
  }

  /**
   * Verify form validation
   */
  async verifyFormValidation(): Promise<void> {
    // Try to submit empty form
    await this.clickElement(this.selectors.loginButton, 'Login Button');
    
    // Check for validation messages
    await this.wait(1000);
    
    // The exact validation depends on the implementation
    // This is a generic check that can be customized
    const hasError = await this.isElementVisible(this.selectors.errorMessage, TIMEOUTS.short);
    expect(hasError).toBe(true);
  }

  /**
   * Check if login form is displayed
   */
  async isLoginFormDisplayed(): Promise<boolean> {
    return await this.isElementVisible(this.selectors.loginForm);
  }

  /**
   * Get page title for verification
   */
  async getPageTitleForVerification(): Promise<string> {
    const title = await this.getPageTitle();
    return title.toLowerCase();
  }
}
