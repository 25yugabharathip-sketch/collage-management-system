import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../services/firebase';
import {
  checkIsAdmin,
  getUserProfile,
  loginWithEmailPassword,
  loginWithGoogleAccount,
  logoutAccount,
  registerStudentAccount,
} from '../services/authService';
import type { StudentProfile, StudentRegistrationFormInput } from '../types/Student';

interface AuthContextValue {
  user: User | null;
  profile: StudentProfile | null;
  isAdmin: boolean;
  loading: boolean;
  authReady: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: StudentRegistrationFormInput) => Promise<StudentProfile>;
  loginWithGoogle: (defaults?: {
    studentId?: string;
    department?: string;
    year?: string;
  }) => Promise<{ user: User; profile: StudentProfile; isAdmin: boolean }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  const loadUserDetails = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }

    const [adminFlag, userProfile] = await Promise.all([
      checkIsAdmin(firebaseUser),
      getUserProfile(firebaseUser.uid).catch(() => null),
    ]);
    setIsAdmin(adminFlag);
    setProfile(userProfile);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      setUser(firebaseUser);
      try {
        await loadUserDetails(firebaseUser);
      } finally {
        setLoading(false);
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [loadUserDetails]);

  const refreshProfile = useCallback(async () => {
    await loadUserDetails(auth.currentUser);
  }, [loadUserDetails]);

  const login = useCallback(
    async (email: string, password: string) => {
      const signedInUser = await loginWithEmailPassword(email, password);
      await loadUserDetails(signedInUser);
      return signedInUser;
    },
    [loadUserDetails]
  );

  const register = useCallback(
    async (input: StudentRegistrationFormInput) => {
      const created = await registerStudentAccount(input);
      setProfile(created);
      setIsAdmin(created.role === 'admin');
      return created;
    },
    []
  );

  const loginWithGoogle = useCallback(
    async (defaults?: { studentId?: string; department?: string; year?: string }) => {
      const res = await loginWithGoogleAccount(defaults);
      const adminFlag = await checkIsAdmin(res.user);
      setUser(res.user);
      setProfile(res.profile);
      setIsAdmin(adminFlag);
      return { user: res.user, profile: res.profile, isAdmin: adminFlag };
    },
    []
  );

  const logout = useCallback(async () => {
    await logoutAccount();
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const value: AuthContextValue = {
    user,
    profile,
    isAdmin,
    loading,
    authReady,
    login,
    register,
    loginWithGoogle,
    logout,
    refreshProfile,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
