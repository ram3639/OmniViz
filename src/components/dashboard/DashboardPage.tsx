/**
 * src/components/dashboard/DashboardPage.tsx
 * ──────────────────────────────────────────
 * Clean, decluttered home dashboard:
 *   - 3 concise Subject Cards (AI, NLP, DSA) with accurate MasteryMeters
 *   - Scoreboard & Recent Quiz / Drill Activity section (persisted in SQLite)
 *   - Concise Quick Launch actions (Custom Algo Studio, Quiz Generator, & Admin self-reset)
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Binary,
  Bot,
  Boxes,
  BrainCircuit,
  Code2,
  Cpu,
  FileQuestion,
  RefreshCw,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useProgressStore } from '../../stores/progressStore';
import { getSubjectModules, getCoreModuleCount } from '../../lib/moduleRegistry';
import { progressApi, type QuizScoreRecord } from '../../lib/tauriApi';
import MasteryMeter from './MasteryMeter';

const SUBJECTS = [
  {
    key: 'AI' as const,
    path: '/subject/ai',
    icon: <Bot size={19} />,
    title: 'Artificial Intelligence',
    summary: 'Search, Puzzles, Logic, Bayes & Optimization',
  },
  {
    key: 'NLP' as const,
    path: '/subject/nlp',
    icon: <BrainCircuit size={19} />,
    title: 'Natural Language Processing',
    summary: 'Tokens, Embeddings, Parsing & Transformers',
  },
  {
    key: 'DSA' as const,
    path: '/subject/dsa',
    icon: <Binary size={19} />,
    title: 'Data Structures & Algorithms',
    summary: 'Sorting, Graphs, Trees, DP & Backtracking',
  },
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, sessionToken } = useAuthStore();
  const { computeCoreMastery, setModules, getSubjectModules: getUserProg } = useProgressStore();
  const [scores, setScores] = useState<QuizScoreRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    progressApi
      .getAllProgress(user.id)
      .then((rows) => setModules(rows))
      .catch(() => setModules([]));
    progressApi
      .getUserScores(user.id)
      .then(setScores)
      .catch(() => setScores([]));
  }, [user, setModules]);

  const handleResetOwnProgress = async () => {
    if (!user || !sessionToken) return;
    if (!confirm('Reset all your own course mastery and quiz scores?')) return;
    await progressApi.resetUserProgress(sessionToken, user.id);
    setModules([]);
    setScores([]);
  };

  return (
    <div className="dashboard">
      <div className="dash-greeting">
        <div>
          <h1 className="dash-welcome">
            Welcome, {user?.full_name?.split(' ')[0]}
          </h1>
          <p className="dash-subtitle">
            {user?.reg_no ? `${user.reg_no} · ` : ''}{user?.role === 'faculty' ? 'Employee' : user?.role}
          </p>
        </div>

        {user?.role === 'admin' && (
          <button type="button" className="dash-reset-btn" onClick={handleResetOwnProgress}>
            <RefreshCw size={13} /> Reset My Progress
          </button>
        )}
      </div>

      {/* 3 Domain Cards */}
      <div className="dash-subjects">
        {SUBJECTS.map((subject) => {
          const modules = getSubjectModules(subject.key);
          const coreCount = getCoreModuleCount(subject.key);
          const mastery = computeCoreMastery(subject.key);
          const masteredCount = getUserProg(subject.key).filter((m) => m.status === 'mastered').length;

          return (
            <div
              key={subject.key}
              className="dash-subject-card"
              onClick={() => navigate(subject.path)}
            >
              <div className="card-header">
                <div className="card-info">
                  <h2 className="card-title">
                    <span className="card-icon-wrap">{subject.icon}</span>
                    {subject.title}
                  </h2>
                  <p className="card-desc">{subject.summary}</p>
                </div>
                <MasteryMeter
                  percentage={mastery}
                  size={66}
                  label="Core"
                  moduleStats={{ mastered: masteredCount, total: coreCount }}
                />
              </div>

              <div className="card-footer">
                <span className="tier-pill">{modules.length} topics</span>
                <span className="card-open-link">
                  Open Track <ArrowRight size={13} />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Workspace Tools */}
      <div className="dash-action-row">
        <button type="button" className="dash-action-btn" onClick={() => navigate('/playground')}>
          <span className="action-icon-box"><Boxes size={18} /></span>
          <div>
            <p className="action-title">Playground Simulator</p>
            <p className="action-desc">Test all concepts or draw graphs &amp; trees freely</p>
          </div>
          <ArrowRight size={15} style={{ marginLeft: 'auto', color: 'var(--text-tertiary)' }} />
        </button>
        <button type="button" className="dash-action-btn" onClick={() => navigate('/studio')}>
          <span className="action-icon-box"><Code2 size={18} /></span>
          <div>
            <p className="action-title">Custom Algo Studio</p>
            <p className="action-desc">Run and visualize your own algorithms</p>
          </div>
          <ArrowRight size={15} style={{ marginLeft: 'auto', color: 'var(--text-tertiary)' }} />
        </button>
        <button type="button" className="dash-action-btn" onClick={() => navigate('/quiz')}>
          <span className="action-icon-box"><FileQuestion size={18} /></span>
          <div>
            <p className="action-title">Quiz Generator</p>
            <p className="action-desc">Practice MCQs from topics or PDFs</p>
          </div>
          <ArrowRight size={15} style={{ marginLeft: 'auto', color: 'var(--text-tertiary)' }} />
        </button>
        <button type="button" className="dash-action-btn" onClick={() => navigate('/models')}>
          <span className="action-icon-box"><Cpu size={18} /></span>
          <div>
            <p className="action-title">AI Models</p>
            <p className="action-desc">Install, start, or manage local models</p>
          </div>
          <ArrowRight size={15} style={{ marginLeft: 'auto', color: 'var(--text-tertiary)' }} />
        </button>
      </div>

      {/* Scores Tracker */}
      <div className="dash-scores-card">
        <div className="dash-scores-head">
          <Award size={17} />
          <h3>Recent Scores &amp; Assessments</h3>
          <span className="dash-scores-count">{scores.length} recorded</span>
        </div>
        {scores.length === 0 ? (
          <p className="dash-scores-empty">
            No completed quizzes yet. Finish a Module Mastery Check or Quiz Generator session to log scores here.
          </p>
        ) : (
          <div className="dash-scores-list">
            {scores.map((s) => {
              const pct = Math.round((s.score / Math.max(1, s.total)) * 100);
              return (
                <div key={s.id} className="score-row">
                  <div>
                    <div className="score-topic">{s.topic}</div>
                    <div className="score-meta">
                      {s.source_type.toUpperCase()} · {s.difficulty}
                    </div>
                  </div>
                  <div className="score-badge">
                    {s.score}/{s.total} ({pct}%)
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        .dashboard {
          padding: 24px 28px;
          width: 100%;
          max-width: 1180px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .dash-greeting {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }
        .dash-welcome { font-size: 1.45rem; font-weight: 800; color: var(--text-primary); }
        .dash-subtitle { color: var(--text-secondary); font-size: 0.84rem; font-family: var(--font-mono); }
        .dash-reset-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 12px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          font-size: 0.78rem;
          font-weight: 600;
          cursor: pointer;
        }
        .dash-reset-btn:hover { border-color: var(--accent-primary); }
        .dash-subjects {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 14px;
        }
        .dash-subject-card {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: 18px;
          cursor: pointer;
          transition: border-color 0.15s, transform 0.15s;
        }
        .dash-subject-card:hover {
          border-color: var(--accent-primary);
          transform: translateY(-2px);
        }
        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 12px;
        }
        .card-info { flex: 1; }
        .card-title {
          font-size: 0.98rem;
          font-weight: 700;
          margin-bottom: 4px;
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-primary);
        }
        .card-icon-wrap {
          width: 28px;
          height: 28px;
          border-radius: var(--radius-sm);
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .card-desc { color: var(--text-secondary); font-size: 0.8rem; }
        .card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .tier-pill {
          font-size: 0.72rem;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: var(--radius-full);
          background: var(--bg-tertiary);
          color: var(--text-secondary);
          border: 1px solid var(--border-primary);
        }
        .card-open-link {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--text-primary);
        }
        .dash-action-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 12px;
        }
        .dash-action-btn {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          cursor: pointer;
          text-align: left;
          font-family: var(--font-sans);
        }
        .dash-action-btn:hover { border-color: var(--accent-primary); background: var(--bg-hover); }
        .action-icon-box {
          width: 34px;
          height: 34px;
          border-radius: var(--radius-sm);
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-primary);
          flex-shrink: 0;
        }
        .action-title { font-size: 0.88rem; font-weight: 700; color: var(--text-primary); }
        .action-desc { font-size: 0.76rem; color: var(--text-secondary); }
        .dash-scores-card {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: 16px 18px;
        }
        .dash-scores-head {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
          color: var(--text-primary);
        }
        .dash-scores-head h3 { font-size: 0.94rem; font-weight: 700; flex: 1; }
        .dash-scores-count { font-size: 0.74rem; color: var(--text-tertiary); font-family: var(--font-mono); }
        .dash-scores-empty { font-size: 0.82rem; color: var(--text-tertiary); }
        .dash-scores-list { display: flex; flex-direction: column; gap: 6px; }
        .score-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 9px 12px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
        }
        .score-topic { font-size: 0.84rem; font-weight: 600; color: var(--text-primary); }
        .score-meta { font-size: 0.72rem; color: var(--text-tertiary); font-family: var(--font-mono); }
        .score-badge {
          font-size: 0.78rem;
          font-weight: 700;
          font-family: var(--font-mono);
          padding: 3px 9px;
          border-radius: var(--radius-full);
          border: 1px solid var(--accent-primary);
          color: var(--text-primary);
        }
      `}</style>
    </div>
  );
}
