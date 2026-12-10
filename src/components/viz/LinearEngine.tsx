/**
 * src/components/viz/LinearEngine.tsx
 * ───────────────────────────────────
 * Theme-aware Multi-Mode Linear & Structural Visualization Engine.
 * Supports distinct domain-specific visualizers beyond generic boxes:
 *   - Tower of Hanoi ('hanoi' / 'hanoi_state'): 3 vertical pegs, stacked discs, active transfer arc
 *   - Sorting Bars ('bars'): proportional vertical bar chart + swap bridge arcs + sorted highlight
 *   - Stack Chamber ('stack'): vertical LIFO stack cylinder with TOP/BOTTOM markers
 *   - Circular Queue ('circular'): modulo ring layout with FRONT / REAR markers
 *   - Queue Channel ('queue'): FIFO horizontal conduit with entry/exit indicators
 *   - 2D Matrix / DP Grid ('matrix'): row/column grid with dependency & active highlights
 *   - Linked List ('linked'): split [ data | next ] capsules with pointer arrows & NULL ground
 *   - Hash Buckets & Array Cells ('cells'): hash formula banner + vertical chaining buckets
 */

import { useRef, useEffect, useCallback } from 'react';
import type { VizFrame } from '../../lib/vizFrameTypes';
import { useSettingsStore } from '../../stores/settingsStore';
import { getVizPalette, type VizPalette } from '../../lib/vizTheme';

interface CellItem {
  id: string;
  value: string;
  label?: string;
  fields?: string[];
  chain?: string[];
}

interface HanoiMoving {
  disk: number;
  from: string;
  to: string;
}

interface HanoiState {
  pegs: Record<string, number[]>;
  moving?: HanoiMoving;
  moveCount?: number;
  totalMoves?: number;
}

interface MatrixState {
  rows: (string | number)[][];
  rowLabels?: string[];
  colLabels?: string[];
  activeCell?: [number, number];
  depCells?: [number, number][];
}

type LinearRenderMode = 'cells' | 'bars' | 'stack' | 'queue' | 'circular' | 'hanoi' | 'matrix';

interface LinearEngineProps {
  frame: VizFrame | null;
  width: number;
  height: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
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
}

function drawHanoiScene(
  ctx: CanvasRenderingContext2D,
  hanoi: HanoiState,
  palette: VizPalette,
  width: number,
  height: number
) {
  const pegNames = Object.keys(hanoi.pegs);
  const orderedPegs = pegNames.length >= 3 ? pegNames.slice(0, 3) : ['A', 'B', 'C'];
  const allDisks = orderedPegs.flatMap((k) => hanoi.pegs[k] ?? []);
  const maxDisk = Math.max(3, ...allDisks, 1);

  const baseY = height - 66;
  const poleTopY = 58;
  const poleH = Math.max(96, baseY - poleTopY);
  const pegSpacing = Math.min(200, (width - 100) / 3);
  const leftCenter = width / 2 - pegSpacing;

  // Move counter badge
  if (hanoi.moveCount !== undefined) {
    const label = hanoi.totalMoves
      ? `Move ${hanoi.moveCount} / ${hanoi.totalMoves}`
      : `Move ${hanoi.moveCount}`;
    drawRoundedRect(ctx, width - 134, 14, 114, 24, 5);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.fillStyle = palette.text;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, width - 77, 26);
  }

  // Base platform
  const platW = pegSpacing * 2 + 150;
  const platX = (width - platW) / 2;
  drawRoundedRect(ctx, platX, baseY, platW, 12, 4);
  ctx.fillStyle = palette.surfaceAlt;
  ctx.fill();
  ctx.strokeStyle = palette.stroke;
  ctx.lineWidth = 1.75;
  ctx.stroke();

  const discColors = [palette.accent, palette.swap, palette.compare, palette.frontier, palette.success];
  const pegXMap = new Map<string, number>();

  orderedPegs.forEach((pegKey, idx) => {
    const px = leftCenter + idx * pegSpacing;
    pegXMap.set(pegKey, px);

    // Vertical Pole
    drawRoundedRect(ctx, px - 5, poleTopY, 10, poleH, 4);
    ctx.fillStyle = palette.stroke;
    ctx.fill();

    // Peg label underneath base
    ctx.fillStyle = palette.text;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`PEG ${pegKey}`, px, baseY + 24);

    // Stacked discs (array ordered bottom -> top)
    const stack = hanoi.pegs[pegKey] ?? [];
    const maxDiscW = Math.min(132, pegSpacing - 24);
    const minDiscW = 40;
    const discH = Math.min(22, Math.max(14, Math.floor((poleH - 22) / Math.max(maxDisk, 3))));

    stack.forEach((diskVal, level) => {
      const ratio = maxDisk > 1 ? (diskVal - 1) / (maxDisk - 1) : 1;
      const w = minDiscW + ratio * (maxDiscW - minDiscW);
      const isMovedTarget = hanoi.moving && hanoi.moving.disk === diskVal && hanoi.moving.to === pegKey && level === stack.length - 1;
      const dy = baseY - (level + 1) * (discH + 2) - (isMovedTarget ? 8 : 0);

      drawRoundedRect(ctx, px - w / 2, dy, w, discH, 6);
      ctx.fillStyle = isMovedTarget
        ? palette.swap
        : discColors[(diskVal - 1) % discColors.length];
      ctx.fill();
      ctx.strokeStyle = isMovedTarget ? '#ffffff' : palette.bg;
      ctx.lineWidth = isMovedTarget ? 2 : 1.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(diskVal), px, dy + discH / 2);
    });
  });

  // Overhead transfer arc from source peg -> destination peg
  if (hanoi.moving) {
    const sx = pegXMap.get(hanoi.moving.from);
    const tx = pegXMap.get(hanoi.moving.to);
    if (sx !== undefined && tx !== undefined) {
      const arcTop = 26;
      const midX = (sx + tx) / 2;
      ctx.beginPath();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = palette.compare;
      ctx.lineWidth = 2.25;
      ctx.moveTo(sx, poleTopY - 4);
      ctx.quadraticCurveTo(midX, arcTop - 16, tx, poleTopY - 4);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead at destination peg
      ctx.beginPath();
      ctx.fillStyle = palette.compare;
      ctx.moveTo(tx, poleTopY - 2);
      ctx.lineTo(tx - 5, poleTopY - 12);
      ctx.lineTo(tx + 5, poleTopY - 12);
      ctx.closePath();
      ctx.fill();

      // Transfer badge
      const msg = `Disk ${hanoi.moving.disk}: ${hanoi.moving.from} -> ${hanoi.moving.to}`;
      drawRoundedRect(ctx, midX - 66, 12, 132, 22, 5);
      ctx.fillStyle = palette.surface;
      ctx.fill();
      ctx.strokeStyle = palette.compare;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = palette.text;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(msg, midX, 23);
    }
  }
}

function drawBarsScene(
  ctx: CanvasRenderingContext2D,
  cells: CellItem[],
  highlighted: Set<number>,
  activeAccent: string,
  highlightMode: string,
  swapIndices: number[] | null,
  palette: VizPalette,
  width: number,
  height: number
) {
  const nums = cells.map((c) => Number(c.value));
  const minVal = Math.min(0, ...nums);
  const maxVal = Math.max(1, ...nums);
  const span = Math.max(1, maxVal - minVal);

  const count = cells.length;
  const gap = count > 12 ? 6 : 10;
  const maxTotalW = Math.min(width - 64, count * 68);
  const barW = Math.max(20, Math.floor((maxTotalW - gap * (count - 1)) / count));
  const totalW = count * barW + (count - 1) * gap;
  const startX = (width - totalW) / 2;
  const baseY = height - 62;
  const maxBarH = Math.max(70, height - 128);

  // Baseline rail
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.moveTo(startX - 10, baseY);
  ctx.lineTo(startX + totalW + 10, baseY);
  ctx.stroke();

  const centers: { x: number; topY: number }[] = [];
  cells.forEach((cell, i) => {
    const val = nums[i];
    const ratio = (val - minVal) / span;
    const h = Math.max(24, Math.round(24 + ratio * (maxBarH - 24)));
    const x = startX + i * (barW + gap);
    const y = baseY - h;
    const isHi = highlighted.has(i);
    centers.push({ x: x + barW / 2, topY: y });

    drawRoundedRect(ctx, x, y, barW, h, 5);
    ctx.fillStyle = isHi ? activeAccent : palette.surface;
    ctx.fill();
    ctx.strokeStyle = isHi ? activeAccent : palette.stroke;
    ctx.lineWidth = isHi ? 2.5 : 1.75;
    ctx.stroke();

    // Numeric value above bar
    ctx.fillStyle = isHi ? activeAccent : palette.text;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(cell.value, x + barW / 2, y - 5);

    // Index below baseline
    ctx.fillStyle = palette.muted;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textBaseline = 'top';
    ctx.fillText(`[${i}]`, x + barW / 2, baseY + 6);
  });

  // Curved swap arc above swapped bars
  if (highlightMode === 'swap' && swapIndices && swapIndices.length >= 2) {
    const c1 = centers[swapIndices[0]];
    const c2 = centers[swapIndices[1]];
    if (c1 && c2) {
      const arcY = Math.max(18, Math.min(c1.topY, c2.topY) - 26);
      ctx.beginPath();
      ctx.strokeStyle = palette.swap;
      ctx.lineWidth = 2.25;
      ctx.moveTo(c1.x, c1.topY - 18);
      ctx.quadraticCurveTo((c1.x + c2.x) / 2, arcY - 14, c2.x, c2.topY - 18);
      ctx.stroke();

      ctx.fillStyle = palette.swap;
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SWAP', (c1.x + c2.x) / 2, arcY - 18);
    }
  }
}

function drawStackScene(
  ctx: CanvasRenderingContext2D,
  cells: CellItem[],
  highlighted: Set<number>,
  activeAccent: string,
  palette: VizPalette,
  width: number,
  height: number
) {
  const bucketW = Math.min(220, width * 0.44);
  const leftX = (width - bucketW) / 2;
  const bottomY = height - 54;
  const topOpenY = 44;

  // Open-top U-shaped Stack Chamber
  ctx.beginPath();
  ctx.strokeStyle = palette.stroke;
  ctx.lineWidth = 2.5;
  ctx.moveTo(leftX - 8, topOpenY);
  ctx.lineTo(leftX - 8, bottomY + 6);
  ctx.lineTo(leftX + bucketW + 8, bottomY + 6);
  ctx.lineTo(leftX + bucketW + 8, topOpenY);
  ctx.stroke();

  ctx.fillStyle = palette.muted;
  ctx.font = '700 10px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LIFO STACK CHAMBER (BOTTOM)', width / 2, bottomY + 22);

  const count = Math.min(cells.length, 6);
  const startIdx = Math.max(0, cells.length - count);
  const slotH = Math.min(34, Math.max(22, Math.floor((bottomY - topOpenY - 16) / Math.max(count, 4))));

  for (let i = startIdx; i < cells.length; i++) {
    const posFromBottom = i - startIdx;
    const item = cells[i];
    const isTop = i === cells.length - 1;
    const isHi = highlighted.has(i) || isTop;
    const y = bottomY - (posFromBottom + 1) * (slotH + 4);

    drawRoundedRect(ctx, leftX, y, bucketW, slotH, 6);
    ctx.fillStyle = highlighted.has(i) ? activeAccent : isTop ? palette.accent : palette.surface;
    ctx.fill();
    ctx.strokeStyle = isHi ? palette.compare : palette.stroke;
    ctx.lineWidth = isHi ? 2 : 1.5;
    ctx.stroke();

    ctx.fillStyle = highlighted.has(i) || isTop ? '#ffffff' : palette.text;
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.value, leftX + bucketW / 2, y + slotH / 2);

    if (isTop) {
      ctx.fillStyle = palette.compare;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('<- TOP', leftX + bucketW + 18, y + slotH / 2);
    }
  }
}

function drawCircularQueueScene(
  ctx: CanvasRenderingContext2D,
  cells: CellItem[],
  highlighted: Set<number>,
  activeAccent: string,
  palette: VizPalette,
  width: number,
  height: number
) {
  const n = Math.max(cells.length, 5);
  const cx = width / 2;
  const cy = height / 2 - 12;
  const r = Math.max(66, Math.min(height * 0.34, 102));

  // Ring guide
  ctx.beginPath();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.5;
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = palette.muted;
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`MOD RING (N=${n})`, cx, cy);

  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    const sx = cx + Math.cos(angle) * r;
    const sy = cy + Math.sin(angle) * r;
    const cell = cells[i];
    const isHi = highlighted.has(i);

    drawRoundedRect(ctx, sx - 28, sy - 18, 56, 36, 8);
    ctx.fillStyle = isHi ? activeAccent : palette.surface;
    ctx.fill();
    ctx.strokeStyle = isHi ? activeAccent : palette.stroke;
    ctx.lineWidth = isHi ? 2.5 : 1.75;
    ctx.stroke();

    ctx.fillStyle = isHi ? '#ffffff' : palette.text;
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText(cell ? cell.value : 'empty', sx, sy);

    ctx.fillStyle = palette.muted;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText(i === 0 ? `0 (F)` : i === cells.length - 1 ? `${i} (R)` : String(i), sx, sy + 26);
  }
}

function drawMatrixScene(
  ctx: CanvasRenderingContext2D,
  mat: MatrixState,
  palette: VizPalette,
  width: number,
  height: number
) {
  const rows = mat.rows;
  if (rows.length === 0) return;
  const rCount = rows.length;
  const cCount = Math.max(...rows.map((r) => r.length), 1);

  const cellW = Math.min(58, Math.max(30, Math.floor((width - 96) / cCount)));
  const cellH = Math.min(42, Math.max(26, Math.floor((height - 96) / rCount)));
  const gridW = cCount * cellW;
  const gridH = rCount * cellH;
  const ox = (width - gridW) / 2 + 12;
  const oy = Math.max(36, (height - 40 - gridH) / 2);

  rows.forEach((row, r) => {
    if (mat.rowLabels?.[r]) {
      ctx.fillStyle = palette.muted;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(mat.rowLabels[r], ox - 8, oy + r * cellH + cellH / 2);
    }
    row.forEach((val, c) => {
      if (r === 0 && mat.colLabels?.[c]) {
        ctx.fillStyle = palette.muted;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(mat.colLabels[c], ox + c * cellW + cellW / 2, oy - 6);
      }
      const x = ox + c * cellW;
      const y = oy + r * cellH;
      const isAct = mat.activeCell && mat.activeCell[0] === r && mat.activeCell[1] === c;
      const isDep = mat.depCells?.some(([dr, dc]) => dr === r && dc === c);

      ctx.fillStyle = isAct ? palette.accent : isDep ? palette.compare + '44' : palette.surface;
      ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
      ctx.strokeStyle = isAct ? palette.accent : isDep ? palette.compare : palette.stroke;
      ctx.lineWidth = isAct || isDep ? 2 : 1;
      ctx.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2);

      ctx.fillStyle = isAct ? '#ffffff' : palette.text;
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(val), x + cellW / 2, y + cellH / 2);
    });
  });
}

export default function LinearEngine({ frame, width, height }: LinearEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useSettingsStore((s) => s.theme);
  const stateRef = useRef<{
    mode: LinearRenderMode;
    cells: CellItem[];
    highlighted: Set<number>;
    highlightMode: 'accent' | 'compare' | 'swap' | 'frontier' | 'success' | 'error';
    swapIndices: number[] | null;
    pointers: Map<string, { from: number; to: number }>;
    linkedMode: boolean;
    annotation: string;
    formulaBanner: string;
    hanoi: HanoiState | null;
    matrix: MatrixState | null;
  }>({
    mode: 'cells',
    cells: [],
    highlighted: new Set(),
    highlightMode: 'accent',
    swapIndices: null,
    pointers: new Map(),
    linkedMode: false,
    annotation: '',
    formulaBanner: '',
    hanoi: null,
    matrix: null,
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
    const { cells, highlighted, highlightMode, linkedMode, annotation, formulaBanner } = state;

    const activeAccent =
      highlightMode === 'compare'
        ? palette.compare
        : highlightMode === 'swap'
        ? palette.swap
        : highlightMode === 'frontier'
        ? palette.frontier
        : highlightMode === 'success'
        ? palette.success
        : highlightMode === 'error'
        ? palette.error
        : palette.accent;

    if (formulaBanner) {
      ctx.fillStyle = palette.surface;
      drawRoundedRect(ctx, 20, 14, width - 40, 32, 6);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = palette.text;
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(formulaBanner, width / 2, 30);
    }

    if (state.mode === 'hanoi' && state.hanoi) {
      drawHanoiScene(ctx, state.hanoi, palette, width, height);
      return;
    }

    if (state.mode === 'matrix' && state.matrix) {
      drawMatrixScene(ctx, state.matrix, palette, width, height);
      return;
    }

    if (cells.length === 0) {
      if (!formulaBanner) {
        ctx.fillStyle = palette.muted;
        ctx.font = '14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Press Play or Step Forward to start the visualization', width / 2, height / 2);
      }
      return;
    }

    if (state.mode === 'bars' && cells.every((c) => !Number.isNaN(Number(c.value)))) {
      drawBarsScene(ctx, cells, highlighted, activeAccent, highlightMode, state.swapIndices, palette, width, height);
      return;
    }

    if (state.mode === 'stack') {
      drawStackScene(ctx, cells, highlighted, activeAccent, palette, width, height);
      return;
    }

    if (state.mode === 'circular') {
      drawCircularQueueScene(ctx, cells, highlighted, activeAccent, palette, width, height);
      return;
    }

    // Standard Array / Queue Conduit / Linked List Split Nodes / Hash Table Buckets
    const hasNullTail = linkedMode && cells.length > 0;
    const gap = linkedMode ? 24 : 8;
    const maxCellW = Math.min(
      linkedMode ? 96 : 86,
      Math.max(48, Math.floor((width - (hasNullTail ? 110 : 64) - gap * (cells.length - 1)) / Math.max(1, cells.length)))
    );
    const cellH = 48;
    const totalW = cells.length * maxCellW + (cells.length - 1) * gap + (hasNullTail ? 52 : 0);
    const startX = Math.max(24, (width - totalW) / 2);
    const startY = Math.max(66, height / 2 - cellH / 2 - 12);

    if (state.mode === 'queue') {
      // Queue entry/exit rail banner
      ctx.strokeStyle = palette.edge;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(startX - 8, startY - 8);
      ctx.lineTo(startX + totalW + 8, startY - 8);
      ctx.moveTo(startX - 8, startY + cellH + 8);
      ctx.lineTo(startX + totalW + 8, startY + cellH + 8);
      ctx.stroke();

      ctx.fillStyle = palette.swap;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('<- FRONT (OUT)', startX, startY - 18);
      ctx.fillStyle = palette.success;
      ctx.textAlign = 'right';
      ctx.fillText('REAR (IN) <-', startX + totalW, startY - 18);
    }

    cells.forEach((cell, i) => {
      const x = startX + i * (maxCellW + gap);
      const y = startY;
      const isHi = highlighted.has(i);

      if (linkedMode) {
        // Two-compartment Linked List node: [ DATA | NEXT ]
        const dataW = Math.round(maxCellW * 0.68);
        drawRoundedRect(ctx, x, y, maxCellW, cellH, 6);
        ctx.fillStyle = isHi ? activeAccent : palette.surface;
        ctx.fill();
        ctx.strokeStyle = isHi ? activeAccent : palette.stroke;
        ctx.lineWidth = isHi ? 2.5 : 2;
        ctx.stroke();

        // Divider between data and pointer field
        ctx.beginPath();
        ctx.strokeStyle = isHi ? '#ffffff66' : palette.stroke;
        ctx.lineWidth = 1.25;
        ctx.moveTo(x + dataW, y);
        ctx.lineTo(x + dataW, y + cellH);
        ctx.stroke();

        ctx.fillStyle = isHi ? '#ffffff' : palette.text;
        ctx.font = '600 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const txt = cell.value.length > 7 ? cell.value.slice(0, 6) + '…' : cell.value;
        ctx.fillText(txt, x + dataW / 2, y + cellH / 2);

        // Next dot inside pointer slot
        ctx.beginPath();
        ctx.arc(x + dataW + (maxCellW - dataW) / 2, y + cellH / 2, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = isHi ? '#ffffff' : palette.accent;
        ctx.fill();
      } else {
        drawRoundedRect(ctx, x, y, maxCellW, cellH, 6);
        ctx.fillStyle = isHi ? activeAccent : palette.surface;
        ctx.fill();
        ctx.strokeStyle = isHi ? activeAccent : palette.stroke;
        ctx.lineWidth = isHi ? 2.5 : 2;
        ctx.stroke();

        ctx.fillStyle = isHi ? '#ffffff' : palette.text;
        ctx.font = '600 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const txt = cell.value.length > 10 ? cell.value.slice(0, 9) + '…' : cell.value;
        ctx.fillText(txt, x + maxCellW / 2, y + cellH / 2);
      }

      if (cell.label) {
        ctx.fillStyle = palette.text;
        ctx.font = '700 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cell.label, x + maxCellW / 2, y - 12);
      }

      ctx.fillStyle = palette.muted;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i), x + maxCellW / 2, y + cellH + 15);

      if (linkedMode) {
        const ax1 = i === cells.length - 1 ? x + maxCellW + 2 : x + maxCellW + 2;
        const ax2 = x + maxCellW + gap - 3;
        const ay = y + cellH / 2;
        ctx.beginPath();
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 2;
        ctx.moveTo(ax1, ay);
        ctx.lineTo(ax2, ay);
        ctx.stroke();
        ctx.beginPath();
        ctx.fillStyle = palette.accent;
        ctx.moveTo(ax2, ay);
        ctx.lineTo(ax2 - 6, ay - 4);
        ctx.lineTo(ax2 - 6, ay + 4);
        ctx.closePath();
        ctx.fill();

        if (i === cells.length - 1) {
          ctx.fillStyle = palette.muted;
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText('NULL', ax2 + 4, ay);
        }
      }

      // Collision chain buckets extending downward with arrows
      if (cell.chain && cell.chain.length > 0) {
        cell.chain.forEach((entry, ci) => {
          const cy = y + cellH + 34 + ci * 32;
          ctx.beginPath();
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 1.5;
          ctx.moveTo(x + maxCellW / 2, ci === 0 ? y + cellH + 22 : cy - 10);
          ctx.lineTo(x + maxCellW / 2, cy);
          ctx.stroke();

          drawRoundedRect(ctx, x + 2, cy, maxCellW - 4, 22, 4);
          ctx.fillStyle = palette.surfaceAlt;
          ctx.fill();
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.fillStyle = palette.text;
          ctx.font = '11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(entry, x + maxCellW / 2, cy + 11);
        });
      }
    });

    // Pointer arcs
    state.pointers.forEach((ptr, label) => {
      if (ptr.from < 0 || ptr.to < 0 || ptr.from >= cells.length || ptr.to >= cells.length) return;
      const fromX = startX + ptr.from * (maxCellW + gap) + maxCellW / 2;
      const toX = startX + ptr.to * (maxCellW + gap) + maxCellW / 2;
      const arrowY = startY - 22;
      ctx.beginPath();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2.5;
      ctx.moveTo(fromX, arrowY);
      ctx.quadraticCurveTo((fromX + toX) / 2, arrowY - 18, toX, arrowY);
      ctx.stroke();
      ctx.fillStyle = palette.text;
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, (fromX + toX) / 2, arrowY - 20);
    });

    if (annotation) {
      ctx.fillStyle = palette.muted;
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(annotation, width / 2, height - 46);
    }
  }, [width, height, theme]);

  useEffect(() => {
    if (!frame) return;
    const p = (frame.payload ?? {}) as Record<string, unknown>;
    const state = stateRef.current;

    const findIndexByCellId = (cellId: unknown): number => {
      if (typeof cellId !== 'string') return -1;
      return state.cells.findIndex((c) => c.id === cellId);
    };

    switch (frame.action) {
      case 'hanoi_state': {
        state.mode = 'hanoi';
        state.formulaBanner = '';
        state.hanoi = {
          pegs: (p.pegs as Record<string, number[]>) ?? { A: [3, 2, 1], B: [], C: [] },
          moving: p.moving as HanoiMoving | undefined,
          moveCount: typeof p.moveCount === 'number' ? p.moveCount : undefined,
          totalMoves: typeof p.totalMoves === 'number' ? p.totalMoves : undefined,
        };
        break;
      }

      case 'matrix_state': {
        state.mode = 'matrix';
        state.formulaBanner = typeof p.formula === 'string' ? p.formula : '';
        state.matrix = {
          rows: Array.isArray(p.matrix) ? (p.matrix as (string | number)[][]) : [],
          rowLabels: Array.isArray(p.rowLabels) ? p.rowLabels.map(String) : undefined,
          colLabels: Array.isArray(p.colLabels) ? p.colLabels.map(String) : undefined,
          activeCell: Array.isArray(p.activeCell) ? (p.activeCell as [number, number]) : undefined,
          depCells: Array.isArray(p.depCells) ? (p.depCells as [number, number][]) : undefined,
        };
        break;
      }

      case 'init':
      case 'set':
      case 'init_cells': {
        state.highlighted.clear();
        state.pointers.clear();
        state.swapIndices = null;
        state.hanoi = null;
        state.matrix = null;
        state.formulaBanner = typeof p.formula === 'string' ? p.formula : '';
        state.annotation = typeof p.annotation === 'string' ? p.annotation : '';
        state.linkedMode = Boolean(p.pointers || p.nullTerminator);

        const requestedMode = typeof p.mode === 'string' ? (p.mode as LinearRenderMode) : undefined;
        if (requestedMode) {
          state.mode = requestedMode;
        } else if (state.linkedMode) {
          state.mode = 'cells';
        } else if (!state.mode || state.mode === 'hanoi' || state.mode === 'matrix') {
          state.mode = 'cells';
        }

        if (Array.isArray(p.cells)) {
          state.cells = p.cells.map((c, idx) => {
            if (typeof c === 'object' && c !== null) {
              const obj = c as Record<string, unknown>;
              return {
                id: String(obj.id ?? `c${idx}`),
                value: obj.value === null || obj.value === undefined ? 'null' : String(obj.value),
                label: typeof obj.label === 'string' ? obj.label : undefined,
                fields: Array.isArray(obj.fields) ? obj.fields.map(String) : undefined,
              };
            }
            return { id: `c${idx}`, value: String(c) };
          });
        } else if (Array.isArray(p.values)) {
          const labels = Array.isArray(p.labels) ? p.labels.map(String) : [];
          state.cells = p.values.map((v, idx) => ({
            id: `c${idx}`,
            value: v === null || v === undefined ? 'empty' : String(v),
            label: labels[idx],
          }));
        }
        break;
      }

      case 'highlight':
      case 'highlight_cell':
      case 'traverse_step': {
        state.swapIndices = null;
        state.highlightMode =
          p.color === 'green'
            ? 'success'
            : p.color === 'red'
            ? 'error'
            : p.color === 'gold'
            ? 'compare'
            : p.color === 'cyan' || p.color === 'violet'
            ? 'frontier'
            : p.color === 'swap'
            ? 'swap'
            : 'accent';
        state.annotation = typeof p.annotation === 'string' ? p.annotation : '';
        if (Array.isArray(p.indices)) {
          state.highlighted = new Set(p.indices.map(Number));
        } else if (typeof p.index === 'number') {
          state.highlighted = new Set([p.index]);
        } else if (p.cellId !== undefined) {
          const idx = findIndexByCellId(p.cellId);
          state.highlighted = idx >= 0 ? new Set([idx]) : new Set();
        }
        break;
      }

      case 'swap': {
        if (Array.isArray(p.indices) && p.indices.length >= 2) {
          const [a, b] = p.indices.map(Number);
          if (state.cells[a] && state.cells[b]) {
            const tmp = state.cells[a];
            state.cells[a] = state.cells[b];
            state.cells[b] = tmp;
            state.highlighted = new Set([a, b]);
            state.swapIndices = [a, b];
            state.highlightMode = 'swap';
          }
        }
        break;
      }

      case 'insert':
      case 'insert_cell': {
        state.swapIndices = null;
        const idx = typeof p.index === 'number' ? p.index : state.cells.length;
        const val = p.value === null || p.value === undefined ? '?' : String(p.value);
        if (p.index !== undefined && state.cells[idx] && state.cells[idx].value === 'empty') {
          state.cells[idx] = { ...state.cells[idx], value: val };
        } else {
          state.cells.splice(Math.max(0, Math.min(idx, state.cells.length)), 0, {
            id: String(p.id ?? `ins_${idx}`),
            value: val,
            label: typeof p.label === 'string' ? p.label : undefined,
          });
        }
        state.highlighted = new Set([Math.min(idx, state.cells.length - 1)]);
        state.highlightMode = 'success';
        break;
      }

      case 'remove':
      case 'delete_cell': {
        state.swapIndices = null;
        const idx = typeof p.index === 'number' ? p.index : findIndexByCellId(p.cellId);
        if (idx >= 0 && idx < state.cells.length) {
          state.cells.splice(idx, 1);
          state.highlighted = new Set([Math.min(idx, Math.max(0, state.cells.length - 1))]);
          state.highlightMode = 'error';
        }
        break;
      }

      case 'hash_compute': {
        const formula = typeof p.formula === 'string' ? p.formula : `${String(p.key ?? '')} -> index ${String(p.result ?? '')}`;
        state.formulaBanner = `h(${String(p.key ?? '')}) | ${formula}`;
        if (typeof p.result === 'number') {
          state.highlighted = new Set([p.result]);
          state.highlightMode = 'accent';
        }
        break;
      }

      case 'collision_chain': {
        const idx = typeof p.index === 'number' ? p.index : 0;
        const chainVals = Array.isArray(p.chain) ? p.chain.map(String) : [];
        if (state.cells[idx]) {
          state.cells[idx] = { ...state.cells[idx], chain: chainVals };
          state.highlighted = new Set([idx]);
          state.highlightMode = 'error';
        }
        break;
      }

      case 'pointer': {
        if (p.from !== undefined && p.to !== undefined) {
          state.pointers.set(String(p.label ?? 'ptr'), {
            from: Number(p.from),
            to: Number(p.to),
          });
        }
        break;
      }

      case 'clear':
      case 'clear_highlight':
        if (frame.action === 'clear') {
          state.cells = [];
          state.hanoi = null;
          state.matrix = null;
        }
        state.highlighted.clear();
        state.swapIndices = null;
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
