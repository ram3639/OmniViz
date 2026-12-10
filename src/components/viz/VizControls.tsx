/**
 * src/components/viz/VizControls.tsx
 * ──────────────────────────────────
 * Playback toolbar below the visualization canvas.
 * Buttons: Step Back | Pause / Play | Step Forward
 * Speed dropdown: 0.25x, 0.5x, 1x, 2x, 4x
 * Scrub bar: draggable timeline showing current frame / total frames
 * Frame counter label: "Step 14 / 42"
 */

import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { SPEED_OPTIONS, type PlaybackState } from '../../hooks/useVizPlayer';

interface VizControlsProps {
  state: PlaybackState;
  currentFrame: number;
  totalFrames: number;
  speed: number;
  progress: number;
  onPlay: () => void;
  onPause: () => void;
  onStepForward: () => void;
  onStepBack: () => void;
  onSeek: (frameIndex: number) => void;
  onSpeedChange: (speed: number) => void;
}

export default function VizControls({
  state,
  currentFrame,
  totalFrames,
  speed,
  progress,
  onPlay,
  onPause,
  onStepForward,
  onStepBack,
  onSeek,
  onSpeedChange,
}: VizControlsProps) {
  const isPlaying = state === 'playing';
  const hasFrames = totalFrames > 0;

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    onSeek(value);
  };

  return (
    <div className="viz-controls">
      {/* Scrub bar (solid flat fill — zero CSS gradients) */}
      <div className="viz-scrub-row" style={{ position: 'relative', height: '14px', display: 'flex', alignItems: 'center' }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            height: '6px',
            borderRadius: 'var(--radius-full)',
            background: 'var(--bg-tertiary)',
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: '100%',
              background: 'var(--accent-primary)',
            }}
          />
        </div>
        <input
          type="range"
          className="viz-scrub"
          min={0}
          max={Math.max(0, totalFrames - 1)}
          value={currentFrame}
          onChange={handleScrub}
          disabled={!hasFrames}
          style={{
            position: 'relative',
            background: 'transparent',
          }}
        />
      </div>

      {/* Controls row */}
      <div className="viz-controls-row">
        {/* Frame counter */}
        <span className="viz-frame-counter">
          Step {hasFrames ? currentFrame + 1 : 0} / {totalFrames}
        </span>

        {/* Playback buttons */}
        <div className="viz-btn-group">
          <button
            className="viz-btn"
            onClick={onStepBack}
            disabled={!hasFrames || currentFrame === 0}
            title="Step Back"
          >
            <SkipBack size={14} />
          </button>

          <button
            className="viz-btn viz-btn-play"
            onClick={isPlaying ? onPause : onPlay}
            disabled={!hasFrames}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          </button>

          <button
            className="viz-btn"
            onClick={onStepForward}
            disabled={!hasFrames || currentFrame >= totalFrames - 1}
            title="Step Forward"
          >
            <SkipForward size={14} />
          </button>
        </div>

        {/* Speed selector */}
        <div className="viz-speed-group">
          <label className="viz-speed-label">Speed:</label>
          <select
            className="viz-speed-select"
            value={speed}
            onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
          >
            {SPEED_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>
        </div>
      </div>

      <style>{`
        .viz-controls {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: 10px 14px;
        }
        .viz-scrub-row {
          margin-bottom: 8px;
        }
        .viz-scrub {
          width: 100%;
          height: 6px;
          -webkit-appearance: none;
          appearance: none;
          border-radius: var(--radius-full);
          outline: none;
          cursor: pointer;
        }
        .viz-scrub::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: var(--accent-primary);
          border: 2px solid var(--bg-secondary);
          cursor: pointer;
        }
        .viz-scrub:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
        .viz-controls-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .viz-frame-counter {
          font-size: 0.78rem;
          color: var(--text-tertiary);
          font-family: var(--font-mono);
          min-width: 100px;
        }
        .viz-btn-group {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .viz-btn {
          width: 34px;
          height: 34px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          font-size: 0.75rem;
          cursor: pointer;
          transition: all 0.15s;
        }
        .viz-btn:hover:not(:disabled) {
          background: var(--bg-hover);
          border-color: var(--accent-primary);
        }
        .viz-btn:disabled { opacity: 0.3; cursor: not-allowed; }
        .viz-btn-play {
          width: 42px;
          height: 42px;
          font-size: 1.1rem;
          border-radius: 50%;
          background: var(--accent-primary);
          color: var(--text-inverse);
          border: none;
        }
        .viz-btn-play:hover:not(:disabled) {
          opacity: 0.9;
          background: var(--accent-primary);
          border: none;
        }
        .viz-speed-group {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .viz-speed-label {
          font-size: 0.78rem;
          color: var(--text-tertiary);
        }
        .viz-speed-select {
          padding: 4px 8px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          font-size: 0.8rem;
          font-family: var(--font-mono);
          cursor: pointer;
        }
      `}</style>
    </div>
  );
}
