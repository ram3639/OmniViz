/**
 * src/components/editor/HintSolutionTabs.tsx
 * ──────────────────────────────────────────
 * Effort- and verification-gated hint & solution panel:
 *   - Admin / Faculty (`isPrivileged`): all tabs + Solution unlocked immediately.
 *   - Student: Visual Trace / Hint / Scaffold unlock progressively on genuine runs;
 *     Full Solution stays locked until `codeVerified` confirms real code effort
 *     (model + structural check — prevents 4-empty-click bypasses).
 */

import { CheckCircle2, Hammer, Lightbulb, Lock, Search, ShieldCheck, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { HINT_THRESHOLDS } from '../../lib/constants';

interface HintTab {
  key: string;
  label: string;
  icon: ReactNode;
  threshold: number;
  content: string;
}

interface HintSolutionTabsProps {
  attempts: number;
  visualTrace?: string;
  aiHint?: string;
  scaffold?: string;
  solution?: string;
  isPrivileged?: boolean;
  codeVerified?: boolean;
  verificationFeedback?: string | null;
  onViewSolution?: () => void;
}

export default function HintSolutionTabs({
  attempts,
  visualTrace = 'Step through Animate & Sim to inspect state updates.',
  aiHint = 'Check loop invariants and boundary conditions.',
  scaffold = '// Write core loop / state transition here.',
  solution = '// Solution unavailable.',
  isPrivileged = false,
  codeVerified = false,
  verificationFeedback = null,
  onViewSolution,
}: HintSolutionTabsProps) {
  const tabs: HintTab[] = [
    { key: 'trace', label: 'Visual Trace', icon: <Search size={13} />, threshold: HINT_THRESHOLDS.VISUAL_TRACE, content: visualTrace },
    { key: 'hint', label: 'Hint', icon: <Lightbulb size={13} />, threshold: HINT_THRESHOLDS.AI_NUDGE, content: aiHint },
    { key: 'scaffold', label: 'Scaffold', icon: <Hammer size={13} />, threshold: HINT_THRESHOLDS.SCAFFOLD, content: scaffold },
    { key: 'solution', label: 'Solution', icon: <CheckCircle2 size={13} />, threshold: HINT_THRESHOLDS.FULL_SOLUTION, content: solution },
  ];

  return (
    <div className="hint-tabs">
      <div className="hint-tabs-header">
        <span className="hint-title">Hints &amp; Reference</span>
        <span className="hint-attempts">
          {isPrivileged ? (
            <span className="inline-flex items-center gap-1">
              <ShieldCheck size={12} /> Faculty / Admin Access
            </span>
          ) : (
            `${attempts} run${attempts !== 1 ? 's' : ''} · ${codeVerified ? 'Attempt verified' : 'Code verification required for solution'}`
          )}
        </span>
      </div>

      {verificationFeedback && (
        <div className="hint-verify-note">{verificationFeedback}</div>
      )}

      <div className="hint-tabs-content">
        {tabs.map((tab) => {
          const isSolution = tab.key === 'solution';
          const isUnlocked = isPrivileged
            ? true
            : isSolution
            ? codeVerified && attempts >= 1
            : attempts >= tab.threshold;

          const lockText = isSolution
            ? 'Write a genuine code attempt and click Verify Code'
            : `Run ${Math.max(1, tab.threshold - attempts)} more time${tab.threshold - attempts !== 1 ? 's' : ''}`;

          return (
            <div key={tab.key} className={`hint-tab-item ${isUnlocked ? 'unlocked' : 'locked'}`}>
              <div className="hint-tab-label">
                <span className="inline-flex items-center gap-1">{tab.icon} {tab.label}</span>
                {!isUnlocked && (
                  <span className="hint-lock inline-flex items-center gap-1">
                    <Lock size={11} /> {lockText}
                  </span>
                )}
              </div>

              {isUnlocked && (
                <div className="hint-tab-body">
                  {isSolution ? (
                    <div>
                      <pre className="hint-code">{tab.content}</pre>
                      {onViewSolution && !isPrivileged && (
                        <p className="hint-variant-note flex items-center gap-1.5">
                          <Zap size={13} /> Reference solution unlocked after code verification.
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
          gap: 10px;
          flex-wrap: wrap;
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
        .hint-verify-note {
          padding: 8px 12px;
          font-size: 0.78rem;
          color: var(--text-primary);
          background: var(--bg-tertiary);
          border-bottom: 1px solid var(--border-primary);
          border-left: 3px solid var(--accent-primary);
        }
        .hint-tabs-content { padding: 6px; }
        .hint-tab-item {
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          margin-bottom: 4px;
          overflow: hidden;
        }
        .hint-tab-item.locked { opacity: 0.65; }
        .hint-tab-label {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 10px;
          font-size: 0.8rem;
          font-weight: 500;
          color: var(--text-secondary);
          background: var(--bg-tertiary);
          gap: 8px;
          flex-wrap: wrap;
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
          border: 1px solid var(--border-primary);
        }
        .hint-variant-note {
          margin-top: 8px;
          font-size: 0.75rem;
          color: var(--text-secondary);
          padding: 6px 10px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-sm);
        }
      `}</style>
    </div>
  );
}
