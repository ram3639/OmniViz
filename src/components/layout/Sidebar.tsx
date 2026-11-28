/**
 * src/components/layout/Sidebar.tsx
 * ─────────────────────────────────
 * Left sidebar showing the 3 subject sections (DSA, NLP, AI) as expandable
 * groups. Each group lists its modules with tier badges (Basic/Enhanced/Advanced)
 * and progress rings (empty → dotted/explored → solid/mastered). Clicking a
 * module navigates to its ModulePage.
 */

import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MODULE_REGISTRY, type ModuleDefinition } from '../../lib/moduleRegistry';
import { useProgressStore } from '../../stores/progressStore';

/** Tier badge color mapping */
const TIER_COLORS: Record<string, string> = {
  basic: 'var(--accent-success)',
  enhanced: 'var(--accent-primary)',
  advanced: 'var(--accent-warning)',
};

const SUBJECT_META = [
  { key: 'DSA' as const, emoji: '📦', label: 'Data Structures & Algorithms' },
  { key: 'NLP' as const, emoji: '📝', label: 'Natural Language Processing' },
  { key: 'AI' as const, emoji: '🤖', label: 'Artificial Intelligence' },
];

interface SidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

export default function Sidebar({ collapsed = false, onToggle }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { getModuleProgress } = useProgressStore();
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(
    new Set(['DSA', 'NLP', 'AI'])
  );

  const toggleSubject = (subject: string) => {
    setExpandedSubjects((prev) => {
      const next = new Set(prev);
      if (next.has(subject)) next.delete(subject);
      else next.add(subject);
      return next;
    });
  };

  const getModulesBySubject = (subject: 'DSA' | 'NLP' | 'AI'): ModuleDefinition[] => {
    return MODULE_REGISTRY.filter((m) => m.subject === subject);
  };

  /** Small progress ring SVG for each module */
  const ProgressRing = ({ moduleId }: { moduleId: string }) => {
    const progress = getModuleProgress(moduleId);
    const status = progress?.status ?? 'not_started';
    const r = 8;
    const circumference = 2 * Math.PI * r;

    let strokeColor = 'var(--text-tertiary)';
    let dasharray = `0 ${circumference}`;

    if (status === 'explored') {
      strokeColor = 'var(--accent-warning)';
      dasharray = `${circumference * 0.25} ${circumference * 0.75}`;
    } else if (status === 'mastered') {
      strokeColor = 'var(--accent-success)';
      dasharray = `${circumference} 0`;
    }

    return (
      <svg width="20" height="20" viewBox="0 0 20 20">
        {/* Background ring */}
        <circle cx="10" cy="10" r={r} fill="none" stroke="var(--border-primary)" strokeWidth="2" />
        {/* Progress ring */}
        {status !== 'not_started' && (
          <circle
            cx="10" cy="10" r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeDasharray={dasharray}
            strokeLinecap="round"
            transform="rotate(-90 10 10)"
            style={{ strokeDashoffset: 0, transition: 'stroke-dasharray 0.5s ease' }}
          />
        )}
      </svg>
    );
  };

  if (collapsed) {
    return (
      <aside className="sidebar sidebar-collapsed">
        <button className="sidebar-toggle" onClick={onToggle} title="Expand Sidebar">☰</button>
        {SUBJECT_META.map((s) => (
          <button key={s.key} className="sidebar-icon-btn" title={s.label}>
            {s.emoji}
          </button>
        ))}
        <style>{sidebarStyles}</style>
      </aside>
    );
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="sidebar-title">Curriculum</span>
        {onToggle && (
          <button className="sidebar-toggle" onClick={onToggle} title="Collapse">◀</button>
        )}
      </div>

      <nav className="sidebar-nav">
        {SUBJECT_META.map((subject) => {
          const modules = getModulesBySubject(subject.key);
          const isExpanded = expandedSubjects.has(subject.key);

          return (
            <div key={subject.key} className="sidebar-group">
              <button
                className="sidebar-group-header"
                onClick={() => toggleSubject(subject.key)}
              >
                <span className="group-emoji">{subject.emoji}</span>
                <span className="group-label">{subject.key}</span>
                <span className="group-count">{modules.length}</span>
                <span className={`group-chevron ${isExpanded ? 'expanded' : ''}`}>▸</span>
              </button>

              {isExpanded && (
                <ul className="sidebar-module-list">
                  {modules.map((mod) => {
                    const isActive = location.pathname === `/module/${mod.id}`;
                    return (
                      <li key={mod.id}>
                        <button
                          className={`sidebar-module ${isActive ? 'active' : ''}`}
                          onClick={() => navigate(`/module/${mod.id}`)}
                        >
                          <ProgressRing moduleId={mod.id} />
                          <span className="module-title">{mod.title}</span>
                          <span
                            className="module-tier"
                            style={{ color: TIER_COLORS[mod.tier] }}
                          >
                            {mod.tier[0].toUpperCase()}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Quick actions at bottom */}
      <div className="sidebar-footer">
        <button className="sidebar-quick-btn" onClick={() => navigate('/studio')}>
          🔬 Algorithm Studio
        </button>
        <button className="sidebar-quick-btn" onClick={() => navigate('/quiz')}>
          📄 Quiz Generator
        </button>
      </div>

      <style>{sidebarStyles}</style>
    </aside>
  );
}

const sidebarStyles = `
  .sidebar {
    width: var(--sidebar-width);
    background: var(--bg-secondary);
    border-right: 1px solid var(--border-primary);
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    overflow: hidden;
  }
  .sidebar-collapsed {
    width: 52px;
    align-items: center;
    padding-top: 8px;
    gap: 4px;
  }
  .sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid var(--border-primary);
  }
  .sidebar-title {
    font-size: 0.8rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--text-tertiary);
  }
  .sidebar-toggle {
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    color: var(--text-tertiary);
    cursor: pointer;
    font-size: 0.85rem;
    border-radius: var(--radius-sm);
  }
  .sidebar-toggle:hover { background: var(--bg-hover); color: var(--text-primary); }
  .sidebar-icon-btn {
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-size: 1.1rem;
  }
  .sidebar-icon-btn:hover { background: var(--bg-hover); }
  .sidebar-nav {
    flex: 1;
    overflow-y: auto;
    padding: 8px 0;
  }
  .sidebar-group { margin-bottom: 2px; }
  .sidebar-group-header {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    background: transparent;
    border: none;
    color: var(--text-primary);
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    font-family: var(--font-sans);
    transition: background 0.15s;
  }
  .sidebar-group-header:hover { background: var(--bg-hover); }
  .group-emoji { font-size: 1rem; }
  .group-count {
    font-size: 0.7rem;
    color: var(--text-tertiary);
    background: var(--bg-tertiary);
    padding: 1px 6px;
    border-radius: var(--radius-full);
    margin-left: auto;
  }
  .group-chevron {
    font-size: 0.7rem;
    color: var(--text-tertiary);
    transition: transform 0.2s;
  }
  .group-chevron.expanded { transform: rotate(90deg); }
  .sidebar-module-list {
    list-style: none;
    padding: 0 8px 4px 8px;
  }
  .sidebar-module {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 12px;
    background: transparent;
    border: none;
    border-radius: var(--radius-sm);
    color: var(--text-secondary);
    font-size: 0.82rem;
    cursor: pointer;
    font-family: var(--font-sans);
    transition: all 0.15s;
    text-align: left;
  }
  .sidebar-module:hover { background: var(--bg-hover); color: var(--text-primary); }
  .sidebar-module.active {
    background: var(--bg-active);
    color: var(--text-primary);
    font-weight: 500;
  }
  .module-title { flex: 1; }
  .module-tier {
    font-size: 0.65rem;
    font-weight: 700;
    opacity: 0.7;
  }
  .sidebar-footer {
    border-top: 1px solid var(--border-primary);
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .sidebar-quick-btn {
    width: 100%;
    padding: 8px 12px;
    background: var(--bg-tertiary);
    border: 1px solid var(--border-primary);
    border-radius: var(--radius-sm);
    color: var(--text-secondary);
    font-size: 0.8rem;
    cursor: pointer;
    font-family: var(--font-sans);
    text-align: left;
    transition: all 0.15s;
  }
  .sidebar-quick-btn:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
    border-color: var(--accent-primary);
  }
`;
