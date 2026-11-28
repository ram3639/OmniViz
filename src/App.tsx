/**
 * src/App.tsx
 * ───────────
 * Root application component for OmniViz.
 * Sets up React Router v6 with public and protected routes:
 *   /login          → LoginPage (public)
 *   /register       → RegisterPage (public, student + faculty tabs)
 *   /                → DashboardPage (protected, requires auth)
 *   /module/:id      → ModulePage (protected)
 *   /studio          → CustomAlgoStudio (protected)
 *   /quiz            → QuizGenerator (protected)
 *   /admin           → AdminPanel (protected, admin-only)
 *
 * Wraps protected routes with AuthGuard that redirects to /login.
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import './styles/globals.css';

// ── Placeholder Components (will be replaced with real implementations) ──

function LoginPage() {
  const setUser = useAuthStore((s) => s.setUser);

  const handleDemoLogin = () => {
    // Temporary: bypass auth for development
    setUser(
      {
        id: '00000000-0000-0000-0000-000000000001',
        full_name: 'OmniViz Admin',
        email: 'admin@omniviz.local',
        role: 'admin',
        is_active: true,
      },
      'demo-token'
    );
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      gap: '24px',
    }}>
      <h1 style={{ fontSize: '2.5rem', fontWeight: 700 }}>🧊 OmniViz</h1>
      <p style={{ color: 'var(--text-secondary)' }}>
        Visual Teaching Studio for DSA, NLP & AI
      </p>
      <button
        onClick={handleDemoLogin}
        style={{
          padding: '12px 32px',
          background: 'var(--accent-primary)',
          color: 'var(--text-inverse)',
          border: 'none',
          borderRadius: 'var(--radius-md)',
          fontSize: '1rem',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Login as Admin (Demo)
      </button>
      <p style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
        Full auth UI coming in next iteration
      </p>
    </div>
  );
}

function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const clearUser = useAuthStore((s) => s.clearUser);

  return (
    <div style={{ padding: '32px' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '32px',
      }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>
            Welcome, {user?.full_name} 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
            Role: {user?.role?.toUpperCase()} · {user?.email}
          </p>
        </div>
        <button
          onClick={clearUser}
          style={{
            padding: '8px 20px',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-md)',
            cursor: 'pointer',
          }}
        >
          Logout
        </button>
      </div>

      {/* Subject Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
        {(['DSA', 'NLP', 'AI'] as const).map((subject) => (
          <div
            key={subject}
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-primary)',
              borderRadius: 'var(--radius-lg)',
              padding: '24px',
              cursor: 'pointer',
              transition: 'border-color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-primary)')}
          >
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '8px' }}>
              {subject === 'DSA' && '📦'} {subject === 'NLP' && '📝'} {subject === 'AI' && '🤖'}{' '}
              {subject === 'DSA' ? 'Data Structures & Algorithms' :
               subject === 'NLP' ? 'Natural Language Processing' :
               'Artificial Intelligence'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '16px' }}>
              {subject === 'DSA' ? 'Arrays, Trees, Graphs, Sorting, DP' :
               subject === 'NLP' ? 'Tokenization, Embeddings, Attention, Transformers' :
               'Search, Gradient Descent, Neural Networks, RL'}
            </p>
            {/* Mastery Meter Placeholder */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                border: '3px dashed var(--text-tertiary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                color: 'var(--text-tertiary)',
              }}>
                0%
              </div>
              <div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  70% Core Mastery
                </p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                  0 / 0 modules mastered
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{
        marginTop: '32px',
        display: 'flex',
        gap: '16px',
      }}>
        <button style={{
          padding: '12px 24px',
          background: 'var(--bg-tertiary)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-primary)',
          borderRadius: 'var(--radius-md)',
          cursor: 'pointer',
          fontSize: '0.9rem',
        }}>
          🔬 Custom Algorithm Studio
        </button>
        <button style={{
          padding: '12px 24px',
          background: 'var(--bg-tertiary)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-primary)',
          borderRadius: 'var(--radius-md)',
          cursor: 'pointer',
          fontSize: '0.9rem',
        }}>
          📄 Quiz Generator
        </button>
      </div>
    </div>
  );
}

/** Auth guard wrapper — redirects to /login if not authenticated */
function AuthGuard({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />

        {/* Protected routes */}
        <Route
          path="/"
          element={
            <AuthGuard>
              <DashboardPage />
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
