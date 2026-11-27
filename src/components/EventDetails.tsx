import { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Building2,
  Hourglass,
  ImageOff,
} from 'lucide-react';
import type { CollegeEvent } from '../types/Event';
import {
  formatDeadline,
  formatEventDate,
  formatTime12h,
  isDeadlinePassed,
} from '../utils/dateUtils';

export default function EventDetails({ event }: { event: CollegeEvent }) {
  const [imgFailed, setImgFailed] = useState(false);

  const availableSeats = Math.max(0, event.maxParticipants - event.registeredCount);
  const deadlinePassed = isDeadlinePassed(event.registrationDeadline);
  const isCompleted = event.status === 'completed';
  const isDraft = event.status === 'draft';

  let statusText = 'Open for Registration';
  let statusColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';

  if (isDraft) {
    statusText = 'Draft (Unpublished)';
    statusColor = 'text-slate-700 bg-slate-100 border-slate-200';
  } else if (isCompleted) {
    statusText = 'Completed Event';
    statusColor = 'text-slate-700 bg-slate-100 border-slate-200';
  } else if (deadlinePassed) {
    statusText = 'Registration Deadline Passed';
    statusColor = 'text-amber-800 bg-amber-50 border-amber-200';
  } else if (availableSeats === 0) {
    statusText = 'Capacity Reached (Full)';
    statusColor = 'text-rose-800 bg-rose-50 border-rose-200';
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
          {!imgFailed && event.imageUrl ? (
            <img
              src={event.imageUrl}
              alt={event.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B132B] via-[#1E293B] to-[#4C1D95] text-white px-6 text-center">
              <ImageOff className="h-8 w-8 text-blue-300 mb-2" />
              <span className="font-display text-lg font-semibold">{event.title}</span>
            </div>
          )}
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="text-blue-700 font-semibold">{event.category}</span>
              <span aria-hidden="true">·</span>
              <span>Organized by {event.organizer}</span>
              {event.isSample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-violet-700 font-medium">Sample Seed Event</span>
                </>
              )}
            </div>

            <span
              className={`inline-flex items-center px-3 py-1 text-xs font-semibold rounded-md border ${statusColor}`}
            >
              {statusText}
            </span>
          </div>

          <h1 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            {event.title}
          </h1>

          <p className="mt-4 text-base text-slate-700 leading-relaxed whitespace-pre-line">
            {event.description}
          </p>

          <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-6 border-t border-slate-100">
            <div className="flex items-start gap-3">
              <Calendar className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Event Date</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatEventDate(event.eventDate)}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Schedule</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatTime12h(event.startTime)} – {formatTime12h(event.endTime)}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Venue</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">{event.venue}</dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Building2 className="h-5 w-5 text-violet-600 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Organizer</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">{event.organizer}</dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Hourglass className="h-5 w-5 text-violet-600 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Registration Deadline</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatDeadline(event.registrationDeadline)}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="h-5 w-5 text-violet-600 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Seats Availability</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                  {availableSeats} available · {event.maxParticipants} max
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
