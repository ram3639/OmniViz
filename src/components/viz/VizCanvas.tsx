/**
 * src/components/viz/VizCanvas.tsx
 * ────────────────────────────────
 * Main visualization container dispatching VIZ_FRAME rendering and displaying
 * a crisp semantic color legend (Compare | Swap | Track | Frontier | Sorted).
 */

import { useRef, useState, useEffect } from 'react';
import type { VizFrame, VizEngine } from '../../lib/vizFrameTypes';
import { useSettingsStore } from '../../stores/settingsStore';
import { getVizPalette } from '../../lib/vizTheme';
import LinearEngine from './LinearEngine';
import GraphTreeEngine from './GraphTreeEngine';
import NLPEngine from './NLPEngine';
import PlotNeuralEngine from './PlotNeuralEngine';

interface VizCanvasProps {
  frame: VizFrame | null;
  engineOverride?: VizEngine;
  minHeight?: number;
}

export default function VizCanvas({ frame, engineOverride, minHeight = 270 }: VizCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const theme = useSettingsStore((s) => s.theme);
  const palette = getVizPalette(theme);
  const [dimensions, setDimensions] = useState({ width: 640, height: minHeight });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect;
        setDimensions({
          width: Math.max(300, width),
          height: Math.max(minHeight, Math.min(360, width * 0.46)),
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

  const legend = [
    { label: 'Compare', color: palette.compare },
    { label: 'Swap', color: palette.swap },
    { label: 'Track / Visit', color: palette.accent },
    { label: 'Next in Queue', color: palette.frontier },
    { label: 'Sorted / Path', color: palette.success },
  ];

  return (
    <div className="viz-canvas-container" ref={containerRef}>
      <div className="viz-legend">
        {legend.map((item) => (
          <span key={item.label} className="viz-legend-item">
            <span className="viz-legend-dot" style={{ background: item.color }} />
            <span>{item.label}</span>
          </span>
        ))}
      </div>

      <div className="viz-canvas-inner">
        {renderEngine()}
        {frame?.caption && (
          <div className="viz-caption">{frame.caption}</div>
        )}
      </div>

      <style>{`
        .viz-canvas-container {
          width: 100%;
          border-radius: var(--radius-md);
          overflow: hidden;
          border: 1px solid var(--border-primary);
          background: var(--bg-primary);
        }
        .viz-legend {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          padding: 6px 12px;
          background: var(--bg-secondary);
          border-bottom: 1px solid var(--border-primary);
          font-size: 0.72rem;
          color: var(--text-secondary);
          font-weight: 600;
        }
        .viz-legend-item {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
        .viz-legend-dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          display: inline-block;
        }
        .viz-canvas-inner { position: relative; }
        .viz-caption {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 7px 12px;
          background: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 0.8rem;
          line-height: 1.4;
          border-top: 1px solid var(--border-primary);
          opacity: 0.96;
        }
      `}</style>
    </div>
  );
}
