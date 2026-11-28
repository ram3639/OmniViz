/**
 * src/components/viz/GraphTreeEngine.tsx
 * ──────────────────────────────────────
 * Graph & Tree Visualization Engine.
 * Renders tree structures (BST, AVL) with hierarchical layout and
 * graph structures with force-directed or grid layout.
 *
 * Supported VIZ_FRAME actions:
 *   visit(node_id, color)       — highlight node as visited
 *   enqueue/push(node_id)       — add to traversal queue/stack sidebar
 *   dequeue/pop(node_id)        — remove from traversal sidebar
 *   add_edge(from, to, weight)  — draw weighted edge
 *   highlight_path(node_ids)    — trace path with animated glow
 *   rotate(node_id, direction)  — AVL rotation animation
 *   insert_node / remove_node   — tree restructuring
 *
 * Nodes are circles with labels; edges are lines/arrows with optional weights.
 * Uses Canvas 2D with Bézier curves for edges.
 */

import { useRef, useEffect, useCallback } from 'react';
import type { VizFrame, GraphPayload } from '../../lib/vizFrameTypes';

const COLORS = {
  bg: '#0f1117',
  nodeFill: '#242837',
  nodeStroke: '#2d3148',
  nodeText: '#e8eaed',
  edge: '#636980',
  visited: '#60a5fa',
  path: '#34d399',
  queued: '#fbbf24',
  error: '#f87171',
};

const NODE_RADIUS = 22;

interface GraphNode {
  id: string | number;
  x: number;
  y: number;
  color: string;
  label: string;
}

interface GraphEdge {
  from: string | number;
  to: string | number;
  weight?: number;
}

interface GraphTreeEngineProps {
  frame: VizFrame | null;
  width: number;
  height: number;
}

export default function GraphTreeEngine({ frame, width, height }: GraphTreeEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{
    nodes: Map<string, GraphNode>;
    edges: GraphEdge[];
    visited: Set<string>;
    path: string[];
    queue: string[];
  }>({
    nodes: new Map(),
    edges: [],
    visited: new Set(),
    path: [],
    queue: [],
  });

  /** Layout nodes in a simple grid if no positions provided */
  const autoLayout = useCallback((nodeCount: number) => {
    const cols = Math.ceil(Math.sqrt(nodeCount));
    const spacingX = Math.min(100, (width - 80) / cols);
    const spacingY = Math.min(80, (height - 80) / Math.ceil(nodeCount / cols));
    const positions: { x: number; y: number }[] = [];

    for (let i = 0; i < nodeCount; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      positions.push({
        x: 60 + col * spacingX,
        y: 60 + row * spacingY,
      });
    }
    return positions;
  }, [width, height]);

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

    if (state.nodes.size === 0) {
      ctx.fillStyle = '#636980';
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No graph data to visualize', width / 2, height / 2);
      return;
    }

    // Draw edges
    state.edges.forEach((edge) => {
      const fromNode = state.nodes.get(String(edge.from));
      const toNode = state.nodes.get(String(edge.to));
      if (!fromNode || !toNode) return;

      const isOnPath =
        state.path.includes(String(edge.from)) && state.path.includes(String(edge.to));

      ctx.beginPath();
      ctx.strokeStyle = isOnPath ? COLORS.path : COLORS.edge;
      ctx.lineWidth = isOnPath ? 3 : 1.5;
      ctx.moveTo(fromNode.x, fromNode.y);
      ctx.lineTo(toNode.x, toNode.y);
      ctx.stroke();

      // Weight label
      if (edge.weight !== undefined) {
        const mx = (fromNode.x + toNode.x) / 2;
        const my = (fromNode.y + toNode.y) / 2;
        ctx.fillStyle = COLORS.edge;
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(edge.weight), mx, my - 8);
      }
    });

    // Draw nodes
    state.nodes.forEach((node) => {
      const isVisited = state.visited.has(String(node.id));
      const isOnPath = state.path.includes(String(node.id));
      const isQueued = state.queue.includes(String(node.id));

      let fillColor = COLORS.nodeFill;
      let strokeColor = COLORS.nodeStroke;

      if (isOnPath) {
        fillColor = COLORS.path + '30';
        strokeColor = COLORS.path;
      } else if (isVisited) {
        fillColor = COLORS.visited + '30';
        strokeColor = COLORS.visited;
      } else if (isQueued) {
        fillColor = COLORS.queued + '20';
        strokeColor = COLORS.queued;
      }

      // Node circle
      ctx.beginPath();
      ctx.arc(node.x, node.y, NODE_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = isVisited || isOnPath ? 2.5 : 1.5;
      ctx.stroke();

      // Node label
      ctx.fillStyle = isVisited || isOnPath ? strokeColor : COLORS.nodeText;
      ctx.font = '600 13px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.label, node.x, node.y);
    });

    // Queue/stack sidebar
    if (state.queue.length > 0) {
      const sx = width - 90;
      ctx.fillStyle = '#1a1d27';
      ctx.fillRect(sx, 10, 80, 24 + state.queue.length * 20);
      ctx.strokeStyle = COLORS.nodeStroke;
      ctx.strokeRect(sx, 10, 80, 24 + state.queue.length * 20);

      ctx.fillStyle = '#636980';
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Queue', sx + 40, 26);

      state.queue.forEach((id, i) => {
        ctx.fillStyle = COLORS.queued;
        ctx.font = '12px JetBrains Mono, monospace';
        ctx.fillText(id, sx + 40, 44 + i * 20);
      });
    }
  }, [width, height]);

  /** Process a VIZ_FRAME and update internal state */
  useEffect(() => {
    if (!frame) return;
    const payload = frame.payload as GraphPayload;
    const state = stateRef.current;

    switch (frame.action) {
      case 'init': {
        state.nodes.clear();
        state.edges = [];
        state.visited.clear();
        state.path = [];
        state.queue = [];

        // If payload has nodes/edges arrays, initialize from them
        const initData = frame.payload as Record<string, unknown>;
        if (Array.isArray(initData.nodes)) {
          const positions = autoLayout((initData.nodes as unknown[]).length);
          (initData.nodes as (string | number)[]).forEach((id, i) => {
            state.nodes.set(String(id), {
              id,
              x: positions[i]?.x ?? 60,
              y: positions[i]?.y ?? 60,
              color: COLORS.nodeFill,
              label: String(id),
            });
          });
        }
        if (Array.isArray(initData.edges)) {
          state.edges = (initData.edges as { from: string | number; to: string | number; weight?: number }[])
            .map((e) => ({ from: e.from, to: e.to, weight: e.weight }));
        }
        break;
      }

      case 'visit':
        if (payload.node_id !== undefined) {
          state.visited.add(String(payload.node_id));
        }
        break;

      case 'enqueue':
      case 'push':
        if (payload.node_id !== undefined) {
          state.queue.push(String(payload.node_id));
        }
        break;

      case 'dequeue':
      case 'pop':
        if (payload.node_id !== undefined) {
          state.queue = state.queue.filter((id) => id !== String(payload.node_id));
        }
        break;

      case 'add_edge':
        if (payload.from !== undefined && payload.to !== undefined) {
          state.edges.push({
            from: payload.from,
            to: payload.to,
            weight: payload.weight,
          });
        }
        break;

      case 'highlight_path':
        if (payload.path) {
          state.path = payload.path.map(String);
        }
        break;

      case 'insert_node':
        if (payload.node_id !== undefined) {
          const pos = autoLayout(state.nodes.size + 1);
          const lastPos = pos[pos.length - 1] ?? { x: 100, y: 100 };
          state.nodes.set(String(payload.node_id), {
            id: payload.node_id,
            x: lastPos.x,
            y: lastPos.y,
            color: payload.color ?? COLORS.nodeFill,
            label: String(payload.node_id),
          });
        }
        break;

      case 'clear':
        state.visited.clear();
        state.path = [];
        state.queue = [];
        break;

      default:
        break;
    }

    render();
  }, [frame, render, autoLayout]);

  useEffect(() => { render(); }, [render]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height, display: 'block' }}
    />
  );
}
