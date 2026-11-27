import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Lock, TicketCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { registerStudentForEvent } from '../services/registrationService';
import type { CollegeEvent } from '../types/Event';
import type { EventRegistration } from '../types/Registration';
import { DEPARTMENTS, STUDY_YEARS } from '../types/Student';
import { isDeadlinePassed } from '../utils/dateUtils';
import { validateRegistrationInput } from '../utils/validation';

interface RegistrationFormProps {
  event: CollegeEvent;
  allEvents?: CollegeEvent[];
  existingRegistration?: EventRegistration | null;
  onSuccess?: (reg: EventRegistration) => void;
}

export default function RegistrationForm({
  event,
  allEvents,
  existingRegistration,
  onSuccess,
}: RegistrationFormProps) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();

  const [selectedEventId, setSelectedEventId] = useState(event.eventId);
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [year, setYear] = useState<string>(STUDY_YEARS[0]);
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmedPass, setConfirmedPass] = useState<EventRegistration | null>(null);

  useEffect(() => {
    setSelectedEventId(event.eventId);
  }, [event.eventId]);

  useEffect(() => {
    if (profile) {
      setStudentName(profile.fullName || user?.displayName || '');
      setStudentId(profile.studentId || '');
      setStudentEmail(profile.email || user?.email || '');
      setDepartment(profile.department || DEPARTMENTS[0]);
      setYear(profile.year || STUDY_YEARS[0]);
    } else if (user) {
      setStudentName(user.displayName || '');
      setStudentEmail(user.email || '');
    }
  }, [profile, user]);

  const activeRegistration =
    confirmedPass ||
    (existingRegistration && existingRegistration.status !== 'cancelled'
      ? existingRegistration
      : null);

  const availableSeats = Math.max(0, event.maxParticipants - event.registeredCount);
  const deadlinePassed = isDeadlinePassed(event.registrationDeadline);
  const isCompleted = event.status === 'completed';
  const isPublished = event.status === 'published';

  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 shrink-0">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Sign in to register
            </h2>
            <p className="text-xs text-slate-500">Student account required</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
          Log in with your student account to auto-fill your academic profile and reserve a seat for
          this event.
        </p>
        <div className="mt-5 space-y-2.5">
          <Link
            to="/login"
            state={{ from: location.pathname }}
            className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-[#0B132B] hover:bg-blue-700 rounded-lg transition-colors"
          >
            Student Login
          </Link>
          <Link
            to="/register"
            state={{ from: location.pathname }}
            className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Create Student Account
          </Link>
        </div>
      </div>
    );
  }

  if (activeRegistration) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
            <TicketCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Seat Confirmed
            </h2>
            <p className="text-xs font-medium text-emerald-800">
              Registration status: {activeRegistration.status}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-4 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Registration ID</span>
            <span className="font-mono font-semibold text-slate-900">
              {activeRegistration.registrationId}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Student</span>
            <span className="font-medium text-slate-900">{activeRegistration.studentName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Student ID</span>
            <span className="font-mono text-slate-800">{activeRegistration.studentId}</span>
          </div>
        </div>

        <div className="mt-5">
          <Link
            to="/my-registrations"
            className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
          >
            View My Registrations
          </Link>
        </div>
      </div>
    );
  }

  const registrationBlockedReason = isCompleted
    ? 'Registration is closed because this event has already completed.'
    : !isPublished
    ? 'This event is currently unpublished and not open for registration.'
    : deadlinePassed
    ? 'The registration deadline for this event has passed.'
    : availableSeats === 0
    ? 'Maximum participant capacity has been reached for this event.'
    : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});

    const payload = {
      eventId: selectedEventId,
      studentName,
      studentId,
      studentEmail,
      department,
      year,
      phone,
    };

    const fieldErrors = validateRegistrationInput(payload);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      showToast('Please fix the highlighted registration fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const reg = await registerStudentForEvent(user.uid, payload, event);
      setConfirmedPass(reg);
      showToast(`Registered successfully! Pass ID: ${reg.registrationId}`, 'success');
      if (onSuccess) onSuccess(reg);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to complete registration.';
      showToast(message, 'error');
      setErrors({ form: message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-slate-900">Event Registration</h2>
        <span className="text-xs font-semibold text-blue-700 tabular-nums">
          {availableSeats} seats left
        </span>
      </div>

      {registrationBlockedReason ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {registrationBlockedReason}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {errors.form && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              {errors.form}
            </div>
          )}

          <div>
            <label htmlFor="reg-event" className="block text-xs font-semibold text-slate-700 mb-1">
              Selected Event
            </label>
            <select
              id="reg-event"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              disabled={!allEvents || allEvents.length <= 1}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none disabled:opacity-80"
            >
              {allEvents && allEvents.length > 0 ? (
                allEvents.map((item) => (
                  <option key={item.eventId} value={item.eventId}>
                    {item.title}
                  </option>
                ))
              ) : (
                <option value={event.eventId}>{event.title}</option>
              )}
            </select>
          </div>

          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Student Name
            </label>
            <input
              id="reg-name"
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              required
            />
            {errors.studentName && <p className="mt-1 text-xs text-rose-600">{errors.studentName}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-id" className="block text-xs font-semibold text-slate-700 mb-1">
                Student ID
              </label>
              <input
                id="reg-id"
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="e.g. CS2026014"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                required
              />
              {errors.studentId && <p className="mt-1 text-xs text-rose-600">{errors.studentId}</p>}
            </div>

            <div>
              <label htmlFor="reg-year" className="block text-xs font-semibold text-slate-700 mb-1">
                Year of Study
              </label>
              <select
                id="reg-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {STUDY_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              {errors.year && <p className="mt-1 text-xs text-rose-600">{errors.year}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1">
              College Email
            </label>
            <input
              id="reg-email"
              type="email"
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              required
            />
            {errors.studentEmail && (
              <p className="mt-1 text-xs text-rose-600">{errors.studentEmail}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-dept" className="block text-xs font-semibold text-slate-700 mb-1">
              Department
            </label>
            <select
              id="reg-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            {errors.department && <p className="mt-1 text-xs text-rose-600">{errors.department}</p>}
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 234 5678"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              required
            />
            {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 rounded-lg transition-all cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{submitting ? 'Confirming Seat...' : 'Confirm Registration'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
