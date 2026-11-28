/**
 * src/components/editor/HintSolutionTabs.tsx
 * ──────────────────────────────────────────
 * Effort-gated hint and solution panel. Tabs unlock progressively
 * based on drill_attempts count from progressStore:
 *   Attempt 1 fail → "Visual Trace" tab (highlight diverging VIZ_FRAME)
 *   Attempt 2 fail → "Hint" tab (AI Tutor conceptual nudge)
 *   Attempt 3 fail → "Scaffold" tab (partial code scaffold)
 *   Attempt 4+ → "Solution" tab (full solution + spawns Variant Drill)
 * Each locked tab shows a lock icon with "Run your code X more time(s)".
 */

import { HINT_THRESHOLDS } from '../../lib/constants';

interface HintTab {
  key: string;
  label: string;
  emoji: string;
  threshold: number;
  content: string;
}

interface HintSolutionTabsProps {
  /** Number of failed attempts so far */
  attempts: number;
  /** Visual trace hint text */
  visualTrace?: string;
  /** AI conceptual nudge text */
  aiHint?: string;
  /** Partial code scaffold */
  scaffold?: string;
  /** Full solution code */
  solution?: string;
  /** Callback when viewing full solution (triggers variant drill) */
  onViewSolution?: () => void;
}

export default function HintSolutionTabs({
  attempts,
  visualTrace = 'No visual trace available yet.',
  aiHint = 'AI hint will appear after more attempts.',
  scaffold = '// Scaffold code not available yet.',
  solution = '// Full solution not available yet.',
  onViewSolution,
}: HintSolutionTabsProps) {
  const tabs: HintTab[] = [
    { key: 'trace', label: 'Visual Trace', emoji: '🔍', threshold: HINT_THRESHOLDS.VISUAL_TRACE, content: visualTrace },
    { key: 'hint', label: 'Hint', emoji: '💡', threshold: HINT_THRESHOLDS.AI_NUDGE, content: aiHint },
    { key: 'scaffold', label: 'Scaffold', emoji: '🏗️', threshold: HINT_THRESHOLDS.SCAFFOLD, content: scaffold },
    { key: 'solution', label: 'Solution', emoji: '✅', threshold: HINT_THRESHOLDS.FULL_SOLUTION, content: solution },
  ];

  return (
    <div className="hint-tabs">
      <div className="hint-tabs-header">
        <span className="hint-title">Help & Hints</span>
        <span className="hint-attempts">{attempts} attempt{attempts !== 1 ? 's' : ''}</span>
      </div>

      <div className="hint-tabs-content">
        {tabs.map((tab) => {
          const isUnlocked = attempts >= tab.threshold;
          const remaining = tab.threshold - attempts;

          return (
            <div key={tab.key} className={`hint-tab-item ${isUnlocked ? 'unlocked' : 'locked'}`}>
              <div className="hint-tab-label">
                <span>{tab.emoji} {tab.label}</span>
                {!isUnlocked && (
                  <span className="hint-lock">
                    🔒 Run {remaining} more time{remaining !== 1 ? 's' : ''}
                  </span>
                )}
              </div>

              {isUnlocked && (
                <div className="hint-tab-body">
                  {tab.key === 'solution' ? (
                    <div>
                      <pre className="hint-code">{tab.content}</pre>
                      {onViewSolution && (
                        <p className="hint-variant-note">
                          ⚡ Viewing the solution will generate a <strong>Variant Drill</strong> to confirm understanding.
                        </p>
                      )}
                    </div>
                  ) : tab.key === 'scaffold' ? (
                    <pre className="hint-code">{tab.content}</pre>
                  ) : (
                    <p className="hint-text">{tab.content}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <style>{`
        .hint-tabs {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          overflow: hidden;
        }
        .hint-tabs-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 12px;
          border-bottom: 1px solid var(--border-primary);
        }
        .hint-title {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-secondary);
        }
        .hint-attempts {
          font-size: 0.72rem;
          color: var(--text-tertiary);
          font-family: var(--font-mono);
        }
        .hint-tabs-content { padding: 6px; }
        .hint-tab-item {
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          margin-bottom: 4px;
          overflow: hidden;
        }
        .hint-tab-item.locked { opacity: 0.5; }
        .hint-tab-label {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 10px;
          font-size: 0.8rem;
          font-weight: 500;
          color: var(--text-secondary);
          background: var(--bg-tertiary);
        }
        .hint-lock {
          font-size: 0.7rem;
          color: var(--text-tertiary);
        }
        .hint-tab-body { padding: 10px; }
        .hint-text {
          font-size: 0.82rem;
          color: var(--text-primary);
          line-height: 1.5;
        }
        .hint-code {
          font-family: var(--font-mono);
          font-size: 0.8rem;
          background: var(--bg-primary);
          padding: 10px;
          border-radius: var(--radius-sm);
          overflow-x: auto;
          color: var(--text-primary);
          white-space: pre-wrap;
          margin: 0;
        }
        .hint-variant-note {
          font-size: 0.75rem;
          color: var(--accent-warning);
          margin-top: 8px;
        }
      `}</style>
    </div>
  );
}
