import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { subscribePublicEvents } from '../services/eventService';
import { subscribeMyRegistrations } from '../services/registrationService';
import { EVENT_CATEGORIES, type CollegeEvent } from '../types/Event';
import type { EventRegistration } from '../types/Registration';
import EventCard from '../components/EventCard';
import { EventGridSkeleton } from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function Home() {
  const { user, isAdmin } = useAuth();
  const [events, setEvents] = useState<CollegeEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [myRegIds, setMyRegIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const unsub = subscribePublicEvents(
      (list) => {
        setEvents(list);
        setLoadingEvents(false);
      },
      () => {
        setLoadingEvents(false);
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
      const active = new Set(
        regs.filter((r) => r.status !== 'cancelled').map((r) => r.eventId)
      );
      setMyRegIds(active);
    });
    return () => unsub();
  }, [user]);

  const upcomingEvents = events.filter((e) => e.status === 'published').slice(0, 6);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-[#0B132B] text-white border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-blue-400 tracking-wide">
                Discover. Register. Participate.
              </p>
              <h1 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12] text-balance">
                College Event Management System
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Explore technical workshops, national hackathons, cultural festivals, seminars, and
                inter-department sports meets across campus. Register in seconds and manage your
                official event passes online.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/events"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 rounded-lg transition-all whitespace-nowrap"
                >
                  <span>Explore Events</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={user ? '/my-registrations' : '/register'}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-100 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>{user ? 'My Registrations' : 'Student Registration'}</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-900">
                <img
                  src="/src/assets/images/hero_campus_auditorium_1795785933614.jpg"
                  alt="University innovation auditorium and campus plaza at twilight"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Event Categories Section */}
      <section className="bg-white border-b border-slate-200 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                Event Categories
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Browse campus activities organized by academic and extracurricular tracks.
              </p>
            </div>
            <Link
              to="/events"
              className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>View all events</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {EVENT_CATEGORIES.map((cat) => (
              <Link
                key={cat.value}
                to={`/events?category=${encodeURIComponent(cat.value)}`}
                className="group rounded-xl border border-slate-200 bg-slate-50/70 p-5 hover:bg-white hover:border-blue-300 hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                    {cat.label}
                  </h3>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 transition-transform group-hover:translate-x-0.5" />
                </div>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{cat.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Upcoming Events */}
      <section className="py-16 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                Upcoming Campus Events
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Live published events with real-time seat availability.
              </p>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Browse Full Schedule</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingEvents ? (
            <EventGridSkeleton />
          ) : upcomingEvents.length === 0 ? (
            <EmptyState
              title="No published events yet"
              description="Campus administrators can sign in to create events or load the five sample college events from the Admin Dashboard."
              actionLabel={isAdmin ? 'Open Admin Dashboard' : 'Admin Portal Login'}
              actionTo={isAdmin ? '/admin' : '/admin/login'}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingEvents.map((event) => (
                <EventCard
                  key={event.eventId}
                  event={event}
                  isRegistered={myRegIds.has(event.eventId)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Student & Admin Portal Split */}
      <section className="bg-white border-t border-slate-200 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                <CalendarCheck2 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
                Student Event Portal
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Create your student profile once, auto-fill event registration forms, receive a
                unique registration ID, and track or cancel upcoming passes anytime.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to={user ? '/my-registrations' : '/register'}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#0B132B] hover:bg-blue-700 rounded-lg transition-colors"
                >
                  {user ? 'Go to My Registrations' : 'Register as Student'}
                </Link>
                {!user && (
                  <Link
                    to="/login"
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Student Login
                  </Link>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-[#0B132B] text-white p-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/30 text-violet-300">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-white">
                Administrator Dashboard
              </h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Publish and edit college events, control participant limits and registration
                deadlines, verify attendance, and export participant rosters to CSV.
              </p>
              <div className="mt-6">
                <Link
                  to={isAdmin ? '/admin' : '/admin/login'}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 rounded-lg transition-all"
                >
                  <span>{isAdmin ? 'Open Admin Console' : 'Administrator Login'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
