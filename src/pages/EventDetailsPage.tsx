import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getEventById, subscribePublicEvents } from '../services/eventService';
import { subscribeMyRegistrations } from '../services/registrationService';
import type { CollegeEvent } from '../types/Event';
import type { EventRegistration } from '../types/Registration';
import EventDetails from '../components/EventDetails';
import RegistrationForm from '../components/RegistrationForm';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { user } = useAuth();

  const [event, setEvent] = useState<CollegeEvent | null>(null);
  const [allEvents, setAllEvents] = useState<CollegeEvent[]>([]);
  const [myRegs, setMyRegs] = useState<EventRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    getEventById(eventId)
      .then((data) => {
        setEvent(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load event details.');
        setLoading(false);
      });
  }, [eventId]);

  // Keep live seat count updated via public subscription
  useEffect(() => {
    const unsub = subscribePublicEvents((list) => {
      setAllEvents(list.filter((e) => e.status === 'published'));
      if (eventId) {
        const live = list.find((e) => e.eventId === eventId);
        if (live) setEvent(live);
      }
    });
    return () => unsub();
  }, [eventId]);

  useEffect(() => {
    if (!user) {
      setMyRegs([]);
      return;
    }
    const unsub = subscribeMyRegistrations(user.uid, (regs) => {
      setMyRegs(regs);
    });
    return () => unsub();
  }, [user]);

  if (loading) {
    return <LoadingSpinner fullPage label="Loading event details..." />;
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Event not found"
          description={
            error ||
            'The requested event may have been unpublished or removed by an administrator.'
          }
          actionLabel="Back to Events"
          actionTo="/events"
        />
      </div>
    );
  }

  const existingRegistration =
    myRegs.find((r) => r.eventId === event.eventId && r.status !== 'cancelled') || null;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-6">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Events</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <EventDetails event={event} />
        </div>
        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <RegistrationForm
            event={event}
            allEvents={allEvents}
            existingRegistration={existingRegistration}
          />
        </div>
      </div>
    </div>
  );
}
