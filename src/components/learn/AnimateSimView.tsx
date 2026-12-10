/**
 * src/components/learn/AnimateSimView.tsx
 * ───────────────────────────────────────
 * Single-screen side-by-side layout:
 *   - Left: VizCanvas + Playback Controls ALWAYS visible in one viewport (zero scrolling needed)
 *   - Right: Current Step Explanation + Clean tab switch between "Step-by-Step Trace" and
 *     "Academic Concept & Formal Analysis"
 *   - Strictly NO autoplay: loads Frame 1 ready for user Play/Step
 */

import { useEffect, useRef, useState } from 'react';
import { BookOpen, Film, ListChecks } from 'lucide-react';
import { VizCanvas } from '../viz';
import VizControls from '../viz/VizControls';
import MascotRive from '../viz/MascotRive';
import { useVizPlayer } from '../../hooks/useVizPlayer';
import type { VizFrame, VizEngine } from '../../lib/vizFrameTypes';
import type { KeyTermDef, LessonStep } from '../../lib/contentLoader';

interface AnimateSimViewProps {
  moduleId: string;
  vizEngine: VizEngine;
  lessonSteps?: LessonStep[];
  lessonFrames: VizFrame[];
  keyTerms?: KeyTermDef[];
  replayTrigger?: number;
  onExplored?: () => void;
}

export default function AnimateSimView({
  moduleId,
  vizEngine,
  lessonSteps = [],
  lessonFrames,
  keyTerms = [],
  replayTrigger = 0,
  onExplored,
}: AnimateSimViewProps) {
  const player = useVizPlayer();
  const exploredRef = useRef(false);
  const [infoTab, setInfoTab] = useState<'steps' | 'concept'>('steps');

  // Load initial frame cleanly WITHOUT autoplaying
  useEffect(() => {
    exploredRef.current = false;
    if (lessonFrames.length > 0) {
      player.loadFrames(lessonFrames);
    }
  }, [moduleId, lessonFrames, replayTrigger]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!exploredRef.current && player.totalFrames > 0 && player.progress >= 50) {
      exploredRef.current = true;
      onExplored?.();
    }
  }, [player.progress, player.totalFrames, onExplored]);

  return (
    <div className="asv-split">
      {/* Left Stage: Canvas + Controls fit inside one screen */}
      <div className="asv-stage-col">
        <div style={{ position: 'relative' }}>
          <VizCanvas
            frame={player.currentFrame}
            engineOverride={vizEngine}
            minHeight={260}
          />
          <MascotRive
            state={player.currentFrame?.mascot_state ?? 'idle'}
            visible={player.state !== 'stopped' || player.currentFrameIndex > 0}
          />
        </div>

        <VizControls
          state={player.state}
          currentFrame={player.currentFrameIndex}
          totalFrames={player.totalFrames}
          speed={player.speed}
          progress={player.progress}
          onPlay={player.play}
          onPause={player.pause}
          onStepForward={player.stepForward}
          onStepBack={player.stepBack}
          onSeek={player.seekToFrame}
          onSpeedChange={player.setSpeed}
        />
      </div>

      {/* Right Column: Current Step + Switchable Trace Steps / Academic Concepts */}
      <div className="asv-info-col">
        <div className="asv-lesson-text">
          <div className="asv-box-head">
            <Film size={15} />
            <span>Step {player.currentFrameIndex + 1} / {Math.max(1, player.totalFrames)}</span>
            {player.currentFrame?.action && (
              <span className="asv-op-badge">{player.currentFrame.action}</span>
            )}
          </div>
          <p>{player.currentFrame?.caption ?? 'Click Play or Step Forward to inspect each execution state.'}</p>
        </div>

        <div className="asv-terms-box">
          <div className="asv-panel-tabs">
            <button
              type="button"
              className={`asv-panel-tab ${infoTab === 'steps' ? 'active' : ''}`}
              onClick={() => setInfoTab('steps')}
            >
              <ListChecks size={13} /> Step-by-Step Trace ({lessonFrames.length})
            </button>
            <button
              type="button"
              className={`asv-panel-tab ${infoTab === 'concept' ? 'active' : ''}`}
              onClick={() => setInfoTab('concept')}
            >
              <BookOpen size={13} /> Academic Theory
            </button>
          </div>

          {infoTab === 'steps' ? (
            <div className="asv-terms-list">
              {lessonFrames.map((f, idx) => (
                <div
                  key={idx}
                  className={`asv-term-row ${idx === player.currentFrameIndex ? 'active-step' : ''}`}
                  onClick={() => player.seekToFrame(idx)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="asv-term-title">
                    <span>Step {idx + 1}</span>
                    <span className="asv-mini-op">{f.action}</span>
                  </div>
                  <p className="asv-step-body">{f.caption || `Operation: ${f.action}`}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="asv-terms-list">
              {lessonSteps.map((s) => (
                <div key={`concept-${s.step}`} className="asv-term-row">
                  <div className="asv-term-title">{s.step}. {s.title}</div>
                  <p className="asv-step-body">{s.explanation}</p>
                </div>
              ))}
              {keyTerms.map((kt, idx) => (
                <div key={`kt-${idx}`} className="asv-term-row">
                  <div className="asv-term-title">{kt.term}</div>
                  <p className="asv-step-body">{kt.meaning}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .asv-split {
          display: grid;
          grid-template-columns: 1.4fr 1fr;
          gap: 14px;
          padding: 12px 16px;
          height: 100%;
          overflow: hidden;
        }
        @media (max-width: 960px) {
          .asv-split {
            grid-template-columns: 1fr;
            height: auto;
            overflow: visible;
          }
        }
        .asv-stage-col {
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 0;
        }
        .asv-info-col {
          display: flex;
          flex-direction: column;
          gap: 10px;
          overflow-y: auto;
          padding-right: 4px;
        }
        .asv-box-head {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 6px;
          text-transform: uppercase;
          letter-spacing: 0.4px;
        }
        .asv-op-badge {
          margin-left: auto;
          padding: 2px 7px;
          border-radius: 4px;
          font-size: 0.68rem;
          font-family: var(--font-mono);
          background: var(--bg-tertiary);
          border: 1px solid var(--border-secondary);
          color: var(--text-secondary);
          text-transform: none;
        }
        .asv-lesson-text {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-left: 4px solid var(--accent-primary);
          border-radius: var(--radius-md);
          padding: 12px 14px;
          color: var(--text-primary);
          font-size: 0.88rem;
          line-height: 1.5;
        }
        .asv-terms-box {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: 10px 12px;
        }
        .asv-panel-tabs {
          display: flex;
          gap: 6px;
          margin-bottom: 10px;
          border-bottom: 1px solid var(--border-primary);
          padding-bottom: 8px;
        }
        .asv-panel-tab {
          flex: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 6px 8px;
          border-radius: var(--radius-sm);
          border: 1px solid var(--border-primary);
          background: var(--bg-primary);
          color: var(--text-secondary);
          font-size: 0.74rem;
          font-weight: 700;
          cursor: pointer;
        }
        .asv-panel-tab.active {
          background: var(--accent-primary);
          border-color: var(--accent-primary);
          color: #ffffff;
        }
        .asv-terms-list { display: flex; flex-direction: column; gap: 6px; }
        .asv-term-row {
          padding: 7px 9px;
          border-top: 1px solid var(--border-primary);
          border-left: 3px solid transparent;
          border-radius: 4px;
        }
        .asv-term-row.active-step {
          background: var(--bg-tertiary);
          border-left-color: var(--accent-primary);
        }
        .asv-term-row:first-child { padding-top: 6px; border-top: none; }
        .asv-term-title {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--text-primary);
          font-family: var(--font-mono);
          margin-bottom: 3px;
        }
        .asv-mini-op {
          font-size: 0.68rem;
          color: var(--text-tertiary);
          font-weight: 600;
        }
        .asv-step-body {
          font-size: 0.79rem;
          color: var(--text-secondary);
          line-height: 1.48;
        }
      `}</style>
    </div>
  );
}
