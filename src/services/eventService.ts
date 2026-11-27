import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { CollegeEvent, EventFormInput, EventStatus } from '../types/Event';
import { slugifyEventId, validateEventInput } from '../utils/validation';

export const EVENT_IMAGE_PRESETS = [
  {
    label: 'AI & Machine Learning Hall',
    url: '/src/assets/images/event_ai_workshop_1795785934368.jpg',
  },
  {
    label: 'College Innovation Lab (Hackathon)',
    url: '/src/assets/images/event_hackathon_1795785935489.jpg',
  },
  {
    label: 'Grand College Auditorium (Cultural)',
    url: '/src/assets/images/event_cultural_fest_1795785935619.jpg',
  },
  {
    label: 'College Sports Ground (Athletics)',
    url: '/src/assets/images/event_sports_meet_1795785935686.jpg',
  },
  {
    label: 'Main Conference Hall (Seminar)',
    url: '/src/assets/images/event_cyber_seminar_1795785936309.jpg',
  },
  {
    label: 'Campus Atrium Overview',
    url: '/src/assets/images/hero_campus_auditorium_1795785933614.jpg',
  },
] as const;

export const SAMPLE_EVENTS_SEED: Array<EventFormInput & { eventId: string }> = [
  {
    eventId: 'sample_ai_ml_workshop',
    title: 'AI & Machine Learning Workshop',
    description:
      'A hands-on technical workshop covering neural network architectures, model evaluation, and applied machine learning workflows with Python. Participants will build and test predictive models guided by faculty and industry mentors.',
    category: 'Technical',
    imageUrl: '/src/assets/images/event_ai_workshop_1795785934368.jpg',
    eventDate: '2026-12-12',
    startTime: '09:30',
    endTime: '16:00',
    venue: 'Computer Science Seminar Hall',
    organizer: 'Department of Computer Science & AI Club',
    registrationDeadline: '2026-12-10T18:00',
    maxParticipants: 120,
    status: 'published',
    isSample: true,
  },
  {
    eventId: 'sample_national_hackathon',
    title: 'National Level Hackathon',
    description:
      'A 24-hour collegiate product engineering marathon bringing together student developers, designers, and problem solvers to prototype real-world civic, campus, and sustainability software systems.',
    category: 'Technical',
    imageUrl: '/src/assets/images/event_hackathon_1795785935489.jpg',
    eventDate: '2026-12-19',
    startTime: '09:00',
    endTime: '21:00',
    venue: 'College Innovation Lab',
    organizer: 'Center for Innovation & Entrepreneurship',
    registrationDeadline: '2026-12-17T23:59',
    maxParticipants: 150,
    status: 'published',
    isSample: true,
  },
  {
    eventId: 'sample_cultural_fest_2026',
    title: 'Cultural Fest 2026',
    description:
      'Annual inter-collegiate celebration of music, classical and contemporary dance, theatre, and visual arts. Open to solo performers, campus ensembles, and student audience members.',
    category: 'Cultural',
    imageUrl: '/src/assets/images/event_cultural_fest_1795785935619.jpg',
    eventDate: '2027-01-09',
    startTime: '15:00',
    endTime: '21:30',
    venue: 'College Auditorium',
    organizer: 'Student Cultural Council',
    registrationDeadline: '2027-01-06T18:00',
    maxParticipants: 400,
    status: 'published',
    isSample: true,
  },
  {
    eventId: 'sample_sports_meet',
    title: 'Inter-Department Sports Meet',
    description:
      'Track and field sprints, relay races, long jump, and team championships across engineering, science, and management departments. Includes morning heats and afternoon medal ceremonies.',
    category: 'Sports',
    imageUrl: '/src/assets/images/event_sports_meet_1795785935686.jpg',
    eventDate: '2027-01-16',
    startTime: '07:30',
    endTime: '17:00',
    venue: 'College Sports Ground',
    organizer: 'Department of Physical Education',
    registrationDeadline: '2027-01-14T17:00',
    maxParticipants: 250,
    status: 'published',
    isSample: true,
  },
  {
    eventId: 'sample_cyber_security_seminar',
    title: 'Cyber Security Awareness Seminar',
    description:
      'Keynote seminar on modern threat landscapes, zero-trust architecture, credential hygiene, and secure web engineering led by certified security practitioners.',
    category: 'Seminar',
    imageUrl: '/src/assets/images/event_cyber_seminar_1795785936309.jpg',
    eventDate: '2027-01-23',
    startTime: '10:30',
    endTime: '13:30',
    venue: 'Main Conference Hall',
    organizer: 'Information Security Society',
    registrationDeadline: '2027-01-21T20:00',
    maxParticipants: 180,
    status: 'published',
    isSample: true,
  },
];

async function validateEventOnServer(payload: EventFormInput): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('You must be signed in as an administrator.');
  const token = await user.getIdToken();

  const resp = await fetch('/api/events/validate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!resp.ok) {
    const data = (await resp.json().catch(() => ({}))) as { error?: string; details?: Record<string, string> };
    const firstDetail = data.details ? Object.values(data.details)[0] : '';
    throw new Error(firstDetail || data.error || 'Server validation failed for event.');
  }
}

export function subscribePublicEvents(
  onData: (events: CollegeEvent[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'events';
  const q = query(collection(db, 'events'), where('status', 'in', ['published', 'completed']));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => d.data() as CollegeEvent)
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );
}

export function subscribeAllEventsAdmin(
  onData: (events: CollegeEvent[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'events';
  return onSnapshot(
    collection(db, 'events'),
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => d.data() as CollegeEvent)
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );
}

export async function getEventById(eventId: string): Promise<CollegeEvent | null> {
  const path = `events/${eventId}`;
  try {
    const snap = await getDoc(doc(db, 'events', eventId));
    if (!snap.exists()) return null;
    return snap.data() as CollegeEvent;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createEventRecord(input: EventFormInput): Promise<CollegeEvent> {
  const fieldErrors = validateEventInput(input);
  if (Object.keys(fieldErrors).length > 0) {
    throw new Error(Object.values(fieldErrors)[0]);
  }

  await validateEventOnServer(input);

  const eventId = slugifyEventId(input.title);
  const path = `events/${eventId}`;

  const docData: CollegeEvent = {
    eventId,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    imageUrl: input.imageUrl.trim(),
    eventDate: input.eventDate,
    startTime: input.startTime,
    endTime: input.endTime,
    venue: input.venue.trim(),
    organizer: input.organizer.trim(),
    registrationDeadline: input.registrationDeadline,
    maxParticipants: Number(input.maxParticipants),
    registeredCount: 0,
    status: input.status,
    isSample: Boolean(input.isSample),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'events', eventId), docData);
    return docData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEventRecord(
  eventId: string,
  input: EventFormInput,
  currentRegisteredCount: number
): Promise<void> {
  const fieldErrors = validateEventInput(input);
  if (Object.keys(fieldErrors).length > 0) {
    throw new Error(Object.values(fieldErrors)[0]);
  }

  if (Number(input.maxParticipants) < currentRegisteredCount) {
    throw new Error(
      `Maximum participants (${input.maxParticipants}) cannot be less than currently registered participants (${currentRegisteredCount}).`
    );
  }

  await validateEventOnServer(input);

  const path = `events/${eventId}`;
  try {
    await updateDoc(doc(db, 'events', eventId), {
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      imageUrl: input.imageUrl.trim(),
      eventDate: input.eventDate,
      startTime: input.startTime,
      endTime: input.endTime,
      venue: input.venue.trim(),
      organizer: input.organizer.trim(),
      registrationDeadline: input.registrationDeadline,
      maxParticipants: Number(input.maxParticipants),
      status: input.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateEventStatus(eventId: string, status: EventStatus): Promise<void> {
  const path = `events/${eventId}`;
  try {
    await updateDoc(doc(db, 'events', eventId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEventRecord(eventId: string): Promise<void> {
  const path = `events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleEvents(): Promise<{ created: number; skipped: number }> {
  let created = 0;
  let skipped = 0;

  for (const sample of SAMPLE_EVENTS_SEED) {
    const ref = doc(db, 'events', sample.eventId);
    const path = `events/${sample.eventId}`;
    try {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        skipped += 1;
        continue;
      }

      const payload: CollegeEvent = {
        eventId: sample.eventId,
        title: sample.title,
        description: sample.description,
        category: sample.category,
        imageUrl: sample.imageUrl,
        eventDate: sample.eventDate,
        startTime: sample.startTime,
        endTime: sample.endTime,
        venue: sample.venue,
        organizer: sample.organizer,
        registrationDeadline: sample.registrationDeadline,
        maxParticipants: sample.maxParticipants,
        registeredCount: 0,
        status: sample.status,
        isSample: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(ref, payload);
      created += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  return { created, skipped };
}
