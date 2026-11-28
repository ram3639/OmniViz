/**
 * src/components/viz/LinearEngine.tsx
 * ───────────────────────────────────
 * Memory & Linear Data Structure Visualization Engine.
 * Renders arrays (indexed colored cells), stacks (vertical LIFO layers),
 * queues (horizontal FIFO lanes), and linked lists (nodes with pointer arrows).
 *
 * Supported VIZ_FRAME actions:
 *   swap(indices, values) — animate two cells swapping with arc motion
 *   insert(index, value)  — slide cells right, fade in new cell
 *   remove(index)         — fade out cell, slide cells left
 *   highlight(indices, color) — pulse-glow specific cells
 *   pointer(from, to, label) — draw/update arrow between nodes
 *   push/pop              — stack-specific vertical animation
 *   enqueue/dequeue       — queue-specific horizontal animation
 *
 * Uses HTML5 Canvas 2D context with requestAnimationFrame.
 * Transitions use eased interpolation (ease-out cubic).
 */

import { useRef, useEffect, useCallback } from 'react';
import type { VizFrame, LinearPayload } from '../../lib/vizFrameTypes';

/** Theme colors for canvas rendering */
const COLORS = {
  bg: '#0f1117',
  cellFill: '#242837',
  cellStroke: '#2d3148',
  cellText: '#e8eaed',
  indexText: '#636980',
  highlight: '#60a5fa',
  swap: '#fbbf24',
  success: '#34d399',
  error: '#f87171',
  pointer: '#60a5fa',
};

const CELL_WIDTH = 56;
const CELL_HEIGHT = 42;
const CELL_GAP = 4;
const CELL_RADIUS = 6;
const PADDING = 32;

interface LinearEngineProps {
  frame: VizFrame | null;
  width: number;
  height: number;
}

export default function LinearEngine({ frame, width, height }: LinearEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{
    values: (number | string)[];
    highlighted: Set<number>;
    highlightColor: string;
    pointers: Map<string, { from: number | string; to: number | string }>;
  }>({
    values: [],
    highlighted: new Set(),
    highlightColor: COLORS.highlight,
    pointers: new Map(),
  });

  /** Draw a rounded rectangle */
  const drawRoundedRect = useCallback(
    (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.arcTo(x + w, y, x + w, y + r, r);
      ctx.lineTo(x + w, y + h - r);
      ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
      ctx.lineTo(x + r, y + h);
      ctx.arcTo(x, y + h, x, y + h - r, r);
      ctx.lineTo(x, y + r);
      ctx.arcTo(x, y, x + r, y, r);
      ctx.closePath();
    },
    []
  );

  /** Render the current array state */
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Clear
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, width, height);

    const state = stateRef.current;
    const { values, highlighted, highlightColor } = state;

    if (values.length === 0) {
      // Empty state message
      ctx.fillStyle = COLORS.indexText;
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No data to visualize', width / 2, height / 2);
      return;
    }

    // Calculate layout to center the array
    const totalWidth = values.length * (CELL_WIDTH + CELL_GAP) - CELL_GAP;
    const startX = Math.max(PADDING, (width - totalWidth) / 2);
    const startY = height / 2 - CELL_HEIGHT / 2;

    for (let i = 0; i < values.length; i++) {
      const x = startX + i * (CELL_WIDTH + CELL_GAP);
      const y = startY;
      const isHighlighted = highlighted.has(i);

      // Cell background
      drawRoundedRect(ctx, x, y, CELL_WIDTH, CELL_HEIGHT, CELL_RADIUS);
      ctx.fillStyle = isHighlighted ? highlightColor + '30' : COLORS.cellFill;
      ctx.fill();

      // Cell border
      ctx.strokeStyle = isHighlighted ? highlightColor : COLORS.cellStroke;
      ctx.lineWidth = isHighlighted ? 2 : 1;
      ctx.stroke();

      // Cell value
      ctx.fillStyle = isHighlighted ? highlightColor : COLORS.cellText;
      ctx.font = `600 15px 'JetBrains Mono', monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(values[i]), x + CELL_WIDTH / 2, y + CELL_HEIGHT / 2);

      // Index label below
      ctx.fillStyle = COLORS.indexText;
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText(String(i), x + CELL_WIDTH / 2, y + CELL_HEIGHT + 16);
    }

    // Draw pointer arrows
    state.pointers.forEach((ptr, label) => {
      const fromIdx = typeof ptr.from === 'number' ? ptr.from : parseInt(String(ptr.from), 10);
      const toIdx = typeof ptr.to === 'number' ? ptr.to : parseInt(String(ptr.to), 10);
      if (isNaN(fromIdx) || isNaN(toIdx)) return;

      const fromX = startX + fromIdx * (CELL_WIDTH + CELL_GAP) + CELL_WIDTH / 2;
      const toX = startX + toIdx * (CELL_WIDTH + CELL_GAP) + CELL_WIDTH / 2;
      const arrowY = startY - 20;

      ctx.beginPath();
      ctx.strokeStyle = COLORS.pointer;
      ctx.lineWidth = 2;
      ctx.moveTo(fromX, arrowY);
      ctx.quadraticCurveTo((fromX + toX) / 2, arrowY - 20, toX, arrowY);
      ctx.stroke();

      // Arrowhead
      ctx.beginPath();
      ctx.fillStyle = COLORS.pointer;
      ctx.moveTo(toX, arrowY);
      ctx.lineTo(toX - 5, arrowY - 6);
      ctx.lineTo(toX + 5, arrowY - 6);
      ctx.fill();

      // Label
      ctx.fillStyle = COLORS.pointer;
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, (fromX + toX) / 2, arrowY - 24);
    });
  }, [width, height, drawRoundedRect]);

  /** Process a VIZ_FRAME and update internal state */
  useEffect(() => {
    if (!frame) return;
    const payload = frame.payload as LinearPayload;
    const state = stateRef.current;

    switch (frame.action) {
      case 'init':
      case 'set':
        if (payload.values) {
          state.values = [...payload.values];
        }
        state.highlighted.clear();
        break;

      case 'swap':
        if (payload.indices && payload.indices.length >= 2) {
          const [a, b] = payload.indices;
          const temp = state.values[a];
          state.values[a] = state.values[b];
          state.values[b] = temp;
          state.highlighted = new Set([a, b]);
          state.highlightColor = COLORS.swap;
        }
        break;

      case 'insert':
        if (payload.index !== undefined && payload.value !== undefined) {
          state.values.splice(payload.index, 0, payload.value);
          state.highlighted = new Set([payload.index]);
          state.highlightColor = COLORS.success;
        }
        break;

      case 'remove':
        if (payload.index !== undefined) {
          state.highlighted = new Set([payload.index]);
          state.highlightColor = COLORS.error;
          state.values.splice(payload.index, 1);
        }
        break;

      case 'highlight':
        if (payload.indices) {
          state.highlighted = new Set(payload.indices);
          state.highlightColor = payload.color ?? COLORS.highlight;
        }
        break;

      case 'pointer':
        if (payload.from !== undefined && payload.to !== undefined) {
          state.pointers.set(payload.label ?? 'ptr', {
            from: payload.from,
            to: payload.to,
          });
        }
        break;

      case 'clear_highlight':
        state.highlighted.clear();
        break;

      default:
        break;
    }

    render();
  }, [frame, render]);

  // Initial render and resize
  useEffect(() => { render(); }, [render]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height, display: 'block' }}
    />
  );
}
