/**
 * src/components/viz/NLPEngine.tsx
 * ────────────────────────────────
 * NLP Pipeline Visualization Engine.
 * Renders token sequences as chip strips, BPE merge trees,
 * 2D embedding scatter plots, and attention weight heatmaps/beams.
 *
 * Supported VIZ_FRAME actions:
 *   tokenize(tokens)              — display token chip strip
 *   merge(pair_indices, result)   — animate BPE pair merge
 *   embed(token, x, y)           — place token dot on 2D scatter
 *   cosine(token_a, token_b, sim) — draw similarity line with label
 *   attention(from, to, weight)   — beam line from source to target
 *   highlight(token_idx, weight)  — glow token chip proportional to weight
 *
 * Token chips are colored rounded rectangles with text labels.
 * Embedding scatter uses Canvas 2D with pan/zoom.
 */

import { useRef, useEffect, useCallback } from 'react';
import type { VizFrame, NLPPayload } from '../../lib/vizFrameTypes';

const COLORS = {
  bg: '#0f1117',
  chipFill: '#242837',
  chipStroke: '#2d3148',
  chipText: '#e8eaed',
  highlight: '#60a5fa',
  merge: '#34d399',
  attention: '#a78bfa',
  scatter: '#60a5fa',
  similarity: '#fbbf24',
  axis: '#636980',
};

const CHIP_HEIGHT = 32;
const CHIP_PADDING = 12;
const CHIP_GAP = 6;
const CHIP_RADIUS = 8;

interface EmbedPoint {
  token: string;
  x: number;
  y: number;
}

interface NLPEngineProps {
  frame: VizFrame | null;
  width: number;
  height: number;
}

export default function NLPEngine({ frame, width, height }: NLPEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{
    tokens: string[];
    highlighted: Map<number, number>; // index → weight (0-1)
    embeddings: EmbedPoint[];
    attentionBeams: { from: number; to: number; weight: number }[];
  }>({
    tokens: [],
    highlighted: new Map(),
    embeddings: [],
    attentionBeams: [],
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

    // ── Render token chips ──
    if (state.tokens.length > 0) {
      const chipY = 24;
      let chipX = 20;

      ctx.font = '13px JetBrains Mono, monospace';

      state.tokens.forEach((token, i) => {
        const textWidth = ctx.measureText(token).width;
        const chipWidth = textWidth + CHIP_PADDING * 2;
        const highlightWeight = state.highlighted.get(i);
        const isHighlighted = highlightWeight !== undefined;

        // Chip background
        ctx.beginPath();
        ctx.roundRect(chipX, chipY, chipWidth, CHIP_HEIGHT, CHIP_RADIUS);
        if (isHighlighted) {
          const alpha = Math.round((highlightWeight ?? 0.5) * 255).toString(16).padStart(2, '0');
          ctx.fillStyle = COLORS.highlight + alpha;
        } else {
          ctx.fillStyle = COLORS.chipFill;
        }
        ctx.fill();
        ctx.strokeStyle = isHighlighted ? COLORS.highlight : COLORS.chipStroke;
        ctx.lineWidth = isHighlighted ? 2 : 1;
        ctx.stroke();

        // Token text
        ctx.fillStyle = isHighlighted ? COLORS.highlight : COLORS.chipText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(token, chipX + chipWidth / 2, chipY + CHIP_HEIGHT / 2);

        chipX += chipWidth + CHIP_GAP;
      });

      // ── Render attention beams ──
      if (state.attentionBeams.length > 0) {
        const beamStartY = chipY + CHIP_HEIGHT + 8;

        // Recalculate chip positions for beam endpoints
        let positions: number[] = [];
        let px = 20;
        state.tokens.forEach((token) => {
          const tw = ctx.measureText(token).width + CHIP_PADDING * 2;
          positions.push(px + tw / 2);
          px += tw + CHIP_GAP;
        });

        state.attentionBeams.forEach((beam) => {
          const fromX = positions[beam.from];
          const toX = positions[beam.to];
          if (fromX === undefined || toX === undefined) return;

          ctx.beginPath();
          ctx.strokeStyle = COLORS.attention;
          ctx.lineWidth = Math.max(1, beam.weight * 4);
          ctx.globalAlpha = Math.max(0.2, beam.weight);
          ctx.moveTo(fromX, beamStartY);
          const controlY = beamStartY + 20 + Math.abs(beam.to - beam.from) * 10;
          ctx.quadraticCurveTo((fromX + toX) / 2, controlY, toX, beamStartY);
          ctx.stroke();
          ctx.globalAlpha = 1;
        });
      }
    }

    // ── Render embedding scatter ──
    if (state.embeddings.length > 0) {
      const scatterArea = {
        x: 40,
        y: state.tokens.length > 0 ? 100 : 40,
        w: width - 80,
        h: height - (state.tokens.length > 0 ? 140 : 80),
      };

      // Find data bounds
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      state.embeddings.forEach((p) => {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      });
      const rangeX = maxX - minX || 1;
      const rangeY = maxY - minY || 1;

      // Axes
      ctx.strokeStyle = COLORS.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(scatterArea.x, scatterArea.y + scatterArea.h);
      ctx.lineTo(scatterArea.x + scatterArea.w, scatterArea.y + scatterArea.h);
      ctx.moveTo(scatterArea.x, scatterArea.y);
      ctx.lineTo(scatterArea.x, scatterArea.y + scatterArea.h);
      ctx.stroke();

      // Points
      state.embeddings.forEach((p) => {
        const px = scatterArea.x + ((p.x - minX) / rangeX) * scatterArea.w;
        const py = scatterArea.y + scatterArea.h - ((p.y - minY) / rangeY) * scatterArea.h;

        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.scatter;
        ctx.fill();

        // Label
        ctx.fillStyle = COLORS.chipText;
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.token, px, py - 10);
      });
    }

    // Empty state
    if (state.tokens.length === 0 && state.embeddings.length === 0) {
      ctx.fillStyle = COLORS.axis;
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No NLP data to visualize', width / 2, height / 2);
    }
  }, [width, height]);

  useEffect(() => {
    if (!frame) return;
    const payload = frame.payload as NLPPayload;
    const state = stateRef.current;

    switch (frame.action) {
      case 'tokenize':
        if (payload.tokens) {
          state.tokens = [...payload.tokens];
          state.highlighted.clear();
          state.attentionBeams = [];
        }
        break;

      case 'merge':
        if (payload.pair_indices && payload.result) {
          const [a, b] = payload.pair_indices;
          // Replace tokens[a..b] with merged result
          state.tokens.splice(Math.min(a, b), 2, payload.result);
          state.highlighted = new Map([[Math.min(a, b), 1]]);
        }
        break;

      case 'embed':
        if (payload.tokens && payload.x !== undefined && payload.y !== undefined) {
          state.embeddings.push({
            token: payload.tokens[0] ?? '',
            x: payload.x,
            y: payload.y,
          });
        }
        break;

      case 'highlight':
        if (payload.token_idx !== undefined) {
          state.highlighted.set(payload.token_idx, payload.weight ?? 1);
        }
        break;

      case 'attention':
        if (payload.pair_indices) {
          const [from, to] = payload.pair_indices;
          state.attentionBeams.push({
            from,
            to,
            weight: payload.weight ?? 0.5,
          });
        }
        break;

      case 'clear':
        state.tokens = [];
        state.highlighted.clear();
        state.embeddings = [];
        state.attentionBeams = [];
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
