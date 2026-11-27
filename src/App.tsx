import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Events from './pages/Events';
import EventDetailsPage from './pages/EventDetailsPage';
import StudentLogin from './pages/StudentLogin';
import StudentRegister from './pages/StudentRegister';
import MyRegistrations from './pages/MyRegistrations';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import ManageEvents from './pages/ManageEvents';
import AddEvent from './pages/AddEvent';
import EditEvent from './pages/EditEvent';
import ManageParticipants from './pages/ManageParticipants';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/events" element={<Events />} />
                  <Route path="/events/:eventId" element={<EventDetailsPage />} />
                  <Route path="/login" element={<StudentLogin />} />
                  <Route path="/register" element={<StudentRegister />} />
                  <Route
                    path="/my-registrations"
                    element={
                      <ProtectedRoute>
                        <MyRegistrations />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute requireAdmin>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/events"
                    element={
                      <ProtectedRoute requireAdmin>
                        <ManageEvents />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/events/new"
                    element={
                      <ProtectedRoute requireAdmin>
                        <AddEvent />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/events/:eventId/edit"
                    element={
                      <ProtectedRoute requireAdmin>
                        <EditEvent />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/participants"
                    element={
                      <ProtectedRoute requireAdmin>
                        <ManageParticipants />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
