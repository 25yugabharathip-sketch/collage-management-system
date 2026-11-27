import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import {
  checkIsAdmin,
  mapAuthError,
  PRIMARY_ADMIN_EMAIL,
} from '../services/authService';
import { isValidEmail } from '../utils/validation';

export default function AdminLogin() {
  const { user, isAdmin, login, loginWithGoogle, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [user, isAdmin, navigate]);

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      setError('Please enter a valid administrator email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login(email, password);
      const verifiedAdmin = await checkIsAdmin(signedInUser);
      if (!verifiedAdmin) {
        await logout();
        const msg =
          'Access denied: this account does not have verified administrator permissions.';
        setError(msg);
        showToast(msg, 'error');
        return;
      }
      showToast('Administrator verified. Welcome to the Admin Dashboard.', 'success');
      navigate('/admin', { replace: true });
    } catch (err) {
      const msg = mapAuthError(err);
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const result = await loginWithGoogle();
      if (!result.isAdmin) {
        await logout();
        const msg = `Account ${result.user.email} is not authorized as an administrator. Sign in with an authorized admin account (${PRIMARY_ADMIN_EMAIL}) or an account listed in Firestore /admins.`;
        setError(msg);
        showToast('Not an authorized administrator account.', 'error');
        return;
      }
      showToast('Administrator signed in.', 'success');
      navigate('/admin', { replace: true });
    } catch (err) {
      const msg = mapAuthError(err);
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B132B] text-blue-400">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
          Administrator Portal
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          Role-verified Firebase Authentication is required to create events, manage seats, and
          export participant records.
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleEmailLogin} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700 mb-1">
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={PRIMARY_ADMIN_EMAIL}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              required
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B132B] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Verifying Admin...' : 'Sign In as Administrator'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs font-medium text-slate-400">or</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <button
          type="button"
          onClick={handleGoogleAdminLogin}
          disabled={submitting}
          className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 rounded-lg transition-all cursor-pointer disabled:opacity-60"
        >
          Continue with Google (Admin)
        </button>

        <p className="mt-5 text-xs text-slate-500 leading-relaxed">
          Authorized primary administrator: <span className="font-mono">{PRIMARY_ADMIN_EMAIL}</span>.
          Student accounts cannot access admin routes or Firestore admin writes.
        </p>
      </div>
    </div>
  );
}
