/**
 * src/components/learn/ModulePage.tsx
 * ───────────────────────────────────
 * Container page for a single curriculum topic. Loads real bundled lesson
 * animations, coding drills, and mastery quizzes via contentLoader.ts.
 * Persists progress into SQLite via progressApi and progressStore.
 */

import { useState, useCallback, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, CircleDot, Circle, Sparkles } from 'lucide-react';
import { getModule, getSubjectModules } from '../../lib/moduleRegistry';
import { loadModuleContent } from '../../lib/contentLoader';
import { useProgressStore } from '../../stores/progressStore';
import { useAuthStore } from '../../stores/authStore';
import { progressApi } from '../../lib/tauriApi';
import BottomNav, { type ViewTab } from '../layout/BottomNav';
import AnimateSimView from './AnimateSimView';
import PracticeIDEView from './PracticeIDEView';
import MasteryCheckView from './MasteryCheckView';

interface ModulePageProps {
  moduleId: string;
}

export default function ModulePage({ moduleId }: ModulePageProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<ViewTab>('animate');
  const [replayTrigger, setReplayTrigger] = useState(0);
  const [drillAttempts, setDrillAttempts] = useState(0);
  const { getModuleProgress, updateModule, setModules } = useProgressStore();
  const user = useAuthStore((s) => s.user);
  const enforceLocks = user?.role === 'student';

  const moduleDef = useMemo(() => getModule(moduleId), [moduleId]);
  const contentPack = useMemo(
    () => (moduleDef ? loadModuleContent(moduleDef) : null),
    [moduleDef]
  );
  const progress = getModuleProgress(moduleId);

  const subjectModules = useMemo(
    () => (moduleDef ? getSubjectModules(moduleDef.subject) : []),
    [moduleDef]
  );
  const moduleIndex = subjectModules.findIndex((m) => m.id === moduleId);
  const prevModule = moduleIndex > 0 ? subjectModules[moduleIndex - 1] : null;
  const nextModule = moduleIndex >= 0 && moduleIndex < subjectModules.length - 1 ? subjectModules[moduleIndex + 1] : null;

  const unmetPrereqs = useMemo(() => {
    if (!moduleDef || !enforceLocks) return [];
    return moduleDef.prerequisites.filter((preId) => {
      const preProg = getModuleProgress(preId);
      return !preProg || preProg.status !== 'mastered';
    });
  }, [moduleDef, enforceLocks, getModuleProgress]);

  useEffect(() => {
    setActiveTab('animate');
    setDrillAttempts(0);
    setReplayTrigger((n) => n + 1);
  }, [moduleId]);

  const ensureProgressEntry = useCallback(
    (patch: Partial<{ status: 'not_started' | 'explored' | 'mastered'; drill_passed: number; quiz_passed: number }>) => {
      if (!moduleDef) return;
      const current = getModuleProgress(moduleId);
      if (current) {
        updateModule(moduleId, patch);
      } else {
        const currentAll = useProgressStore.getState().modules;
        setModules([
          ...currentAll,
          {
            id: `local-${moduleId}`,
            user_id: user?.id ?? '',
            subject: moduleDef.subject,
            module_id: moduleId,
            tier: moduleDef.tier,
            status: patch.status ?? 'not_started',
            sim_checkpoints_done: 0,
            drill_attempts: 0,
            drill_passed: patch.drill_passed ?? 0,
            quiz_passed: patch.quiz_passed ?? 0,
            tested_out: 0,
          },
        ]);
      }
    },
    [moduleDef, moduleId, getModuleProgress, updateModule, setModules, user?.id]
  );

  const handleExplored = useCallback(() => {
    if (!moduleDef) return;
    if (!progress || progress.status === 'not_started') {
      ensureProgressEntry({ status: 'explored' });
      if (user) {
        progressApi.markExplored(user.id, moduleId, moduleDef.subject, moduleDef.tier).catch(() => {});
      }
    }
  }, [moduleDef, moduleId, progress, ensureProgressEntry, user]);

  const handleDrillAttempt = useCallback(() => {
    setDrillAttempts((a) => a + 1);
    if (user && moduleDef) {
      progressApi.recordDrillAttempt(user.id, moduleId, false, moduleDef.subject, moduleDef.tier).catch(() => {});
    }
  }, [user, moduleId, moduleDef]);

  const handleDrillPassed = useCallback(() => {
    ensureProgressEntry({ drill_passed: 1 });
    if (user && moduleDef) {
      progressApi.recordDrillAttempt(user.id, moduleId, true, moduleDef.subject, moduleDef.tier).catch(() => {});
    }
  }, [ensureProgressEntry, user, moduleId, moduleDef]);

  const handleQuizPassed = useCallback(() => {
    ensureProgressEntry({ quiz_passed: 1, status: 'mastered' });
    if (user && moduleDef) {
      progressApi.markMastered(user.id, moduleId, moduleDef.subject, moduleDef.tier).catch(() => {});
    }
  }, [ensureProgressEntry, user, moduleId, moduleDef]);

  if (!moduleDef || !contentPack) {
    return (
      <div style={{ padding: '32px', color: 'var(--text-secondary)' }}>
        <p>Topic "{moduleId}" not found.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          style={{
            marginTop: '12px',
            padding: '8px 14px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-primary)',
            color: 'var(--text-primary)',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const unmetPrereqModules = useMemo(
    () => unmetPrereqs.map((id) => ({ id, title: getModule(id)?.title ?? id })),
    [unmetPrereqs]
  );
  const testsLocked = enforceLocks && unmetPrereqs.length > 0;

  return (
    <div className="module-page">
      <div className="mp-header">
        <button
          type="button"
          className="mp-back"
          onClick={() => navigate(`/subject/${moduleDef.subject.toLowerCase()}`)}
        >
          <ArrowLeft size={14} /> {moduleDef.subject} Mastery Path
        </button>
        <div className="mp-title-row">
          <h1 className="mp-title">{moduleDef.title}</h1>
          <span className="mp-tier">{moduleDef.tier.toUpperCase()}</span>
          <span className="mp-category">{moduleDef.category}</span>
          <span className="mp-status">
            {progress?.status === 'mastered' ? (
              <>
                <CheckCircle2 size={15} color="var(--accent-success)" /> Mastered
              </>
            ) : progress?.status === 'explored' ? (
              <>
                <CircleDot size={15} color="var(--accent-warning)" /> Explored
              </>
            ) : (
              <>
                <Circle size={15} color="var(--text-tertiary)" /> Not Started
              </>
            )}
          </span>
        </div>
        <p className="mp-desc">{moduleDef.description}</p>
        <p className="mp-comedy">
          <Sparkles size={13} />
          <span>Formal Principle: <em>{moduleDef.comedyConcept}</em></span>
        </p>
      </div>

      <div className="mp-content">
        {activeTab === 'animate' && (
          <AnimateSimView
            moduleId={moduleId}
            vizEngine={moduleDef.vizEngine}
            lessonSteps={contentPack.steps}
            lessonFrames={contentPack.frames}
            keyTerms={contentPack.keyTerms}
            replayTrigger={replayTrigger}
            onExplored={handleExplored}
          />
        )}
        {activeTab === 'practice' && (
          <PracticeIDEView
            moduleId={moduleId}
            subject={moduleDef.subject}
            codeAvailable={moduleDef.codeAvailable !== false}
            testsLocked={testsLocked}
            unmetPrereqModules={unmetPrereqModules}
            onNavigateModule={(id) => navigate(`/module/${id}`)}
            drill={contentPack.drill}
            drillAttempts={drillAttempts}
            onAttempt={handleDrillAttempt}
            onDrillPassed={handleDrillPassed}
          />
        )}
        {activeTab === 'mastery' && (
          <MasteryCheckView
            moduleId={moduleId}
            moduleTitle={moduleDef.title}
            subject={moduleDef.subject}
            questions={contentPack.questions}
            simDone={progress?.status === 'explored' || progress?.status === 'mastered'}
            drillDone={moduleDef.codeAvailable === false || progress?.drill_passed === 1}
            quizPassed={progress?.quiz_passed === 1}
            testsLocked={testsLocked}
            unmetPrereqModules={unmetPrereqModules}
            onNavigateModule={(id) => navigate(`/module/${id}`)}
            onQuizPassed={handleQuizPassed}
            onProveIt={handleQuizPassed}
          />
        )}
      </div>

      <BottomNav
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          if (tab === 'animate') {
            setReplayTrigger((n) => n + 1);
          }
        }}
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
          padding: 14px 20px;
          border-bottom: 1px solid var(--border-primary);
          background: var(--bg-secondary);
        }
        .mp-back {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: none;
          border: none;
          color: var(--text-tertiary);
          font-size: 0.8rem;
          cursor: pointer;
          padding: 0;
          margin-bottom: 6px;
          font-family: var(--font-sans);
        }
        .mp-back:hover { color: var(--text-primary); }
        .mp-title-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 4px;
        }
        .mp-title { font-size: 1.25rem; font-weight: 700; color: var(--text-primary); }
        .mp-tier {
          font-size: 0.68rem;
          font-weight: 700;
          padding: 2px 8px;
          background: var(--bg-tertiary);
          border: 1px solid var(--accent-primary);
          color: var(--text-primary);
          border-radius: var(--radius-full);
        }
        .mp-category {
          font-size: 0.75rem;
          color: var(--text-tertiary);
        }
        .mp-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.8rem;
          color: var(--text-secondary);
          margin-left: auto;
        }
        .mp-desc { font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 4px; }
        .mp-comedy {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.8rem;
          color: var(--text-tertiary);
        }
        .mp-nudge {
          margin: 12px 20px;
          padding: 14px 16px;
          background: var(--bg-secondary);
          border: 1px solid var(--accent-warning);
          border-radius: var(--radius-md);
          font-size: 0.88rem;
          color: var(--text-primary);
        }
        .mp-nudge-actions { display: flex; gap: 8px; margin-top: 10px; }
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
          color: #ffffff;
          border-color: var(--accent-primary);
        }
        .mp-nudge-btn.continue {
          background: var(--bg-tertiary);
          color: var(--text-primary);
        }
        .mp-content { flex: 1; overflow-y: auto; }
      `}</style>
    </div>
  );
}
