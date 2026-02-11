# Ezra Booking Flow Test Cases

## Overview
The following test cases cover the first three steps of the Ezra booking process, including payment. Test cases are ranked from most to least important based on business impact, user experience, and risk assessment.

**Note:** These test cases should be validated against the actual Ezra booking flow, as the exact steps and UI elements may differ from standard healthcare booking patterns.

## Top 3 Test Cases - Importance Rationale

### 1. **Critical Payment Success Flow** - Why Most Important

**Business Impact:** This test validates Ezra's core revenue generation process. A failure here directly prevents the company from earning income and blocks customers from accessing services.

**User Experience:** This represents the primary user journey - if this fails, users cannot complete their primary goal of booking a scan, leading to immediate customer dissatisfaction and potential churn.

**Risk Assessment:** Payment processing failures can result in:
- Direct revenue loss
- Customer acquisition costs wasted
- Damage to brand reputation
- Potential regulatory compliance issues in healthcare payments
- Customer support overhead

**Technical Complexity:** This test validates multiple system integrations:
- Frontend booking flow
- Payment gateway (Stripe) integration
- Backend booking system
- Medical questionnaire system
- Government ID verification
- Confirmation/notification systems

### 2. **Payment Failure Handling** - Why Second Most Important

**Business Impact:** Proper payment failure handling prevents revenue loss through customer abandonment. If users encounter confusing errors, they may not retry the booking process.

**User Experience:** Payment failures are common (insufficient funds, expired cards, etc.). Clear error handling and recovery paths are essential for maintaining user trust and conversion rates.

**Risk Assessment:** Poor failure handling can cause:
- Customer abandonment during retry attempts
- Increased support ticket volume
- Potential duplicate booking attempts
- User frustration leading to negative reviews
- Lost revenue from users who don't retry

**Technical Complexity:** This test validates:
- Stripe error code handling
- User-friendly error message display
- Booking state management (no partial bookings created)
- Retry flow functionality
- Data persistence during retry attempts

### 3. **Session Timeout During Booking** - Why Third Most Important

**Business Impact:** Session timeouts can interrupt bookings mid-process, causing abandoned carts and lost revenue. Healthcare bookings often take longer due to required information.

**User Experience:** Users may spend significant time filling out medical questionnaires and uploading documents. Losing this data due to timeouts creates extreme frustration.

**Risk Assessment:** Session management issues can cause:
- Complete booking abandonment
- Data loss requiring users to restart entire process
- Perceived system unreliability
- Increased customer support burden
- Negative impact on conversion rates

**Technical Complexity:** This test validates:
- Session duration management
- Data persistence across session boundaries
- Graceful degradation and recovery
- Security vs. usability balance
- State restoration capabilities

## Test Cases (Ranked by Importance)

### 1. **Critical Payment Success Flow**
**Priority:** Critical  
**Description:** Verify end-to-end successful booking with valid payment  
**Steps:**
1. Login as member to https://myezra-staging.ezra.com/
2. Click "Book a scan"
3. Enter birthday
4. Select sex at birth from dropdown
5. Select scan type (MRI Scan, MRI Scan with Spine, MRI Scan with Skeletal and Neurological Assessment, Lungs CT Scan, Heart CT Scan)
6. Click continue
7. Click a state
8. Click the recommended location/clinic
9. Click date selection
10. Select available time slot (click time)
11. Review booking details and cost
12. Enter payment information (Stripe test card: 4242 4242 4242 4242)
13. Submit payment
14. Click "Begin medical questionnaire"
15. Submit test government ID
16. Complete medical questionnaire (answer yes/no questions)
**Expected Results:** Booking confirmed, payment processed, medical questionnaire completed, government ID submitted successfully, confirmation email/message received

### 2. **Payment Failure Handling**
**Priority:** Critical  
**Description:** Test system behavior when payment is declined  
**Steps:**
1. Complete steps 1-11 from test case 1 (through booking details review)
2. Enter declined Stripe test card (4000 0000 0000 0002)
3. Attempt payment
**Expected Results:** Clear error message, booking not created, user can retry payment

### 3. **Session Timeout During Booking**
**Priority:** Critical  
**Description:** Verify system handles session timeout gracefully  
**Steps:**
1. Start booking process
2. Wait for session timeout (or clear cookies)
3. Attempt to continue with payment
**Expected Results:** User redirected to login, booking data preserved if possible

### 4. **Duplicate Booking Prevention**
**Priority:** High  
**Description:** Ensure users cannot book same time slot twice  
**Steps:**
1. Complete booking for specific time slot
2. Attempt to book same slot again (same user)
3. Attempt to book same slot (different user)
**Expected Results:** Second booking prevented, clear availability indication

### 5. **Invalid Payment Card Handling**
**Priority:** High  
**Description:** Test various invalid card scenarios  
**Steps:**
1. Use card with invalid number (4242 4242 4242 4241)
2. Use expired card
3. Use card with insufficient funds (4000 0000 0000 9995)
**Expected Results:** Specific error messages for each failure type

### 6. **Browser Back Button Navigation**
**Priority:** High  
**Description:** Test booking flow integrity when using browser back  
**Steps:**
1. Progress through booking steps
2. Use browser back button
3. Attempt to modify selections
4. Continue forward
**Expected Results:** Data preserved, no duplicate charges, flow integrity maintained

### 7. **Mobile Responsive Booking Flow**
**Priority:** High  
**Description:** Verify booking process works on mobile devices  
**Steps:**
1. Test on mobile viewport
2. Complete booking flow
3. Verify payment form usability
**Expected Results:** Fully functional mobile experience

### 8. **Real-time Availability Updates**
**Priority:** High  
**Description:** Test availability updates when slots are booked by others  
**Steps:**
1. User A views available time slots
2. User B books a slot
3. User A refreshes or attempts to book same slot
**Expected Results:** Real-time availability updates, slot marked as taken

### 9. **Partial Data Validation**
**Priority:** Medium  
**Description:** Test form validation at each step  
**Steps:**
1. Submit incomplete forms at each booking step
2. Test invalid data formats
3. Test required field omissions
**Expected Results:** Clear validation errors, user cannot proceed without corrections

### 10. **Payment Processing Interruption**
**Priority:** Medium  
**Description:** Test behavior when payment processing is interrupted  
**Steps:**
1. Initiate payment
2. Close browser/tab during processing
3. Return to application
**Expected Results:** Clear booking status, no duplicate charges, recovery options

### 11. **Concurrent Booking Attempts**
**Priority:** Medium  
**Description:** Test simultaneous booking attempts for same slot  
**Steps:**
1. Multiple users attempt to book same slot simultaneously
2. Verify only one booking succeeds
**Expected Results:** Atomic booking operations, clear success/failure indicators

### 12. **Currency and Localization**
**Priority:** Medium  
**Description:** Test payment display and processing for different regions  
**Steps:**
1. Test with different locale settings
2. Verify currency display
3. Complete payment
**Expected Results:** Correct currency formatting, successful payment processing

### 13. **Accessibility Compliance**
**Priority:** Medium  
**Description:** Verify booking flow meets accessibility standards  
**Steps:**
1. Test with screen reader
2. Test keyboard navigation
3. Verify color contrast and ARIA labels
**Expected Results:** WCAG compliant booking experience

### 14. **Network Connectivity Issues**
**Priority:** Low  
**Description:** Test booking flow with poor network conditions  
**Steps:**
1. Simulate slow network
2. Simulate network disconnection during booking
3. Resume connection
**Expected Results:** Graceful handling, data preservation where possible

### 16. **Medical Data Privacy - Cross-User Access Prevention**
**Priority:** Critical  
**Description:** Verify members cannot access other members' medical questionnaires or booking data  
**Steps:**
1. **Setup User A:**
   - Login as User A to https://myezra-staging.ezra.com/
   - Complete booking through step 14 ("Begin medical questionnaire")
   - Start but DO NOT complete medical questionnaire
   - Note the questionnaire URL/identifier
   - Logout or open new browser session

2. **Setup User B:**
   - Login as User B (different account) to https://myezra-staging.ezra.com/
   - Complete booking through step 14 ("Begin medical questionnaire")
   - Start User B's medical questionnaire

3. **Cross-Access Test:**
   - Attempt to access User A's questionnaire URL directly while logged in as User B
   - Attempt to navigate to User A's booking details while logged in as User B
   - Attempt API calls to retrieve User A's medical data using User B's session

4. **Session Hijacking Test:**
   - Copy User A's session cookies/tokens
   - Attempt to use User A's session to access User B's medical questionnaire
   - Verify session isolation between users

5. **Admin Portal Test:**
   - Login to admin portal (michael.krakovsky+test_interview@functionhealth.com / 12121212Aa)
   - Verify User A's medical data is only accessible with proper authorization
   - Test role-based access controls

**Expected Results:**
- Users can only access their own medical questionnaires and booking data
- Direct URL access to other users' data returns 403/404 errors
- Session tokens are properly isolated between users
- No cross-user data leakage in API responses
- Admin access requires proper authentication and authorization
- All medical data access attempts are properly logged for audit trails

**Security Validations:**
- Authentication tokens are user-specific
- Session management prevents session fixation
- API endpoints validate user ownership of medical data
- No sensitive data in URLs or browser storage
- Proper CORS and CSP headers implemented
- Audit logging for all medical data access attempts

## Test Data Reference

### Stripe Test Cards
- **Success:** 4242 4242 4242 4242
- **Declined:** 4000 0000 0000 0002
- **Insufficient Funds:** 4000 0000 0000 9995
- **Expired:** Any future date + 3 years

### Test Accounts
- **Member Portal:** Create test members as needed
- **Admin Portal:** michael.krakovsky+test_interview@functionhealth.com / 12121212Aa

## Success Criteria
- All critical priority tests pass
- Payment processing is secure and reliable
- User experience is smooth and intuitive
- Error handling is clear and helpful
- No data corruption or duplicate bookings occur
