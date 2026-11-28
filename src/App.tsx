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

import { BrowserRouter, Routes, Route, Navigate, useParams, useNavigate } from 'react-router-dom';
import LoginPage from './components/auth/LoginPage';
import RegisterPage from './components/auth/RegisterPage';
import AuthGuard from './components/auth/AuthGuard';
import AppShell from './components/layout/AppShell';
import DashboardPage from './components/dashboard/DashboardPage';
import './styles/globals.css';

// ── Placeholder pages (will be replaced with real implementations in Phase 0B–0D) ──

/**
 * ModulePage — placeholder for the per-module learning view.
 * Will contain 3-tab switcher: Animate & Sim, Practice IDE, Mastery Check.
 */
function ModulePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  return (
    <AppShell>
      <div style={{ padding: '32px' }}>
        <button
          onClick={() => navigate('/')}
          style={{
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--text-secondary)',
            padding: '6px 14px',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontFamily: 'var(--font-sans)',
            marginBottom: '20px',
          }}
        >
          ← Back to Dashboard
        </button>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '12px' }}>
          📘 Module: {id}
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Module learning view coming in Phase 0B (Tasks 17–28).
        </p>
        <div style={{
          marginTop: '24px',
          display: 'flex',
          gap: '8px',
        }}>
          {(['Animate & Sim', 'Practice IDE', 'Mastery Check'] as const).map((tab) => (
            <span
              key={tab}
              style={{
                padding: '8px 16px',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text-tertiary)',
                fontSize: '0.85rem',
              }}
            >
              {tab}
            </span>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

/**
 * CustomAlgoStudioPage — placeholder for the Custom Algorithm Studio.
 * Will feature split-pane code editor + live VizCanvas.
 */
function CustomAlgoStudioPage() {
  return (
    <AppShell>
      <div style={{ padding: '32px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '12px' }}>
          🔬 Custom Algorithm Studio
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Write your own algorithms and visualize them live. Coming in Phase 0C (Task 35).
        </p>
      </div>
    </AppShell>
  );
}

/**
 * QuizGeneratorPage — placeholder for the Quiz Generator.
 * Will support PDF/DOCX/PPTX upload and AI-generated quizzes.
 */
function QuizGeneratorPage() {
  return (
    <AppShell>
      <div style={{ padding: '32px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '12px' }}>
          📄 Quiz Generator
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Upload documents or pick a topic to generate practice quizzes. Coming in Phase 0C (Task 33).
        </p>
      </div>
    </AppShell>
  );
}

/**
 * AdminPanelPage — placeholder for the Admin Panel.
 * Will contain user management, config, model hub, backup/restore.
 */
function AdminPanelPage() {
  return (
    <AppShell>
      <div style={{ padding: '32px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '12px' }}>
          ⚙️ Admin Panel
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          User management, configuration, and system tools. Coming in Phase 0D (Task 46).
        </p>
      </div>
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
              <ModulePage />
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
