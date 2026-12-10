/**
 * src/components/learn/SubjectPage.tsx
 * ────────────────────────────────────
 * Domain hub (DSA / NLP / AI) with:
 *   - On-screen Search bar & Basic / Enhanced / Advanced tier filters
 *   - Candy-Crush Mastery Path + Topic Grid view toggle
 *   - Prerequisite Locks enforced cleanly for student role
 */

import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Binary, Bot, BrainCircuit, CheckCircle2, Circle, CircleDot, LayoutGrid, Lock, Map, Search } from 'lucide-react';
import {
  getCoreModuleCount,
  getModule,
  getSubjectCategories,
  getSubjectModules,
  type SubjectKey,
} from '../../lib/moduleRegistry';
import { useProgressStore } from '../../stores/progressStore';
import { useAuthStore } from '../../stores/authStore';
import MasteryMeter from '../dashboard/MasteryMeter';
import MasteryPath from './MasteryPath';

interface SubjectPageProps {
  subject: SubjectKey;
}

type TierFilter = 'all' | 'basic' | 'enhanced' | 'advanced';

const META: Record<SubjectKey, { title: string; subtitle: string; icon: React.ReactNode }> = {
  DSA: {
    title: 'Data Structures & Algorithms',
    subtitle: 'Sorting, Searching, Linear Structures, Trees, Graphs, DP & Strings.',
    icon: <Binary size={24} />,
  },
  AI: {
    title: 'Artificial Intelligence',
    subtitle: 'Search, Puzzles, Game AI, CSP, Logic, Bayes & Optimization.',
    icon: <Bot size={24} />,
  },
  NLP: {
    title: 'Natural Language Processing',
    subtitle: 'Preprocessing, Embeddings, POS/NER, Parsing & Transformers.',
    icon: <BrainCircuit size={24} />,
  },
};

export default function SubjectPage({ subject }: SubjectPageProps) {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const enforceLocks = user?.role === 'student';

  const [viewMode, setViewMode] = useState<'path' | 'grid'>('path');
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const { computeCoreMastery, getModuleProgress } = useProgressStore();

  const modules = useMemo(() => getSubjectModules(subject), [subject]);
  const categories = useMemo(() => getSubjectCategories(subject), [subject]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories
      .map(({ category, modules: mods }) => ({
        category,
        modules: mods.filter((m) => {
          const matchesTier = tierFilter === 'all' || m.tier === tierFilter;
          const matchesSearch = !q || m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
          return matchesTier && matchesSearch;
        }),
      }))
      .filter((c) => c.modules.length > 0);
  }, [categories, searchQuery, tierFilter]);

  const mastery = computeCoreMastery(subject);
  const coreTotal = getCoreModuleCount(subject);
  const masteredCount = modules.filter((m) => getModuleProgress(m.id)?.status === 'mastered').length;
  const info = META[subject];

  return (
    <div className="sp-root">
      <div className="sp-banner">
        <div className="sp-banner-left">
          <div className="sp-icon-box">{info.icon}</div>
          <div>
            <h1>{info.title}</h1>
            <p>{info.subtitle}</p>
          </div>
        </div>

        <div className="sp-banner-right">
          <MasteryMeter
            percentage={mastery}
            size={70}
            label="Mastery"
            moduleStats={{ mastered: masteredCount, total: coreTotal }}
          />
          <div className="sp-view-switch">
            <button
              type="button"
              className={viewMode === 'path' ? 'active' : ''}
              onClick={() => setViewMode('path')}
            >
              <Map size={14} /> Path
            </button>
            <button
              type="button"
              className={viewMode === 'grid' ? 'active' : ''}
              onClick={() => setViewMode('grid')}
            >
              <LayoutGrid size={14} /> Grid
            </button>
          </div>
        </div>
      </div>

      {/* On-Screen Search + Basic / Enhanced / Advanced Filter Bar */}
      <div className="sp-filter-bar">
        <div className="sp-search-wrap">
          <Search size={15} color="var(--text-tertiary)" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${subject} topics...`}
          />
        </div>

        <div className="sp-tier-filters">
          {(['all', 'basic', 'enhanced', 'advanced'] as TierFilter[]).map((t) => (
            <button
              type="button"
              key={t}
              className={`sp-tier-pill ${tierFilter === t ? 'active' : ''}`}
              onClick={() => setTierFilter(t)}
            >
              {t === 'all' ? 'All Levels' : t.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {filteredCategories.length === 0 ? (
        <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          No topics match your current search or tier filter.
        </div>
      ) : viewMode === 'path' ? (
        <MasteryPath categories={filteredCategories} />
      ) : (
        <div className="sp-grid-wrap">
          {filteredCategories.map(({ category, modules: catMods }) => (
            <div key={category} className="sp-cat-block">
              <h3>{category}</h3>
              <div className="sp-cards">
                {catMods.map((m) => {
                  const status = getModuleProgress(m.id)?.status ?? 'not_started';
                  const unmetPrereqs = enforceLocks
                    ? m.prerequisites.filter((p) => getModuleProgress(p)?.status !== 'mastered')
                    : [];
                  const isLocked = unmetPrereqs.length > 0;
                  const prereqTitles = unmetPrereqs.map((id) => getModule(id)?.title ?? id).join(', ');

                  return (
                    <div
                      key={m.id}
                      className="sp-card"
                      onClick={() => navigate(`/module/${m.id}`)}
                    >
                      <div className="sp-card-top">
                        <strong>{m.title}</strong>
                        <span>{m.tier.toUpperCase()}</span>
                      </div>
                      <p>{isLocked ? `Animate Free · Unlock tests via: ${prereqTitles}` : m.description}</p>
                      <div className={`sp-status ${isLocked ? 'locked' : status}`}>
                        {isLocked ? (
                          <><Lock size={13} /> Tests Locked (Watch Free)</>
                        ) : status === 'mastered' ? (
                          <><CheckCircle2 size={13} color="var(--accent-success)" /> Mastered</>
                        ) : status === 'explored' ? (
                          <><CircleDot size={13} color="var(--accent-warning)" /> Explored</>
                        ) : (
                          <><Circle size={13} /> Not Started</>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <style>{`
        .sp-root { min-height: 100%; max-width: 1220px; margin: 0 auto; }
        .sp-banner {
          display: flex; align-items: center; justify-content: space-between;
          gap: 20px; padding: 18px 28px; background: var(--bg-secondary);
          border: 1px solid var(--border-primary); border-radius: var(--radius-md);
          margin: 18px 24px 0; flex-wrap: wrap;
        }
        .sp-banner-left { display: flex; align-items: center; gap: 14px; flex: 1; min-width: 260px; }
        .sp-icon-box {
          width: 44px; height: 44px; border-radius: var(--radius-md);
          background: var(--bg-tertiary); border: 1px solid var(--border-primary);
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
          color: var(--text-primary);
        }
        .sp-banner-left h1 { font-size: 1.3rem; font-weight: 800; color: var(--text-primary); margin-bottom: 2px; }
        .sp-banner-left p { font-size: 0.84rem; color: var(--text-secondary); }
        .sp-banner-right { display: flex; align-items: center; gap: 16px; }
        .sp-view-switch {
          display: flex; background: var(--bg-tertiary);
          border: 1px solid var(--border-primary); border-radius: var(--radius-sm);
          padding: 3px; gap: 3px;
        }
        .sp-view-switch button {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 6px 12px; border: none; border-radius: 4px;
          background: transparent; color: var(--text-secondary);
          font-size: 0.8rem; font-weight: 600; cursor: pointer;
          font-family: var(--font-sans);
        }
        .sp-view-switch button.active { background: var(--accent-primary); color: #ffffff; }
        .sp-filter-bar {
          display: flex; align-items: center; justify-content: space-between;
          gap: 12px; padding: 12px 28px; background: var(--bg-primary);
          border-bottom: 1px solid var(--border-primary); flex-wrap: wrap;
        }
        .sp-search-wrap {
          display: flex; align-items: center; gap: 8px;
          padding: 7px 12px; background: var(--bg-secondary);
          border: 1px solid var(--border-primary); border-radius: var(--radius-sm);
          min-width: 240px; flex: 1; max-width: 420px;
        }
        .sp-search-wrap input {
          border: none; background: transparent; color: var(--text-primary);
          font-size: 0.84rem; width: 100%; outline: none;
        }
        .sp-tier-filters { display: flex; gap: 6px; flex-wrap: wrap; }
        .sp-tier-pill {
          padding: 6px 12px; border-radius: var(--radius-full);
          background: var(--bg-secondary); border: 1px solid var(--border-primary);
          color: var(--text-secondary); font-size: 0.74rem; font-weight: 700; cursor: pointer;
        }
        .sp-tier-pill:hover { border-color: var(--accent-primary); color: var(--text-primary); }
        .sp-tier-pill.active {
          background: var(--accent-primary); border-color: var(--accent-primary); color: #ffffff;
        }
        .sp-grid-wrap { padding: 24px 28px; display: flex; flex-direction: column; gap: 24px; }
        .sp-cat-block h3 {
          font-size: 0.92rem; font-weight: 700; color: var(--text-primary);
          margin-bottom: 12px; border-left: 3px solid var(--accent-primary); padding-left: 10px;
        }
        .sp-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
        .sp-card {
          background: var(--bg-secondary); border: 1px solid var(--border-primary);
          border-radius: var(--radius-md); padding: 14px; cursor: pointer; transition: border-color 0.15s;
        }
        .sp-card:hover:not(.locked) { border-color: var(--accent-primary); }
        .sp-card.locked { opacity: 0.55; cursor: not-allowed; }
        .sp-card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 6px; }
        .sp-card-top strong { font-size: 0.88rem; color: var(--text-primary); }
        .sp-card-top span {
          font-size: 0.65rem; font-weight: 700; padding: 2px 6px;
          background: var(--bg-tertiary); border-radius: var(--radius-full); color: var(--text-secondary);
        }
        .sp-card p { font-size: 0.78rem; color: var(--text-secondary); margin-bottom: 10px; }
        .sp-status {
          display: inline-flex; align-items: center; gap: 5px;
          font-size: 0.74rem; font-weight: 700; color: var(--text-primary);
        }
        .sp-status.mastered { color: var(--accent-success); }
        .sp-status.explored { color: var(--accent-warning); }
        .sp-status.locked { color: var(--text-tertiary); }
      `}</style>
    </div>
  );
}
