/**
 * src/components/learn/ModulePage.tsx
 * ───────────────────────────────────
 * Container page for a single curriculum module. Loads module metadata
 * from moduleRegistry and content JSON from the content/ directory.
 * Renders BottomNav view tabs and swaps between:
 *   Tab 1: AnimateSimView (visualization + interactive controls)
 *   Tab 2: PracticeIDEView (CodeMirror editor + I/O + hints)
 *   Tab 3: MasteryCheckView (checkpoint quiz)
 * Shows module title, tier badge, and Explored/Mastered status ring.
 * Tracks "explored" state when animation is viewed.
 *
 * Also implements soft prerequisite nudges (PRD §2.2.3):
 * When a student opens an Enhanced module without mastering its Basic
 * prerequisite, shows a non-blocking modal nudge.
 */

import { useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getModule, MODULE_REGISTRY } from '../../lib/moduleRegistry';
import { useProgressStore } from '../../stores/progressStore';
import BottomNav, { type ViewTab } from '../layout/BottomNav';
import AnimateSimView from './AnimateSimView';
import PracticeIDEView from './PracticeIDEView';
import MasteryCheckView from './MasteryCheckView';
import type { VizFrame } from '../../lib/vizFrameTypes';

interface ModulePageProps {
  moduleId: string;
}

export default function ModulePage({ moduleId }: ModulePageProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<ViewTab>('animate');
  const [showPrereqNudge, setShowPrereqNudge] = useState(false);
  const [drillAttempts, setDrillAttempts] = useState(0);
  const { getModuleProgress, updateModule } = useProgressStore();

  const moduleDef = useMemo(() => getModule(moduleId), [moduleId]);
  const progress = getModuleProgress(moduleId);

  // Find prev/next modules in the registry
  const moduleIndex = MODULE_REGISTRY.findIndex((m) => m.id === moduleId);
  const prevModule = moduleIndex > 0 ? MODULE_REGISTRY[moduleIndex - 1] : null;
  const nextModule = moduleIndex < MODULE_REGISTRY.length - 1 ? MODULE_REGISTRY[moduleIndex + 1] : null;

  // Check prerequisite nudge
  const unmetPrereqs = useMemo(() => {
    if (!moduleDef) return [];
    return moduleDef.prerequisites.filter((preId) => {
      const preProg = getModuleProgress(preId);
      return !preProg || preProg.status !== 'mastered';
    });
  }, [moduleDef, getModuleProgress]);

  // Show nudge for enhanced modules with unmet prereqs
  useState(() => {
    if (moduleDef?.tier === 'enhanced' && unmetPrereqs.length > 0) {
      setShowPrereqNudge(true);
    }
  });

  // ── Callbacks ──

  const handleExplored = useCallback(() => {
    if (progress?.status === 'not_started' || !progress) {
      updateModule(moduleId, { status: 'explored' });
    }
  }, [moduleId, progress, updateModule]);

  const handleDrillAttempt = useCallback(() => {
    setDrillAttempts((a) => a + 1);
  }, []);

  const handleDrillPassed = useCallback(() => {
    updateModule(moduleId, { drill_passed: 1 });
  }, [moduleId, updateModule]);

  const handleQuizPassed = useCallback(() => {
    updateModule(moduleId, { quiz_passed: 1, status: 'mastered' });
  }, [moduleId, updateModule]);

  if (!moduleDef) {
    return (
      <div style={{ padding: '32px', color: 'var(--text-secondary)' }}>
        <p>Module "{moduleId}" not found.</p>
        <button onClick={() => navigate('/')} style={{ marginTop: '12px', cursor: 'pointer' }}>
          ← Back to Dashboard
        </button>
      </div>
    );
  }

  const tierColors: Record<string, string> = {
    basic: 'var(--accent-success)',
    enhanced: 'var(--accent-primary)',
    advanced: 'var(--accent-warning)',
  };

  const statusLabel = progress?.status === 'mastered'
    ? '✅ Mastered'
    : progress?.status === 'explored'
    ? '🟡 Explored'
    : '⬜ Not Started';

  // Placeholder: no content yet — empty frames
  const lessonFrames: VizFrame[] = [];

  return (
    <div className="module-page">
      {/* Module header */}
      <div className="mp-header">
        <button className="mp-back" onClick={() => navigate('/')}>
          ← Dashboard
        </button>
        <div className="mp-title-row">
          <h1 className="mp-title">{moduleDef.title}</h1>
          <span className="mp-tier" style={{ color: tierColors[moduleDef.tier] }}>
            {moduleDef.tier.toUpperCase()}
          </span>
          <span className="mp-status">{statusLabel}</span>
        </div>
        <p className="mp-desc">{moduleDef.description}</p>
        <p className="mp-comedy">
          🎭 <em>{moduleDef.comedyConcept}</em>
        </p>
      </div>

      {/* Prerequisite nudge modal */}
      {showPrereqNudge && (
        <div className="mp-nudge">
          <p>
            📌 This module builds on:{' '}
            {unmetPrereqs.map((id) => getModule(id)?.title ?? id).join(', ')}.
          </p>
          <div className="mp-nudge-actions">
            <button
              className="mp-nudge-btn recap"
              onClick={() => {
                setShowPrereqNudge(false);
                if (unmetPrereqs[0]) navigate(`/module/${unmetPrereqs[0]}`);
              }}
            >
              Show Recap
            </button>
            <button
              className="mp-nudge-btn continue"
              onClick={() => setShowPrereqNudge(false)}
            >
              Continue Anyway
            </button>
          </div>
        </div>
      )}

      {/* Tab content */}
      <div className="mp-content">
        {activeTab === 'animate' && (
          <AnimateSimView
            moduleId={moduleId}
            vizEngine={moduleDef.vizEngine}
            lessonFrames={lessonFrames}
            onExplored={handleExplored}
          />
        )}
        {activeTab === 'practice' && (
          <PracticeIDEView
            moduleId={moduleId}
            drillAttempts={drillAttempts}
            onAttempt={handleDrillAttempt}
            onDrillPassed={handleDrillPassed}
          />
        )}
        {activeTab === 'mastery' && (
          <MasteryCheckView
            moduleId={moduleId}
            questions={[]}
            simDone={progress?.status === 'explored' || progress?.status === 'mastered'}
            drillDone={progress?.drill_passed === 1}
            quizPassed={progress?.quiz_passed === 1}
            onQuizPassed={handleQuizPassed}
          />
        )}
      </div>

      {/* Bottom nav */}
      <BottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        hasPrev={!!prevModule}
        hasNext={!!nextModule}
        onPrev={() => prevModule && navigate(`/module/${prevModule.id}`)}
        onNext={() => nextModule && navigate(`/module/${nextModule.id}`)}
      />

      <style>{`
        .module-page {
          display: flex;
          flex-direction: column;
          height: 100%;
        }
        .mp-header {
          padding: 16px 20px;
          border-bottom: 1px solid var(--border-primary);
          background: var(--bg-secondary);
        }
        .mp-back {
          background: none;
          border: none;
          color: var(--text-tertiary);
          font-size: 0.8rem;
          cursor: pointer;
          padding: 0;
          margin-bottom: 8px;
          font-family: var(--font-sans);
        }
        .mp-back:hover { color: var(--accent-primary); }
        .mp-title-row {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 4px;
        }
        .mp-title {
          font-size: 1.3rem;
          font-weight: 700;
        }
        .mp-tier {
          font-size: 0.7rem;
          font-weight: 700;
          padding: 2px 8px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-full);
        }
        .mp-status {
          font-size: 0.78rem;
          color: var(--text-secondary);
          margin-left: auto;
        }
        .mp-desc {
          font-size: 0.85rem;
          color: var(--text-secondary);
          margin-bottom: 2px;
        }
        .mp-comedy {
          font-size: 0.8rem;
          color: var(--text-tertiary);
        }
        .mp-nudge {
          margin: 12px 20px;
          padding: 14px 16px;
          background: rgba(251, 191, 36, 0.08);
          border: 1px solid var(--accent-warning);
          border-radius: var(--radius-md);
          font-size: 0.88rem;
          color: var(--text-primary);
        }
        .mp-nudge-actions {
          display: flex;
          gap: 8px;
          margin-top: 10px;
        }
        .mp-nudge-btn {
          padding: 6px 14px;
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          font-size: 0.82rem;
          cursor: pointer;
          font-family: var(--font-sans);
        }
        .mp-nudge-btn.recap {
          background: var(--accent-primary);
          color: var(--text-inverse);
          border-color: var(--accent-primary);
        }
        .mp-nudge-btn.continue {
          background: var(--bg-tertiary);
          color: var(--text-secondary);
        }
        .mp-content {
          flex: 1;
          overflow-y: auto;
        }
      `}</style>
    </div>
  );
}
