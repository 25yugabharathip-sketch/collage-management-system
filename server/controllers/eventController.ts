import type { NextFunction, Request, Response } from 'express';
import { loadFirebaseConfig, type AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { validateEventInput } from '../../src/utils/validation.js';
import type { EventFormInput } from '../../src/types/Event.js';

interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  booleanValue?: boolean;
  timestampValue?: string;
}

interface FirestoreDoc {
  name: string;
  fields?: Record<string, FirestoreValue>;
}

function decodeFirestoreDoc(doc: FirestoreDoc) {
  const f = doc.fields || {};
  const id = doc.name.split('/').pop() || '';
  return {
    eventId: f.eventId?.stringValue || id,
    title: f.title?.stringValue || '',
    description: f.description?.stringValue || '',
    category: f.category?.stringValue || 'Technical',
    imageUrl: f.imageUrl?.stringValue || '',
    eventDate: f.eventDate?.stringValue || '',
    startTime: f.startTime?.stringValue || '',
    endTime: f.endTime?.stringValue || '',
    venue: f.venue?.stringValue || '',
    organizer: f.organizer?.stringValue || '',
    registrationDeadline: f.registrationDeadline?.stringValue || '',
    maxParticipants: Number(f.maxParticipants?.integerValue || 0),
    registeredCount: Number(f.registeredCount?.integerValue || 0),
    status: f.status?.stringValue || 'published',
    isSample: Boolean(f.isSample?.booleanValue),
  };
}

export async function listPublishedEvents(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const config = loadFirebaseConfig();
    if (!config) {
      throw new AppError('Firebase configuration is missing.', 503);
    }

    const dbId = config.firestoreDatabaseId || '(default)';
    const queryUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      config.projectId
    )}/databases/${encodeURIComponent(dbId)}/documents:runQuery`;

    const authHeader = req.headers.authorization;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authHeader?.startsWith('Bearer ')) {
      headers.Authorization = authHeader;
    }

    const structuredQuery = {
      structuredQuery: {
        from: [{ collectionId: 'events' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'status' },
            op: 'IN',
            value: {
              arrayValue: {
                values: [{ stringValue: 'published' }, { stringValue: 'completed' }],
              },
            },
          },
        },
      },
    };

    const resp = await fetch(queryUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(structuredQuery),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      throw new AppError(`Failed to fetch events from Firestore: ${resp.status}`, 502, errText);
    }

    const rows = (await resp.json()) as Array<{ document?: FirestoreDoc }>;
    let events = rows.filter((r) => r.document).map((r) => decodeFirestoreDoc(r.document!));

    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

    if (category && category !== 'All') {
      events = events.filter((e) => e.category === category);
    }
    if (search) {
      events = events.filter(
        (e) =>
          e.title.toLowerCase().includes(search) ||
          e.venue.toLowerCase().includes(search) ||
          e.organizer.toLowerCase().includes(search)
      );
    }

    events.sort((a, b) => a.eventDate.localeCompare(b.eventDate));
    res.json({ events, count: events.length });
  } catch (err) {
    next(err);
  }
}

export async function validateEvent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body as Partial<EventFormInput>;
    if (!body || typeof body !== 'object') {
      throw new AppError('Request body must be a JSON object.', 400);
    }

    const payload: EventFormInput = {
      title: String(body.title ?? '').trim(),
      description: String(body.description ?? '').trim(),
      category: body.category as EventFormInput['category'],
      imageUrl: String(body.imageUrl ?? '').trim(),
      eventDate: String(body.eventDate ?? '').trim(),
      startTime: String(body.startTime ?? '').trim(),
      endTime: String(body.endTime ?? '').trim(),
      venue: String(body.venue ?? '').trim(),
      organizer: String(body.organizer ?? '').trim(),
      registrationDeadline: String(body.registrationDeadline ?? '').trim(),
      maxParticipants: Number(body.maxParticipants),
      status: (body.status || 'published') as EventFormInput['status'],
      isSample: Boolean(body.isSample),
    };

    const errors = validateEventInput(payload);
    if (Object.keys(errors).length > 0) {
      throw new AppError('Event validation failed.', 400, errors);
    }

    res.json({
      valid: true,
      validatedBy: req.user?.uid,
      event: payload,
    });
  } catch (err) {
    next(err);
  }
}
