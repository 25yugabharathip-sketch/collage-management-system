import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, ArrowRight, ImageOff } from 'lucide-react';
import type { CollegeEvent } from '../types/Event';
import { formatEventDate, formatTime12h, isDeadlinePassed } from '../utils/dateUtils';

interface EventCardProps {
  event: CollegeEvent;
  isRegistered?: boolean;
}

export default function EventCard({ event, isRegistered = false }: EventCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const availableSeats = Math.max(0, event.maxParticipants - event.registeredCount);
  const deadlineClosed = isDeadlinePassed(event.registrationDeadline);
  const isCompleted = event.status === 'completed';

  let availabilityLabel = `${availableSeats} seats left`;
  let availabilityTone = 'text-emerald-700';
  if (isCompleted) {
    availabilityLabel = 'Completed';
    availabilityTone = 'text-slate-500';
  } else if (deadlineClosed) {
    availabilityLabel = 'Deadline closed';
    availabilityTone = 'text-amber-700';
  } else if (availableSeats === 0) {
    availabilityLabel = 'Seats full';
    availabilityTone = 'text-rose-700';
  }

  return (
    <article className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md">
      <Link to={`/events/${event.eventId}`} className="relative aspect-[4/3] bg-slate-100 overflow-hidden block">
        {!imgFailed && event.imageUrl ? (
          <img
            src={event.imageUrl}
            alt={event.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B132B] via-[#1E293B] to-[#312E81] px-4 text-center text-white">
            <ImageOff className="h-7 w-7 text-blue-300 mb-2" />
            <span className="font-display text-sm font-semibold line-clamp-2">{event.title}</span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/60 to-transparent pointer-events-none" />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {/* Zero-pill unboxed metadata with typographic separators */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
          <span className="text-blue-700 font-semibold">{event.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatEventDate(event.eventDate)}</span>
          <span aria-hidden="true">·</span>
          <span className={`tabular-nums font-semibold ${availabilityTone}`}>
            {isRegistered ? 'Registered' : availabilityLabel}
          </span>
        </div>

        <Link to={`/events/${event.eventId}`} className="mt-2 block">
          <h3 className="font-display text-lg font-bold text-slate-900 leading-snug group-hover:text-blue-700 transition-colors line-clamp-2">
            {event.title}
          </h3>
        </Link>

        <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
          {event.description}
        </p>

        <div className="mt-4 pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="tabular-nums">
              {formatTime12h(event.startTime)} – {formatTime12h(event.endTime)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="tabular-nums">
              {event.registeredCount} / {event.maxParticipants} registered
            </span>
          </div>
        </div>

        <div className="mt-5 pt-1">
          <Link
            to={`/events/${event.eventId}`}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              isRegistered
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                : isCompleted || deadlineClosed || availableSeats === 0
                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                : 'bg-[#0B132B] text-white hover:bg-blue-700'
            }`}
          >
            <span>
              {isRegistered
                ? 'View Registration Pass'
                : isCompleted || deadlineClosed || availableSeats === 0
                ? 'View Event Details'
                : 'Register Now'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
