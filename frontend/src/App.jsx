import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { PreferencesProvider } from './context/PreferencesContext';
import { NotificationProvider } from './context/NotificationContext';
import AppLayout from './components/layout/AppLayout';
import ToastContainer from './components/common/ToastContainer';
import LoadingSpinner from './components/common/LoadingSpinner';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import NotificationsPage from './pages/NotificationsPage';
import CategoryNotificationsPage from './pages/CategoryNotificationsPage';
import PreferencesPage from './pages/PreferencesPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated, initializing } = useAuth();
  if (initializing) {
    return <LoadingSpinner fullPage label="Restoring your AutoCare session…" />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, initializing } = useAuth();
  if (initializing) {
    return <LoadingSpinner fullPage label="Loading AutoCare…" />;
  }
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <PreferencesProvider>
          <NotificationProvider>
            <Routes>
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <AuthPage />
                  </PublicOnlyRoute>
                }
              />

              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route
                  path="service-updates"
                  element={
                    <CategoryNotificationsPage
                      title="Service Updates"
                      subtitle="Live vehicle bay updates, diagnostic reports, estimate approvals, and completions."
                      categories={['Vehicle Service Updates', 'Service Completion']}
                    />
                  }
                />
                <Route
                  path="bookings"
                  element={
                    <CategoryNotificationsPage
                      title="Bookings"
                      subtitle="Appointment confirmations, service slots, and drop-off schedules."
                      categories={['Appointment Confirmations']}
                    />
                  }
                />
                <Route
                  path="maintenance"
                  element={
                    <CategoryNotificationsPage
                      title="Maintenance Reminders"
                      subtitle="Odometer-based servicing, oil change, battery, and tire rotation alerts."
                      categories={['Maintenance Reminders']}
                    />
                  }
                />
                <Route
                  path="payments"
                  element={
                    <CategoryNotificationsPage
                      title="Payments"
                      subtitle="Invoices, digital payment confirmations, and billing updates."
                      categories={['Payment Notifications']}
                    />
                  }
                />
                <Route path="preferences" element={<PreferencesPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <ToastContainer />
          </NotificationProvider>
        </PreferencesProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
