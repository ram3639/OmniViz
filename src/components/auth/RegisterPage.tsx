/**
 * src/components/auth/RegisterPage.tsx
 * ────────────────────────────────────
 * Registration form with two tabs: "Student" and "Faculty".
 * Student: name, reg no, email, password.
 * Faculty: name, email, password, faculty registration code.
 * Calls register_student or register_faculty Tauri commands.
 * On success, redirects to login page with a success message.
 */

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';

type TabType = 'student' | 'faculty';

export default function RegisterPage() {
  const [activeTab, setActiveTab] = useState<TabType>('student');
  const [fullName, setFullName] = useState('');
  const [regNo, setRegNo] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [facultyCode, setFacultyCode] = useState('');
  const [success, setSuccess] = useState(false);
  const { registerStudent, registerFaculty, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const resetForm = () => {
    setFullName(''); setRegNo(''); setEmail(''); setPassword(''); setFacultyCode('');
    clearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (activeTab === 'student') {
        await registerStudent(fullName, regNo, email, password);
      } else {
        await registerFaculty(fullName, email, password, facultyCode);
      }
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch {
      // Error handled by store
    }
  };

  if (success) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>✅ Registration Successful!</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Redirecting to login...</p>
        </div>
        <style>{authStyles}</style>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-logo">🧊 OmniViz</h1>
          <p className="auth-subtitle">Create your account</p>
        </div>

        {/* Tab Switcher */}
        <div className="tab-switcher">
          <button
            className={`tab-btn ${activeTab === 'student' ? 'active' : ''}`}
            onClick={() => { setActiveTab('student'); resetForm(); }}
          >
            📚 Student
          </button>
          <button
            className={`tab-btn ${activeTab === 'faculty' ? 'active' : ''}`}
            onClick={() => { setActiveTab('faculty'); resetForm(); }}
          >
            🎓 Faculty
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text" value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name" required autoFocus
            />
          </div>

          {activeTab === 'student' && (
            <div className="form-group">
              <label>Registration Number</label>
              <input
                type="text" value={regNo}
                onChange={(e) => setRegNo(e.target.value)}
                placeholder="e.g. 21CS101"
              />
            </div>
          )}

          <div className="form-group">
            <label>Email</label>
            <input
              type="email" value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email" required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters" required minLength={6}
            />
          </div>

          {activeTab === 'faculty' && (
            <div className="form-group">
              <label>Faculty Registration Code</label>
              <input
                type="text" value={facultyCode}
                onChange={(e) => setFacultyCode(e.target.value)}
                placeholder="Enter code from admin" required
              />
            </div>
          )}

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="btn-primary" disabled={isLoading}>
            {isLoading ? 'Creating account...' : `Register as ${activeTab === 'student' ? 'Student' : 'Faculty'}`}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
      <style>{authStyles}</style>
    </div>
  );
}

const authStyles = `
  .auth-page { display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px; }
  .auth-card { background:var(--bg-secondary);border:1px solid var(--border-primary);border-radius:var(--radius-lg);padding:40px;width:100%;max-width:420px;box-shadow:var(--shadow-lg); }
  .auth-header { text-align:center;margin-bottom:24px; }
  .auth-logo { font-size:2rem;font-weight:800;margin-bottom:8px; }
  .auth-subtitle { color:var(--text-secondary);font-size:0.9rem; }
  .auth-form { display:flex;flex-direction:column;gap:14px; }
  .form-group { display:flex;flex-direction:column;gap:6px; }
  .form-group label { font-size:0.85rem;font-weight:500;color:var(--text-secondary); }
  .form-group input { padding:10px 14px;background:var(--bg-tertiary);border:1px solid var(--border-primary);border-radius:var(--radius-sm);color:var(--text-primary);font-size:0.95rem;font-family:var(--font-sans);outline:none;transition:border-color 0.2s; }
  .form-group input:focus { border-color:var(--accent-primary); }
  .form-group input::placeholder { color:var(--text-tertiary); }
  .auth-error { background:rgba(248,113,113,0.1);border:1px solid var(--accent-error);color:var(--accent-error);padding:10px 14px;border-radius:var(--radius-sm);font-size:0.85rem; }
  .btn-primary { padding:12px;background:var(--accent-primary);color:#0f1117;border:none;border-radius:var(--radius-sm);font-size:0.95rem;font-weight:600;cursor:pointer;transition:opacity 0.2s;font-family:var(--font-sans); }
  .btn-primary:hover { opacity:0.9; }
  .btn-primary:disabled { opacity:0.5;cursor:not-allowed; }
  .tab-switcher { display:grid;grid-template-columns:1fr 1fr;gap:4px;background:var(--bg-tertiary);border-radius:var(--radius-sm);padding:4px;margin-bottom:20px; }
  .tab-btn { padding:10px;background:transparent;border:none;border-radius:var(--radius-sm);color:var(--text-secondary);font-size:0.9rem;cursor:pointer;font-family:var(--font-sans);transition:all 0.2s; }
  .tab-btn.active { background:var(--bg-primary);color:var(--text-primary);font-weight:600; }
  .auth-footer { text-align:center;margin-top:20px;font-size:0.85rem;color:var(--text-secondary); }
  .auth-footer a { color:var(--accent-primary);font-weight:500; }
`;
