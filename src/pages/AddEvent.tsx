import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { createEventRecord, EVENT_IMAGE_PRESETS } from '../services/eventService';
import {
  EVENT_CATEGORIES,
  type EventCategory,
  type EventFormInput,
  type EventStatus,
} from '../types/Event';
import { validateEventInput } from '../utils/validation';
import AdminShell from '../components/AdminShell';

export default function AddEvent() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('Technical');
  const [imageUrl, setImageUrl] = useState<string>(EVENT_IMAGE_PRESETS[0].url);
  const [eventDate, setEventDate] = useState('2026-12-22');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('16:00');
  const [venue, setVenue] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('2026-12-20T18:00');
  const [maxParticipants, setMaxParticipants] = useState('100');
  const [status, setStatus] = useState<EventStatus>('published');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});

    const payload: EventFormInput = {
      title,
      description,
      category,
      imageUrl,
      eventDate,
      startTime,
      endTime,
      venue,
      organizer,
      registrationDeadline,
      maxParticipants: Number(maxParticipants),
      status,
      isSample: false,
    };

    const validationErrors = validateEventInput(payload);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      showToast('Please fix the highlighted event form fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await createEventRecord(payload);
      showToast('College event created successfully!', 'success');
      navigate('/admin/events');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create event.';
      setErrors({ form: msg });
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell
      title="Create New Event"
      breadcrumb="Create Event"
      actions={
        <Link
          to="/admin/events"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Events</span>
        </Link>
      }
    >
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
        noValidate
      >
        {errors.form && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {errors.form}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label htmlFor="ev-title" className="block text-xs font-semibold text-slate-700 mb-1">
              Event Title
            </label>
            <input
              id="ev-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cloud Native Architecture Bootcamp"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              required
            />
            {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="ev-category" className="block text-xs font-semibold text-slate-700 mb-1">
              Category
            </label>
            <select
              id="ev-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            {errors.category && <p className="mt-1 text-xs text-rose-600">{errors.category}</p>}
          </div>

          <div>
            <label htmlFor="ev-status" className="block text-xs font-semibold text-slate-700 mb-1">
              Publish Status
            </label>
            <select
              id="ev-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as EventStatus)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="published">Published (Visible to Students)</option>
              <option value="draft">Draft (Hidden from Public)</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div>
            <label htmlFor="ev-venue" className="block text-xs font-semibold text-slate-700 mb-1">
              Venue
            </label>
            <input
              id="ev-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Computer Science Seminar Hall"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              required
            />
            {errors.venue && <p className="mt-1 text-xs text-rose-600">{errors.venue}</p>}
          </div>

          <div>
            <label htmlFor="ev-organizer" className="block text-xs font-semibold text-slate-700 mb-1">
              Organizer
            </label>
            <input
              id="ev-organizer"
              type="text"
              value={organizer}
              onChange={(e) => setOrganizer(e.target.value)}
              placeholder="e.g. Department of Computer Science"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              required
            />
            {errors.organizer && <p className="mt-1 text-xs text-rose-600">{errors.organizer}</p>}
          </div>

          <div>
            <label htmlFor="ev-date" className="block text-xs font-semibold text-slate-700 mb-1">
              Event Date
            </label>
            <input
              id="ev-date"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              required
            />
            {errors.eventDate && <p className="mt-1 text-xs text-rose-600">{errors.eventDate}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ev-start" className="block text-xs font-semibold text-slate-700 mb-1">
                Start Time
              </label>
              <input
                id="ev-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                required
              />
              {errors.startTime && <p className="mt-1 text-xs text-rose-600">{errors.startTime}</p>}
            </div>
            <div>
              <label htmlFor="ev-end" className="block text-xs font-semibold text-slate-700 mb-1">
                End Time
              </label>
              <input
                id="ev-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                required
              />
              {errors.endTime && <p className="mt-1 text-xs text-rose-600">{errors.endTime}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="ev-deadline" className="block text-xs font-semibold text-slate-700 mb-1">
              Registration Deadline
            </label>
            <input
              id="ev-deadline"
              type="datetime-local"
              value={registrationDeadline}
              onChange={(e) => setRegistrationDeadline(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              required
            />
            {errors.registrationDeadline && (
              <p className="mt-1 text-xs text-rose-600">{errors.registrationDeadline}</p>
            )}
          </div>

          <div>
            <label htmlFor="ev-max" className="block text-xs font-semibold text-slate-700 mb-1">
              Maximum Participants
            </label>
            <input
              id="ev-max"
              type="number"
              min={1}
              max={50000}
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-blue-600 focus:outline-none"
              required
            />
            {errors.maxParticipants && (
              <p className="mt-1 text-xs text-rose-600">{errors.maxParticipants}</p>
            )}
          </div>

          <div className="md:col-span-2 space-y-3">
            <label htmlFor="ev-image" className="block text-xs font-semibold text-slate-700">
              Event Banner Image (Select Campus Asset or Enter URL)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {EVENT_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`rounded-lg overflow-hidden border text-left transition-all cursor-pointer ${
                    imageUrl === preset.url
                      ? 'border-blue-600 ring-2 ring-blue-600/30'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <p className="px-2 py-1 text-[11px] font-medium text-slate-700 truncate">
                    {preset.label}
                  </p>
                </button>
              ))}
            </div>
            <input
              id="ev-image"
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="/src/assets/images/... or https://..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              required
            />
            {errors.imageUrl && <p className="mt-1 text-xs text-rose-600">{errors.imageUrl}</p>}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="ev-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Event Description
            </label>
            <textarea
              id="ev-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide agenda, eligibility, rules, and speaker or prize details..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              required
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description}</p>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
          <Link
            to="/admin/events"
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{submitting ? 'Creating Event...' : 'Create Event'}</span>
          </button>
        </div>
      </form>
    </AdminShell>
  );
}
