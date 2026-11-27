import { EVENT_CATEGORIES, EventCategory, EventFormInput, EventStatus } from '../types/Event';

export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  idMaxLength: 128,
  registrationIdPattern: /^[A-Z0-9\-]+$/,
  fullNameMin: 2,
  fullNameMax: 120,
  emailMax: 160,
  studentIdMin: 2,
  studentIdMax: 40,
  departmentMin: 2,
  departmentMax: 80,
  yearMin: 1,
  yearMax: 30,
  titleMin: 3,
  titleMax: 140,
  descriptionMin: 10,
  descriptionMax: 4000,
  imageUrlMax: 500,
  eventDatePattern: /^\d{4}-\d{2}-\d{2}$/,
  venueMin: 2,
  venueMax: 160,
  organizerMin: 2,
  organizerMax: 140,
  maxParticipantsMin: 1,
  maxParticipantsMax: 50000,
  phonePattern: /^[0-9+\-\s()]{7,24}$/,
} as const;

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= BLUEPRINT_LIMITS.emailMax;
}

export function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > BLUEPRINT_LIMITS.imageUrlMax) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateStudentSignup(input: {
  fullName: string;
  email: string;
  studentId: string;
  department: string;
  year: string;
  password: string;
  confirmPassword: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const fullName = input.fullName.trim();
  const email = input.email.trim();
  const studentId = input.studentId.trim();
  const department = input.department.trim();
  const year = input.year.trim();

  if (fullName.length < BLUEPRINT_LIMITS.fullNameMin || fullName.length > BLUEPRINT_LIMITS.fullNameMax) {
    errors.fullName = `Full name must be between ${BLUEPRINT_LIMITS.fullNameMin} and ${BLUEPRINT_LIMITS.fullNameMax} characters.`;
  }
  if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid college email address.';
  }
  if (studentId.length < BLUEPRINT_LIMITS.studentIdMin || studentId.length > BLUEPRINT_LIMITS.studentIdMax) {
    errors.studentId = `Student ID must be between ${BLUEPRINT_LIMITS.studentIdMin} and ${BLUEPRINT_LIMITS.studentIdMax} characters.`;
  }
  if (department.length < BLUEPRINT_LIMITS.departmentMin || department.length > BLUEPRINT_LIMITS.departmentMax) {
    errors.department = 'Please select or enter your department.';
  }
  if (year.length < BLUEPRINT_LIMITS.yearMin || year.length > BLUEPRINT_LIMITS.yearMax) {
    errors.year = 'Please select your year of study.';
  }
  if (input.password.length < 6) {
    errors.password = 'Password must be at least 6 characters long.';
  }
  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export function validateEventInput(input: EventFormInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const description = input.description.trim();
  const venue = input.venue.trim();
  const organizer = input.organizer.trim();
  const validCategories = EVENT_CATEGORIES.map((c) => c.value);
  const validStatuses: EventStatus[] = ['draft', 'published', 'completed'];

  if (title.length < BLUEPRINT_LIMITS.titleMin || title.length > BLUEPRINT_LIMITS.titleMax) {
    errors.title = `Title must be between ${BLUEPRINT_LIMITS.titleMin} and ${BLUEPRINT_LIMITS.titleMax} characters.`;
  }
  if (description.length < BLUEPRINT_LIMITS.descriptionMin || description.length > BLUEPRINT_LIMITS.descriptionMax) {
    errors.description = `Description must be between ${BLUEPRINT_LIMITS.descriptionMin} and ${BLUEPRINT_LIMITS.descriptionMax} characters.`;
  }
  if (!validCategories.includes(input.category as EventCategory)) {
    errors.category = 'Please select a valid event category.';
  }
  if (!isValidImageUrl(input.imageUrl)) {
    errors.imageUrl = 'Please provide a valid local image path or http/https image URL.';
  }
  if (!BLUEPRINT_LIMITS.eventDatePattern.test(input.eventDate)) {
    errors.eventDate = 'Event date must follow YYYY-MM-DD format.';
  }
  if (!input.startTime || input.startTime.length < 4 || input.startTime.length > 20) {
    errors.startTime = 'Start time is required.';
  }
  if (!input.endTime || input.endTime.length < 4 || input.endTime.length > 20) {
    errors.endTime = 'End time is required.';
  }
  if (input.startTime && input.endTime && input.startTime >= input.endTime) {
    errors.endTime = 'End time must be after start time.';
  }
  if (venue.length < BLUEPRINT_LIMITS.venueMin || venue.length > BLUEPRINT_LIMITS.venueMax) {
    errors.venue = `Venue must be between ${BLUEPRINT_LIMITS.venueMin} and ${BLUEPRINT_LIMITS.venueMax} characters.`;
  }
  if (organizer.length < BLUEPRINT_LIMITS.organizerMin || organizer.length > BLUEPRINT_LIMITS.organizerMax) {
    errors.organizer = `Organizer must be between ${BLUEPRINT_LIMITS.organizerMin} and ${BLUEPRINT_LIMITS.organizerMax} characters.`;
  }
  if (!input.registrationDeadline || input.registrationDeadline.length < 10 || input.registrationDeadline.length > 40) {
    errors.registrationDeadline = 'Registration deadline is required.';
  }
  if (
    !Number.isInteger(Number(input.maxParticipants)) ||
    Number(input.maxParticipants) < BLUEPRINT_LIMITS.maxParticipantsMin ||
    Number(input.maxParticipants) > BLUEPRINT_LIMITS.maxParticipantsMax
  ) {
    errors.maxParticipants = `Maximum participants must be an integer between 1 and ${BLUEPRINT_LIMITS.maxParticipantsMax}.`;
  }
  if (!validStatuses.includes(input.status)) {
    errors.status = 'Invalid event status.';
  }

  return errors;
}

export function validateRegistrationInput(input: {
  eventId: string;
  studentName: string;
  studentId: string;
  studentEmail: string;
  department: string;
  year: string;
  phone: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.eventId || !BLUEPRINT_LIMITS.idPattern.test(input.eventId)) {
    errors.eventId = 'Please select a valid event.';
  }
  if (
    input.studentName.trim().length < BLUEPRINT_LIMITS.fullNameMin ||
    input.studentName.trim().length > BLUEPRINT_LIMITS.fullNameMax
  ) {
    errors.studentName = 'Student name must be between 2 and 120 characters.';
  }
  if (
    input.studentId.trim().length < BLUEPRINT_LIMITS.studentIdMin ||
    input.studentId.trim().length > BLUEPRINT_LIMITS.studentIdMax
  ) {
    errors.studentId = 'Valid Student ID is required.';
  }
  if (!isValidEmail(input.studentEmail)) {
    errors.studentEmail = 'Valid college email is required.';
  }
  if (
    input.department.trim().length < BLUEPRINT_LIMITS.departmentMin ||
    input.department.trim().length > BLUEPRINT_LIMITS.departmentMax
  ) {
    errors.department = 'Department is required.';
  }
  if (
    input.year.trim().length < BLUEPRINT_LIMITS.yearMin ||
    input.year.trim().length > BLUEPRINT_LIMITS.yearMax
  ) {
    errors.year = 'Year of study is required.';
  }
  if (!BLUEPRINT_LIMITS.phonePattern.test(input.phone.trim())) {
    errors.phone = 'Enter a valid phone number (7–24 digits/characters).';
  }

  return errors;
}

export function generateRegistrationCode(eventId: string, uid: string): string {
  const cleanEvent = eventId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'EVT';
  const cleanUid = uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'STU';
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `REG-${cleanEvent}-${cleanUid}-${rand}`;
}

export function slugifyEventId(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 42);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || 'event'}_${suffix}`;
}
