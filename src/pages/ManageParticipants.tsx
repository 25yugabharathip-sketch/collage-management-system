import { useEffect, useMemo, useState } from 'react';
import { Download, Eye, Search, X } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { subscribeAllEventsAdmin } from '../services/eventService';
import {
  adminUpdateRegistrationStatus,
  exportParticipantsCsvFromServer,
  subscribeAllRegistrationsAdmin,
} from '../services/registrationService';
import type { CollegeEvent } from '../types/Event';
import type { EventRegistration, RegistrationStatus } from '../types/Registration';
import { DEPARTMENTS } from '../types/Student';
import { formatFirestoreTimestamp } from '../utils/dateUtils';
import AdminShell from '../components/AdminShell';
import ConfirmationModal from '../components/ConfirmationModal';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ManageParticipants() {
  const { showToast } = useToast();

  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [events, setEvents] = useState<CollegeEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  const [selectedParticipant, setSelectedParticipant] = useState<EventRegistration | null>(null);
  const [cancelTarget, setCancelTarget] = useState<EventRegistration | null>(null);
  const [processing, setProcessing] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const unsubRegs = subscribeAllRegistrationsAdmin(
      (list) => {
        setRegistrations(list);
        setLoading(false);
      },
      (err) => {
        showToast(err.message, 'error');
        setLoading(false);
      }
    );

    const unsubEvents = subscribeAllEventsAdmin((list) => {
      setEvents(list);
    });

    return () => {
      unsubRegs();
      unsubEvents();
    };
  }, [showToast]);

  const filtered = useMemo(() => {
    return registrations.filter((r) => {
      if (eventFilter !== 'all' && r.eventId !== eventFilter) return false;
      if (departmentFilter !== 'all' && r.department !== departmentFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          r.studentName.toLowerCase().includes(q) ||
          r.studentId.toLowerCase().includes(q) ||
          r.registrationId.toLowerCase().includes(q) ||
          r.studentEmail.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [registrations, eventFilter, departmentFilter, search]);

  const handleStatusChange = async (reg: EventRegistration, nextStatus: RegistrationStatus) => {
    if (nextStatus === 'cancelled') {
      setCancelTarget(reg);
      return;
    }
    try {
      await adminUpdateRegistrationStatus(reg, nextStatus);
      showToast(`Updated ${reg.studentName}'s status to ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update status.', 'error');
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setProcessing(true);
    try {
      await adminUpdateRegistrationStatus(cancelTarget, 'cancelled');
      showToast(`Cancelled registration ${cancelTarget.registrationId}.`, 'success');
      setCancelTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel registration.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await exportParticipantsCsvFromServer(eventFilter, departmentFilter);
      showToast('Participant roster exported as CSV.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'CSV export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <AdminShell
      title="Manage Participants"
      breadcrumb="Participants"
      actions={
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={exporting || filtered.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0B132B] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          <Download className="h-4 w-4" />
          <span>{exporting ? 'Exporting CSV...' : 'Export CSV'}</span>
        </button>
      }
    >
      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, student ID, or reg ID..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="md:col-span-4">
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            aria-label="Filter by event"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Events</option>
            {events.map((ev) => (
              <option key={ev.eventId} value={ev.eventId}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label="Filter by department"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading participant records..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No participant registrations found"
          description="Student registrations will appear here as students sign up for published events."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 tabular-nums">
            Showing {filtered.length} participant {filtered.length === 1 ? 'record' : 'records'}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Registration ID</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Department &amp; Year</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((reg) => (
                  <tr key={reg.docId || reg.registrationId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                      {reg.registrationId}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{reg.studentName}</p>
                      <p className="text-xs font-mono text-slate-500">{reg.studentId}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800">{reg.department}</p>
                      <p className="text-xs text-slate-500">{reg.year}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{reg.eventTitle}</td>
                    <td className="px-4 py-3">
                      <select
                        value={reg.status}
                        onChange={(e) =>
                          handleStatusChange(reg, e.target.value as RegistrationStatus)
                        }
                        aria-label={`Registration status for ${reg.studentName}`}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 capitalize focus:border-blue-600 focus:outline-none"
                      >
                        <option value="confirmed">Confirmed</option>
                        <option value="attended">Attended</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedParticipant(reg)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Details</span>
                        </button>
                        {reg.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(reg)}
                            className="px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Participant Details Modal */}
      {selectedParticipant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="font-mono text-xs font-semibold text-blue-700">
                  {selectedParticipant.registrationId}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Participant Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                aria-label="Close participant details"
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Student Name</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {selectedParticipant.studentName}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Student ID</dt>
                <dd className="font-mono text-slate-900">{selectedParticipant.studentId}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">College Email</dt>
                <dd className="text-slate-900 text-right break-all">
                  {selectedParticipant.studentEmail}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Phone</dt>
                <dd className="font-mono text-slate-900">{selectedParticipant.phone}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Department</dt>
                <dd className="text-slate-900 text-right">{selectedParticipant.department}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Year</dt>
                <dd className="text-slate-900">{selectedParticipant.year}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Event</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {selectedParticipant.eventTitle}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Registered On</dt>
                <dd className="text-slate-900 tabular-nums">
                  {formatFirestoreTimestamp(selectedParticipant.registrationDate)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Status</dt>
                <dd className="font-semibold capitalize text-slate-900">
                  {selectedParticipant.status}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0B132B] hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        open={Boolean(cancelTarget)}
        title="Cancel Participant Registration"
        message={
          cancelTarget
            ? `Cancel registration ${cancelTarget.registrationId} for ${cancelTarget.studentName} (${cancelTarget.eventTitle})? This will release one seat back to the event.`
            : ''
        }
        confirmLabel="Cancel Registration"
        destructive
        loading={processing}
        onConfirm={handleConfirmCancel}
        onCancel={() => !processing && setCancelTarget(null)}
      />
    </AdminShell>
  );
}
