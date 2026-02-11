/**
 * Type definitions for Ezra booking automation
 */

export interface TestUser {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
}

export interface BookingDetails {
  scanType: ScanType;
  location: Location;
  dateTime: DateTimeSlot;
  cost: number;
}

export interface Location {
  state: string;
  clinic: string;
  address?: string;
}

export interface DateTimeSlot {
  date: string;
  time: string;
}

export type ScanType = 
  | 'MRI Scan'
  | 'MRI Scan with Spine'
  | 'MRI Scan with Skeletal and Neurological Assessment'
  | 'Lungs CT Scan'
  | 'Heart CT Scan';

export type SexAtBirth = 'male' | 'female' | 'other';

export interface PaymentDetails {
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  cardholderName: string;
}

export interface TestCard {
  name: string;
  number: string;
  expiry: string;
  cvv: string;
  expectedOutcome: 'success' | 'declined' | 'insufficient_funds' | 'expired';
}

export interface BookingStep {
  step: number;
  name: string;
  url?: string;
  completed: boolean;
}

export interface TestResult {
  testName: string;
  status: 'passed' | 'failed' | 'skipped';
  duration: number;
  error?: string;
  screenshot?: string;
  video?: string;
}

export interface PageElements {
  [key: string]: string;
}

export interface Selectors {
  login: PageElements;
  booking: PageElements;
  payment: PageElements;
  questionnaire: PageElements;
  common: PageElements;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface BookingResponse {
  bookingId: string;
  status: string;
  paymentStatus: string;
  appointmentDetails: BookingDetails;
}

// Error Types
export interface TestError extends Error {
  testName?: string;
  step?: string;
  screenshot?: string;
  video?: string;
}
