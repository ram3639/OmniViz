/**
 * src/App.tsx
 * ───────────
 * Root application component for OmniViz.
 * Sets up React Router v6 with public and protected routes:
 *   /login          → LoginPage (public)
 *   /register       → RegisterPage (public, student + faculty tabs)
 *   /                → DashboardPage (protected, requires auth)
 *   /module/:id      → ModulePage placeholder (protected)
 *   /studio          → CustomAlgoStudio placeholder (protected)
 *   /quiz            → QuizGenerator placeholder (protected)
 *   /admin           → AdminPanel placeholder (protected, admin-only)
 *
 * Wraps protected routes with AuthGuard that redirects to /login.
 * Authenticated pages are wrapped in AppShell (sidebar + header layout).
 */

import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import LoginPage from './components/auth/LoginPage';
import RegisterPage from './components/auth/RegisterPage';
import AuthGuard from './components/auth/AuthGuard';
import AppShell from './components/layout/AppShell';
import DashboardPage from './components/dashboard/DashboardPage';
import { ModulePage as ModulePageInner } from './components/learn';
import CustomAlgoStudio from './components/studio/CustomAlgoStudio';
import QuizGenerator from './components/quiz/QuizGenerator';
import AdminPanel from './components/admin/AdminPanel';
import './styles/globals.css';

/**
 * ModulePageRoute — extracts the :id param and renders the real ModulePage
 * wrapped in AppShell layout.
 */
function ModulePageRoute() {
  const { id } = useParams<{ id: string }>();
  return (
    <AppShell>
      <ModulePageInner moduleId={id ?? ''} />
    </AppShell>
  );
}

/**
 * CustomAlgoStudioPage — Custom Algorithm Studio with split-pane editor + viz.
 */
function CustomAlgoStudioPage() {
  return (
    <AppShell>
      <CustomAlgoStudio />
    </AppShell>
  );
}

/**
 * QuizGeneratorPage — AI-powered quiz generator with topic selection.
 */
function QuizGeneratorPage() {
  return (
    <AppShell>
      <QuizGenerator />
    </AppShell>
  );
}

/**
 * AdminPanelPage — Full admin panel with user management, config, model hub.
 */
function AdminPanelPage() {
  return (
    <AppShell>
      <AdminPanel />
    </AppShell>
  );
}

/**
 * WrappedDashboard — Dashboard wrapped in AppShell layout.
 */
function WrappedDashboard() {
  return (
    <AppShell>
      <DashboardPage />
    </AppShell>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected routes */}
        <Route
          path="/"
          element={
            <AuthGuard>
              <WrappedDashboard />
            </AuthGuard>
          }
        />

        <Route
          path="/module/:id"
          element={
            <AuthGuard>
              <ModulePageRoute />
            </AuthGuard>
          }
        />

        <Route
          path="/studio"
          element={
            <AuthGuard>
              <CustomAlgoStudioPage />
            </AuthGuard>
          }
        />

        <Route
          path="/quiz"
          element={
            <AuthGuard>
              <QuizGeneratorPage />
            </AuthGuard>
          }
        />

        <Route
          path="/admin"
          element={
            <AuthGuard requiredRole="admin">
              <AdminPanelPage />
            </AuthGuard>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
