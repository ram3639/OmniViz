/**
 * src/components/dashboard/DashboardPage.tsx
 * ──────────────────────────────────────────
 * Main dashboard showing 3 subject cards (DSA, NLP, AI) with circular
 * 70% Core Mastery meters. Each card shows module count by tier and
 * quick-launch buttons for Custom Algorithm Studio and Quiz Generator.
 * Greeting banner with user name and role badge.
 */

import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useProgressStore } from '../../stores/progressStore';
import { getSubjectModules, getCoreModuleCount } from '../../lib/moduleRegistry';
import MasteryMeter from './MasteryMeter';

const SUBJECTS = [
  {
    key: 'DSA' as const,
    emoji: '📦',
    title: 'Data Structures & Algorithms',
    description: 'Arrays, Trees, Graphs, Sorting, Dynamic Programming',
    color: '#34d399',
  },
  {
    key: 'NLP' as const,
    emoji: '📝',
    title: 'Natural Language Processing',
    description: 'Tokenization, Embeddings, Attention, Transformers',
    color: '#60a5fa',
  },
  {
    key: 'AI' as const,
    emoji: '🤖',
    title: 'Artificial Intelligence',
    description: 'Search, Gradient Descent, Neural Networks, RL',
    color: '#a78bfa',
  },
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { computeCoreMastery } = useProgressStore();

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="dashboard">
      {/* Greeting */}
      <div className="dash-greeting">
        <h1 className="dash-welcome">
          {getTimeGreeting()}, {user?.full_name?.split(' ')[0]} 👋
        </h1>
        <p className="dash-subtitle">
          Continue your learning journey — explore, practice, master.
        </p>
      </div>

      {/* Subject Cards */}
      <div className="dash-subjects">
        {SUBJECTS.map((subject) => {
          const modules = getSubjectModules(subject.key);
          const coreCount = getCoreModuleCount(subject.key);
          const mastery = computeCoreMastery(subject.key);
          const basicCount = modules.filter((m) => m.tier === 'basic').length;
          const enhancedCount = modules.filter((m) => m.tier === 'enhanced').length;
          const advancedCount = modules.filter((m) => m.tier === 'advanced').length;

          return (
            <div
              key={subject.key}
              className="dash-subject-card"
              onClick={() => navigate(`/module/${modules[0]?.id ?? ''}`)}
              style={{ '--card-accent': subject.color } as React.CSSProperties}
            >
              <div className="card-header">
                <div className="card-info">
                  <h2 className="card-title">
                    <span className="card-emoji">{subject.emoji}</span>
                    {subject.title}
                  </h2>
                  <p className="card-desc">{subject.description}</p>
                </div>
                <MasteryMeter
                  percentage={mastery}
                  size={72}
                  label="70% Core Mastery"
                  moduleStats={{ mastered: 0, total: coreCount }}
                />
              </div>

              {/* Tier breakdown */}
              <div className="card-tiers">
                <span className="tier-pill tier-basic">
                  Basic: {basicCount}
                </span>
                <span className="tier-pill tier-enhanced">
                  Enhanced: {enhancedCount}
                </span>
                {advancedCount > 0 && (
                  <span className="tier-pill tier-advanced">
                    Advanced: {advancedCount}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="dash-actions">
        <h3 className="dash-section-title">Quick Actions</h3>
        <div className="dash-action-row">
          <button className="dash-action-btn" onClick={() => navigate('/studio')}>
            <span className="action-emoji">🔬</span>
            <div>
              <p className="action-title">Custom Algorithm Studio</p>
              <p className="action-desc">Write & visualize your own algorithms</p>
            </div>
          </button>
          <button className="dash-action-btn" onClick={() => navigate('/quiz')}>
            <span className="action-emoji">📄</span>
            <div>
              <p className="action-title">Quiz Generator</p>
              <p className="action-desc">Generate quizzes from PDFs or topics</p>
            </div>
          </button>
        </div>
      </div>

      <style>{`
        .dashboard {
          padding: 28px 32px;
          max-width: 960px;
        }
        .dash-greeting { margin-bottom: 28px; }
        .dash-welcome {
          font-size: 1.6rem;
          font-weight: 700;
          margin-bottom: 6px;
        }
        .dash-subtitle {
          color: var(--text-secondary);
          font-size: 0.95rem;
        }
        .dash-subjects {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
          margin-bottom: 32px;
        }
        .dash-subject-card {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-lg);
          padding: 20px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .dash-subject-card:hover {
          border-color: var(--card-accent, var(--accent-primary));
          box-shadow: 0 0 0 1px var(--card-accent, var(--accent-primary));
        }
        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 16px;
          margin-bottom: 14px;
        }
        .card-info { flex: 1; }
        .card-title {
          font-size: 1rem;
          font-weight: 600;
          margin-bottom: 6px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .card-emoji { font-size: 1.2rem; }
        .card-desc {
          color: var(--text-secondary);
          font-size: 0.82rem;
          line-height: 1.4;
        }
        .card-tiers {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }
        .tier-pill {
          font-size: 0.7rem;
          font-weight: 600;
          padding: 3px 8px;
          border-radius: var(--radius-full);
          background: var(--bg-tertiary);
        }
        .tier-basic { color: var(--accent-success); }
        .tier-enhanced { color: var(--accent-primary); }
        .tier-advanced { color: var(--accent-warning); }
        .dash-actions { margin-top: 8px; }
        .dash-section-title {
          font-size: 0.8rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--text-tertiary);
          margin-bottom: 12px;
        }
        .dash-action-row {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 12px;
        }
        .dash-action-btn {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 14px 16px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          cursor: pointer;
          text-align: left;
          font-family: var(--font-sans);
          transition: all 0.2s;
        }
        .dash-action-btn:hover {
          background: var(--bg-hover);
          border-color: var(--accent-primary);
        }
        .action-emoji { font-size: 1.5rem; }
        .action-title {
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 2px;
        }
        .action-desc {
          font-size: 0.78rem;
          color: var(--text-secondary);
        }
      `}</style>
    </div>
  );
}
