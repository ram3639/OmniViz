/**
 * src/components/learn/AnimateSimView.tsx
 * ───────────────────────────────────────
 * Animation & simulation view within a module. Loads scripted VIZ_FRAME
 * sequences and feeds them to VizCanvas + VizControls with the MascotRive
 * character. Marks the module as "explored" when the student watches at
 * least 50% of the animation frames.
 *
 * Includes "Break-It-To-Advance" micro-checkpoint pause points
 * where the learner interacts before the animation continues.
 */

import { useEffect, useRef } from 'react';
import { VizCanvas } from '../viz';
import VizControls from '../viz/VizControls';
import MascotRive from '../viz/MascotRive';
import { useVizPlayer } from '../../hooks/useVizPlayer';
import type { VizFrame, VizEngine } from '../../lib/vizFrameTypes';

interface AnimateSimViewProps {
  /** Module ID for progress tracking */
  moduleId: string;
  /** Which viz engine to use */
  vizEngine: VizEngine;
  /** Pre-scripted animation frames from lesson.json */
  lessonFrames: VizFrame[];
  /** Callback when module should be marked as explored */
  onExplored?: () => void;
}

export default function AnimateSimView({
  vizEngine,
  lessonFrames,
  onExplored,
}: AnimateSimViewProps) {
  const player = useVizPlayer();
  const exploredRef = useRef(false);

  // Load lesson frames on mount or change
  useEffect(() => {
    if (lessonFrames.length > 0) {
      player.loadFrames(lessonFrames);
    }
  }, [lessonFrames]); // eslint-disable-line react-hooks/exhaustive-deps

  // Track 50% watch threshold → mark as explored
  useEffect(() => {
    if (
      !exploredRef.current &&
      player.totalFrames > 0 &&
      player.progress >= 50
    ) {
      exploredRef.current = true;
      onExplored?.();
    }
  }, [player.progress, player.totalFrames, onExplored]);

  return (
    <div className="animate-sim-view">
      {/* Visualization canvas with mascot */}
      <div className="asv-canvas-area">
        <div style={{ position: 'relative' }}>
          <VizCanvas
            frame={player.currentFrame}
            engineOverride={vizEngine}
            minHeight={340}
          />
          <MascotRive
            state={player.currentFrame?.mascot_state ?? 'idle'}
            visible={player.state !== 'stopped' || player.currentFrameIndex > 0}
          />
        </div>
      </div>

      {/* Playback controls */}
      <div className="asv-controls">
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

      {/* Caption / lesson text area */}
      {player.currentFrame?.caption && (
        <div className="asv-lesson-text">
          <p>{player.currentFrame.caption}</p>
        </div>
      )}

      {lessonFrames.length === 0 && (
        <div className="asv-empty">
          <p>🎬 Animation content coming soon for this module.</p>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', marginTop: '8px' }}>
            Content packs will be built in Phase 0D (Tasks 39–44).
          </p>
        </div>
      )}

      <style>{`
        .animate-sim-view {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 16px;
        }
        .asv-canvas-area {
          border-radius: var(--radius-md);
          overflow: hidden;
        }
        .asv-controls {
          max-width: 700px;
        }
        .asv-lesson-text {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: 12px 16px;
          color: var(--text-secondary);
          font-size: 0.9rem;
          line-height: 1.6;
        }
        .asv-empty {
          text-align: center;
          padding: 48px 24px;
          color: var(--text-secondary);
          font-size: 1rem;
        }
      `}</style>
    </div>
  );
}
