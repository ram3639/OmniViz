/**
 * src/components/layout/Header.tsx
 * ────────────────────────────────
 * Top header bar showing the OmniViz logo, subject quick-switcher tabs
 * (DSA / NLP / AI), user avatar + name, settings gear icon, and logout button.
 * Faculty users see a "Projector Mode" toggle. Admin users see an "Admin" link.
 */

import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useSettingsStore } from '../../stores/settingsStore';

const SUBJECT_TABS = [
  { key: 'DSA', emoji: '📦', label: 'DSA' },
  { key: 'NLP', emoji: '📝', label: 'NLP' },
  { key: 'AI', emoji: '🤖', label: 'AI' },
] as const;

interface HeaderProps {
  /** Currently selected subject (optional, for highlighting the tab) */
  activeSubject?: 'DSA' | 'NLP' | 'AI';
  /** Callback when a subject tab is clicked */
  onSubjectChange?: (subject: 'DSA' | 'NLP' | 'AI') => void;
}

export default function Header({ activeSubject, onSubjectChange }: HeaderProps) {
  const { user, logout, isAdmin, isFaculty } = useAuthStore();
  const { theme, setTheme } = useSettingsStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSubjectClick = (subject: 'DSA' | 'NLP' | 'AI') => {
    if (onSubjectChange) {
      onSubjectChange(subject);
    }
  };

  const toggleProjector = () => {
    setTheme(theme === 'dark' ? 'projector' : 'dark');
  };

  return (
    <header className="app-header">
      {/* Logo */}
      <div className="header-logo" onClick={() => navigate('/')}>
        <span className="logo-icon">🧊</span>
        <span className="logo-text">OmniViz</span>
      </div>

      {/* Subject Tabs — only shown on dashboard/module pages */}
      {location.pathname === '/' && (
        <nav className="header-tabs">
          {SUBJECT_TABS.map((tab) => (
            <button
              key={tab.key}
              className={`header-tab ${activeSubject === tab.key ? 'active' : ''}`}
              onClick={() => handleSubjectClick(tab.key)}
            >
              <span className="tab-emoji">{tab.emoji}</span>
              <span className="tab-label">{tab.label}</span>
            </button>
          ))}
        </nav>
      )}

      {/* Right side controls */}
      <div className="header-actions">
        {/* Faculty: Projector Mode toggle */}
        {(isFaculty() || isAdmin()) && (
          <button
            className={`header-btn projector-btn ${theme === 'projector' ? 'active' : ''}`}
            onClick={toggleProjector}
            title={theme === 'projector' ? 'Switch to Dark Mode' : 'Projector Mode'}
          >
            {theme === 'projector' ? '🌙' : '📽️'}
          </button>
        )}

        {/* Admin link */}
        {isAdmin() && (
          <button
            className="header-btn"
            onClick={() => navigate('/admin')}
            title="Admin Panel"
          >
            ⚙️
          </button>
        )}

        {/* User info */}
        <div className="header-user">
          <span className="user-role-badge">
            {user?.role === 'admin' ? '🛡️' : user?.role === 'faculty' ? '🎓' : '📚'}
          </span>
          <span className="user-name">{user?.full_name}</span>
        </div>

        {/* Logout */}
        <button className="header-btn logout-btn" onClick={handleLogout} title="Sign Out">
          ↗️
        </button>
      </div>

      <style>{`
        .app-header {
          height: var(--header-height);
          background: var(--bg-secondary);
          border-bottom: 1px solid var(--border-primary);
          display: flex;
          align-items: center;
          padding: 0 16px;
          gap: 16px;
          flex-shrink: 0;
          z-index: 10;
        }
        .header-logo {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          user-select: none;
        }
        .logo-icon { font-size: 1.4rem; }
        .logo-text {
          font-size: 1.1rem;
          font-weight: 800;
          letter-spacing: -0.5px;
        }
        .header-tabs {
          display: flex;
          gap: 2px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-sm);
          padding: 3px;
          margin-left: auto;
        }
        .header-tab {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          background: transparent;
          border: none;
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          font-size: 0.85rem;
          font-weight: 500;
          cursor: pointer;
          font-family: var(--font-sans);
          transition: all 0.2s;
        }
        .header-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
        .header-tab.active {
          background: var(--bg-primary);
          color: var(--text-primary);
          font-weight: 600;
        }
        .tab-emoji { font-size: 0.9rem; }
        .header-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-left: auto;
        }
        .header-btn {
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          border: 1px solid transparent;
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          font-size: 1rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .header-btn:hover {
          background: var(--bg-hover);
          border-color: var(--border-primary);
        }
        .projector-btn.active {
          background: var(--accent-warning);
          color: var(--text-inverse);
        }
        .header-user {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: var(--radius-sm);
          font-size: 0.85rem;
        }
        .user-role-badge { font-size: 0.9rem; }
        .user-name { color: var(--text-secondary); font-weight: 500; }
        .logout-btn { color: var(--accent-error); }
        .logout-btn:hover { background: rgba(248, 113, 113, 0.1); }
      `}</style>
    </header>
  );
}
