/**
 * src/components/landing/LandingPage.tsx
 * ──────────────────────────────────────
 * Clean centered landing experience with NO top navigation bar:
 *   - Floating minimal Dark / Projector toggle at top-right corner
 *   - Center hero: OMNIVIZ STUDIO + smooth "See every algorithm" tagline + Login / Sign Up + Preview Animation
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, Moon, Presentation, RotateCcw, UserPlus } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import ReactiveBg from '../common/ReactiveBg';

const TAGLINE_WORDS = ['See', 'every', 'algorithm'];

function SmoothSplitText({ words }: { words: string[] }) {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    setVisibleCount(0);
    const id = window.setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= words.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 1;
      });
    }, 150);
    return () => window.clearInterval(id);
  }, [words]);

  return (
    <span className="lp-split-wrap" aria-label={words.join(' ')}>
      {words.map((word, idx) => (
        <span
          key={word}
          className={`lp-split-word ${idx < visibleCount ? 'in' : ''}`}
          style={{ transitionDelay: `${idx * 70}ms` }}
        >
          {word}
        </span>
      ))}
    </span>
  );
}

const DEMO_FRAMES = [
  { arr: [42, 17, 58, 9, 31, 24], pair: [0, 1], label: 'Compare 42 > 17' },
  { arr: [17, 42, 58, 9, 31, 24], pair: [2, 3], label: 'Swap -> [17, 42, 9, 58, 31, 24]' },
  { arr: [17, 42, 9, 58, 31, 24], pair: [3, 4], label: 'Compare 58 > 31' },
  { arr: [17, 9, 42, 31, 58, 24], pair: [4, 5], label: 'Swap -> advancing pass' },
  { arr: [9, 17, 24, 31, 42, 58], pair: [0, 5], label: 'Sorted Output Ready' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { theme, setTheme } = useSettingsStore();
  const [demoStep, setDemoStep] = useState(0);
  const [demoRunId, setDemoRunId] = useState(0);

  useEffect(() => {
    setDemoStep(0);
    const t = window.setInterval(() => {
      setDemoStep((s) => {
        if (s + 1 >= DEMO_FRAMES.length) {
          window.clearInterval(t);
          return s;
        }
        return s + 1;
      });
    }, 1500);
    return () => window.clearInterval(t);
  }, [demoRunId]);

  const curDemo = DEMO_FRAMES[demoStep];
  const demoFinished = demoStep >= DEMO_FRAMES.length - 1;

  return (
    <div className="lp-root">
      <ReactiveBg />

      <div className="lp-floating-switch">
        <button
          type="button"
          className="lp-switch-pill"
          onClick={() => setTheme(theme === 'dark' ? 'projector' : 'dark')}
          title="Switch Dark / Projector Mode"
        >
          {theme === 'dark' ? <Moon size={14} /> : <Presentation size={14} />}
          <span>{theme === 'dark' ? 'Dark' : 'Projector'}</span>
        </button>
      </div>

      <main className="lp-main">
        <section className="lp-hero">
          <div className="lp-hero-copy">
            <h1 className="lp-title">OMNIVIZ STUDIO</h1>
            <p className="lp-tagline">
              <SmoothSplitText words={TAGLINE_WORDS} />
            </p>
            <div className="lp-cta-row">
              <button type="button" className="lp-cta primary" onClick={() => navigate('/login')}>
                <LogIn size={16} /> Login
              </button>
              <button type="button" className="lp-cta secondary" onClick={() => navigate('/register')}>
                <UserPlus size={16} /> Sign Up
              </button>
            </div>
          </div>

          <div className="lp-preview-card">
            <div className="lp-preview-top">
              <span className="lp-preview-dot" />
              <span className="lp-preview-title">PREVIEW ANIMATION</span>
              {demoFinished && (
                <button
                  type="button"
                  className="lp-replay-btn"
                  onClick={() => setDemoRunId((r) => r + 1)}
                  title="Replay single preview run"
                >
                  <RotateCcw size={12} /> Replay
                </button>
              )}
            </div>
            <div className="lp-bars">
              {curDemo.arr.map((val, idx) => {
                const isPair = curDemo.pair.includes(idx);
                return (
                  <div key={idx} className="lp-bar-col">
                    <div
                      className={`lp-bar ${isPair ? 'active' : ''}`}
                      style={{ height: `${Math.round((val / 64) * 140) + 28}px` }}
                    >
                      <span>{val}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="lp-preview-caption">{curDemo.label}</div>
          </div>
        </section>
      </main>

      <style>{`
        .lp-root {
          position: relative; min-height: 100vh;
          display: flex; flex-direction: column;
          background: var(--bg-primary); color: var(--text-primary);
          overflow-y: auto;
        }
        .lp-floating-switch {
          position: fixed; top: 18px; right: 22px; z-index: 5;
        }
        .lp-switch-pill {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 7px 14px; border-radius: var(--radius-full);
          background: var(--bg-secondary); border: 1px solid var(--border-secondary);
          color: var(--text-primary); font-size: 0.78rem; font-weight: 600;
          cursor: pointer; font-family: var(--font-sans);
        }
        .lp-switch-pill:hover { border-color: var(--accent-primary); }
        .lp-main {
          position: relative; z-index: 2; flex: 1;
          display: flex; align-items: center; justify-content: center;
          padding: 40px 32px;
        }
        .lp-hero {
          width: 100%; max-width: 1060px; margin: 0 auto;
          display: grid; grid-template-columns: 1.05fr 0.95fr;
          gap: 48px; align-items: center;
        }
        @media (max-width: 860px) { .lp-hero { grid-template-columns: 1fr; text-align: center; } .lp-cta-row { justify-content: center; } .lp-split-wrap { justify-content: center; } }
        .lp-title {
          font-size: clamp(2.8rem, 5.8vw, 4.4rem);
          font-weight: 900; line-height: 1.02; letter-spacing: -1.5px;
          color: var(--text-primary); margin-bottom: 14px;
          border-left: 6px solid var(--accent-primary); padding-left: 18px;
        }
        .lp-tagline {
          font-size: clamp(1.25rem, 2.3vw, 1.65rem); font-weight: 600;
          color: var(--text-secondary); margin-bottom: 30px; min-height: 2em;
        }
        .lp-split-wrap { display: flex; flex-wrap: wrap; gap: 0 10px; }
        .lp-split-word {
          display: inline-block; opacity: 0; transform: translateY(12px);
          transition: opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1),
                      transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .lp-split-word.in { opacity: 1; transform: translateY(0); }
        .lp-cta-row { display: flex; flex-wrap: wrap; gap: 12px; }
        .lp-cta {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 13px 28px; border-radius: var(--radius-sm);
          font-size: 0.95rem; font-weight: 700; cursor: pointer;
          border: 1px solid transparent; font-family: var(--font-sans);
          transition: transform 0.15s ease, background-color 0.15s ease;
        }
        .lp-cta:hover { transform: translateY(-1px); }
        .lp-cta.primary { background: var(--accent-primary); color: #ffffff; }
        .lp-cta.primary:hover { background: var(--accent-primary-hover); }
        .lp-cta.secondary {
          background: var(--bg-secondary); color: var(--text-primary);
          border-color: var(--border-secondary);
        }
        .lp-cta.secondary:hover { border-color: var(--accent-primary); }
        .lp-preview-card {
          background: var(--bg-secondary); border: 1px solid var(--border-secondary);
          border-radius: var(--radius-lg); padding: 22px; box-shadow: var(--shadow-lg);
        }
        .lp-preview-top { display: flex; align-items: center; gap: 8px; margin-bottom: 18px; }
        .lp-preview-dot {
          width: 9px; height: 9px; border-radius: 50%;
          background: var(--accent-primary);
        }
        .lp-replay-btn {
          margin-left: auto;
          display: inline-flex; align-items: center; gap: 4px;
          padding: 3px 9px; border-radius: var(--radius-sm);
          background: var(--bg-tertiary); border: 1px solid var(--border-secondary);
          color: var(--text-primary); font-size: 0.72rem; font-weight: 600; cursor: pointer;
        }
        .lp-replay-btn:hover { border-color: var(--accent-primary); }
        .lp-preview-title {
          font-size: 0.72rem; font-weight: 700; letter-spacing: 0.8px;
          color: var(--text-tertiary); font-family: var(--font-mono);
        }
        .lp-bars {
          height: 190px; display: flex; align-items: flex-end; gap: 10px;
          padding: 16px 14px 10px; background: var(--bg-primary);
          border: 1px solid var(--border-primary); border-radius: var(--radius-md);
        }
        .lp-bar-col { flex: 1; display: flex; justify-content: center; align-items: flex-end; height: 100%; }
        .lp-bar {
          width: 100%; border-radius: 6px 6px 2px 2px;
          background: var(--bg-tertiary); border: 1px solid var(--border-secondary);
          display: flex; align-items: flex-start; justify-content: center;
          padding-top: 7px; font-family: var(--font-mono); font-size: 0.8rem;
          font-weight: 700; color: var(--text-primary); transition: all 0.35s ease;
        }
        .lp-bar.active { background: var(--accent-primary); border-color: var(--accent-primary); color: #ffffff; }
        .lp-preview-caption {
          margin-top: 14px; font-family: var(--font-mono); font-size: 0.8rem; color: var(--text-secondary);
        }
      `}</style>
    </div>
  );
}
