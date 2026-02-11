# Ezra Booking Automation - Playwright Test Suite

## Overview

This is a comprehensive Playwright test automation suite for the Ezra healthcare booking platform. The suite focuses on testing the most critical user journeys, particularly the payment flow, using a scalable Page Object Model architecture.

## 🎯 Test Cases Automated

### 1. Critical Payment Success Flow
**Why Automated:** This is Ezra's core revenue generation process with the highest business impact.

**Business Impact:**
- Direct revenue generation validation
- Complete user journey testing
- Multi-system integration verification
- Customer experience assurance

**Risk Coverage:**
- Payment processing failures
- Booking system integration
- Medical questionnaire completion
- Government ID upload workflow

### 2. Payment Failure Handling
**Why Automated:** Payment failures are common and proper handling prevents customer abandonment.

**Business Impact:**
- Reduces customer churn
- Minimizes support ticket volume
- Maintains conversion rates
- Protects brand reputation

**Risk Coverage:**
- Stripe error code handling
- User-friendly error messaging
- Retry functionality
- Data persistence during retries

### 3. Session Timeout During Booking
**Why Automated:** Healthcare bookings take time; session management is critical for user experience.

**Business Impact:**
- Prevents booking abandonment
- Reduces user frustration
- Maintains data integrity
- Balances security with usability

**Risk Coverage:**
- Session duration management
- Data preservation across sessions
- Graceful degradation
- Recovery mechanisms

## 🏗️ Architecture

### Page Object Model (POM)
The test suite implements a scalable Page Object Model pattern:

```
src/
├── pages/
│   ├── base-page.ts          # Base class with common functionality
│   ├── login-page.ts         # Login/authentication page
│   ├── booking-page.ts       # Main booking flow
│   ├── payment-page.ts       # Payment processing
│   └── questionnaire-page.ts # Medical questionnaire
├── utils/
│   ├── test-data.ts          # Test data management
│   └── helpers.ts            # Utility functions
└── types/
    └── index.ts              # TypeScript type definitions
```

### Key Design Principles

1. **Separation of Concerns:** Page objects handle UI interactions, tests handle business logic
2. **Reusability:** Common functionality in base page class
3. **Maintainability:** Centralized selectors and test data
4. **Scalability:** Easy to add new pages and tests
5. **Type Safety:** Full TypeScript implementation

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ezra-booking-automation
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Install Playwright browsers**
   ```bash
   npx playwright install
   ```

4. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your test credentials
   ```

5. **Verify installation**
   ```bash
   npm run test -- --dry-run
   ```

### Environment Configuration

Create a `.env` file based on `.env.example`:

```env
# Base URL for testing environment
BASE_URL=https://myezra-staging.ezra.com

# Test user credentials
TEST_USER_EMAIL=your-test@example.com
TEST_USER_PASSWORD=your-test-password

# Admin credentials (for security tests)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin-password

# Test configuration
HEADLESS_MODE=true
PARALLEL_EXECUTION=true
```

## 🧪 Running Tests

### Basic Commands

```bash
# Run all tests
npm test

# Run tests in headed mode (visible browser)
npm run test:headed

# Run tests with debugging
npm run test:debug

# View test report
npm run test:report
```

### Running Specific Test Suites

```bash
# Run only payment success tests
npx playwright test tests/payment-success.spec.ts

# Run only payment failure tests
npx playwright test tests/payment-failure.spec.ts

# Run only session timeout tests
npx playwright test tests/session-timeout.spec.ts
```

### Running on Different Browsers

```bash
# Run on Chrome only
npx playwright test --project=chromium

# Run on Firefox only
npx playwright test --project=firefox

# Run on Safari only
npx playwright test --project=webkit

# Run on mobile devices
npx playwright test --project="Mobile Chrome"
npx playwright test --project="Mobile Safari"
```

### Parallel Execution

Tests run in parallel by default. To control parallelism:

```bash
# Run with specific number of workers
npx playwright test --workers=2

# Run sequentially (one at a time)
npx playwright test --workers=1
```

## 📊 Test Reports

After running tests, view detailed reports:

```bash
# Open HTML report
npm run test:report

# View JSON results
cat test-results.json

# View JUnit results (for CI/CD)
cat test-results.xml
```

### Report Features
- **HTML Report:** Interactive report with screenshots and videos
- **Screenshots:** Automatic screenshots on failures
- **Videos:** Screen recordings of test execution
- **Timeline:** Detailed execution timeline
- **Trace Files:** Complete execution traces for debugging

## 🔧 Configuration

### Playwright Configuration

Key settings in `playwright.config.ts`:

- **Timeout:** 30 seconds per test
- **Retries:** 2 retries on CI
- **Browsers:** Chrome, Firefox, Safari, Mobile Chrome, Mobile Safari
- **Reporting:** HTML, JSON, JUnit formats
- **Screenshots:** On failure only
- **Videos:** Retain on failure

### Test Data Management

Test data is centralized in `src/utils/test-data.ts`:

- **User Credentials:** Test accounts for different scenarios
- **Payment Cards:** Stripe test cards for various outcomes
- **Booking Preferences:** Default scan types, locations, times
- **Timeouts:** Configurable wait times

### Custom Configuration

Modify `playwright.config.ts` for:

- Different environments (staging, production)
- Custom timeouts
- Additional browsers/devices
- Reporting preferences
- Parallel execution settings

## 🎯 Trade-offs and Assumptions

### Trade-offs Made

1. **Test Execution Time vs. Coverage**
   - **Decision:** Comprehensive end-to-end tests
   - **Impact:** Longer execution but higher confidence
   - **Mitigation:** Parallel execution and selective test runs

2. **Test Maintenance vs. Robustness**
   - **Decision:** Multiple selector strategies
   - **Impact:** More complex but resilient to UI changes
   - **Mitigation:** Centralized selector management

3. **Realism vs. Reliability**
   - **Decision:** Use test cards instead of real payments
   - **Impact:** Less realistic but reliable and safe
   - **Mitigation:** Comprehensive payment scenario testing

4. **Navigation Stability vs. Speed**
   - **Decision:** Use `domcontentloaded` instead of `networkidle`
   - **Impact:** Faster execution but potentially incomplete page loads
   - **Mitigation:** Additional stabilization waits and element visibility checks

5. **Environment Variable Management vs. Simplicity**
   - **Decision:** Centralized `.env` configuration
   - **Impact:** More setup complexity but better security and flexibility
   - **Mitigation:** Clear documentation and example files

### Technical Assumptions

1. **Environment Stability**
   - Staging environment is available and stable
   - Test accounts are properly configured
   - Network connectivity is reliable
   - Cookie consent behavior is consistent

2. **UI Consistency**
   - Page structure follows consistent patterns
   - Selectors remain stable across releases
   - Loading states are predictable
   - Test IDs are properly implemented (`data-testid="book-scan-btn"`)

3. **Test Data Availability**
   - Test user accounts exist and are accessible
   - Stripe test cards work as expected
   - Time slots are available for booking
   - Environment variables are correctly configured

4. **Browser Compatibility**
   - Modern browsers support required features
   - Mobile responsive design is implemented
   - JavaScript is enabled
   - Third-party scripts (Google Sign-in, etc.) load correctly

5. **Network Behavior**
   - Reasonable network latency in test environment
   - No significant timeouts during normal operations
   - Third-party APIs (Stripe, Google) are accessible
   - CDN resources load reliably

### Implementation-Specific Assumptions

1. **Login Flow**
   - Cookie consent dialog appears consistently
   - Login form uses standard email/password fields
   - Successful login redirects to dashboard
   - Session persistence works across navigation

2. **Booking Flow**
   - "Book a scan" button uses `data-testid="book-scan-btn"`
   - Multi-step booking process is linear
   - Form validation works predictably
   - Time slot availability is real-time

3. **Payment Processing**
   - Stripe integration is stable
   - Test card numbers produce expected outcomes
   - Payment form follows standard patterns
   - Error handling is consistent

4. **Questionnaire Flow**
   - Medical questionnaire is standardized
   - Form validation is predictable
   - File upload works for government ID
   - Confirmation process is reliable

## 🔮 Future Enhancements

### Short-term (Next 3 months)

1. **Enhanced Error Handling**
   - Custom error classes for better debugging
   - Retry mechanisms for flaky tests
   - Better error message context

2. **Additional Test Scenarios**
   - Accessibility testing (axe-core integration)
   - Performance testing (Lighthouse integration)
   - Cross-browser compatibility matrix

3. **CI/CD Integration**
   - GitHub Actions workflow
   - Parallel test execution
   - Automated reporting to stakeholders

### Medium-term (3-6 months)

1. **Advanced Test Data Management**
   - Database-driven test data
   - Dynamic test data generation
   - Test data cleanup automation

2. **Visual Regression Testing**
   - Percy or similar integration
   - Cross-device visual testing
   - Automated visual diff detection

3. **API Testing Integration**
   - Contract testing
   - API response validation
   - Performance API testing

### Long-term (6+ months)

1. **AI-Powered Testing**
   - Self-healing tests
   - Intelligent test maintenance
   - Automated test case generation

2. **Advanced Monitoring**
   - Real-time test execution monitoring
   - Performance trend analysis
   - Predictive failure detection

3. **Scalability Improvements**
   - Distributed test execution
   - Cloud-based test infrastructure
   - Test result analytics dashboard

## 🐛 Troubleshooting

### Common Issues

1. **Tests Fail to Find Elements**
   - **Cause:** UI changes or loading delays
   - **Solution:** Update selectors or increase timeouts
   - **Prevention:** Regular selector maintenance

2. **Payment Tests Fail**
   - **Cause:** Stripe test environment issues
   - **Solution:** Verify test card numbers and network
   - **Prevention:** Use reliable test data

3. **Session Timeout Tests Flaky**
   - **Cause:** Unpredictable timeout behavior
   - **Solution:** Adjust timeout simulation methods
   - **Prevention:** Multiple timeout simulation approaches

4. **Browser Launch Failures**
   - **Cause:** Missing browser installations
   - **Solution:** Run `npx playwright install`
   - **Prevention:** Include browser install in CI/CD

### Debugging Tips

1. **Use Headed Mode**
   ```bash
   npm run test:headed
   ```

2. **Enable Debug Mode**
   ```bash
   npm run test:debug
   ```

3. **Generate Trace Files**
   ```bash
   npx playwright test --trace on
   ```

4. **Take Screenshots Manually**
   ```typescript
   await page.screenshot({ path: 'debug.png', fullPage: true });
   ```

### Performance Optimization

1. **Reduce Test Execution Time**
   - Increase parallel workers
   - Use test hooks efficiently
   - Optimize wait strategies

2. **Improve Reliability**
   - Use explicit waits over fixed timeouts
   - Implement retry mechanisms
   - Handle network fluctuations

## 📝 Best Practices

### Test Development
1. **Follow Page Object Model** strictly
2. **Use descriptive test names** and comments
3. **Implement proper test isolation**
4. **Handle async operations** correctly
5. **Validate assertions** at key points

### Maintenance
1. **Review and update selectors** regularly
2. **Refactor common functionality** into utilities
3. **Keep test data** separate and maintainable
4. **Document assumptions** and limitations
5. **Monitor test health** and flakiness

### Collaboration
1. **Use consistent coding standards**
2. **Write clear commit messages**
3. **Document test scenarios** thoroughly
4. **Share knowledge** through code reviews
5. **Update documentation** with changes

## 📞 Support

For questions or issues:

1. **Check this README** for common solutions
2. **Review test logs** for detailed error information
3. **Consult Playwright documentation** for API questions
4. **Contact the QA team** for application-specific issues

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

**Last Updated:** January 2025
**Version:** 1.0.0
**Maintained by:** Ezra QA Team
