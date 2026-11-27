import { Link } from 'react-router-dom';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0B132B] text-slate-300 border-t border-slate-800 mt-auto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h2 className="font-display text-base font-bold text-white tracking-tight">
              College Event Management System
            </h2>
            <p className="mt-2.5 text-sm text-slate-400 leading-relaxed max-w-sm">
              Discover. Register. Participate. Official campus portal for academic workshops,
              technical hackathons, cultural festivals, and inter-department athletics.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Student &amp; Public Links</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/events" className="text-slate-400 hover:text-white transition-colors">
                  Explore All Events
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-slate-400 hover:text-white transition-colors">
                  Student Registration
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-slate-400 hover:text-white transition-colors">
                  Student Sign In
                </Link>
              </li>
              <li>
                <Link to="/my-registrations" className="text-slate-400 hover:text-white transition-colors">
                  My Event Passes
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Administration</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/admin/login" className="text-slate-400 hover:text-white transition-colors">
                  Administrator Login
                </Link>
              </li>
              <li>
                <Link to="/admin" className="text-slate-400 hover:text-white transition-colors">
                  Event &amp; Participant Console
                </Link>
              </li>
            </ul>
            <p className="mt-4 text-xs text-slate-400">
              Office of Student Affairs · Campus Block A, Room 104
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>&copy; {year} College Event Management System. All rights reserved.</p>
          <p>Built with Firebase Authentication &amp; Cloud Firestore</p>
        </div>
      </div>
    </footer>
  );
}
