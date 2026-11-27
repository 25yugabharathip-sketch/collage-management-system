import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { CollegeEvent } from '../types/Event';
import type {
  EventRegistration,
  RegistrationFormInput,
  RegistrationStatus,
} from '../types/Registration';
import { isDeadlinePassed } from '../utils/dateUtils';
import { generateRegistrationCode, validateRegistrationInput } from '../utils/validation';

async function validateRegistrationOnServer(input: RegistrationFormInput): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please log in to register for an event.');
  }
  const token = await user.getIdToken();
  const resp = await fetch('/api/registrations/validate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });

  if (!resp.ok) {
    const data = (await resp.json().catch(() => ({}))) as {
      error?: string;
      details?: Record<string, string>;
    };
    const firstDetail = data.details ? Object.values(data.details)[0] : '';
    throw new Error(firstDetail || data.error || 'Registration validation failed.');
  }
}

export async function registerStudentForEvent(
  studentUid: string,
  input: RegistrationFormInput,
  _eventHint?: CollegeEvent
): Promise<EventRegistration> {
  const fieldErrors = validateRegistrationInput(input);
  if (Object.keys(fieldErrors).length > 0) {
    throw new Error(Object.values(fieldErrors)[0]);
  }

  await validateRegistrationOnServer(input);

  const regDocId = `${input.eventId}__${studentUid}`;
  const eventRef = doc(db, 'events', input.eventId);
  const regRef = doc(db, 'registrations', regDocId);

  try {
    const result = await runTransaction(db, async (tx) => {
      const eventSnap = await tx.get(eventRef);
      if (!eventSnap.exists()) {
        throw new Error('Selected event no longer exists.');
      }

      const eventData = eventSnap.data() as CollegeEvent;
      if (eventData.status === 'completed') {
        throw new Error('Registration is closed because this event has already completed.');
      }
      if (eventData.status !== 'published') {
        throw new Error('This event is not currently open for registration.');
      }
      if (isDeadlinePassed(eventData.registrationDeadline)) {
        throw new Error('The registration deadline for this event has passed.');
      }
      if (eventData.registeredCount >= eventData.maxParticipants) {
        throw new Error('All seats for this event have been filled.');
      }

      const existingRegSnap = await tx.get(regRef);
      if (existingRegSnap.exists()) {
        const existingReg = existingRegSnap.data() as EventRegistration;
        if (existingReg.status === 'confirmed' || existingReg.status === 'attended') {
          throw new Error('You have already registered for this event.');
        }

        // Re-activate previously cancelled registration
        const updatedRecord: EventRegistration = {
          ...existingReg,
          docId: regDocId,
          studentName: input.studentName.trim(),
          studentId: input.studentId.trim().toUpperCase(),
          department: input.department.trim(),
          year: input.year.trim(),
          phone: input.phone.trim(),
          status: 'confirmed',
          updatedAt: serverTimestamp(),
        };

        tx.update(regRef, {
          status: 'confirmed',
          studentName: updatedRecord.studentName,
          studentId: updatedRecord.studentId,
          department: updatedRecord.department,
          year: updatedRecord.year,
          phone: updatedRecord.phone,
          updatedAt: serverTimestamp(),
        });
        tx.update(eventRef, {
          registeredCount: eventData.registeredCount + 1,
          updatedAt: serverTimestamp(),
        });
        return updatedRecord;
      }

      const registrationId = generateRegistrationCode(input.eventId, studentUid);
      const newRecord: EventRegistration = {
        registrationId,
        eventId: eventData.eventId,
        eventTitle: eventData.title,
        studentUid,
        studentName: input.studentName.trim(),
        studentId: input.studentId.trim().toUpperCase(),
        studentEmail: input.studentEmail.trim().toLowerCase(),
        department: input.department.trim(),
        year: input.year.trim(),
        phone: input.phone.trim(),
        registrationDate: serverTimestamp(),
        status: 'confirmed',
        updatedAt: serverTimestamp(),
      };

      tx.set(regRef, newRecord);
      tx.update(eventRef, {
        registeredCount: eventData.registeredCount + 1,
        updatedAt: serverTimestamp(),
      });

      return { ...newRecord, docId: regDocId };
    });

    return result;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      handleFirestoreError(error, OperationType.WRITE, `registrations/${regDocId}`);
    }
    throw error;
  }
}

export async function cancelStudentRegistration(
  regDocId: string,
  eventId: string
): Promise<void> {
  const regRef = doc(db, 'registrations', regDocId);
  const eventRef = doc(db, 'events', eventId);

  try {
    await runTransaction(db, async (tx) => {
      const regSnap = await tx.get(regRef);
      if (!regSnap.exists()) {
        throw new Error('Registration record not found.');
      }
      const regData = regSnap.data() as EventRegistration;
      if (regData.status === 'cancelled') {
        throw new Error('This registration is already cancelled.');
      }
      if (regData.status === 'attended') {
        throw new Error('Cannot cancel a registration already marked as attended.');
      }

      const eventSnap = await tx.get(eventRef);
      if (!eventSnap.exists()) {
        throw new Error('Event record not found.');
      }
      const eventData = eventSnap.data() as CollegeEvent;
      if (eventData.status === 'completed') {
        throw new Error('Cannot cancel registration after an event has completed.');
      }

      tx.update(regRef, {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      tx.update(eventRef, {
        registeredCount: Math.max(0, eventData.registeredCount - 1),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      handleFirestoreError(error, OperationType.UPDATE, `registrations/${regDocId}`);
    }
    throw error;
  }
}

export async function adminUpdateRegistrationStatus(
  reg: EventRegistration,
  nextStatus: RegistrationStatus
): Promise<void> {
  const docId = reg.docId || `${reg.eventId}__${reg.studentUid}`;
  const regRef = doc(db, 'registrations', docId);
  const eventRef = doc(db, 'events', reg.eventId);

  try {
    await runTransaction(db, async (tx) => {
      const regSnap = await tx.get(regRef);
      if (!regSnap.exists()) {
        throw new Error('Registration record not found.');
      }
      const current = regSnap.data() as EventRegistration;
      if (current.status === nextStatus) return;

      const eventSnap = await tx.get(eventRef);
      if (eventSnap.exists()) {
        const eventData = eventSnap.data() as CollegeEvent;
        const wasActive = current.status === 'confirmed' || current.status === 'attended';
        const willBeActive = nextStatus === 'confirmed' || nextStatus === 'attended';

        if (wasActive && !willBeActive) {
          tx.update(eventRef, {
            registeredCount: Math.max(0, eventData.registeredCount - 1),
            updatedAt: serverTimestamp(),
          });
        } else if (!wasActive && willBeActive) {
          if (eventData.registeredCount >= eventData.maxParticipants) {
            throw new Error('Cannot reactivate registration: event is at full capacity.');
          }
          tx.update(eventRef, {
            registeredCount: eventData.registeredCount + 1,
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.update(regRef, {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      handleFirestoreError(error, OperationType.UPDATE, `registrations/${docId}`);
    }
    throw error;
  }
}

export function subscribeMyRegistrations(
  studentUid: string,
  onData: (items: EventRegistration[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'registrations';
  const q = query(collection(db, 'registrations'), where('studentUid', '==', studentUid));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        ...(d.data() as EventRegistration),
        docId: d.id,
      }));
      onData(list);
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

export function subscribeAllRegistrationsAdmin(
  onData: (items: EventRegistration[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'registrations';
  return onSnapshot(
    collection(db, 'registrations'),
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        ...(d.data() as EventRegistration),
        docId: d.id,
      }));
      onData(list);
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

export async function exportParticipantsCsvFromServer(
  eventId?: string,
  department?: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Admin authentication required.');
  const token = await user.getIdToken();

  const params = new URLSearchParams();
  if (eventId && eventId !== 'all') params.set('eventId', eventId);
  if (department && department !== 'all') params.set('department', department);

  const resp = await fetch(`/api/registrations/export-csv?${params.toString()}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!resp.ok) {
    const err = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Failed to export CSV.');
  }

  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `college-event-participants-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
