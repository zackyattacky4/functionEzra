# Ezra Privacy Integration Test - HTTP Requests

## Overview
This document contains the HTTP requests to implement the privacy integration test that prevents members from accessing other members' medical data through the Ezra booking system.

## Authentication Requests

### 1. User A Login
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

### 2. User B Login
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

## Booking Flow Requests

### 3. User A - Create Booking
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

### 4. User B - Create Booking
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

## Privacy Test Requests

### 5. User B Attempts to Access User A's Questionnaire (Should Fail)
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

### 6. User B Attempts to Access User A's Booking Details (Should Fail)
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

### 7. User B Attempts to Access User A's Medical Data (Should Fail)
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

## Session Hijacking Test Requests

### 8. User A Token with User B Session (Should Fail)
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

## Valid Access Requests (Should Succeed)

### 9. User A Accessing Own Questionnaire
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

### 10. User B Submitting Own Questionnaire Answers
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

## Admin Portal Requests

### 11. Admin Login
```http
POST /api/admin/auth/login
Host: staging-hub.ezra.com
Content-Type: application/json

{
  "email": "michael.krakovsky+test_interview@functionhealth.com",
  "password": "12121212Aa"
}
```

### 12. Admin Accessing User A Medical Data (Should Succeed)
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

## Unauthorized API Requests (Should Fail)

### 13. No Authentication Token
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

### 14. Invalid Token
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

## Test Execution Script

### cURL Commands for Testing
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

## Success Criteria

- ✅ All cross-user access attempts return 403 Forbidden
- ✅ Valid user access returns 200 OK with correct data
- ✅ Invalid/missing tokens return 401 Unauthorized
- ✅ Admin access requires proper authentication
- ✅ All requests are properly logged for audit trails

## Test Data

### User Accounts
- **User A**: user-a-test@example.com / TestPassword123!
- **User B**: user-b-test@example.com / TestPassword123!
- **Admin**: michael.krakovsky+test_interview@functionhealth.com / 12121212Aa

### Booking IDs
- **User A Booking**: booking-a-12345
- **User B Booking**: booking-b-67890

### API Endpoints
- **Member Portal**: https://myezra-staging.ezra.com
- **Admin Portal**: https://staging-hub.ezra.com

## Security Validations

This test validates:
1. **Authentication**: JWT tokens are properly validated
2. **Authorization**: Users can only access their own data
3. **Session Management**: Tokens are user-specific and isolated
4. **API Security**: All endpoints require proper authentication
5. **Audit Trail**: All access attempts are logged

## Compliance Notes

This test helps ensure compliance with:
- HIPAA (Health Insurance Portability and Accountability Act)
- GDPR (General Data Protection Regulation)
- CCPA (California Consumer Privacy Act)
- Industry best practices for medical data protection
