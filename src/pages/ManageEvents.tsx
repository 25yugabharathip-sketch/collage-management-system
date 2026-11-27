import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Database, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import {
  deleteEventRecord,
  seedSampleEvents,
  subscribeAllEventsAdmin,
  updateEventStatus,
} from '../services/eventService';
import type { CollegeEvent, EventStatus } from '../types/Event';
import { formatEventDate } from '../utils/dateUtils';
import AdminShell from '../components/AdminShell';
import ConfirmationModal from '../components/ConfirmationModal';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ManageEvents() {
  const { showToast } = useToast();

  const [events, setEvents] = useState<CollegeEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EventStatus>('all');
  const [deleteTarget, setDeleteTarget] = useState<CollegeEvent | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const unsub = subscribeAllEventsAdmin(
      (list) => {
        setEvents(list);
        setLoading(false);
      },
      (err) => {
        showToast(err.message, 'error');
        setLoading(false);
      }
    );
    return () => unsub();
  }, [showToast]);

  const filtered = useMemo(() => {
    return events.filter((ev) => {
      if (statusFilter !== 'all' && ev.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          ev.title.toLowerCase().includes(q) ||
          ev.venue.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [events, statusFilter, search]);

  const handleStatusChange = async (ev: CollegeEvent, nextStatus: EventStatus) => {
    try {
      await updateEventStatus(ev.eventId, nextStatus);
      showToast(`"${ev.title}" marked as ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update event status.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEventRecord(deleteTarget.eventId);
      showToast(`Deleted "${deleteTarget.title}".`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete event.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await seedSampleEvents();
      showToast(`Seeded ${res.created} sample events (${res.skipped} skipped).`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to seed events.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <AdminShell
      title="Manage Events"
      breadcrumb="Manage Events"
      actions={
        <>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Database className="h-4 w-4 text-violet-600" />
            <span>{seeding ? 'Seeding...' : 'Seed Sample Events'}</span>
          </button>
          <Link
            to="/admin/events/new"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Event</span>
          </Link>
        </>
      }
    >
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events by title, category, or venue..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(['all', 'published', 'draft', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading college events..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No events match your view"
          description="Create a new college event or seed the 5 sample events to populate the catalog."
          actionLabel="Create Event"
          actionTo="/admin/events/new"
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Event Title</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Date &amp; Venue</th>
                  <th className="px-4 py-3.5 text-right">Capacity</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((ev) => (
                  <tr key={ev.eventId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{ev.title}</p>
                      <p className="text-xs text-slate-500">
                        {ev.isSample ? 'Sample Seed · ' : ''}
                        {ev.organizer}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{ev.category}</td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-900 tabular-nums">{formatEventDate(ev.eventDate)}</p>
                      <p className="text-xs text-slate-500">{ev.venue}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-800 tabular-nums">
                      {ev.registeredCount} / {ev.maxParticipants}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={ev.status}
                        onChange={(e) => handleStatusChange(ev, e.target.value as EventStatus)}
                        aria-label={`Change status for ${ev.title}`}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 capitalize focus:border-blue-600 focus:outline-none"
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft (Unpublished)</option>
                        <option value="completed">Completed</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/admin/events/${ev.eventId}/edit`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ev)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmationModal
        open={Boolean(deleteTarget)}
        title="Delete Event"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.title}"? Existing registration records will remain in history, but the event page will no longer be accessible.`
            : ''
        }
        confirmLabel="Delete Event"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </AdminShell>
  );
}
