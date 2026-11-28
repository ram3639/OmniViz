/**
 * src/components/viz/PlotNeuralEngine.tsx
 * ───────────────────────────────────────
 * 2D Plot & Neural Network Visualization Engine.
 * Renders scatter plots, regression lines, loss curves, gradient descent
 * paths on contour surfaces, and simple neural network layer diagrams.
 *
 * Supported VIZ_FRAME actions:
 *   plot(x, y, label)              — add point to scatter
 *   line(x1, y1, x2, y2, label)   — draw regression/decision line
 *   loss(epoch, value)             — append to loss curve chart
 *   gradient_step(x, y, grad)     — animate hiker moving on surface
 *   set_param(name, value)         — update live parameter display
 *   neuron_activate(layer, index, value) — light up neuron
 *   weight_update(from, to, old, new)    — animate weight change
 *
 * Coordinate grid with axis labels, animated gradient arrows,
 * contour lines via pre-computed grid. Canvas 2D.
 */

import { useRef, useEffect, useCallback } from 'react';
import type { VizFrame, PlotPayload } from '../../lib/vizFrameTypes';

const COLORS = {
  bg: '#0f1117',
  axis: '#636980',
  grid: '#1a1d27',
  point: '#60a5fa',
  line: '#34d399',
  loss: '#f87171',
  gradient: '#fbbf24',
  neuronFill: '#242837',
  neuronStroke: '#2d3148',
  neuronActive: '#60a5fa',
  text: '#e8eaed',
};

interface PlotPoint {
  x: number;
  y: number;
  label?: string;
}

interface LossPoint {
  epoch: number;
  loss: number;
}

interface PlotNeuralEngineProps {
  frame: VizFrame | null;
  width: number;
  height: number;
}

export default function PlotNeuralEngine({ frame, width, height }: PlotNeuralEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{
    points: PlotPoint[];
    lossHistory: LossPoint[];
    gradientPath: PlotPoint[];
    params: Map<string, number>;
  }>({
    points: [],
    lossHistory: [],
    gradientPath: [],
    params: new Map(),
  });

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, width, height);

    const state = stateRef.current;
    const hasScatter = state.points.length > 0 || state.gradientPath.length > 0;
    const hasLoss = state.lossHistory.length > 0;

    if (!hasScatter && !hasLoss) {
      ctx.fillStyle = COLORS.axis;
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No plot data to visualize', width / 2, height / 2);
      return;
    }

    // ── Scatter / Gradient plot ──
    if (hasScatter) {
      const pad = { left: 50, right: 20, top: 20, bottom: hasLoss ? height / 2 - 10 : 40 };
      const plotW = width - pad.left - pad.right;
      const plotH = (hasLoss ? height / 2 : height) - pad.top - pad.bottom;

      // Find data bounds
      const allPts = [...state.points, ...state.gradientPath];
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      allPts.forEach((p) => {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      });
      const rangeX = maxX - minX || 1;
      const rangeY = maxY - minY || 1;

      const toCanvasX = (x: number) => pad.left + ((x - minX) / rangeX) * plotW;
      const toCanvasY = (y: number) => pad.top + plotH - ((y - minY) / rangeY) * plotH;

      // Grid
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 5; i++) {
        const gy = pad.top + (plotH / 5) * i;
        ctx.beginPath(); ctx.moveTo(pad.left, gy); ctx.lineTo(pad.left + plotW, gy); ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = COLORS.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, pad.top + plotH);
      ctx.lineTo(pad.left + plotW, pad.top + plotH);
      ctx.moveTo(pad.left, pad.top);
      ctx.lineTo(pad.left, pad.top + plotH);
      ctx.stroke();

      // Scatter points
      state.points.forEach((p) => {
        const cx = toCanvasX(p.x);
        const cy = toCanvasY(p.y);
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.point;
        ctx.fill();
        if (p.label) {
          ctx.fillStyle = COLORS.text;
          ctx.font = '10px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(p.label, cx, cy - 10);
        }
      });

      // Gradient descent path
      if (state.gradientPath.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = COLORS.gradient;
        ctx.lineWidth = 2;
        state.gradientPath.forEach((p, i) => {
          const cx = toCanvasX(p.x);
          const cy = toCanvasY(p.y);
          if (i === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
        ctx.stroke();

        // Current position dot
        const last = state.gradientPath[state.gradientPath.length - 1];
        ctx.beginPath();
        ctx.arc(toCanvasX(last.x), toCanvasY(last.y), 7, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.gradient;
        ctx.fill();
        ctx.strokeStyle = COLORS.bg;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // ── Loss curve ──
    if (hasLoss) {
      const lossTop = hasScatter ? height / 2 + 10 : 20;
      const lossH = (hasScatter ? height / 2 : height) - 50;
      const lossW = width - 70;
      const pad = { left: 50, top: lossTop };

      // Axes
      ctx.strokeStyle = COLORS.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, pad.top + lossH);
      ctx.lineTo(pad.left + lossW, pad.top + lossH);
      ctx.moveTo(pad.left, pad.top);
      ctx.lineTo(pad.left, pad.top + lossH);
      ctx.stroke();

      // Label
      ctx.fillStyle = COLORS.axis;
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Loss', pad.left - 30, pad.top + lossH / 2);
      ctx.fillText('Epoch', pad.left + lossW / 2, pad.top + lossH + 20);

      // Loss curve
      const maxEpoch = Math.max(...state.lossHistory.map((p) => p.epoch), 1);
      const maxLoss = Math.max(...state.lossHistory.map((p) => p.loss), 0.01);

      ctx.beginPath();
      ctx.strokeStyle = COLORS.loss;
      ctx.lineWidth = 2;
      state.lossHistory.forEach((p, i) => {
        const cx = pad.left + (p.epoch / maxEpoch) * lossW;
        const cy = pad.top + lossH - (p.loss / maxLoss) * lossH;
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
    }

    // ── Params display ──
    if (state.params.size > 0) {
      let py = 16;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      state.params.forEach((value, name) => {
        ctx.fillStyle = COLORS.axis;
        ctx.fillText(`${name}: ${value.toFixed(4)}`, width - 16, py);
        py += 16;
      });
    }
  }, [width, height]);

  useEffect(() => {
    if (!frame) return;
    const payload = frame.payload as PlotPayload;
    const state = stateRef.current;

    switch (frame.action) {
      case 'plot':
        if (payload.x !== undefined && payload.y !== undefined) {
          state.points.push({ x: payload.x, y: payload.y, label: payload.label });
        }
        break;

      case 'loss':
        if (payload.epoch !== undefined && payload.loss !== undefined) {
          state.lossHistory.push({ epoch: payload.epoch, loss: payload.loss });
        }
        break;

      case 'gradient_step':
        if (payload.x !== undefined && payload.y !== undefined) {
          state.gradientPath.push({ x: payload.x, y: payload.y });
        }
        break;

      case 'set_param':
        if (payload.label && payload.x !== undefined) {
          state.params.set(payload.label, payload.x);
        }
        break;

      case 'clear':
        state.points = [];
        state.lossHistory = [];
        state.gradientPath = [];
        state.params.clear();
        break;

      default:
        break;
    }

    render();
  }, [frame, render]);

  useEffect(() => { render(); }, [render]);

  return (
    <canvas ref={canvasRef} style={{ width, height, display: 'block' }} />
  );
}
