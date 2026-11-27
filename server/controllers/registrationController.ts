import type { NextFunction, Response } from 'express';
import { loadFirebaseConfig, type AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { validateRegistrationInput } from '../../src/utils/validation.js';
import { isDeadlinePassed } from '../../src/utils/dateUtils.js';

interface FirestoreField {
  stringValue?: string;
  integerValue?: string;
  timestampValue?: string;
}

interface FirestoreDoc {
  name: string;
  fields?: Record<string, FirestoreField>;
}

function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function validateRegistration(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    const body = req.body as Record<string, unknown>;
    if (!body || typeof body !== 'object') {
      throw new AppError('Invalid registration payload.', 400);
    }

    const input = {
      eventId: String(body.eventId ?? '').trim(),
      studentName: String(body.studentName ?? '').trim(),
      studentId: String(body.studentId ?? '').trim(),
      studentEmail: String(body.studentEmail ?? '').trim(),
      department: String(body.department ?? '').trim(),
      year: String(body.year ?? '').trim(),
      phone: String(body.phone ?? '').trim(),
    };

    const fieldErrors = validateRegistrationInput(input);
    if (Object.keys(fieldErrors).length > 0) {
      throw new AppError('Registration validation failed.', 400, fieldErrors);
    }

    const config = loadFirebaseConfig();
    if (!config) {
      throw new AppError('Firebase is not configured.', 503);
    }

    const dbId = config.firestoreDatabaseId || '(default)';
    const eventUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      config.projectId
    )}/databases/${encodeURIComponent(dbId)}/documents/events/${encodeURIComponent(input.eventId)}`;

    const eventResp = await fetch(eventUrl, {
      headers: { Authorization: `Bearer ${req.user.idToken}` },
    });

    if (!eventResp.ok) {
      throw new AppError('Event not found or inaccessible.', eventResp.status === 404 ? 404 : 403);
    }

    const eventDoc = (await eventResp.json()) as FirestoreDoc;
    const f = eventDoc.fields || {};
    const status = f.status?.stringValue || '';
    const deadline = f.registrationDeadline?.stringValue || '';
    const maxParticipants = Number(f.maxParticipants?.integerValue || 0);
    const registeredCount = Number(f.registeredCount?.integerValue || 0);

    if (status === 'completed') {
      throw new AppError('Registration is closed because this event has been completed.', 400);
    }
    if (status !== 'published') {
      throw new AppError('This event is not currently open for registration.', 400);
    }
    if (isDeadlinePassed(deadline)) {
      throw new AppError('The registration deadline for this event has passed.', 400);
    }
    if (registeredCount >= maxParticipants) {
      throw new AppError('This event has reached maximum participant capacity.', 409);
    }

    const regDocId = `${input.eventId}__${req.user.uid}`;
    const regUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      config.projectId
    )}/databases/${encodeURIComponent(dbId)}/documents/registrations/${encodeURIComponent(regDocId)}`;

    const regResp = await fetch(regUrl, {
      headers: { Authorization: `Bearer ${req.user.idToken}` },
    });

    if (regResp.ok) {
      const existingReg = (await regResp.json()) as FirestoreDoc;
      const existingStatus = existingReg.fields?.status?.stringValue;
      if (existingStatus === 'confirmed' || existingStatus === 'attended') {
        throw new AppError('You are already registered for this event.', 409);
      }
    }

    res.json({
      valid: true,
      eventTitle: f.title?.stringValue || '',
      availableSeats: Math.max(0, maxParticipants - registeredCount),
    });
  } catch (err) {
    next(err);
  }
}

export async function exportParticipantsCsv(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401);
    }

    const config = loadFirebaseConfig();
    if (!config) {
      throw new AppError('Firebase is not configured.', 503);
    }

    const dbId = config.firestoreDatabaseId || '(default)';
    const listUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      config.projectId
    )}/databases/${encodeURIComponent(dbId)}/documents/registrations?pageSize=1000`;

    const resp = await fetch(listUrl, {
      headers: { Authorization: `Bearer ${req.user.idToken}` },
    });

    if (!resp.ok) {
      throw new AppError('Failed to read participant registrations from Firestore.', resp.status);
    }

    const data = (await resp.json()) as { documents?: FirestoreDoc[] };
    const eventFilter = typeof req.query.eventId === 'string' ? req.query.eventId : '';
    const deptFilter = typeof req.query.department === 'string' ? req.query.department : '';

    let rows = (data.documents || []).map((doc) => {
      const f = doc.fields || {};
      return {
        registrationId: f.registrationId?.stringValue || '',
        eventId: f.eventId?.stringValue || '',
        eventTitle: f.eventTitle?.stringValue || '',
        studentName: f.studentName?.stringValue || '',
        studentId: f.studentId?.stringValue || '',
        studentEmail: f.studentEmail?.stringValue || '',
        department: f.department?.stringValue || '',
        year: f.year?.stringValue || '',
        phone: f.phone?.stringValue || '',
        status: f.status?.stringValue || '',
        registrationDate: f.registrationDate?.timestampValue || '',
      };
    });

    if (eventFilter && eventFilter !== 'all') {
      rows = rows.filter((r) => r.eventId === eventFilter);
    }
    if (deptFilter && deptFilter !== 'all') {
      rows = rows.filter((r) => r.department === deptFilter);
    }

    const header = [
      'Registration ID',
      'Event Title',
      'Student Name',
      'Student ID',
      'College Email',
      'Department',
      'Year',
      'Phone',
      'Status',
      'Registration Date',
    ].join(',');

    const csvLines = rows.map((r) =>
      [
        sanitizeCsvCell(r.registrationId),
        sanitizeCsvCell(r.eventTitle),
        sanitizeCsvCell(r.studentName),
        sanitizeCsvCell(r.studentId),
        sanitizeCsvCell(r.studentEmail),
        sanitizeCsvCell(r.department),
        sanitizeCsvCell(r.year),
        sanitizeCsvCell(r.phone),
        sanitizeCsvCell(r.status),
        sanitizeCsvCell(r.registrationDate),
      ].join(',')
    );

    const csv = [header, ...csvLines].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="participants-export.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}
