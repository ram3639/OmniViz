/**
 * src/components/auth/RegisterPage.tsx
 * ────────────────────────────────────
 * Student & Employee registration page:
 *   - ReactBits-inspired animated background
 *   - Eye visibility toggles on Password & Confirm Password
 *   - Student tab : Full Name, Student ID, Password, Confirm Password
 *   - Employee tab: Full Name, Employee ID, Password, Confirm Password, 24-Hour Admin Key
 */

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  UserPlus,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import ReactiveBg from '../common/ReactiveBg';

type TabType = 'student' | 'employee';

export default function RegisterPage() {
  const [activeTab, setActiveTab] = useState<TabType>('student');
  const [fullName, setFullName] = useState('');
  const [userIdCode, setUserIdCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [adminKey, setAdminKey] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const { registerStudent, registerEmployee, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    clearError();
    setLocalError(null);
  }, [clearError]);

  const resetForm = () => {
    setFullName('');
    setUserIdCode('');
    setPassword('');
    setConfirmPassword('');
    setAdminKey('');
    setLocalError(null);
    clearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }
    try {
      if (activeTab === 'student') {
        await registerStudent(fullName, userIdCode, password);
      } else {
        await registerEmployee(fullName, userIdCode, password, adminKey);
      }
      setSuccess(true);
      setTimeout(() => navigate('/login'), 1600);
    } catch {
      // Error displayed from store
    }
  };

  const displayError = localError || error;

  if (success) {
    return (
      <div className="auth-page">
        <ReactiveBg />
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <CheckCircle2 size={44} color="var(--accent-success)" style={{ marginBottom: '12px' }} />
          <h2 style={{ fontSize: '1.3rem', marginBottom: '6px' }}>Account Created</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Redirecting to sign in...
          </p>
        </div>
        <style>{authStyles}</style>
      </div>
    );
  }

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
          <h1 className="auth-logo">Sign Up</h1>
          <p className="auth-subtitle">Student or Employee ID</p>
        </div>

        <div className="tab-switcher">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'student' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('student');
              resetForm();
            }}
          >
            <GraduationCap size={15} /> Student
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'employee' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('employee');
              resetForm();
            }}
          >
            <Briefcase size={15} /> Employee
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setLocalError(null);
                clearError();
              }}
              placeholder="Your full name"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label>{activeTab === 'student' ? 'Student ID' : 'Employee ID'}</label>
            <input
              type="text"
              value={userIdCode}
              onChange={(e) => {
                setUserIdCode(e.target.value);
                setLocalError(null);
                clearError();
              }}
              placeholder={activeTab === 'student' ? 'e.g. 21CS101' : 'e.g. EMP-204'}
              required
              minLength={3}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="pass-wrap">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setLocalError(null);
                  clearError();
                }}
                placeholder="Minimum 6 characters"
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

          <div className="form-group">
            <label>Confirm Password</label>
            <div className="pass-wrap">
              <input
                type={showConfirmPass ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setLocalError(null);
                  clearError();
                }}
                placeholder="Re-enter password"
                required
                minLength={6}
              />
              <button
                type="button"
                className="eye-btn"
                onClick={() => setShowConfirmPass((v) => !v)}
                aria-label={showConfirmPass ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {activeTab === 'employee' && (
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <KeyRound size={14} /> 24-Hour Admin Key
              </label>
              <input
                type="text"
                value={adminKey}
                onChange={(e) => {
                  setAdminKey(e.target.value);
                  setLocalError(null);
                  clearError();
                }}
                placeholder="Obtain today's key from Admin"
                required
              />
            </div>
          )}

          {displayError && <div className="auth-error">{displayError}</div>}

          <button type="submit" className="btn-primary" disabled={isLoading}>
            <UserPlus size={16} />
            {isLoading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already registered? <Link to="/login">Sign In</Link>
        </p>
      </div>

      <style>{authStyles}</style>
    </div>
  );
}

const authStyles = `
  .auth-page { position:relative;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;background:var(--bg-primary);overflow-y:auto; }
  .auth-card { position:relative;z-index:2;background:var(--bg-secondary);border:1px solid var(--border-secondary);border-radius:var(--radius-lg);padding:30px;width:100%;max-width:420px;box-shadow:var(--shadow-lg); }
  .auth-back { display:inline-flex;align-items:center;gap:6px;background:none;border:none;color:var(--text-tertiary);font-size:0.8rem;cursor:pointer;padding:0;margin-bottom:14px;font-family:var(--font-sans); }
  .auth-back:hover { color:var(--text-primary); }
  .auth-header { text-align:center;margin-bottom:18px; }
  .auth-logo-mark { width:40px;height:40px;border-radius:var(--radius-md);background:var(--accent-primary);color:#ffffff;display:inline-flex;align-items:center;justify-content:center;margin-bottom:10px; }
  .auth-logo { font-size:1.45rem;font-weight:800;color:var(--text-primary); }
  .auth-subtitle { font-size:0.84rem;color:var(--text-secondary);margin-top:2px; }
  .auth-form { display:flex;flex-direction:column;gap:12px; }
  .form-group { display:flex;flex-direction:column;gap:5px; }
  .form-group label { font-size:0.78rem;font-weight:600;color:var(--text-secondary); }
  .form-group input { width:100%;padding:10px 14px;background:var(--bg-tertiary);border:1px solid var(--border-primary);border-radius:var(--radius-sm);color:var(--text-primary);font-size:0.9rem;font-family:var(--font-sans);outline:none; }
  .form-group input:focus { border-color:var(--accent-primary); }
  .pass-wrap { position:relative;display:flex;align-items:center; }
  .pass-wrap input { padding-right:40px; }
  .eye-btn { position:absolute;right:10px;background:none;border:none;color:var(--text-secondary);cursor:pointer;display:inline-flex;align-items:center;padding:4px; }
  .eye-btn:hover { color:var(--text-primary); }
  .auth-error { background:var(--bg-tertiary);border-left:3px solid var(--accent-primary);border-top:1px solid var(--border-primary);border-right:1px solid var(--border-primary);border-bottom:1px solid var(--border-primary);color:var(--text-primary);padding:9px 12px;border-radius:var(--radius-sm);font-size:0.82rem; }
  .btn-primary { display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px;background:var(--accent-primary);color:#ffffff;border:none;border-radius:var(--radius-sm);font-size:0.92rem;font-weight:700;cursor:pointer;font-family:var(--font-sans); }
  .btn-primary:hover:not(:disabled) { background:var(--accent-primary-hover); }
  .btn-primary:disabled { opacity:0.6;cursor:not-allowed; }
  .tab-switcher { display:flex;background:var(--bg-tertiary);border:1px solid var(--border-primary);border-radius:var(--radius-sm);padding:3px;margin-bottom:16px; }
  .tab-btn { flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px;background:transparent;border:none;border-radius:4px;color:var(--text-secondary);font-size:0.84rem;font-weight:600;cursor:pointer;font-family:var(--font-sans); }
  .tab-btn.active { background:var(--accent-primary);color:#ffffff; }
  .auth-footer { text-align:center;margin-top:16px;font-size:0.82rem;color:var(--text-secondary); }
  .auth-footer a { color:var(--text-primary);font-weight:700;text-decoration:underline;text-decoration-color:var(--accent-primary);text-underline-offset:3px; }
`;
