/**
 * src/components/layout/BottomNav.tsx
 * ───────────────────────────────────
 * Bottom navigation bar for the ModulePage. Toggles between 3 views:
 * "Animate & Sim", "Practice IDE", and "Mastery Check". Also shows
 * Previous/Next module arrows for sequential curriculum navigation.
 */

export type ViewTab = 'animate' | 'practice' | 'mastery';

const VIEW_TABS: { key: ViewTab; emoji: string; label: string }[] = [
  { key: 'animate', emoji: '🎬', label: 'Animate & Sim' },
  { key: 'practice', emoji: '💻', label: 'Practice IDE' },
  { key: 'mastery', emoji: '✅', label: 'Mastery Check' },
];

interface BottomNavProps {
  activeTab: ViewTab;
  onTabChange: (tab: ViewTab) => void;
  /** Navigate to previous module in curriculum order */
  onPrev?: () => void;
  /** Navigate to next module */
  onNext?: () => void;
  /** Whether prev/next are available */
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
      {/* Prev Module */}
      <button
        className="bottom-nav-arrow"
        onClick={onPrev}
        disabled={!hasPrev}
        title="Previous Module"
      >
        ◀
      </button>

      {/* View Tabs */}
      <div className="bottom-nav-tabs">
        {VIEW_TABS.map((tab) => (
          <button
            key={tab.key}
            className={`bottom-tab ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => onTabChange(tab.key)}
          >
            <span className="bottom-tab-emoji">{tab.emoji}</span>
            <span className="bottom-tab-label">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Next Module */}
      <button
        className="bottom-nav-arrow"
        onClick={onNext}
        disabled={!hasNext}
        title="Next Module"
      >
        ▶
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
          font-size: 0.75rem;
          cursor: pointer;
          transition: all 0.15s;
        }
        .bottom-nav-arrow:hover:not(:disabled) {
          background: var(--bg-hover);
          color: var(--text-primary);
        }
        .bottom-nav-arrow:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
        .bottom-nav-tabs {
          flex: 1;
          display: flex;
          justify-content: center;
          gap: 2px;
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
          background: var(--bg-primary);
          color: var(--text-primary);
          font-weight: 600;
        }
        .bottom-tab-emoji { font-size: 0.85rem; }
      `}</style>
    </nav>
  );
}
