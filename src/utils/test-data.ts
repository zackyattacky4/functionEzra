import { TestUser, TestCard, ScanType, SexAtBirth } from '../types';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });

/**
 * Test data management for Ezra booking automation
 * 
 * This file contains all test data including user credentials,
 * payment test cards, and booking preferences.
 */

export const TEST_USERS: Record<string, TestUser> = {
  validMember: {
    email: 'zack.s.clayton@gmail.com',
    password: 'zackclaytonEzraTest!',
    firstName: 'Zack',
    lastName: 'Clayton',
    dateOfBirth: '1990-01-01'
  },
  secondMember: {
    email: 'test2@example.com',
    password: 'testpassword123',
    firstName: 'Test',
    lastName: 'User2',
    dateOfBirth: '1985-05-15'
  },
  admin: {
    email: process.env.ADMIN_EMAIL || 'michael.krakovsky+test_interview@functionhealth.com',
    password: process.env.ADMIN_PASSWORD || '12121212Aa',
    firstName: 'Admin',
    lastName: 'User'
  }
};

export const STRIPE_TEST_CARDS: TestCard[] = [
  {
    name: 'Valid Card',
    number: '4242424242424242',
    expiry: '12/30',
    cvv: '123',
    expectedOutcome: 'success'
  },
  {
    name: 'Declined Card',
    number: '4000000000000002',
    expiry: '12/30',
    cvv: '123',
    expectedOutcome: 'declined'
  },
  {
    name: 'Insufficient Funds',
    number: '4000000000009995',
    expiry: '12/30',
    cvv: '123',
    expectedOutcome: 'insufficient_funds'
  },
  {
    name: 'Expired Card',
    number: '4242424242424242',
    expiry: '12/20', // Past date
    cvv: '123',
    expectedOutcome: 'expired'
  },
  {
    name: 'Invalid Card Number',
    number: '4242424242424241',
    expiry: '12/30',
    cvv: '123',
    expectedOutcome: 'declined'
  }
];

export const SCAN_TYPES: ScanType[] = [
  'MRI Scan',
  'MRI Scan with Spine',
  'MRI Scan with Skeletal and Neurological Assessment',
  'Lungs CT Scan',
  'Heart CT Scan'
];

export const SEX_OPTIONS: SexAtBirth[] = ['male', 'female', 'other'];

export const BOOKING_PREFERENCES = {
  defaultScanType: 'MRI Scan' as ScanType,
  defaultState: 'California',
  preferredTimeSlots: ['09:00', '10:00', '11:00', '14:00', '15:00'],
  preferredDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
};

export const LOCATIONS = {
  california: [
    'San Francisco - Union Square',
    'San Francisco - Financial District',
    'Los Angeles - Beverly Hills',
    'Los Angeles - Santa Monica'
  ],
  newYork: [
    'New York - Manhattan',
    'New York - Brooklyn'
  ],
  texas: [
    'Austin - Downtown',
    'Dallas - Uptown',
    'Houston - Medical Center'
  ]
};

export const QUESTIONNAIRE_ANSWERS = {
  // Standard medical questionnaire answers
  metalImplants: 'no',
  pacemaker: 'no',
  claustrophobia: 'no',
  pregnancy: 'no',
  kidneyProblems: 'no',
  recentSurgery: 'no',
  allergies: 'no',
  medications: 'no'
};

export const TIMEOUTS = {
  short: 5000,
  medium: 10000,
  long: 30000,
  extraLong: 60000
};

export const MESSAGES = {
  success: {
    bookingConfirmed: 'Booking confirmed',
    paymentProcessed: 'Payment processed successfully',
    questionnaireSubmitted: 'Questionnaire submitted successfully'
  },
  error: {
    paymentDeclined: 'Payment was declined',
    insufficientFunds: 'Insufficient funds',
    expiredCard: 'Card has expired',
    invalidCard: 'Invalid card number',
    sessionTimeout: 'Your session has expired',
    networkError: 'Network error occurred',
    bookingFailed: 'Booking failed'
  },
  validation: {
    requiredField: 'This field is required',
    invalidEmail: 'Please enter a valid email',
    invalidDate: 'Please enter a valid date',
    invalidCardNumber: 'Please enter a valid card number'
  }
};

/**
 * Get test card by expected outcome
 */
export function getTestCard(outcome: TestCard['expectedOutcome']): TestCard {
  const card = STRIPE_TEST_CARDS.find(c => c.expectedOutcome === outcome);
  if (!card) {
    throw new Error(`No test card found for outcome: ${outcome}`);
  }
  return card;
}

/**
 * Get random test user
 */
export function getRandomTestUser(): TestUser {
  const users = Object.values(TEST_USERS).filter(u => u.email.includes('test'));
  return users[Math.floor(Math.random() * users.length)];
}

/**
 * Get random scan type
 */
export function getRandomScanType(): ScanType {
  return SCAN_TYPES[Math.floor(Math.random() * SCAN_TYPES.length)];
}

/**
 * Generate random future date for booking
 */
export function getRandomFutureDate(daysAhead = 7): string {
  const date = new Date();
  date.setDate(date.getDate() + Math.floor(Math.random() * daysAhead) + 1);
  return date.toISOString().split('T')[0];
}

/**
 * Generate random time slot
 */
export function getRandomTimeSlot(): string {
  const hours = Math.floor(Math.random() * 9) + 9; // 9 AM to 5 PM
  const minutes = Math.random() > 0.5 ? '00' : '30';
  return `${hours}:${minutes}`;
}
