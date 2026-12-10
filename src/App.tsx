/**
 * src/App.tsx
 * ───────────
 * Root application router:
 *   /             -> LandingPage (if logged out) or redirects to /dashboard
 *   /login        -> LoginPage (Student/Employee ID auth)
 *   /register     -> RegisterPage (Student & Employee with 24h key)
 *   /dashboard    -> DashboardPage (protected)
 *   /subject/ai   -> SubjectPage (AI Mastery Path)
 *   /subject/nlp  -> SubjectPage (NLP Mastery Path)
 *   /subject/dsa  -> SubjectPage (DSA Mastery Path)
 *   /module/:id   -> ModulePage (Animate, Practice IDE, Mastery Check)
 *   /studio       -> CustomAlgoStudio
 *   /quiz         -> QuizGenerator
 *   /admin        -> AdminPanel (admin only)
 */

import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import LandingPage from './components/landing/LandingPage';
import LoginPage from './components/auth/LoginPage';
import RegisterPage from './components/auth/RegisterPage';
import AuthGuard from './components/auth/AuthGuard';
import AppShell from './components/layout/AppShell';
import DashboardPage from './components/dashboard/DashboardPage';
import { ModulePage as ModulePageInner } from './components/learn';
import SubjectPage from './components/learn/SubjectPage';
import CustomAlgoStudio from './components/studio/CustomAlgoStudio';
import DSAPlayground from './components/studio/DSAPlayground';
import QuizGenerator from './components/quiz/QuizGenerator';
import ModelHub from './components/admin/ModelHub';
import AdminPanel from './components/admin/AdminPanel';
import { useAuthStore } from './stores/authStore';
import type { SubjectKey } from './lib/moduleRegistry';
import './styles/globals.css';

function HomeRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated());
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <LandingPage />;
}

function ModulePageRoute() {
  const { id } = useParams<{ id: string }>();
  return (
    <AppShell>
      <ModulePageInner moduleId={id ?? ''} />
    </AppShell>
  );
}

function SubjectPageRoute({ subject }: { subject: SubjectKey }) {
  return (
    <AppShell activeSubject={subject}>
      <SubjectPage subject={subject} />
    </AppShell>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/dashboard"
          element={
            <AuthGuard>
              <AppShell>
                <DashboardPage />
              </AppShell>
            </AuthGuard>
          }
        />

        <Route
          path="/subject/ai"
          element={
            <AuthGuard>
              <SubjectPageRoute subject="AI" />
            </AuthGuard>
          }
        />
        <Route
          path="/subject/nlp"
          element={
            <AuthGuard>
              <SubjectPageRoute subject="NLP" />
            </AuthGuard>
          }
        />
        <Route
          path="/subject/dsa"
          element={
            <AuthGuard>
              <SubjectPageRoute subject="DSA" />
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
          path="/playground"
          element={
            <AuthGuard>
              <AppShell>
                <DSAPlayground />
              </AppShell>
            </AuthGuard>
          }
        />

        <Route
          path="/studio"
          element={
            <AuthGuard>
              <AppShell>
                <CustomAlgoStudio />
              </AppShell>
            </AuthGuard>
          }
        />

        <Route
          path="/models"
          element={
            <AuthGuard>
              <AppShell>
                <div style={{ padding: '24px' }}>
                  <ModelHub />
                </div>
              </AppShell>
            </AuthGuard>
          }
        />

        <Route
          path="/quiz"
          element={
            <AuthGuard>
              <AppShell>
                <QuizGenerator />
              </AppShell>
            </AuthGuard>
          }
        />

        <Route
          path="/admin"
          element={
            <AuthGuard requiredRole="admin">
              <AppShell>
                <AdminPanel />
              </AppShell>
            </AuthGuard>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
