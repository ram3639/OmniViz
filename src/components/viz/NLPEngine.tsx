/**
 * src/components/viz/NLPEngine.tsx
 * ────────────────────────────────
 * Theme-aware NLP Visualization Engine.
 * Supports token chip strips, BPE pair merge indicators, labeled directional
 * attention / dependency / n-gram arcs (explicitly stating WHY each line exists),
 * vocabulary tables, and 2D embedding scatter across Dark and Projector modes.
 */

import { useRef, useEffect, useCallback } from 'react';
import type { VizFrame } from '../../lib/vizFrameTypes';
import { useSettingsStore } from '../../stores/settingsStore';
import { getVizPalette } from '../../lib/vizTheme';

interface AttentionArc {
  from: number;
  to: number;
  weight: number;
  reason?: string;
}

interface NLPEngineProps {
  frame: VizFrame | null;
  width: number;
  height: number;
}

export default function NLPEngine({ frame, width, height }: NLPEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useSettingsStore((s) => s.theme);

  const stateRef = useRef<{
    tokens: string[];
    highlighted: Map<number, string>;
    tokenNotes: Map<number, string>;
    embeddings: { token: string; x: number; y: number }[];
    attentionBeams: AttentionArc[];
    mergeBanner: string;
    rawText: string;
    remainingText: string;
    vocab: string[];
  }>({
    tokens: [],
    highlighted: new Map(),
    tokenNotes: new Map(),
    embeddings: [],
    attentionBeams: [],
    mergeBanner: '',
    rawText: '',
    remainingText: '',
    vocab: [],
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
    let nextSectionY = 20;

    if (state.mergeBanner) {
      ctx.fillStyle = palette.surface;
      ctx.beginPath();
      ctx.roundRect(24, 12, width - 48, 28, 6);
      ctx.fill();
      ctx.strokeStyle = palette.success;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = palette.text;
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.mergeBanner, width / 2, 26);
      nextSectionY = 50;
    }

    if (state.rawText || state.remainingText) {
      const boxText = state.remainingText || state.rawText;
      ctx.fillStyle = palette.muted;
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.tokens.length > 0 && state.remainingText ? 'REMAINING UNSPLIT TEXT' : 'INPUT SEQUENCE', 24, nextSectionY);

      ctx.fillStyle = palette.surface;
      ctx.fillRect(24, nextSectionY + 10, width - 48, 38);
      ctx.strokeStyle = state.remainingText && state.tokens.length > 0 ? palette.compare : palette.stroke;
      ctx.lineWidth = 1.75;
      ctx.strokeRect(24, nextSectionY + 10, width - 48, 38);
      ctx.fillStyle = palette.text;
      ctx.font = '13px "JetBrains Mono", monospace';
      ctx.fillText(boxText.slice(0, 74), 36, nextSectionY + 29);
      nextSectionY += 62;
    }

    let maxChipBottom = nextSectionY;
    if (state.tokens.length > 0) {
      ctx.fillStyle = palette.muted;
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`INDEXED TOKENS (${state.tokens.length})`, 24, nextSectionY);
      let chipX = 24;
      let chipY = nextSectionY + 12;
      const chipH = 30;
      ctx.font = '13px "JetBrains Mono", monospace';

      const positions: { x: number; y: number }[] = [];
      state.tokens.forEach((token, i) => {
        const textW = ctx.measureText(token).width;
        const chipW = textW + 22;
        if (chipX + chipW > width - 20) {
          chipX = 24;
          chipY += chipH + 14;
        }
        const hiColorKey = state.highlighted.get(i);
        const isHi = hiColorKey !== undefined;
        let fillCol = palette.accent;
        if (hiColorKey === 'green') fillCol = palette.success;
        else if (hiColorKey === 'gold' || hiColorKey === 'orange' || hiColorKey === 'compare') fillCol = palette.compare;
        else if (hiColorKey === 'cyan' || hiColorKey === 'swap') fillCol = palette.swap;

        ctx.beginPath();
        ctx.roundRect(chipX, chipY, chipW, chipH, 6);
        ctx.fillStyle = isHi ? fillCol : palette.surface;
        ctx.fill();
        ctx.strokeStyle = isHi ? fillCol : palette.stroke;
        ctx.lineWidth = isHi ? 2.5 : 1.75;
        ctx.stroke();

        ctx.fillStyle = isHi ? '#ffffff' : palette.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(token, chipX + chipW / 2, chipY + chipH / 2);

        const note = state.tokenNotes.get(i);
        if (note) {
          ctx.fillStyle = palette.compare;
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillText(note, chipX + chipW / 2, chipY + chipH + 10);
          ctx.font = '13px "JetBrains Mono", monospace';
        }

        positions.push({ x: chipX + chipW / 2, y: chipY + chipH });
        maxChipBottom = Math.max(maxChipBottom, chipY + chipH);
        chipX += chipW + 6;
      });

      // Draw directional curved lines + explicit reason labels explaining WHY each line connects tokens
      state.attentionBeams.forEach((beam, bIdx) => {
        const from = positions[beam.from];
        const to = positions[beam.to];
        if (!from || !to) return;

        const arcDrop = 34 + bIdx * 28;
        const ctrlX = (from.x + to.x) / 2;
        const ctrlY = Math.max(from.y, to.y) + arcDrop;

        ctx.beginPath();
        ctx.strokeStyle = palette.compare;
        ctx.lineWidth = Math.max(2, beam.weight * 3.5);
        ctx.globalAlpha = Math.max(0.65, beam.weight);
        ctx.moveTo(from.x, from.y + 4);
        ctx.quadraticCurveTo(ctrlX, ctrlY, to.x, to.y + 6);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Directional arrowhead pointing into target token
        const angle = Math.atan2(to.y + 6 - ctrlY, to.x - ctrlX);
        ctx.beginPath();
        ctx.fillStyle = palette.compare;
        ctx.moveTo(to.x, to.y + 5);
        ctx.lineTo(to.x - Math.cos(angle - 0.42) * 8, to.y + 5 - Math.sin(angle - 0.42) * 8);
        ctx.lineTo(to.x - Math.cos(angle + 0.42) * 8, to.y + 5 - Math.sin(angle + 0.42) * 8);
        ctx.closePath();
        ctx.fill();

        // Explicit explanation pill right at curve apex (t=0.5 of quadratic bezier)
        const apexX = 0.25 * from.x + 0.5 * ctrlX + 0.25 * to.x;
        const apexY = 0.25 * (from.y + 4) + 0.5 * ctrlY + 0.25 * (to.y + 6);
        const srcTok = state.tokens[beam.from] ?? `#${beam.from}`;
        const dstTok = state.tokens[beam.to] ?? `#${beam.to}`;
        const labelText = beam.reason || `Link w=${beam.weight.toFixed(2)}: "${srcTok}" -> "${dstTok}"`;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        const lw = Math.min(width - 40, ctx.measureText(labelText).width + 16);
        const lx = Math.max(20, Math.min(width - 20 - lw, apexX - lw / 2));

        ctx.fillStyle = palette.surface;
        ctx.beginPath();
        ctx.roundRect(lx, apexY - 10, lw, 20, 4);
        ctx.fill();
        ctx.strokeStyle = palette.compare;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.fillStyle = palette.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, lx + lw / 2, apexY);

        maxChipBottom = Math.max(maxChipBottom, apexY + 18);
      });
    }

    if (state.vocab.length > 0) {
      const startY = state.tokens.length > 0 ? Math.max(maxChipBottom + 18, 154) : 36;
      ctx.fillStyle = palette.muted;
      ctx.font = '700 11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`VOCABULARY / METRICS (${state.vocab.length} entries)`, 24, startY);
      ctx.fillStyle = palette.text;
      ctx.font = '12px "JetBrains Mono", monospace';
      ctx.fillText(state.vocab.slice(0, 10).join('  |  '), 24, startY + 20);
    }

    if (state.embeddings.length > 0) {
      const area = { x: 48, y: 120, w: width - 96, h: Math.max(120, height - 180) };
      ctx.strokeStyle = palette.edge;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(area.x, area.y);
      ctx.lineTo(area.x, area.y + area.h);
      ctx.lineTo(area.x + area.w, area.y + area.h);
      ctx.stroke();

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      state.embeddings.forEach((e) => {
        minX = Math.min(minX, e.x); maxX = Math.max(maxX, e.x);
        minY = Math.min(minY, e.y); maxY = Math.max(maxY, e.y);
      });
      const rx = maxX - minX || 1;
      const ry = maxY - minY || 1;

      state.embeddings.forEach((e) => {
        const px = area.x + ((e.x - minX) / rx) * area.w;
        const py = area.y + area.h - ((e.y - minY) / ry) * area.h;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fillStyle = palette.accent;
        ctx.fill();
        ctx.fillStyle = palette.text;
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(e.token, px, py - 10);
      });
    }

    if (!state.rawText && state.tokens.length === 0 && state.embeddings.length === 0) {
      ctx.fillStyle = palette.muted;
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Press Play or Step Forward to inspect NLP pipeline frames', width / 2, height / 2);
    }
  }, [width, height, theme]);

  useEffect(() => {
    if (!frame) return;
    const p = (frame.payload ?? {}) as Record<string, unknown>;
    const state = stateRef.current;

    switch (frame.action) {
      case 'init_tokens':
        state.rawText = typeof p.text === 'string' ? p.text : '';
        state.remainingText = typeof p.remaining === 'string' ? p.remaining : state.rawText;
        if (Array.isArray(p.tokens)) {
          state.tokens = p.tokens.map(String);
        } else if (Array.isArray(p.initialTokens)) {
          state.tokens = (p.initialTokens as unknown[]).flatMap((grp) =>
            Array.isArray(grp) ? [...grp.map(String), '|'] : [String(grp)]
          );
          if (state.tokens[state.tokens.length - 1] === '|') state.tokens.pop();
        } else {
          state.tokens = [];
        }
        state.highlighted.clear();
        state.tokenNotes.clear();
        state.attentionBeams = [];
        state.mergeBanner = '';
        state.vocab = [];
        break;

      case 'split_step':
        if (Array.isArray(p.tokens)) {
          state.tokens = p.tokens.map(String);
        } else if (typeof p.token === 'string') {
          state.tokens = [...state.tokens, p.token];
        }
        if (typeof p.remaining === 'string') {
          state.remainingText = p.remaining;
        }
        state.highlighted = state.tokens.length > 0 ? new Map([[state.tokens.length - 1, 'swap']]) : new Map();
        state.tokenNotes.clear();
        state.attentionBeams = [];
        state.mergeBanner = '';
        break;

      case 'tokenize':
      case 'split_text':
        if (Array.isArray(p.tokens)) {
          state.tokens = p.tokens.map(String);
          state.remainingText = typeof p.remaining === 'string' ? p.remaining : '';
          state.highlighted.clear();
          state.tokenNotes.clear();
          state.attentionBeams = [];
          state.mergeBanner = '';
        }
        break;

      case 'merge':
      case 'merge_pair': {
        state.attentionBeams = [];
        state.tokenNotes.clear();
        const pairStr = Array.isArray(p.pair) ? `(${p.pair.map(String).join(', ')})` : '';
        const freqStr = p.frequency !== undefined ? ` [freq=${String(p.frequency)}]` : '';
        state.mergeBanner =
          typeof p.result === 'string'
            ? `BPE Merge: ${pairStr || 'adjacent pair'} -> "${p.result}"${freqStr}`
            : '';

        if (Array.isArray(p.afterMerge)) {
          state.tokens = (p.afterMerge as unknown[]).flatMap((grp) =>
            Array.isArray(grp) ? [...grp.map(String), '|'] : [String(grp)]
          );
          if (state.tokens[state.tokens.length - 1] === '|') state.tokens.pop();
          if (typeof p.result === 'string') {
            const matches = new Map<number, string>();
            state.tokens.forEach((tok, idx) => {
              if (tok === p.result) matches.set(idx, 'green');
            });
            state.highlighted = matches;
          }
        } else if (Array.isArray(p.pair_indices) && typeof p.result === 'string') {
          const [a, b] = p.pair_indices.map(Number);
          const idx = Math.min(a, b);
          state.tokens.splice(idx, 2, p.result);
          state.highlighted = new Map([[idx, 'green']]);
        } else if (Array.isArray(p.tokens)) {
          state.tokens = p.tokens.map(String);
        }
        break;
      }

      case 'highlight':
      case 'highlight_token': {
        state.mergeBanner = '';
        if (Array.isArray(p.tokens)) {
          state.tokens = p.tokens.map(String);
          state.remainingText = '';
        }
        const col = typeof p.highlightColor === 'string' ? p.highlightColor : typeof p.color === 'string' ? p.color : 'crimson';
        const note = typeof p.note === 'string' ? p.note : undefined;
        if (typeof p.token_idx === 'number') {
          state.highlighted.set(p.token_idx, col);
          if (note) state.tokenNotes.set(p.token_idx, note);
        } else if (Array.isArray(p.highlight)) {
          state.highlighted = new Map(p.highlight.map((i) => [Number(i), col]));
          if (note) p.highlight.forEach((i) => state.tokenNotes.set(Number(i), note));
        } else if (Array.isArray(p.indices)) {
          state.highlighted = new Map(p.indices.map((i) => [Number(i), col]));
          if (note) p.indices.forEach((i) => state.tokenNotes.set(Number(i), note));
        }
        break;
      }

      case 'build_vocab':
        if (Array.isArray(p.vocab)) {
          state.vocab = p.vocab.map(String);
        } else if (typeof p.vocab === 'object' && p.vocab !== null) {
          state.vocab = Object.entries(p.vocab as Record<string, unknown>).map(([k, v]) => `${k}:${String(v)}`);
        }
        break;

      case 'embed':
        if (Array.isArray(p.tokens) && typeof p.x === 'number' && typeof p.y === 'number') {
          state.embeddings.push({ token: String(p.tokens[0] ?? ''), x: p.x, y: p.y });
        }
        break;

      case 'attention':
        if (Array.isArray(p.pair_indices)) {
          state.attentionBeams.push({
            from: Number(p.pair_indices[0]),
            to: Number(p.pair_indices[1]),
            weight: typeof p.weight === 'number' ? p.weight : 0.7,
            reason:
              typeof p.reason === 'string'
                ? p.reason
                : typeof p.label === 'string'
                ? p.label
                : undefined,
          });
        }
        break;

      case 'clear':
        state.tokens = [];
        state.highlighted.clear();
        state.tokenNotes.clear();
        state.embeddings = [];
        state.attentionBeams = [];
        state.mergeBanner = '';
        state.rawText = '';
        state.remainingText = '';
        state.vocab = [];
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
