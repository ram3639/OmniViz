/**
 * src/components/auth/LoginPage.tsx
 * ─────────────────────────────────
 * Login form with email and password fields. Calls the Tauri `login` command.
 * On success, stores session token in Zustand authStore and navigates to dashboard.
 * Shows clean error toast on invalid credentials. Links to RegisterPage.
 * Includes quick-login buttons for all 3 demo accounts.
 */

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      navigate('/');
    } catch {
      // Error is already set in the store
    }
  };

  const handleDemoLogin = async (demoEmail: string, demoPass: string) => {
    try {
      await login(demoEmail, demoPass);
      navigate('/');
    } catch {
      // Error handled by store
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-logo">🧊 OmniViz</h1>
          <p className="auth-subtitle">Visual Teaching Studio for DSA, NLP & AI</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); clearError(); }}
              placeholder="Enter your email"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); clearError(); }}
              placeholder="Enter your password"
              required
              minLength={6}
            />
          </div>

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="btn-primary" disabled={isLoading}>
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-divider">
          <span>or try a demo account</span>
        </div>

        <div className="demo-buttons">
          <button
            className="btn-demo btn-demo-admin"
            onClick={() => handleDemoLogin('admin@omniviz.local', 'admin123')}
            disabled={isLoading}
          >
            🛡️ Admin
          </button>
          <button
            className="btn-demo btn-demo-faculty"
            onClick={() => handleDemoLogin('faculty.demo@omniviz.local', 'faculty123')}
            disabled={isLoading}
          >
            🎓 Faculty
          </button>
          <button
            className="btn-demo btn-demo-student"
            onClick={() => handleDemoLogin('student.demo@omniviz.local', 'student123')}
            disabled={isLoading}
          >
            📚 Student
          </button>
        </div>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Register here</Link>
        </p>
      </div>

      <style>{`
        .auth-page {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          padding: 24px;
        }
        .auth-card {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-lg);
          padding: 40px;
          width: 100%;
          max-width: 420px;
          box-shadow: var(--shadow-lg);
        }
        .auth-header {
          text-align: center;
          margin-bottom: 32px;
        }
        .auth-logo {
          font-size: 2rem;
          font-weight: 800;
          margin-bottom: 8px;
          letter-spacing: -0.5px;
        }
        .auth-subtitle {
          color: var(--text-secondary);
          font-size: 0.9rem;
        }
        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .form-group label {
          font-size: 0.85rem;
          font-weight: 500;
          color: var(--text-secondary);
        }
        .form-group input {
          padding: 10px 14px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          font-size: 0.95rem;
          font-family: var(--font-sans);
          outline: none;
          transition: border-color 0.2s;
        }
        .form-group input:focus {
          border-color: var(--accent-primary);
        }
        .form-group input::placeholder {
          color: var(--text-tertiary);
        }
        .auth-error {
          background: rgba(248, 113, 113, 0.1);
          border: 1px solid var(--accent-error);
          color: var(--accent-error);
          padding: 10px 14px;
          border-radius: var(--radius-sm);
          font-size: 0.85rem;
        }
        .btn-primary {
          padding: 12px;
          background: var(--accent-primary);
          color: #0f1117;
          border: none;
          border-radius: var(--radius-sm);
          font-size: 0.95rem;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.2s;
          font-family: var(--font-sans);
        }
        .btn-primary:hover { opacity: 0.9; }
        .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
        .auth-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 20px 0;
          color: var(--text-tertiary);
          font-size: 0.8rem;
        }
        .auth-divider::before, .auth-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: var(--border-primary);
        }
        .demo-buttons {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }
        .btn-demo {
          padding: 10px 8px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          font-size: 0.8rem;
          cursor: pointer;
          transition: border-color 0.2s;
          font-family: var(--font-sans);
        }
        .btn-demo:hover { border-color: var(--accent-primary); }
        .btn-demo:disabled { opacity: 0.5; }
        .auth-footer {
          text-align: center;
          margin-top: 20px;
          font-size: 0.85rem;
          color: var(--text-secondary);
        }
        .auth-footer a {
          color: var(--accent-primary);
          font-weight: 500;
        }
      `}</style>
    </div>
  );
}
