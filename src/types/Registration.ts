export type RegistrationStatus = 'confirmed' | 'cancelled' | 'attended';

export interface EventRegistration {
  docId?: string;
  registrationId: string;
  eventId: string;
  eventTitle: string;
  studentUid: string;
  studentName: string;
  studentId: string;
  studentEmail: string;
  department: string;
  year: string;
  phone: string;
  registrationDate?: unknown;
  status: RegistrationStatus;
  updatedAt?: unknown;
}

export interface RegistrationFormInput {
  eventId: string;
  studentName: string;
  studentId: string;
  studentEmail: string;
  department: string;
  year: string;
  phone: string;
}
