export type UserRole = 'student' | 'admin';

export interface StudentProfile {
  uid: string;
  fullName: string;
  email: string;
  studentId: string;
  department: string;
  year: string;
  role: UserRole;
  createdAt?: unknown;
}

export interface StudentRegistrationFormInput {
  fullName: string;
  email: string;
  studentId: string;
  department: string;
  year: string;
  password: string;
  confirmPassword: string;
}

export const DEPARTMENTS = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Mathematics & Data Science',
  'Business Administration',
] as const;

export const STUDY_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Postgraduate',
] as const;
