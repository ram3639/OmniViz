/**
 * src/components/layout/BottomNav.tsx
 * ───────────────────────────────────
 * Bottom navigation bar for ModulePage using crisp SVG icons.
 */

import { Play, Code2, CheckSquare, ChevronLeft, ChevronRight } from 'lucide-react';

export type ViewTab = 'animate' | 'practice' | 'mastery';

const VIEW_TABS: { key: ViewTab; icon: React.ReactNode; label: string }[] = [
  { key: 'animate', icon: <Play size={15} />, label: 'Animate & Sim' },
  { key: 'practice', icon: <Code2 size={15} />, label: 'Practice IDE' },
  { key: 'mastery', icon: <CheckSquare size={15} />, label: 'Mastery Check' },
];

interface BottomNavProps {
  activeTab: ViewTab;
  onTabChange: (tab: ViewTab) => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export default function BottomNav({
  activeTab,
  onTabChange,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
}: BottomNavProps) {
  return (
    <nav className="bottom-nav">
      <button
        type="button"
        className="bottom-nav-arrow"
        onClick={onPrev}
        disabled={!hasPrev}
        title="Previous Topic"
      >
        <ChevronLeft size={16} />
      </button>

      <div className="bottom-nav-tabs">
        {VIEW_TABS.map((tab) => (
          <button
            type="button"
            key={tab.key}
            className={`bottom-tab ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => onTabChange(tab.key)}
          >
            <span className="bottom-tab-icon">{tab.icon}</span>
            <span className="bottom-tab-label">{tab.label}</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        className="bottom-nav-arrow"
        onClick={onNext}
        disabled={!hasNext}
        title="Next Topic"
      >
        <ChevronRight size={16} />
      </button>

      <style>{`
        .bottom-nav {
          height: var(--bottom-nav-height);
          background: var(--bg-secondary);
          border-top: 1px solid var(--border-primary);
          display: flex;
          align-items: center;
          padding: 0 12px;
          gap: 8px;
          flex-shrink: 0;
        }
        .bottom-nav-arrow {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.15s;
        }
        .bottom-nav-arrow:hover:not(:disabled) {
          background: var(--bg-hover);
          color: var(--text-primary);
          border-color: var(--accent-primary);
        }
        .bottom-nav-arrow:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }
        .bottom-nav-tabs {
          flex: 1;
          display: flex;
          justify-content: center;
          gap: 4px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-sm);
          padding: 3px;
        }
        .bottom-tab {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 5px 16px;
          background: transparent;
          border: none;
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          font-size: 0.82rem;
          font-weight: 500;
          cursor: pointer;
          font-family: var(--font-sans);
          transition: all 0.2s;
        }
        .bottom-tab:hover { color: var(--text-primary); }
        .bottom-tab.active {
          background: var(--accent-primary);
          color: #ffffff;
          font-weight: 600;
        }
        .bottom-tab-icon { display: flex; align-items: center; }
      `}</style>
    </nav>
  );
}
