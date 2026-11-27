export type EventCategory =
  | 'Technical'
  | 'Cultural'
  | 'Sports'
  | 'Workshop'
  | 'Seminar'
  | 'Hackathon';

export type EventStatus = 'draft' | 'published' | 'completed';

export const EVENT_CATEGORIES: { value: EventCategory; label: string; description: string }[] = [
  {
    value: 'Technical',
    label: 'Technical Events',
    description: 'Symposiums, coding contests, and engineering showcases',
  },
  {
    value: 'Cultural',
    label: 'Cultural Events',
    description: 'Music ensembles, theatre, dance, and campus festivals',
  },
  {
    value: 'Sports',
    label: 'Sports Events',
    description: 'Inter-department track, field, and collegiate tournaments',
  },
  {
    value: 'Workshop',
    label: 'Workshops',
    description: 'Hands-on technical labs and practical skill sessions',
  },
  {
    value: 'Seminar',
    label: 'Seminars',
    description: 'Expert keynotes, industry panels, and research talks',
  },
  {
    value: 'Hackathon',
    label: 'Hackathons',
    description: '24-hour product sprints and collaborative build challenges',
  },
];

export interface CollegeEvent {
  eventId: string;
  title: string;
  description: string;
  category: EventCategory;
  imageUrl: string;
  eventDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  venue: string;
  organizer: string;
  registrationDeadline: string; // YYYY-MM-DDTHH:mm or YYYY-MM-DD
  maxParticipants: number;
  registeredCount: number;
  status: EventStatus;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EventFormInput {
  title: string;
  description: string;
  category: EventCategory;
  imageUrl: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  organizer: string;
  registrationDeadline: string;
  maxParticipants: number;
  status: EventStatus;
  isSample?: boolean;
}
