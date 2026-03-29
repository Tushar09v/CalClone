import { Navigate, Route, Routes } from "react-router-dom";

import AdminLayout from "./components/layout/AdminLayout";
import { useAuth } from "./context/AuthContext";
import AvailabilityPage from "./pages/AvailabilityPage";
import BookingSuccessPage from "./pages/BookingSuccessPage";
import BookingsPage from "./pages/BookingsPage";
import EventTypesPage from "./pages/EventTypesPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import PublicBookingPage from "./pages/PublicBookingPage";
import RegisterPage from "./pages/RegisterPage";

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="app-panel-strong page-transition rounded-[28px] px-8 py-10 text-center text-sm text-slate-500">
        Loading...
      </div>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return <FullPageLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function PublicOnlyRoute({ children }) {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return <FullPageLoader />;
  }

  if (user) {
    return <Navigate to="/event-types" replace />;
  }

  return children;
}

function HomeRedirect() {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return <FullPageLoader />;
  }

  return <Navigate to={user ? "/event-types" : "/login"} replace />;
}

export default function App() {
  return (
    <div className="min-h-screen text-slate-900">
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/event-types" element={<EventTypesPage />} />
          <Route path="/availability" element={<AvailabilityPage />} />
          <Route path="/bookings" element={<BookingsPage />} />
        </Route>
        <Route path="/:username/:slug" element={<PublicBookingPage />} />
        <Route path="/booking/success" element={<BookingSuccessPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  );
}
