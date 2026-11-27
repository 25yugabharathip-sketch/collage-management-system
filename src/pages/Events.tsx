import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { subscribePublicEvents } from '../services/eventService';
import { subscribeMyRegistrations } from '../services/registrationService';
import { EVENT_CATEGORIES, type CollegeEvent } from '../types/Event';
import type { EventRegistration } from '../types/Registration';
import EventCard from '../components/EventCard';
import { EventGridSkeleton } from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

type TimelineFilter = 'all' | 'upcoming' | 'completed';

export default function Events() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || 'All';
  const [events, setEvents] = useState<CollegeEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedDate, setSelectedDate] = useState('');
  const [timeline, setTimeline] = useState<TimelineFilter>('all');
  const [myRegIds, setMyRegIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat) setSelectedCategory(paramCat);
  }, [searchParams]);

  useEffect(() => {
    const unsub = subscribePublicEvents(
      (list) => {
        setEvents(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) {
      setMyRegIds(new Set());
      return;
    }
    const unsub = subscribeMyRegistrations(user.uid, (regs: EventRegistration[]) => {
      setMyRegIds(new Set(regs.filter((r) => r.status !== 'cancelled').map((r) => r.eventId)));
    });
    return () => unsub();
  }, [user]);

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    if (cat === 'All') {
      searchParams.delete('category');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category: cat }, { replace: true });
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedDate('');
    setTimeline('all');
    handleCategoryChange('All');
  };

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (timeline === 'upcoming' && ev.status !== 'published') return false;
      if (timeline === 'completed' && ev.status !== 'completed') return false;
      if (selectedCategory !== 'All' && ev.category !== selectedCategory) return false;
      if (selectedDate && ev.eventDate !== selectedDate) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const matches =
          ev.title.toLowerCase().includes(q) ||
          ev.venue.toLowerCase().includes(q) ||
          ev.organizer.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [events, timeline, selectedCategory, selectedDate, searchTerm]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
            Campus Events Directory
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Search upcoming and completed college events, filter by category or date, and reserve
            your seat.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'All Events' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'completed', label: 'Completed' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTimeline(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                timeline === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-7 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search events by title, venue, or organizer..."
              aria-label="Search events"
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Filter by event date"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={resetFilters}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Interactive Category Segmented Filter Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCategoryChange('All')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#0B132B] text-white border-[#0B132B]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            All Categories
          </button>
          {EVENT_CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => handleCategoryChange(cat.value)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === cat.value
                  ? 'bg-[#0B132B] text-white border-[#0B132B]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="mt-8">
        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
            Unable to load events: {error}
          </div>
        ) : loading ? (
          <EventGridSkeleton />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title="No matching events found"
            description="Try clearing your search keywords, date filter, or switching to All Categories."
            actionLabel="Clear Filters"
            onAction={resetFilters}
          />
        ) : (
          <>
            <p className="mb-4 text-xs font-medium text-slate-500 tabular-nums">
              Showing {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => (
                <EventCard
                  key={event.eventId}
                  event={event}
                  isRegistered={myRegIds.has(event.eventId)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
