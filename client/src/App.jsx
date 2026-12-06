import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import EmployeesPage from './pages/EmployeesPage';
import EmployeeFormPage from './pages/EmployeeFormPage';
import EmployeeDetailPage from './pages/EmployeeDetailPage';
import DepartmentsPage from './pages/DepartmentsPage';
import AttendancePage from './pages/AttendancePage';
import LeavesPage from './pages/LeavesPage';
import PortalExtrasPage from './pages/PortalExtrasPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />

            <Route
              path="employees"
              element={
                <RoleRoute roles={['admin', 'hr']}>
                  <EmployeesPage />
                </RoleRoute>
              }
            />
            <Route
              path="employees/new"
              element={
                <RoleRoute roles={['admin', 'hr']}>
                  <EmployeeFormPage />
                </RoleRoute>
              }
            />
            <Route
              path="employees/:id"
              element={<EmployeeDetailPage />}
            />
            <Route
              path="employees/:id/edit"
              element={
                <RoleRoute roles={['admin', 'hr']}>
                  <EmployeeFormPage />
                </RoleRoute>
              }
            />

            <Route
              path="departments"
              element={
                <RoleRoute roles={['admin', 'hr']}>
                  <DepartmentsPage />
                </RoleRoute>
              }
            />

            <Route
              path="attendance"
              element={
                <RoleRoute roles={['admin', 'hr']}>
                  <AttendancePage />
                </RoleRoute>
              }
            />
            <Route path="my-attendance" element={<AttendancePage />} />

            <Route path="leaves" element={<LeavesPage />} />
            <Route path="announcements" element={<PortalExtrasPage />} />
            <Route path="profile" element={<ProfilePage />} />

            <Route
              path="admin/settings"
              element={
                <RoleRoute roles={['admin']}>
                  <SettingsPage />
                </RoleRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
