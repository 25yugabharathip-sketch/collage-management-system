import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import type { StudentProfile, StudentRegistrationFormInput } from '../types/Student';

export const PRIMARY_ADMIN_EMAIL = '25yugabharathi.p@gmail.com';

export function mapAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Authentication Console. Enable it under Authentication -> Sign-in method, or use Continue with Google below.';
    case 'auth/email-already-in-use':
      return 'An account with this college email already exists. Please sign in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/weak-password':
      return 'Password is too weak. Please choose at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing authentication.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  if (user.emailVerified && user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    // Non-admins reading missing admins/{uid} may get permission-denied only if path invalid;
    // owner read is allowed by rules, so any error defaults safely to false.
    return false;
  }
}

export async function getUserProfile(uid: string): Promise<StudentProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as StudentProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function registerStudentAccount(
  input: StudentRegistrationFormInput
): Promise<StudentProfile> {
  const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
  const user = cred.user;

  await updateProfile(user, { displayName: input.fullName.trim() });
  try {
    await sendEmailVerification(user);
  } catch {
    // Email verification send failure should not block profile creation
  }

  const isPrimaryAdmin =
    user.emailVerified && user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL;

  const profileData: StudentProfile = {
    uid: user.uid,
    fullName: input.fullName.trim(),
    email: (user.email || input.email).trim().toLowerCase(),
    studentId: input.studentId.trim().toUpperCase(),
    department: input.department.trim(),
    year: input.year.trim(),
    role: isPrimaryAdmin ? 'admin' : 'student',
    createdAt: serverTimestamp(),
  };

  const path = `users/${user.uid}`;
  try {
    await setDoc(doc(db, 'users', user.uid), profileData);
    return profileData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loginWithEmailPassword(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function loginWithGoogleAccount(defaults?: {
  studentId?: string;
  department?: string;
  year?: string;
}): Promise<{ user: User; profile: StudentProfile; isNewProfile: boolean }> {
  const cred = await signInWithPopup(auth, googleProvider);
  const user = cred.user;
  const existing = await getUserProfile(user.uid);
  if (existing) {
    return { user, profile: existing, isNewProfile: false };
  }

  const isPrimaryAdmin =
    user.emailVerified && user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL;

  const newProfile: StudentProfile = {
    uid: user.uid,
    fullName: (user.displayName || 'College Student').trim().slice(0, 120),
    email: (user.email || '').trim().toLowerCase(),
    studentId: (defaults?.studentId || `STU-${user.uid.slice(0, 6).toUpperCase()}`).slice(0, 40),
    department: defaults?.department || 'Computer Science & Engineering',
    year: defaults?.year || '1st Year',
    role: isPrimaryAdmin ? 'admin' : 'student',
    createdAt: serverTimestamp(),
  };

  const path = `users/${user.uid}`;
  try {
    await setDoc(doc(db, 'users', user.uid), newProfile);
    return { user, profile: newProfile, isNewProfile: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudentProfile(
  uid: string,
  updates: Pick<StudentProfile, 'fullName' | 'studentId' | 'department' | 'year'>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: updates.fullName.trim(),
      studentId: updates.studentId.trim().toUpperCase(),
      department: updates.department.trim(),
      year: updates.year.trim(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listAllUsersAdmin(): Promise<StudentProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => d.data() as StudentProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function logoutAccount(): Promise<void> {
  await signOut(auth);
}
