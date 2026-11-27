import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, UserCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { updateStudentProfile } from '../services/authService';
import { subscribePublicEvents } from '../services/eventService';
import {
  cancelStudentRegistration,
  subscribeMyRegistrations,
} from '../services/registrationService';
import type { CollegeEvent } from '../types/Event';
import type { EventRegistration } from '../types/Registration';
import { DEPARTMENTS, STUDY_YEARS } from '../types/Student';
import { formatEventDate, formatFirestoreTimestamp } from '../utils/dateUtils';
import ConfirmationModal from '../components/ConfirmationModal';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';

export default function MyRegistrations() {
  const { user, profile, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [eventsMap, setEventsMap] = useState<Record<string, CollegeEvent>>({});
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<EventRegistration | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Profile editor state
  const [editingProfile, setEditingProfile] = useState(false);
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [year, setYear] = useState<string>(STUDY_YEARS[0]);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setStudentId(profile.studentId);
      setDepartment(profile.department);
      setYear(profile.year);
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    const unsubRegs = subscribeMyRegistrations(
      user.uid,
      (list) => {
        setRegistrations(list);
        setLoading(false);
      },
      (err) => {
        showToast(err.message, 'error');
        setLoading(false);
      }
    );

    const unsubEvents = subscribePublicEvents((list) => {
      const map: Record<string, CollegeEvent> = {};
      list.forEach((e) => {
        map[e.eventId] = e;
      });
      setEventsMap(map);
    });

    return () => {
      unsubRegs();
      unsubEvents();
    };
  }, [user, showToast]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const docId = cancelTarget.docId || `${cancelTarget.eventId}__${cancelTarget.studentUid}`;
    setCancelling(true);
    try {
      await cancelStudentRegistration(docId, cancelTarget.eventId);
      showToast('Registration cancelled and seat released.', 'success');
      setCancelTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel registration.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (fullName.trim().length < 2 || studentId.trim().length < 2) {
      showToast('Full name and Student ID are required.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateStudentProfile(user.uid, { fullName, studentId, department, year });
      await refreshProfile();
      setEditingProfile(false);
      showToast('Student profile updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Student Profile Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B132B] text-white shrink-0">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                My Registrations
              </h1>
              <p className="text-sm text-slate-600">
                {profile?.fullName || user?.displayName} ·{' '}
                <span className="font-mono">{profile?.studentId || 'ID Pending'}</span> ·{' '}
                {profile?.department || 'Department'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditingProfile((v) => !v)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              {editingProfile ? 'Close Profile Editor' : 'Edit Profile'}
            </button>
            <Link
              to="/events"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              Browse Events
            </Link>
          </div>
        </div>

        {editingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student ID</label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Year</label>
              <div className="flex gap-2">
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {STUDY_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0B132B] hover:bg-blue-700 rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Registrations List */}
      {loading ? (
        <LoadingSpinner label="Loading your event registrations..." />
      ) : registrations.length === 0 ? (
        <EmptyState
          title="No event registrations yet"
          description="You have not registered for any college events yet. Explore upcoming events and reserve your spot."
          actionLabel="Explore Events"
          actionTo="/events"
          icon={<Ticket className="h-6 w-6" />}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {registrations.map((reg) => {
            const ev = eventsMap[reg.eventId];
            const canCancel =
              reg.status === 'confirmed' && (!ev || ev.status === 'published');

            const statusBadgeClass =
              reg.status === 'confirmed'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : reg.status === 'attended'
                ? 'bg-blue-50 text-blue-800 border-blue-200'
                : 'bg-slate-100 text-slate-600 border-slate-200';

            return (
              <div
                key={reg.docId || reg.registrationId}
                className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs font-semibold text-blue-700">
                        {reg.registrationId}
                      </p>
                      <Link
                        to={`/events/${reg.eventId}`}
                        className="mt-1 block font-display text-lg font-bold text-slate-900 hover:text-blue-700"
                      >
                        {reg.eventTitle}
                      </Link>
                    </div>
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md border capitalize shrink-0 ${statusBadgeClass}`}
                    >
                      {reg.status}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                      <span className="tabular-nums">
                        Event Date: {ev ? formatEventDate(ev.eventDate) : 'See event details'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                      <span>Venue: {ev ? ev.venue : 'Campus Venue'}</span>
                    </div>
                    <p className="text-xs text-slate-500 tabular-nums pt-1">
                      Registered on {formatFirestoreTimestamp(reg.registrationDate)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <Link
                    to={`/events/${reg.eventId}`}
                    className="text-sm font-semibold text-blue-700 hover:text-blue-800"
                  >
                    View Event Details
                  </Link>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(reg)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                    >
                      Cancel Registration
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmationModal
        open={Boolean(cancelTarget)}
        title="Cancel Event Registration"
        message={
          cancelTarget
            ? `Are you sure you want to cancel your registration (${cancelTarget.registrationId}) for "${cancelTarget.eventTitle}"? Your seat will be released immediately.`
            : ''
        }
        confirmLabel="Yes, Cancel Registration"
        destructive
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => !cancelling && setCancelTarget(null)}
      />
    </div>
  );
}
