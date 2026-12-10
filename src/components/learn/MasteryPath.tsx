/**
 * src/components/learn/MasteryPath.tsx
 * ────────────────────────────────────
 * Winding Candy-Crush Mastery Path with strict prerequisite locking for students:
 *   - Students cannot open a topic until all prerequisites are mastered
 *   - Admin & Faculty can access all levels unrestricted
 */

import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Compass, Lock, Play } from 'lucide-react';
import { getModule, type ModuleDefinition } from '../../lib/moduleRegistry';
import { useProgressStore } from '../../stores/progressStore';
import { useAuthStore } from '../../stores/authStore';

interface MasteryPathProps {
  categories: { category: string; modules: ModuleDefinition[] }[];
}

export default function MasteryPath({ categories }: MasteryPathProps) {
  const navigate = useNavigate();
  const { getModuleProgress } = useProgressStore();
  const user = useAuthStore((s) => s.user);
  const enforceLocks = user?.role === 'student';

  let globalIndex = 0;
  let foundNextTarget = false;

  return (
    <div className="mp-trail-wrap">
      {categories.map(({ category, modules }) => (
        <section key={category} className="mp-cat-section">
          <div className="mp-cat-banner">
            <span className="mp-cat-dot" />
            <h2>{category}</h2>
            <span className="mp-cat-count">{modules.length} Topics</span>
          </div>

          <div className="mp-winding-list">
            {modules.map((mod, idx) => {
              globalIndex += 1;
              const status = getModuleProgress(mod.id)?.status ?? 'not_started';
              const unmetPrereqs = enforceLocks
                ? mod.prerequisites.filter((preId) => getModuleProgress(preId)?.status !== 'mastered')
                : [];
              const isLocked = unmetPrereqs.length > 0;
              const isNextTarget = !isLocked && !foundNextTarget && status !== 'mastered';
              if (isNextTarget) foundNextTarget = true;

              const waveOffsets = [0, 72, 112, 72, 0, -72, -112, -72];
              const shiftX = waveOffsets[idx % waveOffsets.length];
              const prereqNames = unmetPrereqs.map((id) => getModule(id)?.title ?? id).join(', ');

              return (
                <div
                  key={mod.id}
                  className="mp-node-row"
                  style={{ transform: `translateX(${shiftX}px)` }}
                >
                  {idx > 0 && <div className="mp-connector" />}

                  <div className="mp-node-card-wrap">
                    <button
                      type="button"
                      className={`mp-level-node ${status} ${isNextTarget ? 'next-target' : ''} ${isLocked ? 'tests-locked' : ''}`}
                      onClick={() => navigate(`/module/${mod.id}`)}
                      title={isLocked ? `Animation unlocked · Master ${prereqNames} to unlock tests` : `${mod.title} — ${mod.description}`}
                    >
                      {isNextTarget && <span className="mp-pulse-ring" />}
                      {status === 'mastered' ? (
                        <Check size={20} />
                      ) : status === 'explored' ? (
                        <Compass size={19} />
                      ) : (
                        <span className="mp-level-num">{globalIndex}</span>
                      )}
                    </button>

                    <div
                      className={`mp-node-label-card ${isLocked ? 'tests-locked' : ''}`}
                      onClick={() => navigate(`/module/${mod.id}`)}
                    >
                      <div className="mp-node-top">
                        <span className="mp-node-title">{mod.title}</span>
                        <span className="mp-node-tier">{mod.tier.toUpperCase()}</span>
                      </div>
                      <p className="mp-node-desc">
                        {isLocked ? `Animate Free · Unlock tests via: ${prereqNames}` : mod.description}
                      </p>
                      <div className="mp-node-action">
                        {isLocked ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--text-secondary)' }}>
                            <Play size={11} /> Watch Anim · <Lock size={11} /> Tests Locked
                          </span>
                        ) : (
                          <>
                            {status === 'mastered' ? 'Mastered · Review' : status === 'explored' ? 'In Progress' : isNextTarget ? 'Start Next' : 'Open'}
                            {isNextTarget ? <Play size={12} /> : <ArrowRight size={12} />}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <style>{`
        .mp-trail-wrap {
          display: flex; flex-direction: column; gap: 32px;
          padding: 20px 16px 48px; align-items: center;
        }
        .mp-cat-section {
          width: 100%; max-width: 760px; display: flex;
          flex-direction: column; align-items: center;
        }
        .mp-cat-banner {
          width: 100%; display: flex; align-items: center; gap: 10px;
          padding: 10px 16px; background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-left: 4px solid var(--accent-primary);
          border-radius: var(--radius-sm); margin-bottom: 20px;
        }
        .mp-cat-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent-primary); }
        .mp-cat-banner h2 { font-size: 0.95rem; font-weight: 700; color: var(--text-primary); flex: 1; }
        .mp-cat-count { font-size: 0.72rem; font-weight: 700; color: var(--text-tertiary); font-family: var(--font-mono); }
        .mp-winding-list { display: flex; flex-direction: column; align-items: center; gap: 18px; width: 100%; }
        .mp-node-row { position: relative; display: flex; flex-direction: column; align-items: center; transition: transform 0.2s ease; }
        @media (max-width: 680px) { .mp-node-row { transform: none !important; } }
        .mp-connector { width: 3px; height: 20px; background: var(--border-secondary); margin-bottom: 6px; }
        .mp-node-card-wrap { display: flex; align-items: center; gap: 14px; }
        .mp-level-node {
          position: relative; width: 54px; height: 54px; border-radius: 50%;
          background: var(--bg-secondary); border: 3px solid var(--border-secondary);
          color: var(--text-primary); display: flex; align-items: center; justify-content: center;
          font-weight: 800; font-size: 1rem; font-family: var(--font-mono);
          cursor: pointer; flex-shrink: 0; transition: transform 0.15s, border-color 0.15s;
        }
        .mp-level-node:hover:not(:disabled) { transform: scale(1.08); border-color: var(--accent-primary); }
        .mp-level-node.locked { opacity: 0.45; cursor: not-allowed; }
        .mp-level-node.explored { border-color: var(--accent-warning); color: var(--accent-warning); }
        .mp-level-node.mastered { background: var(--accent-success); border-color: var(--accent-success); color: #ffffff; }
        .mp-level-node.next-target { background: var(--accent-primary); border-color: var(--accent-primary); color: #ffffff; }
        .mp-pulse-ring {
          position: absolute; inset: -6px; border-radius: 50%;
          border: 2px solid var(--accent-primary); animation: pulseRing 1.8s infinite; pointer-events: none;
        }
        .mp-node-label-card {
          width: 300px; background: var(--bg-secondary);
          border: 1px solid var(--border-primary); border-radius: var(--radius-md);
          padding: 10px 14px; cursor: pointer; transition: border-color 0.15s;
        }
        .mp-node-label-card:hover:not(.locked) { border-color: var(--accent-primary); }
        .mp-node-label-card.locked { opacity: 0.52; cursor: not-allowed; }
        .mp-node-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 3px; }
        .mp-node-title { font-size: 0.88rem; font-weight: 700; color: var(--text-primary); }
        .mp-node-tier {
          font-size: 0.64rem; font-weight: 700; padding: 1px 6px;
          border-radius: var(--radius-full); background: var(--bg-tertiary); color: var(--text-secondary);
        }
        .mp-node-desc { font-size: 0.76rem; color: var(--text-secondary); line-height: 1.35; margin-bottom: 6px; }
        .mp-node-action {
          display: inline-flex; align-items: center; gap: 4px;
          font-size: 0.74rem; font-weight: 700; color: var(--text-primary);
        }
      `}</style>
    </div>
  );
}
