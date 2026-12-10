/**
 * src/components/viz/PlotNeuralEngine.tsx
 * ───────────────────────────────────────
 * Theme-aware 2D Plot, Embedding Scatter & Loss Curve Visualization Engine.
 * Supports scatter plots, vectors, clusters, loss curves, and gradient descent
 * trajectories across Dark, Light, and Classroom Projection modes.
 */

import { useRef, useEffect, useCallback } from 'react';
import type { VizFrame } from '../../lib/vizFrameTypes';
import { useSettingsStore } from '../../stores/settingsStore';
import { getVizPalette } from '../../lib/vizTheme';

interface PlotPoint {
  id?: string;
  x: number;
  y: number;
  label?: string;
}

interface PlotCluster {
  name: string;
  memberIds: string[];
  color?: string;
  borderColor?: string;
}

interface PlotVector {
  from: { x: number; y: number };
  to: { x: number; y: number };
  label?: string;
  dashed?: boolean;
}

interface PlotNeuralEngineProps {
  frame: VizFrame | null;
  width: number;
  height: number;
}

export default function PlotNeuralEngine({ frame, width, height }: PlotNeuralEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useSettingsStore((s) => s.theme);

  const stateRef = useRef<{
    points: PlotPoint[];
    vectors: PlotVector[];
    clusters: PlotCluster[];
    lossHistory: { epoch: number; loss: number }[];
    gradientPath: PlotPoint[];
    curvePoints: PlotPoint[];
    params: Map<string, number>;
    title: string;
  }>({
    points: [],
    vectors: [],
    clusters: [],
    lossHistory: [],
    gradientPath: [],
    curvePoints: [],
    params: new Map(),
    title: '',
  });

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = getVizPalette(theme);
    const dpr = window.devicePixelRatio || 1;
    const tw = Math.round(width * dpr);
    const th = Math.round(height * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    const state = stateRef.current;
    const hasScatter = state.points.length > 0 || state.gradientPath.length > 0 || state.curvePoints.length > 0;
    const hasLoss = state.lossHistory.length > 0;

    if (state.title) {
      ctx.fillStyle = palette.text;
      ctx.font = '700 13px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(state.title, 20, 22);
    }

    if (!hasScatter && !hasLoss) {
      ctx.fillStyle = palette.muted;
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Press Play or Step Forward to inspect 2D plot frames', width / 2, height / 2);
      return;
    }

    if (hasScatter) {
      const pad = { left: 48, right: 24, top: state.title ? 34 : 20, bottom: hasLoss ? height / 2 - 8 : 54 };
      const plotW = Math.max(80, width - pad.left - pad.right);
      const plotH = Math.max(80, (hasLoss ? height / 2 : height) - pad.top - pad.bottom);

      const allPts = [...state.points, ...state.gradientPath, ...state.curvePoints];
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      allPts.forEach((p) => {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      });
      const rx = maxX - minX || 1;
      const ry = maxY - minY || 1;
      const cx = (x: number) => pad.left + ((x - minX) / rx) * plotW;
      const cy = (y: number) => pad.top + plotH - ((y - minY) / ry) * plotH;

      // Grid lines
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const gy = pad.top + (plotH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(pad.left, gy);
        ctx.lineTo(pad.left + plotW, gy);
        ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = palette.edge;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pad.left, pad.top);
      ctx.lineTo(pad.left, pad.top + plotH);
      ctx.lineTo(pad.left + plotW, pad.top + plotH);
      ctx.stroke();

      // Loss curve background function if present
      if (state.curvePoints.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = palette.muted;
        ctx.lineWidth = 2.5;
        state.curvePoints.forEach((pt, idx) => {
          const px = cx(pt.x);
          const py = cy(pt.y);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      // Clusters behind points
      state.clusters.forEach((cl) => {
        const members = state.points.filter((pt) => pt.id && cl.memberIds.includes(pt.id));
        if (members.length === 0) return;
        const avgX = members.reduce((s, m) => s + cx(m.x), 0) / members.length;
        const avgY = members.reduce((s, m) => s + cy(m.y), 0) / members.length;
        const maxDist = Math.max(
          28,
          ...members.map((m) => Math.hypot(cx(m.x) - avgX, cy(m.y) - avgY) + 18)
        );
        ctx.beginPath();
        ctx.arc(avgX, avgY, maxDist, 0, Math.PI * 2);
        ctx.fillStyle = cl.color ?? palette.accent + '1a';
        ctx.fill();
        ctx.strokeStyle = cl.borderColor ?? palette.accent;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = palette.text;
        ctx.font = '700 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(cl.name, avgX, avgY - maxDist - 6);
      });

      // Vectors with arrowheads and explicit reason labels
      state.vectors.forEach((v) => {
        const x1 = cx(v.from.x);
        const y1 = cy(v.from.y);
        const x2 = cx(v.to.x);
        const y2 = cy(v.to.y);
        const angle = Math.atan2(y2 - y1, x2 - x1);

        ctx.beginPath();
        if (v.dashed) ctx.setLineDash([5, 4]);
        ctx.strokeStyle = v.dashed ? palette.compare : palette.accent;
        ctx.lineWidth = 2.5;
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Arrowhead
        ctx.beginPath();
        ctx.fillStyle = v.dashed ? palette.compare : palette.accent;
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - Math.cos(angle - 0.4) * 9, y2 - Math.sin(angle - 0.4) * 9);
        ctx.lineTo(x2 - Math.cos(angle + 0.4) * 9, y2 - Math.sin(angle + 0.4) * 9);
        ctx.closePath();
        ctx.fill();

        if (v.label) {
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2 - 12;
          const lw = Math.max(46, v.label.length * 6.5 + 12);
          ctx.fillStyle = palette.surface;
          ctx.fillRect(mx - lw / 2, my - 9, lw, 18);
          ctx.strokeStyle = v.dashed ? palette.compare : palette.accent;
          ctx.lineWidth = 1;
          ctx.strokeRect(mx - lw / 2, my - 9, lw, 18);
          ctx.fillStyle = palette.text;
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(v.label, mx, my);
        }
      });

      // Points
      state.points.forEach((p) => {
        const px = cx(p.x);
        const py = cy(p.y);
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fillStyle = palette.accent;
        ctx.fill();
        ctx.strokeStyle = palette.bg;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (p.label) {
          ctx.fillStyle = palette.text;
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(p.label, px, py - 11);
        }
      });

      // Gradient trajectory
      if (state.gradientPath.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = palette.swap;
        ctx.lineWidth = 2.5;
        state.gradientPath.forEach((p, idx) => {
          const px = cx(p.x);
          const py = cy(p.y);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }
    }

    if (hasLoss) {
      const lossTop = hasScatter ? height / 2 + 8 : 26;
      const lossH = Math.max(60, (hasScatter ? height / 2 : height) - 56);
      const lossW = width - 76;
      const padLeft = 48;

      ctx.strokeStyle = palette.edge;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padLeft, lossTop);
      ctx.lineTo(padLeft, lossTop + lossH);
      ctx.lineTo(padLeft + lossW, lossTop + lossH);
      ctx.stroke();

      const maxEpoch = Math.max(...state.lossHistory.map((p) => p.epoch), 1);
      const maxLoss = Math.max(...state.lossHistory.map((p) => p.loss), 0.01);

      ctx.beginPath();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2.5;
      state.lossHistory.forEach((p, i) => {
        const px = padLeft + (p.epoch / maxEpoch) * lossW;
        const py = lossTop + lossH - (p.loss / maxLoss) * lossH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
  }, [width, height, theme]);

  useEffect(() => {
    if (!frame) return;
    const p = (frame.payload ?? {}) as Record<string, unknown>;
    const state = stateRef.current;
    if (typeof p.title === 'string') state.title = p.title;

    switch (frame.action) {
      case 'plot':
        if (typeof p.x === 'number' && typeof p.y === 'number') {
          state.points.push({ x: p.x, y: p.y, label: typeof p.label === 'string' ? p.label : undefined });
        }
        break;

      case 'plot_point':
        if (Array.isArray(p.points)) {
          state.clusters = [];
          state.vectors = [];
          state.points = p.points.map((pt) => {
            const obj = pt as Record<string, unknown>;
            return {
              id: typeof obj.id === 'string' ? obj.id : undefined,
              x: Number(obj.x ?? 0),
              y: Number(obj.y ?? 0),
              label: typeof obj.label === 'string' ? obj.label : undefined,
            };
          });
        }
        break;

      case 'highlight_cluster':
        if (Array.isArray(p.clusters)) {
          state.clusters = p.clusters.map((cl) => {
            const obj = cl as Record<string, unknown>;
            return {
              name: String(obj.name ?? 'Cluster'),
              memberIds: Array.isArray(obj.memberIds) ? obj.memberIds.map(String) : [],
              color: typeof obj.color === 'string' ? obj.color : undefined,
              borderColor: typeof obj.borderColor === 'string' ? obj.borderColor : undefined,
            };
          });
        }
        break;

      case 'draw_vector':
        if (Array.isArray(p.vectors)) {
          state.vectors = p.vectors.map((vec) => {
            const obj = vec as { from?: { x: number; y: number }; to?: { x: number; y: number }; label?: string; dashed?: boolean };
            return {
              from: obj.from ?? { x: 0, y: 0 },
              to: obj.to ?? { x: 1, y: 1 },
              label: obj.label,
              dashed: Boolean(obj.dashed),
            };
          });
        }
        break;

      case 'compute_similarity': {
        const aId = String(p.tokenA ?? p.a ?? '');
        const bId = String(p.tokenB ?? p.b ?? '');
        const ptA = state.points.find((pt) => pt.label === aId || pt.id === aId);
        const ptB = state.points.find((pt) => pt.label === bId || pt.id === bId);
        const simVal = p.similarity !== undefined ? `cos=${String(p.similarity)}` : 'Similarity';
        if (ptA && ptB) {
          state.vectors = [
            {
              from: { x: ptA.x, y: ptA.y },
              to: { x: ptB.x, y: ptB.y },
              label: typeof p.label === 'string' ? p.label : `${aId}<->${bId} (${simVal})`,
              dashed: true,
            },
          ];
        }
        break;
      }

      case 'animate_training':
      case 'compare_learning_rates':
        if (Array.isArray(p.points)) {
          state.points = p.points.map((pt) => {
            const obj = pt as Record<string, unknown>;
            return {
              id: typeof obj.id === 'string' ? obj.id : undefined,
              x: Number(obj.x ?? 0),
              y: Number(obj.y ?? 0),
              label: typeof obj.label === 'string' ? obj.label : undefined,
            };
          });
        }
        if (Array.isArray(p.vectors)) {
          state.vectors = p.vectors.map((vec) => {
            const obj = vec as { from?: { x: number; y: number }; to?: { x: number; y: number }; label?: string };
            return {
              from: obj.from ?? { x: 0, y: 0 },
              to: obj.to ?? { x: 1, y: 1 },
              label: obj.label,
            };
          });
        }
        break;

      case 'plot_loss': {
        // Sample parabolic curve if range provided
        const range = Array.isArray(p.xRange) ? [Number(p.xRange[0]), Number(p.xRange[1])] : [-2, 8];
        const pts: PlotPoint[] = [];
        for (let i = 0; i <= 24; i++) {
          const x = range[0] + ((range[1] - range[0]) * i) / 24;
          pts.push({ x, y: 0.5 * (x - 3) * (x - 3) + 1 });
        }
        state.curvePoints = pts;
        if (typeof p.marker === 'object' && p.marker !== null) {
          const mk = p.marker as { x?: number; label?: string };
          const mx = Number(mk.x ?? 7);
          state.points = [{ x: mx, y: 0.5 * (mx - 3) * (mx - 3) + 1, label: mk.label ?? 'pos' }];
        }
        break;
      }

      case 'loss':
        if (typeof p.epoch === 'number' && typeof p.loss === 'number') {
          state.lossHistory.push({ epoch: p.epoch, loss: p.loss });
        }
        break;

      case 'gradient_step':
      case 'update_position':
      case 'draw_gradient':
        if (typeof p.x === 'number' && typeof p.y === 'number') {
          state.gradientPath.push({ x: p.x, y: p.y });
          state.points = [{ x: p.x, y: p.y, label: typeof p.label === 'string' ? p.label : `x=${p.x.toFixed(2)}` }];
        }
        break;

      case 'plot_trajectory':
        if (Array.isArray(p.points)) {
          state.gradientPath = p.points.map((pt) => {
            const obj = pt as { x?: number; y?: number };
            return { x: Number(obj.x ?? 0), y: Number(obj.y ?? 0) };
          });
        }
        break;

      case 'set_param':
        if (typeof p.label === 'string' && typeof p.x === 'number') {
          state.params.set(p.label, p.x);
        }
        break;

      case 'clear':
        state.points = [];
        state.vectors = [];
        state.clusters = [];
        state.lossHistory = [];
        state.gradientPath = [];
        state.curvePoints = [];
        state.params.clear();
        break;

      default:
        break;
    }

    render();
  }, [frame, render]);

  useEffect(() => {
    render();
  }, [render]);

  return <canvas ref={canvasRef} style={{ width, height, display: 'block' }} />;
}
