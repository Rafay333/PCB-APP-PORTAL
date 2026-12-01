import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { AppShell } from './components/AppShell';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { UsersPage } from './pages/UsersPage';
import { UserFormPage } from './pages/UserFormPage';
import { RegionsPage } from './pages/RegionsPage';
import { DistrictsPage } from './pages/DistrictsPage';
import { VenuesPage } from './pages/VenuesPage';
import { AttendancePage } from './pages/AttendancePage';
import { FaceGalleryPage } from './pages/FaceGalleryPage';
import type { ReactNode } from 'react';

const queryClient = new QueryClient();

function SuperOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AdminArea({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== 'ADMIN' && user?.role !== 'REGION_ADMIN') {
    return <Navigate to="/" replace />;
  }
  return children;
}

function ProtectedRoutes() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="login-stage">
        <p className="text-muted">Loading…</p>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route
          path="regions"
          element={
            <AdminArea>
              <RegionsPage />
            </AdminArea>
          }
        />
        <Route
          path="districts"
          element={
            <SuperOnly>
              <DistrictsPage />
            </SuperOnly>
          }
        />
        <Route
          path="venues"
          element={
            <AdminArea>
              <VenuesPage />
            </AdminArea>
          }
        />
        <Route path="users" element={<UsersPage />} />
        <Route path="users/new" element={<UserFormPage />} />
        <Route path="users/:id" element={<UserFormPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="faces" element={<FaceGalleryPage />} />
        <Route path="import" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/*" element={<ProtectedRoutes />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}