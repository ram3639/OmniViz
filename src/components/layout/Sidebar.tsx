/**
 * src/components/layout/Sidebar.tsx
 * ─────────────────────────────────
 * Hover-only auto-expanding navigation rail:
 *   - Compact 56px icon strip by default so workspace & dashboard use full width
 *   - Expands smoothly on hover without shifting layout
 *   - Clean links only: Home, AI, NLP, DSA, DSA Playground, Algo Studio, Quiz, AI Models, Admin, Sign Out
 */

import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Binary,
  Bot,
  Boxes,
  BrainCircuit,
  Code2,
  Cpu,
  FileQuestion,
  LayoutDashboard,
  LogOut,
  Shield,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';

interface SidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

export default function Sidebar(_props: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, isAdmin } = useAuthStore();
  const [hovered, setHovered] = useState(false);

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { path: '/subject/ai', label: 'AI Track', icon: <Bot size={18} /> },
    { path: '/subject/nlp', label: 'NLP Track', icon: <BrainCircuit size={18} /> },
    { path: '/subject/dsa', label: 'DSA Track', icon: <Binary size={18} /> },
    { path: '/playground', label: 'Playground Simulator', icon: <Boxes size={18} /> },
    { path: '/studio', label: 'Algo Studio', icon: <Code2 size={18} /> },
    { path: '/quiz', label: 'Quiz Generator', icon: <FileQuestion size={18} /> },
    { path: '/models', label: 'AI Models', icon: <Cpu size={18} /> },
  ];

  if (isAdmin()) {
    navItems.push({ path: '/admin', label: 'Admin Console', icon: <Shield size={18} /> });
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div
      className="sb-spacer"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <aside className={`sb-rail ${hovered ? 'expanded' : ''}`}>
        <div className="sb-items">
          {navItems.map((item) => {
            const active =
              location.pathname === item.path ||
              (item.path.startsWith('/subject/') &&
                location.pathname.startsWith('/module/') &&
                location.pathname.includes(item.path.split('/subject/')[1]));
            return (
              <button
                type="button"
                key={item.path}
                className={`sb-btn ${active ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
                title={item.label}
              >
                <span className="sb-icon">{item.icon}</span>
                {hovered && <span className="sb-lbl">{item.label}</span>}
              </button>
            );
          })}
        </div>

        <div className="sb-footer">
          <button
            type="button"
            className="sb-btn logout"
            onClick={handleLogout}
            title="Sign Out"
          >
            <span className="sb-icon">
              <LogOut size={18} />
            </span>
            {hovered && <span className="sb-lbl">Sign Out</span>}
          </button>
        </div>
      </aside>

      <style>{`
        .sb-spacer {
          position: relative;
          width: 56px;
          flex-shrink: 0;
          z-index: 40;
        }
        .sb-rail {
          position: absolute;
          top: 0;
          bottom: 0;
          left: 0;
          width: 56px;
          background: var(--bg-secondary);
          border-right: 1px solid var(--border-primary);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 10px 8px;
          transition: width 0.18s ease, box-shadow 0.18s ease;
          overflow: hidden;
        }
        .sb-rail.expanded {
          width: 216px;
          border-right-color: var(--border-secondary);
          box-shadow: var(--shadow-lg);
        }
        .sb-items {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .sb-footer {
          border-top: 1px solid var(--border-primary);
          padding-top: 8px;
        }
        .sb-btn {
          width: 100%;
          height: 38px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0 10px;
          border-radius: var(--radius-sm);
          background: transparent;
          border: 1px solid transparent;
          color: var(--text-secondary);
          font-size: 0.84rem;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
          font-family: var(--font-sans);
          transition: background 0.12s, border-color 0.12s, color 0.12s;
        }
        .sb-btn:hover {
          background: var(--bg-hover);
          color: var(--text-primary);
          border-color: var(--accent-primary);
        }
        .sb-btn.active {
          background: var(--accent-primary);
          color: #ffffff;
          border-color: var(--accent-primary);
        }
        .sb-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: 20px;
        }
        .sb-lbl {
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `}</style>
    </div>
  );
}
