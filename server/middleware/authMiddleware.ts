import fs from 'fs';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId: string;
  apiKey?: string;
}

export interface AuthenticatedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  idToken: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

const PRIMARY_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '25yugabharathi.p@gmail.com').toLowerCase();

export function loadFirebaseConfig(): FirebaseAppletConfig | null {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    if (
      !parsed.projectId ||
      parsed.projectId === 'remixed-project-id' ||
      parsed.firestoreDatabaseId === 'remixed-firestore-database-id'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function getFirebaseAdminAuth() {
  const config = loadFirebaseConfig();
  if (!config) {
    throw new Error('Firebase is not configured. Run Firebase setup first.');
  }
  const app = getApps().length ? getApp() : initializeApp({ projectId: config.projectId });
  return getAuth(app);
}

export async function verifyAdminRecordInFirestore(uid: string, idToken: string): Promise<boolean> {
  const config = loadFirebaseConfig();
  if (!config) return false;
  const dbId = config.firestoreDatabaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    config.projectId
  )}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(uid)}`;

  try {
    const resp = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    return resp.ok;
  } catch {
    return false;
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'Authentication required. Empty token.' });
      return;
    }

    const adminAuth = getFirebaseAdminAuth();
    const decoded = await adminAuth.verifyIdToken(token);

    req.user = {
      uid: decoded.uid,
      email: (decoded.email || '').toLowerCase(),
      emailVerified: Boolean(decoded.email_verified),
      name: typeof decoded.name === 'string' ? decoded.name : undefined,
      idToken: token,
    };
    next();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid or expired authentication token.';
    res.status(401).json({ error: 'Unauthorized', details: message });
  }
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const isPrimaryAdmin =
    req.user.emailVerified && req.user.email === PRIMARY_ADMIN_EMAIL;

  if (isPrimaryAdmin) {
    next();
    return;
  }

  const hasAdminDoc = await verifyAdminRecordInFirestore(req.user.uid, req.user.idToken);
  if (hasAdminDoc) {
    next();
    return;
  }

  res.status(403).json({
    error: 'Forbidden. Administrator privileges are required to perform this action.',
  });
}
