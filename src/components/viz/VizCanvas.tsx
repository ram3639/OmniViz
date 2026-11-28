/**
 * src/components/viz/VizCanvas.tsx
 * ────────────────────────────────
 * Main visualization container that dispatches VIZ_FRAME rendering to
 * the correct engine based on the frame's `engine` field.
 * Wraps all 4 engines in a responsive container, handles canvas resizing,
 * and provides a shared animation loop via requestAnimationFrame.
 * Also renders the caption overlay at the bottom of the canvas.
 */

import { useRef, useState, useEffect } from 'react';
import type { VizFrame, VizEngine } from '../../lib/vizFrameTypes';
import LinearEngine from './LinearEngine';
import GraphTreeEngine from './GraphTreeEngine';
import NLPEngine from './NLPEngine';
import PlotNeuralEngine from './PlotNeuralEngine';

interface VizCanvasProps {
  /** Current frame to render */
  frame: VizFrame | null;
  /** Override engine type (if null, uses frame.engine) */
  engineOverride?: VizEngine;
  /** Minimum height for the canvas container */
  minHeight?: number;
}

export default function VizCanvas({ frame, engineOverride, minHeight = 320 }: VizCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: minHeight });

  // Responsive resize observer
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect;
        setDimensions({
          width: Math.max(300, width),
          height: Math.max(minHeight, Math.min(500, width * 0.6)),
        });
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, [minHeight]);

  const engine = engineOverride ?? frame?.engine ?? 'linear';

  const renderEngine = () => {
    const props = {
      frame,
      width: dimensions.width,
      height: dimensions.height,
    };

    switch (engine) {
      case 'linear':
        return <LinearEngine {...props} />;
      case 'graph':
        return <GraphTreeEngine {...props} />;
      case 'nlp':
        return <NLPEngine {...props} />;
      case 'plot':
        return <PlotNeuralEngine {...props} />;
      default:
        return <LinearEngine {...props} />;
    }
  };

  return (
    <div className="viz-canvas-container" ref={containerRef}>
      <div className="viz-canvas-inner">
        {renderEngine()}

        {/* Caption overlay */}
        {frame?.caption && (
          <div className="viz-caption">
            {frame.caption}
          </div>
        )}
      </div>

      <style>{`
        .viz-canvas-container {
          width: 100%;
          border-radius: var(--radius-md);
          overflow: hidden;
          border: 1px solid var(--border-primary);
          background: #0f1117;
        }
        .viz-canvas-inner {
          position: relative;
        }
        .viz-caption {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 8px 14px;
          background: rgba(15, 17, 23, 0.85);
          color: var(--text-secondary);
          font-size: 0.82rem;
          line-height: 1.4;
          border-top: 1px solid var(--border-primary);
          backdrop-filter: blur(4px);
        }
      `}</style>
    </div>
  );
}
