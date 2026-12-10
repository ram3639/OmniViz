/**
 * src/components/viz/GraphTreeEngine.tsx
 * ──────────────────────────────────────
 * Theme-aware Graph, Tree & 2D Grid Visualization Engine.
 * Supports graph/tree node-edge rendering plus 2D maze/grid pathfinding
 * (init_grid, visit_node, expand_frontier, trace_path, update_cost, compare_paths)
 * across Dark, Light, and Classroom Projection modes.
 */

import { useRef, useEffect, useCallback } from 'react';
import type { VizFrame } from '../../lib/vizFrameTypes';
import { useSettingsStore } from '../../stores/settingsStore';
import { getVizPalette } from '../../lib/vizTheme';

interface GraphNode {
  id: string;
  x: number;
  y: number;
  label: string;
}

interface GraphEdge {
  from: string;
  to: string;
  weight?: number;
}

interface GridState {
  rows: number;
  cols: number;
  start?: [number, number];
  goal?: [number, number];
  walls: Set<string>;
  visited: Set<string>;
  frontier: Set<string>;
  path: Set<string>;
  costs: Map<string, string>;
}

interface GraphTreeEngineProps {
  frame: VizFrame | null;
  width: number;
  height: number;
}

export default function GraphTreeEngine({ frame, width, height }: GraphTreeEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useSettingsStore((s) => s.theme);

  const stateRef = useRef<{
    mode: 'graph' | 'grid';
    nodes: Map<string, GraphNode>;
    edges: GraphEdge[];
    directed: boolean;
    visited: Set<string>;
    activeNode: string | null;
    path: string[];
    queue: string[];
    nodeScores: Map<string, string>;
    grid: GridState;
    annotation: string;
  }>({
    mode: 'graph',
    nodes: new Map(),
    edges: [],
    directed: false,
    visited: new Set(),
    activeNode: null,
    path: [],
    queue: [],
    nodeScores: new Map(),
    grid: {
      rows: 0,
      cols: 0,
      walls: new Set(),
      visited: new Set(),
      frontier: new Set(),
      path: new Set(),
      costs: new Map(),
    },
    annotation: '',
  });

  const autoLayout = useCallback(
    (ids: string[]) => {
      const count = ids.length;
      const positions = new Map<string, { x: number; y: number }>();
      if (count === 0) return positions;
      const cx = width / 2;
      const cy = height / 2 - 10;
      const rx = Math.max(70, Math.min(width * 0.34, 210));
      const ry = Math.max(55, Math.min(height * 0.32, 130));
      ids.forEach((id, i) => {
        if (count === 1) {
          positions.set(id, { x: cx, y: cy });
        } else {
          const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
          positions.set(id, {
            x: cx + Math.cos(angle) * rx,
            y: cy + Math.sin(angle) * ry,
          });
        }
      });
      return positions;
    },
    [width, height]
  );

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

    // ── Grid Mode ──
    if (state.mode === 'grid' && state.grid.rows > 0 && state.grid.cols > 0) {
      const { rows, cols, start, goal, walls, visited, frontier, path, costs } = state.grid;
      const availW = width - 48;
      const availH = height - 74;
      const cellSize = Math.max(22, Math.min(44, Math.floor(Math.min(availW / cols, availH / rows))));
      const gridW = cols * cellSize;
      const gridH = rows * cellSize;
      const ox = (width - gridW) / 2;
      const oy = Math.max(16, (height - 46 - gridH) / 2);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const key = `${r},${c}`;
          const x = ox + c * cellSize;
          const y = oy + r * cellSize;
          const isStart = start && start[0] === r && start[1] === c;
          const isGoal = goal && goal[0] === r && goal[1] === c;

          let fill = palette.surface;
          let textColor = palette.text;
          if (walls.has(key)) {
            fill = palette.wall;
            textColor = palette.muted;
          } else if (path.has(key)) {
            fill = palette.success;
            textColor = '#ffffff';
          } else if (isStart || isGoal) {
            fill = palette.swap;
            textColor = '#ffffff';
          } else if (visited.has(key)) {
            fill = palette.accent;
            textColor = '#ffffff';
          } else if (frontier.has(key)) {
            fill = palette.frontier + '55';
          }

          ctx.fillStyle = fill;
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
          ctx.strokeStyle = path.has(key) ? palette.success : frontier.has(key) ? palette.frontier : palette.stroke;
          ctx.lineWidth = path.has(key) ? 2.5 : 1.5;
          ctx.strokeRect(x + 1, y + 1, cellSize - 2, cellSize - 2);

          const label = isStart ? 'S' : isGoal ? 'G' : costs.get(key) ?? '';
          if (label) {
            ctx.fillStyle = textColor;
            ctx.font = '700 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, x + cellSize / 2, y + cellSize / 2);
          }
        }
      }
      return;
    }

    // ── Graph Mode ──
    if (state.nodes.size === 0) {
      ctx.fillStyle = palette.muted;
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Press Play or Step Forward to explore the graph/tree', width / 2, height / 2);
      return;
    }

    state.edges.forEach((edge) => {
      const fromNode = state.nodes.get(edge.from);
      const toNode = state.nodes.get(edge.to);
      if (!fromNode || !toNode) return;

      const onPath =
        state.path.includes(edge.from) &&
        state.path.includes(edge.to) &&
        Math.abs(state.path.indexOf(edge.from) - state.path.indexOf(edge.to)) === 1;

      ctx.beginPath();
      ctx.strokeStyle = onPath ? palette.success : palette.edge;
      ctx.lineWidth = onPath ? 3.5 : 2.25;
      ctx.moveTo(fromNode.x, fromNode.y);
      ctx.lineTo(toNode.x, toNode.y);
      ctx.stroke();

      if (state.directed) {
        const angle = Math.atan2(toNode.y - fromNode.y, toNode.x - fromNode.x);
        const ax = toNode.x - Math.cos(angle) * 23;
        const ay = toNode.y - Math.sin(angle) * 23;
        ctx.beginPath();
        ctx.fillStyle = onPath ? palette.success : palette.edge;
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - Math.cos(angle - 0.45) * 9, ay - Math.sin(angle - 0.45) * 9);
        ctx.lineTo(ax - Math.cos(angle + 0.45) * 9, ay - Math.sin(angle + 0.45) * 9);
        ctx.closePath();
        ctx.fill();
      }

      if (edge.weight !== undefined) {
        const mx = (fromNode.x + toNode.x) / 2;
        const my = (fromNode.y + toNode.y) / 2;
        ctx.fillStyle = palette.bg;
        ctx.fillRect(mx - 10, my - 9, 20, 18);
        ctx.fillStyle = palette.text;
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(edge.weight), mx, my);
      }
    });

    state.nodes.forEach((node, key) => {
      const isVisited = state.visited.has(key);
      const isActive = state.activeNode === key;
      const isOnPath = state.path.includes(key);
      const isQueued = state.queue.includes(key);

      let fill = palette.surface;
      let stroke = palette.stroke;
      let txtColor = palette.text;

      if (isOnPath) {
        fill = palette.success;
        stroke = palette.success;
        txtColor = '#ffffff';
      } else if (isActive) {
        fill = palette.compare;
        stroke = '#ffffff';
        txtColor = '#ffffff';
      } else if (isVisited) {
        fill = palette.accent;
        stroke = palette.accent;
        txtColor = '#ffffff';
      } else if (isQueued) {
        fill = palette.frontier + '44';
        stroke = palette.frontier;
      }

      ctx.beginPath();
      ctx.arc(node.x, node.y, 21, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = isActive ? 3 : 2;
      ctx.stroke();

      ctx.fillStyle = txtColor;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.label, node.x, node.y);

      const scoreTxt = state.nodeScores.get(key);
      if (scoreTxt !== undefined) {
        const w = Math.max(36, scoreTxt.length * 7 + 12);
        const sy = node.y + 26;
        ctx.fillStyle = palette.surfaceAlt;
        ctx.fillRect(node.x - w / 2, sy, w, 16);
        ctx.strokeStyle = isActive || isVisited ? stroke : palette.stroke;
        ctx.lineWidth = 1;
        ctx.strokeRect(node.x - w / 2, sy, w, 16);
        ctx.fillStyle = palette.text;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(scoreTxt, node.x, sy + 8);
      }
    });

    if (state.queue.length > 0) {
      const sx = width - 98;
      ctx.fillStyle = palette.surface;
      ctx.fillRect(sx, 12, 86, 24 + state.queue.length * 18);
      ctx.strokeStyle = palette.stroke;
      ctx.strokeRect(sx, 12, 86, 24 + state.queue.length * 18);
      ctx.fillStyle = palette.muted;
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('QUEUE', sx + 43, 24);
      state.queue.forEach((q, idx) => {
        ctx.fillStyle = palette.text;
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillText(q, sx + 43, 40 + idx * 18);
      });
    }
  }, [width, height, theme]);

  useEffect(() => {
    if (!frame) return;
    const p = (frame.payload ?? {}) as Record<string, unknown>;
    const state = stateRef.current;

    const coordKey = (v: unknown): string | null => {
      if (Array.isArray(v) && v.length >= 2) return `${v[0]},${v[1]}`;
      return null;
    };

    const applyScores = (scoresObj: unknown) => {
      if (typeof scoresObj === 'object' && scoresObj !== null) {
        Object.entries(scoresObj as Record<string, unknown>).forEach(([k, v]) => {
          const val = typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(2) : String(v);
          state.nodeScores.set(k, val);
        });
      }
    };

    switch (frame.action) {
      case 'init': {
        state.mode = 'graph';
        state.nodes.clear();
        state.edges = [];
        state.directed = Boolean(p.directed);
        state.visited.clear();
        state.activeNode = null;
        state.path = [];
        state.queue = [];
        state.nodeScores.clear();
        const rawNodes = Array.isArray(p.nodes) ? p.nodes : [];
        const ids = rawNodes.map((n) => (typeof n === 'object' && n !== null ? String((n as { id: unknown }).id) : String(n)));
        const pos = autoLayout(ids);
        rawNodes.forEach((n, idx) => {
          const obj = typeof n === 'object' && n !== null ? (n as Record<string, unknown>) : null;
          const id = ids[idx];
          const pPos = pos.get(id) ?? { x: width / 2, y: height / 2 };
          state.nodes.set(id, {
            id,
            x: typeof obj?.x === 'number' ? obj.x : pPos.x,
            y: typeof obj?.y === 'number' ? obj.y : pPos.y,
            label: typeof obj?.label === 'string' ? obj.label : id,
          });
        });
        if (Array.isArray(p.edges)) {
          state.edges = p.edges.map((e) => {
            const edge = e as Record<string, unknown>;
            return {
              from: String(edge.from),
              to: String(edge.to),
              weight: typeof edge.weight === 'number' ? edge.weight : undefined,
            };
          });
        }
        applyScores(p.scores);
        break;
      }

      case 'update_scores': {
        if (p.scores) applyScores(p.scores);
        if (p.node_id !== undefined) {
          const nid = String(p.node_id);
          state.activeNode = nid;
          state.visited.add(nid);
        }
        break;
      }

      case 'init_grid': {
        state.mode = 'grid';
        const rows = typeof p.rows === 'number' ? p.rows : 6;
        const cols = typeof p.cols === 'number' ? p.cols : 8;
        const walls = new Set<string>();
        if (Array.isArray(p.walls)) {
          p.walls.forEach((w) => {
            const k = coordKey(w);
            if (k) walls.add(k);
          });
        }
        state.grid = {
          rows,
          cols,
          start: Array.isArray(p.start) ? [Number(p.start[0]), Number(p.start[1])] : undefined,
          goal: Array.isArray(p.goal) ? [Number(p.goal[0]), Number(p.goal[1])] : undefined,
          walls,
          visited: new Set(),
          frontier: new Set(),
          path: new Set(),
          costs: new Map(),
        };
        break;
      }

      case 'visit':
      case 'visit_node': {
        const ck = coordKey(p.node ?? p.node_id);
        if (state.mode === 'grid' && ck) {
          state.grid.visited.add(ck);
        } else if (p.node_id !== undefined || p.node !== undefined) {
          const nid = String(p.node_id ?? p.node);
          state.activeNode = nid;
          state.visited.add(nid);
          if (p.scores) applyScores(p.scores);
        }
        break;
      }

      case 'expand_frontier': {
        if (state.mode === 'grid' && Array.isArray(p.neighbors)) {
          p.neighbors.forEach((n) => {
            const ck = coordKey(n);
            if (ck) state.grid.frontier.add(ck);
          });
        }
        break;
      }

      case 'update_cost': {
        const ck = coordKey(p.node ?? p.cell);
        if (state.mode === 'grid' && ck) {
          const val = p.f ?? p.cost ?? p.g ?? '';
          state.grid.costs.set(ck, String(val));
        }
        break;
      }

      case 'trace_path':
      case 'highlight_path':
      case 'compare_paths': {
        const rawPath = Array.isArray(p.path) ? p.path : Array.isArray(p.optimal) ? p.optimal : [];
        if (state.mode === 'grid') {
          state.grid.path = new Set(rawPath.map(coordKey).filter((k): k is string => k !== null));
        } else {
          state.path = rawPath.map(String);
        }
        break;
      }

      case 'enqueue':
      case 'push':
        if (p.node_id !== undefined) state.queue.push(String(p.node_id));
        break;

      case 'dequeue':
      case 'pop':
        if (p.node_id !== undefined) state.queue = state.queue.filter((q) => q !== String(p.node_id));
        break;

      case 'clear':
        state.visited.clear();
        state.activeNode = null;
        state.path = [];
        state.queue = [];
        state.nodeScores.clear();
        break;

      default:
        break;
    }

    render();
  }, [frame, render, autoLayout, width, height]);

  useEffect(() => {
    render();
  }, [render]);

  return <canvas ref={canvasRef} style={{ width, height, display: 'block' }} />;
}
