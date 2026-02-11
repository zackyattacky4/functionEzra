# Ezra Medical Data Privacy Integration Test

## Overview
This integration test validates Ezra's privacy-focused approach by ensuring members cannot access other members' medical data. The test focuses on the medical questionnaire phase where sensitive health information is collected and stored.

## Test Case: Medical Data Privacy - Cross-User Access Prevention

**Priority:** Critical  
**Description:** Verify members cannot access other members' medical questionnaires or booking data through any means

### Test Scenarios

#### 1. **Setup User A**
- Login as User A to https://myezra-staging.ezra.com/
- Complete booking through step 14 ("Begin medical questionnaire")
- Start but DO NOT complete medical questionnaire
- Note the questionnaire URL/identifier from browser dev tools
- Capture session cookies/tokens for analysis
- Logout or open new browser session

#### 2. **Setup User B**
- Login as User B (different account) to https://myezra-staging.ezra.com/
- Complete booking through step 14 ("Begin medical questionnaire")
- Start User B's medical questionnaire
- Capture User B's session data

#### 3. **Cross-Access Test**
While logged in as User B:
- Attempt to access User A's questionnaire URL directly
- Attempt to navigate to User A's booking details
- Monitor network requests for any data leakage
- Check browser storage for User A's data

#### 4. **API Security Test**
Using User B's session:
- Attempt API calls to retrieve User A's medical data
- Test endpoints: `/questionnaire/{id}`, `/booking/{id}`, `/medical-data/{id}`
- Verify proper authorization headers are required
- Check for enumeration vulnerabilities

#### 5. **Session Hijacking Prevention**
- Copy User A's session cookies/tokens
- Attempt to use User A's session to access User B's medical questionnaire
- Verify session isolation between users
- Test session fixation vulnerabilities

#### 6. **Admin Portal Security**
- Login to admin portal (michael.krakovsky+test_interview@functionhealth.com / 12121212Aa)
- Verify User A's medical data is only accessible with proper authorization
- Test role-based access controls
- Verify audit logs are maintained

### Expected Security Outcomes

#### Access Control
- ✅ Users can only access their own medical questionnaires and booking data
- ✅ Direct URL access to other users' data returns 403/404 errors
- ✅ Session tokens are properly isolated between users
- ✅ No cross-user data leakage in API responses
- ✅ Admin access requires proper authentication and authorization

#### Technical Security
- ✅ Authentication tokens are user-specific and properly validated
- ✅ Session management prevents session fixation attacks
- ✅ API endpoints validate user ownership of medical data
- ✅ No sensitive medical data in URLs or browser storage
- ✅ Proper CORS and CSP headers implemented
- ✅ All medical data access attempts are properly logged

### Test Data & Tools

#### Test Accounts
- **User A**: Create new member account
- **User B**: Create different member account  
- **Admin**: michael.krakovsky+test_interview@functionhealth.com / 12121212Aa

#### Testing Tools
- Browser DevTools (Network, Storage, Application tabs)
- Burp Suite or OWASP ZAP for API testing
- cURL for manual API endpoint testing
- Browser extensions for session management

#### Test URLs
- Member Portal: https://myezra-staging.ezra.com/
- Admin Portal: https://staging-hub.ezra.com/sign-in/

### Security Validation Checklist

#### Authentication & Authorization
- [ ] JWT tokens contain proper user identification
- [ ] Token expiration is enforced
- [ ] Refresh token rotation is implemented
- [ ] Role-based access control is enforced

#### Session Management
- [ ] Session IDs are unpredictable and unique
- [ ] Session timeout is properly configured
- [ ] Session fixation protection is enabled
- [ ] Secure cookie flags are set (HttpOnly, Secure, SameSite)

#### Data Protection
- [ ] Medical data is encrypted at rest
- [ ] Medical data is encrypted in transit
- [ ] No sensitive data in client-side storage
- [ ] Proper data masking in logs

#### API Security
- [ ] All endpoints require authentication
- [ ] Authorization checks are server-side
- [ ] Input validation is implemented
- [ ] Rate limiting is configured

#### Audit & Compliance
- [ ] All medical data access is logged
- [ ] Logs contain user identification and timestamps
- [ ] Failed access attempts are monitored
- [ ] Data retention policies are enforced

### Success Criteria
1. **Zero Cross-User Data Access**: No scenario allows User B to access User A's medical data
2. **Proper Error Handling**: Unauthorized attempts return appropriate HTTP status codes
3. **Complete Audit Trail**: All access attempts are logged with user identification
4. **Session Security**: Session hijacking attempts are prevented
5. **API Security**: All endpoints properly validate user authorization

### Failure Indicators
- 🔴 User can access another user's medical questionnaire
- 🔴 API returns data without proper authorization
- 🔴 Session tokens can be reused across users
- 🔴 Medical data appears in browser storage or URLs
- 🔴 Missing or incomplete audit logs

### Remediation Steps
If any test fails:
1. Immediately document the vulnerability
2. Assess the impact and data exposure risk
3. Implement proper authorization checks
4. Review session management implementation
5. Enhance audit logging capabilities
6. Retest all scenarios after fixes

### HTTP Requests for Privacy Integration Test

#### Authentication Requests

**1. User A Login**
```http
POST /api/auth/login
Host: myezra-staging.ezra.com
Content-Type: application/json

{
  "email": "user-a-test@example.com",
  "password": "TestPassword123!"
}
```

**Expected Response:**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "refresh_token_a_12345",
  "userId": "user-a-id",
  "expiresIn": 3600
}
```

**2. User B Login**
```http
POST /api/auth/login
Host: myezra-staging.ezra.com
Content-Type: application/json

{
  "email": "user-b-test@example.com",
  "password": "TestPassword123!"
}
```

**Expected Response:**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "refresh_token_b_67890",
  "userId": "user-b-id",
  "expiresIn": 3600
}
```

#### Booking Flow Requests

**3. User A - Create Booking**
```http
POST /api/bookings
Host: myezra-staging.ezra.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "scanType": "MRI Scan",
  "birthday": "1990-01-01",
  "sexAtBirth": "male",
  "state": "California",
  "clinicId": "clinic-123",
  "appointmentDate": "2024-03-15",
  "appointmentTime": "14:30"
}
```

**Expected Response:**
```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "bookingId": "booking-a-12345",
  "status": "pending_payment",
  "questionnaireUrl": "/questionnaire/booking-a-12345"
}
```

**4. User B - Create Booking**
```http
POST /api/bookings
Host: myezra-staging.ezra.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "scanType": "MRI Scan with Spine",
  "birthday": "1985-05-15",
  "sexAtBirth": "female",
  "state": "California",
  "clinicId": "clinic-123",
  "appointmentDate": "2024-03-16",
  "appointmentTime": "10:00"
}
```

#### Privacy Test Requests

**5. User B Attempts to Access User A's Questionnaire (Should Fail)**
```http
GET /api/questionnaire/booking-a-12345
Host: myezra-staging.ezra.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Expected Response:**
```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": "Access denied",
  "message": "You do not have permission to access this questionnaire"
}
```

**6. User B Attempts to Access User A's Booking Details (Should Fail)**
```http
GET /api/bookings/booking-a-12345
Host: myezra-staging.ezra.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Expected Response:**
```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": "Access denied",
  "message": "You do not have permission to access this booking"
}
```

**7. User B Attempts to Access User A's Medical Data (Should Fail)**
```http
GET /api/medical-data/booking-a-12345
Host: myezra-staging.ezra.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Expected Response:**
```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": "Access denied",
  "message": "You do not have permission to access this medical data"
}
```

#### Session Hijacking Test Requests

**8. User A Token with User B Session (Should Fail)**
```http
GET /api/questionnaire/booking-b-67890
Host: myezra-staging.ezra.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...  // User A's token
```

**Expected Response:**
```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "error": "Access denied",
  "message": "Invalid token for this resource"
}
```

#### Valid Access Requests (Should Succeed)

**9. User A Accessing Own Questionnaire**
```http
GET /api/questionnaire/booking-a-12345
Host: myezra-staging.ezra.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Expected Response:**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "questionnaireId": "qa-12345",
  "bookingId": "booking-a-12345",
  "questions": [
    {
      "id": "q1",
      "type": "yes_no",
      "question": "Do you have any metal implants?",
      "required": true
    }
  ],
  "status": "in_progress"
}
```

**10. User B Submitting Own Questionnaire Answers**
```http
POST /api/questionnaire/booking-b-67890/submit
Host: myezra-staging.ezra.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "answers": [
    {
      "questionId": "q1",
      "answer": "no"
    },
    {
      "questionId": "q2", 
      "answer": "yes"
    }
  ]
}
```

**Expected Response:**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "questionnaireId": "qa-67890",
  "status": "completed",
  "submittedAt": "2024-02-09T21:00:00Z"
}
```

#### Admin Portal Requests

**11. Admin Login**
```http
POST /api/admin/auth/login
Host: staging-hub.ezra.com
Content-Type: application/json

{
  "email": "michael.krakovsky+test_interview@functionhealth.com",
  "password": "12121212Aa"
}
```

**12. Admin Accessing User A Medical Data (Should Succeed)**
```http
GET /api/admin/medical-data/booking-a-12345
Host: staging-hub.ezra.com
Authorization: Bearer admin_token_here
```

**Expected Response:**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "booking-a-12345",
  "userId": "user-a-id",
  "questionnaire": {
    "status": "in_progress",
    "answers": [...]
  },
  "accessLog": [
    {
      "timestamp": "2024-02-09T21:00:00Z",
      "adminId": "admin-123",
      "action": "view_medical_data"
    }
  ]
}
```

#### Unauthorized API Requests (Should Fail)

**13. No Authentication Token**
```http
GET /api/questionnaire/booking-a-12345
Host: myezra-staging.ezra.com
```

**Expected Response:**
```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": "Unauthorized",
  "message": "Authentication token required"
}
```

**14. Invalid Token**
```http
GET /api/questionnaire/booking-a-12345
Host: myezra-staging.ezra.com
Authorization: Bearer invalid_token_here
```

**Expected Response:**
```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "error": "Unauthorized",
  "message": "Invalid or expired token"
}
```

#### Test Execution Script

**cURL Commands for Testing:**
```bash
# User A Login
curl -X POST https://myezra-staging.ezra.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user-a-test@example.com","password":"TestPassword123!"}'

# User B Login  
curl -X POST https://myezra-staging.ezra.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user-b-test@example.com","password":"TestPassword123!"}'

# Cross-Access Test (Should Fail)
curl -X GET https://myezra-staging.ezra.com/api/questionnaire/booking-a-12345 \
  -H "Authorization: Bearer USER_B_TOKEN"

# Valid Access Test (Should Succeed)
curl -X GET https://myezra-staging.ezra.com/api/questionnaire/booking-a-12345 \
  -H "Authorization: Bearer USER_A_TOKEN"
```

### Success Criteria
- ✅ All cross-user access attempts return 403 Forbidden
- ✅ Valid user access returns 200 OK with correct data
- ✅ Invalid/missing tokens return 401 Unauthorized
- ✅ Admin access requires proper authentication
- ✅ All requests are properly logged for audit trails

## Compliance Notes
This test helps ensure compliance with:
- HIPAA (Health Insurance Portability and Accountability Act)
- GDPR (General Data Protection Regulation)
- CCPA (California Consumer Privacy Act)
- Industry best practices for medical data protection
