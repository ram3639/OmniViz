/**
 * src/components/auth/LoginPage.tsx
 * ─────────────────────────────────
 * Student / Employee ID login form with ReactBits-inspired animated background,
 * password visibility toggle, zero red text, and quick demo accounts.
 */

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Cpu,
  Eye,
  EyeOff,
  GraduationCap,
  LogIn,
  Shield,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import ReactiveBg from '../common/ReactiveBg';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const { login, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(identifier, password);
      navigate('/dashboard');
    } catch {
      // Error displayed from store
    }
  };

  const handleDemoLogin = async (demoId: string, demoPass: string) => {
    try {
      await login(demoId, demoPass);
      navigate('/dashboard');
    } catch {
      // Error displayed from store
    }
  };

  return (
    <div className="auth-page">
      <ReactiveBg />

      <div className="auth-card">
        <button type="button" className="auth-back" onClick={() => navigate('/')}>
          <ArrowLeft size={14} /> Home
        </button>

        <div className="auth-header">
          <div className="auth-logo-mark">
            <Cpu size={22} />
          </div>
          <h1 className="auth-logo">Sign In</h1>
          <p className="auth-subtitle">Student or Employee ID</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="identifier">ID</label>
            <input
              id="identifier"
              type="text"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                clearError();
              }}
              placeholder="e.g. 21CS101, EMP-DEMO, ADMIN-001"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="pass-wrap">
              <input
                id="password"
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearError();
                }}
                placeholder="Enter password"
                required
                minLength={6}
              />
              <button
                type="button"
                className="eye-btn"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="btn-primary" disabled={isLoading}>
            <LogIn size={16} />
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-divider">
          <span>Demo Accounts</span>
        </div>

        <div className="demo-buttons">
          <button
            type="button"
            className="btn-demo"
            onClick={() => handleDemoLogin('ADMIN-001', 'admin123')}
            disabled={isLoading}
          >
            <Shield size={14} /> Admin
          </button>
          <button
            type="button"
            className="btn-demo"
            onClick={() => handleDemoLogin('EMP-DEMO', 'faculty123')}
            disabled={isLoading}
          >
            <Briefcase size={14} /> Employee
          </button>
          <button
            type="button"
            className="btn-demo"
            onClick={() => handleDemoLogin('STU-DEMO', 'student123')}
            disabled={isLoading}
          >
            <GraduationCap size={14} /> Student
          </button>
        </div>

        <p className="auth-footer">
          No account yet? <Link to="/register">Sign Up</Link>
        </p>
      </div>

      <style>{`
        .auth-page {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          padding: 24px;
          background: var(--bg-primary);
          overflow-y: auto;
        }
        .auth-card {
          position: relative;
          z-index: 2;
          background: var(--bg-secondary);
          border: 1px solid var(--border-secondary);
          border-radius: var(--radius-lg);
          padding: 30px;
          width: 100%;
          max-width: 420px;
          box-shadow: var(--shadow-lg);
        }
        .auth-back {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: none;
          border: none;
          color: var(--text-tertiary);
          font-size: 0.8rem;
          cursor: pointer;
          padding: 0;
          margin-bottom: 14px;
          font-family: var(--font-sans);
        }
        .auth-back:hover { color: var(--text-primary); }
        .auth-header { text-align: center; margin-bottom: 22px; }
        .auth-logo-mark {
          width: 40px;
          height: 40px;
          border-radius: var(--radius-md);
          background: var(--accent-primary);
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 10px;
        }
        .auth-logo { font-size: 1.45rem; font-weight: 800; color: var(--text-primary); }
        .auth-subtitle { font-size: 0.84rem; color: var(--text-secondary); margin-top: 2px; }
        .auth-form { display: flex; flex-direction: column; gap: 14px; }
        .form-group { display: flex; flex-direction: column; gap: 6px; }
        .form-group label { font-size: 0.78rem; font-weight: 600; color: var(--text-secondary); }
        .form-group input {
          width: 100%;
          padding: 10px 14px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          font-size: 0.9rem;
          font-family: var(--font-sans);
          outline: none;
        }
        .form-group input:focus { border-color: var(--accent-primary); }
        .pass-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .pass-wrap input { padding-right: 40px; }
        .eye-btn {
          position: absolute;
          right: 10px;
          background: none;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          padding: 4px;
        }
        .eye-btn:hover { color: var(--text-primary); }
        .auth-error {
          background: var(--bg-tertiary);
          border-left: 3px solid var(--accent-primary);
          border-top: 1px solid var(--border-primary);
          border-right: 1px solid var(--border-primary);
          border-bottom: 1px solid var(--border-primary);
          color: var(--text-primary);
          padding: 9px 12px;
          border-radius: var(--radius-sm);
          font-size: 0.82rem;
        }
        .btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 12px;
          background: var(--accent-primary);
          color: #ffffff;
          border: none;
          border-radius: var(--radius-sm);
          font-size: 0.92rem;
          font-weight: 700;
          cursor: pointer;
          font-family: var(--font-sans);
        }
        .btn-primary:hover:not(:disabled) { background: var(--accent-primary-hover); }
        .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .auth-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 20px 0 14px;
          color: var(--text-tertiary);
          font-size: 0.74rem;
        }
        .auth-divider::before, .auth-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: var(--border-primary);
        }
        .demo-buttons { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
        .btn-demo {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 8px 6px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          font-size: 0.76rem;
          font-weight: 600;
          cursor: pointer;
          font-family: var(--font-sans);
        }
        .btn-demo:hover:not(:disabled) { border-color: var(--accent-primary); }
        .auth-footer { text-align: center; margin-top: 18px; font-size: 0.82rem; color: var(--text-secondary); }
        .auth-footer a {
          color: var(--text-primary);
          font-weight: 700;
          text-decoration: underline;
          text-decoration-color: var(--accent-primary);
          text-underline-offset: 3px;
        }
      `}</style>
    </div>
  );
}
