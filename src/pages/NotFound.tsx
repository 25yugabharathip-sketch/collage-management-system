import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="font-mono text-sm font-semibold text-blue-700">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">Page Not Found</h1>
      <p className="mt-3 text-sm text-slate-600 leading-relaxed">
        The page you requested does not exist or has been moved.
      </p>
      <div className="mt-7 flex items-center justify-center gap-3">
        <Link
          to="/"
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B132B] hover:bg-blue-700 rounded-lg transition-colors"
        >
          Back to Home
        </Link>
        <Link
          to="/events"
          className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
        >
          Explore Events
        </Link>
      </div>
    </div>
  );
}
