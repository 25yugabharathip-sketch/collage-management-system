import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Database, Plus, Users } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { listAllUsersAdmin } from '../services/authService';
import { seedSampleEvents, subscribeAllEventsAdmin } from '../services/eventService';
import { subscribeAllRegistrationsAdmin } from '../services/registrationService';
import type { CollegeEvent } from '../types/Event';
import type { EventRegistration } from '../types/Registration';
import type { StudentProfile } from '../types/Student';
import { formatEventDate } from '../utils/dateUtils';
import AdminShell from '../components/AdminShell';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AdminDashboard() {
  const { showToast } = useToast();

  const [events, setEvents] = useState<CollegeEvent[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [users, setUsers] = useState<StudentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    let loadedCount = 0;
    const checkDone = () => {
      loadedCount += 1;
      if (loadedCount >= 2) setLoading(false);
    };

    const unsubEvents = subscribeAllEventsAdmin(
      (list) => {
        setEvents(list);
        checkDone();
      },
      (err) => {
        showToast(err.message, 'error');
        checkDone();
      }
    );

    const unsubRegs = subscribeAllRegistrationsAdmin(
      (list) => {
        setRegistrations(list);
        checkDone();
      },
      (err) => {
        showToast(err.message, 'error');
        checkDone();
      }
    );

    listAllUsersAdmin()
      .then((u) => setUsers(u))
      .catch(() => {
        // Users count falls back gracefully if needed
      });

    return () => {
      unsubEvents();
      unsubRegs();
    };
  }, [showToast]);

  const handleSeedSampleEvents = async () => {
    setSeeding(true);
    try {
      const res = await seedSampleEvents();
      if (res.created > 0) {
        showToast(
          `Seeded ${res.created} sample college events (${res.skipped} already existed).`,
          'success'
        );
      } else {
        showToast('All 5 sample events are already present in Firestore.', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to seed sample events.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const totalEvents = events.length;
  const upcomingEvents = events.filter((e) => e.status === 'published').length;
  const completedEvents = events.filter((e) => e.status === 'completed').length;
  const activeRegistrations = registrations.filter((r) => r.status !== 'cancelled').length;
  const totalStudents = users.filter((u) => u.role === 'student').length;

  const stats = [
    { label: 'Total Events', value: totalEvents },
    { label: 'Upcoming Events', value: upcomingEvents },
    { label: 'Registered Participants', value: activeRegistrations },
    { label: 'Total Students', value: totalStudents },
    { label: 'Completed Events', value: completedEvents },
  ];

  return (
    <AdminShell
      title="Dashboard Overview"
      breadcrumb="Overview"
      actions={
        <>
          <button
            type="button"
            onClick={handleSeedSampleEvents}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Database className="h-4 w-4 text-violet-600" />
            <span>{seeding ? 'Seeding...' : 'Seed 5 Sample Events'}</span>
          </button>
          <Link
            to="/admin/events/new"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Create Event</span>
          </Link>
        </>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading live dashboard metrics..." />
      ) : (
        <div className="space-y-8">
          {/* KPI Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Sample Data Notice */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              Need starter college events for demonstration? Use{' '}
              <span className="font-semibold text-slate-900">Seed 5 Sample Events</span> above to
              populate sample Technical, Cultural, Sports, and Seminar events (editable anytime).
              Participant registrations always come strictly from real student accounts.
            </p>
            <Link
              to="/admin/participants"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              <Users className="h-4 w-4" />
              <span>View Participants</span>
            </Link>
          </div>

          {/* Events Summary Table */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">Recent Events</h2>
              <Link
                to="/admin/events"
                className="text-xs font-semibold text-blue-700 hover:text-blue-800"
              >
                Manage All Events
              </Link>
            </div>
            {events.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No events created yet. Click &ldquo;Seed 5 Sample Events&rdquo; or &ldquo;Create
                Event&rdquo; to begin.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3">Event</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Seats Filled</th>
                      <th className="px-6 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {events.slice(0, 6).map((ev) => (
                      <tr key={ev.eventId} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3 font-medium text-slate-900">
                          <Link
                            to={`/admin/events/${ev.eventId}/edit`}
                            className="hover:text-blue-700"
                          >
                            {ev.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{ev.category}</td>
                        <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                          {formatEventDate(ev.eventDate)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                          {ev.registeredCount} / {ev.maxParticipants}
                        </td>
                        <td className="px-6 py-3 text-right capitalize font-medium text-slate-700">
                          {ev.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Registrations Table */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                Latest Student Registrations
              </h2>
              <Link
                to="/admin/participants"
                className="text-xs font-semibold text-blue-700 hover:text-blue-800"
              >
                Open Roster
              </Link>
            </div>
            {registrations.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No student registrations recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3">Reg ID</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Student ID</th>
                      <th className="px-4 py-3">Event</th>
                      <th className="px-6 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {registrations.slice(0, 6).map((reg) => (
                      <tr key={reg.docId || reg.registrationId} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3 font-mono text-xs font-semibold text-blue-700">
                          {reg.registrationId}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">{reg.studentName}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          {reg.studentId}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{reg.eventTitle}</td>
                        <td className="px-6 py-3 text-right capitalize font-medium text-slate-700">
                          {reg.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
