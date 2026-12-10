/**
 * src/components/studio/DSAPlayground.tsx
 * ───────────────────────────────────────
 * Full-screen Interactive Playground Simulator:
 *   - Collapsible Left Simulator Sidebar with crisp SVG icons (Open / Close)
 *   - Compact top bar + "Options ▾" dropdown popover + "Blank" button so the visualizer gets max vertical space
 *   - No background animation behind simulator; spans full viewport width cleanly
 *   - Draggable node circles in BOTH Trees (BST/AVL) AND Graphs (BFS/DFS/Dijkstra/Prim/Kruskal/Topo + Blank Canvas)
 *   - Interactive Paintable Wall 2D Grid + Dynamic Programming Matrix + Step-by-Step NLP + AI Puzzles
 *   - Synchronized live Pseudocode Highlight Panel + Try Coding in Algo Studio bridge
 */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Binary,
  Bot,
  Boxes,
  BrainCircuit,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Compass,
  Eraser,
  GitBranch,
  Grid3X3,
  Layers,
  ListOrdered,
  Network,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import VizCanvas from '../viz/VizCanvas';
import VizControls from '../viz/VizControls';
import { useVizPlayer } from '../../hooks/useVizPlayer';
import type { VizEngine } from '../../lib/vizFrameTypes';
import {
  PLAYGROUND_ALGOS,
  buildAVL,
  buildBST,
  generateAINLPTrace,
  generateDPMatrixSteps,
  generateGraphAlgoTrace,
  generateGridPathfindingTrace,
  generateLinearOrSortTrace,
  layoutTree,
  traverseTreeOrder,
  type DPStepSnapshot,
  type PlaygroundAlgoMeta,
  type PlaygroundCategoryId,
  type TreeNode,
} from '../../lib/playgroundAlgorithms';

interface FreeEdge {
  from: string;
  to: string;
  weight: number;
}

interface Pt {
  x: number;
  y: number;
}

const CAT_ICONS: Record<PlaygroundCategoryId, React.ReactNode> = {
  linear: <Boxes size={16} />,
  searching: <Search size={16} />,
  sorting: <ListOrdered size={16} />,
  trees: <Network size={16} />,
  graphs: <GitBranch size={16} />,
  grid: <Grid3X3 size={16} />,
  dp: <Layers size={16} />,
  ai: <Bot size={16} />,
  nlp: <BrainCircuit size={16} />,
  blank: <Compass size={16} />,
};

export default function DSAPlayground() {
  const navigate = useNavigate();
  const player = useVizPlayer();

  const [railOpen, setRailOpen] = useState(true);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>('bubble-sort');

  const currentMeta: PlaygroundAlgoMeta = useMemo(
    () => PLAYGROUND_ALGOS.find((a) => a.id === selectedId) ?? PLAYGROUND_ALGOS[0],
    [selectedId]
  );

  // Live Stats
  const [stats, setStats] = useState({ comparisons: 0, swaps: 0 });

  // 1. Array / Sort / Search state
  const [arrValues, setArrValues] = useState<number[]>([34, 12, 48, 7, 25, 19, 53, 15]);
  const [customArrText, setCustomArrText] = useState('34, 12, 48, 7, 25, 19, 53, 15');
  const [arraySize, setArraySize] = useState(8);
  const [insertVal, setInsertVal] = useState('');
  const [targetVal, setTargetVal] = useState('25');

  // 2. Tree (BST / AVL) state + Draggable circle position overrides
  const [treeNums, setTreeNums] = useState<number[]>([50, 30, 70, 20, 40, 60, 80]);
  const [treeInput, setTreeInput] = useState('25');
  const [treeHighlightVals, setTreeHighlightVals] = useState<number[]>([]);
  const [treeActiveIdx, setTreeActiveIdx] = useState(-1);
  const [treeActiveLine, setTreeActiveLine] = useState(-1);
  const [treeStatusMsg, setTreeStatusMsg] = useState('Drag any circle to reposition, or Insert/Traverse.');
  const [treePosOverrides, setTreePosOverrides] = useState<Record<number, Pt>>({});
  const [draggingTreeNode, setDraggingTreeNode] = useState<number | null>(null);
  const treeSvgRef = useRef<SVGSVGElement>(null);

  // 3. Interactive Draggable Graph state (for Graphs + Blank Playground)
  const [graphNodes, setGraphNodes] = useState<string[]>(['S', 'A', 'B', 'C', 'D', 'G']);
  const [graphEdges, setGraphEdges] = useState<FreeEdge[]>([
    { from: 'S', to: 'A', weight: 2 },
    { from: 'S', to: 'B', weight: 5 },
    { from: 'A', to: 'C', weight: 3 },
    { from: 'A', to: 'D', weight: 4 },
    { from: 'B', to: 'D', weight: 1 },
    { from: 'C', to: 'G', weight: 4 },
    { from: 'D', to: 'G', weight: 2 },
  ]);
  const [graphPos, setGraphPos] = useState<Record<string, Pt>>({
    S: { x: 90, y: 155 },
    A: { x: 220, y: 75 },
    B: { x: 220, y: 235 },
    C: { x: 375, y: 75 },
    D: { x: 375, y: 235 },
    G: { x: 515, y: 155 },
  });
  const [newNodeId, setNewNodeId] = useState('');
  const [edgeFrom, setEdgeFrom] = useState('S');
  const [edgeTo, setEdgeTo] = useState('G');
  const [edgeWeight, setEdgeWeight] = useState('3');
  const [startNode, setStartNode] = useState('S');
  const [graphTool, setGraphTool] = useState<'drag' | 'node' | 'edge'>('drag');
  const [edgePickFirst, setEdgePickFirst] = useState<string | null>(null);
  const [draggingGraphNode, setDraggingGraphNode] = useState<string | null>(null);
  const graphSvgRef = useRef<SVGSVGElement>(null);

  // 4. Grid Pathfinding state
  const GRID_ROWS = 7;
  const GRID_COLS = 11;
  const GRID_START: [number, number] = [0, 0];
  const GRID_GOAL: [number, number] = [6, 10];
  const [walls, setWalls] = useState<Set<string>>(
    () => new Set(['1,2', '2,2', '3,2', '4,2', '1,6', '2,6', '3,6', '5,6', '4,8', '5,8'])
  );
  const [isPainting, setIsPainting] = useState(false);
  const [paintMode, setPaintMode] = useState<'add' | 'remove'>('add');
  const [showGridEditor, setShowGridEditor] = useState(true);

  // 5. DP Matrix playback state
  const [lcsA, setLcsA] = useState('AGGTAB');
  const [lcsB, setLcsB] = useState('GXTXAYB');
  const [dpSteps, setDpSteps] = useState<DPStepSnapshot[]>([]);
  const [dpIdx, setDpIdx] = useState(0);
  const [dpPlaying, setDpPlaying] = useState(false);

  // 6. AI & NLP state
  const [nlpInput, setNlpInput] = useState('Transformers tokenize text step by step cleanly.');
  const [gradStartX, setGradStartX] = useState('7.0');
  const [gradLR, setGradLR] = useState('0.3');

  // Grouped sidebar categories
  const groupedCategories = useMemo(() => {
    const map = new Map<string, PlaygroundAlgoMeta[]>();
    PLAYGROUND_ALGOS.forEach((a) => {
      const list = map.get(a.categoryLabel) ?? [];
      list.push(a);
      map.set(a.categoryLabel, list);
    });
    return Array.from(map.entries());
  }, []);

  // Active Tree layout merged with user drag overrides
  const treeModel = useMemo(() => {
    const built =
      currentMeta.id === 'avl'
        ? buildAVL(treeNums)
        : { root: buildBST(treeNums), logs: [] as string[] };
    layoutTree(built.root, 300, 38, 125);
    const applyOverrides = (n: TreeNode | null) => {
      if (!n) return;
      const ov = treePosOverrides[n.val];
      if (ov) {
        n.x = ov.x;
        n.y = ov.y;
      }
      applyOverrides(n.left);
      applyOverrides(n.right);
    };
    applyOverrides(built.root);
    return built;
  }, [currentMeta.id, treeNums, treePosOverrides]);

  // Tree animation step interval (updates active line!)
  useEffect(() => {
    if (currentMeta.category !== 'trees' || treeHighlightVals.length === 0) return;
    if (treeActiveIdx < 0 || treeActiveIdx >= treeHighlightVals.length - 1) return;
    const t = setTimeout(() => setTreeActiveIdx((i) => i + 1), 650);
    return () => clearTimeout(t);
  }, [currentMeta.category, treeHighlightVals, treeActiveIdx]);

  // DP playback interval
  useEffect(() => {
    if (!dpPlaying || dpSteps.length === 0) return;
    if (dpIdx >= dpSteps.length - 1) {
      setDpPlaying(false);
      return;
    }
    const t = setTimeout(() => setDpIdx((i) => i + 1), 480);
    return () => clearTimeout(t);
  }, [dpPlaying, dpIdx, dpSteps.length]);

  // Derive visual graph highlight sets directly from played frames up to currentFrameIndex
  const graphHighlight = useMemo(() => {
    const visited = new Set<string>();
    const frontier = new Set<string>();
    const path = new Set<string>();
    let current = '';
    if (currentMeta.category === 'graphs' || currentMeta.category === 'blank') {
      for (let i = 0; i <= player.currentFrameIndex && i < player.totalFrames; i++) {
        const f = i === player.currentFrameIndex ? player.currentFrame : null;
        if (!f) continue;
        const p = (f.payload ?? {}) as Record<string, unknown>;
        if (f.action === 'visit' && p.node_id) {
          current = String(p.node_id);
          visited.add(current);
          frontier.delete(current);
        } else if (f.action === 'enqueue' && p.node_id) {
          frontier.add(String(p.node_id));
        } else if (f.action === 'highlight_path' && Array.isArray(p.path)) {
          p.path.forEach((n) => path.add(String(n)));
        }
      }
    }
    return { visited, frontier, path, current };
  }, [currentMeta.category, player.currentFrame, player.currentFrameIndex, player.totalFrames]);

  // Track visited/frontier/path incrementally across frames for Graph SVG sync
  const [graphFrameHistory, setGraphFrameHistory] = useState<{ visited: Set<string>; frontier: Set<string>; path: Set<string> }>({
    visited: new Set(),
    frontier: new Set(),
    path: new Set(),
  });
  useEffect(() => {
    if (currentMeta.category !== 'graphs' && currentMeta.category !== 'blank') return;
    if (player.currentFrameIndex === 0) {
      setGraphFrameHistory({ visited: new Set(), frontier: new Set(), path: new Set() });
    }
    const f = player.currentFrame;
    if (!f) return;
    const p = (f.payload ?? {}) as Record<string, unknown>;
    setGraphFrameHistory((prev) => {
      const visited = new Set(prev.visited);
      const frontier = new Set(prev.frontier);
      const path = new Set(prev.path);
      if (f.action === 'visit' && p.node_id) {
        const id = String(p.node_id);
        visited.add(id);
        frontier.delete(id);
      } else if (f.action === 'enqueue' && p.node_id) {
        frontier.add(String(p.node_id));
      } else if (f.action === 'highlight_path' && Array.isArray(p.path)) {
        p.path.forEach((id) => path.add(String(id)));
      }
      return { visited, frontier, path };
    });
  }, [currentMeta.category, player.currentFrame, player.currentFrameIndex]);

  const prepareStoppedPreview = useCallback(
    (meta: PlaygroundAlgoMeta, arrOverride?: number[]) => {
      setDpPlaying(false);
      setTreeHighlightVals([]);
      setTreeActiveIdx(-1);
      setTreeActiveLine(-1);
      const arr = arrOverride ?? arrValues;
      if (meta.category === 'linear' || meta.category === 'searching' || meta.category === 'sorting') {
        const res = generateLinearOrSortTrace(meta.id, arr, parseInt(targetVal, 10) || arr[0]);
        player.loadFrames(res.frames);
        setStats(res.stats);
      } else if (meta.category === 'graphs') {
        const res = generateGraphAlgoTrace(meta.id, graphNodes, graphEdges, startNode || graphNodes[0] || 'S');
        player.loadFrames(res.frames);
        setStats(res.stats);
        setGraphFrameHistory({ visited: new Set(), frontier: new Set(), path: new Set() });
      } else if (meta.category === 'grid') {
        setShowGridEditor(true);
        const res = generateGridPathfindingTrace(
          meta.id === 'grid-astar' ? 'grid-astar' : 'grid-bfs',
          GRID_ROWS,
          GRID_COLS,
          GRID_START,
          GRID_GOAL,
          walls
        );
        player.loadFrames(res.frames);
        setStats(res.stats);
      } else if (meta.category === 'dp') {
        const res = generateDPMatrixSteps(meta.id, lcsA, lcsB);
        setDpSteps(res.steps);
        setDpIdx(0);
        setStats(res.stats);
        player.loadFrames([]);
      } else if (meta.category === 'ai' || meta.category === 'nlp') {
        const res = generateAINLPTrace(meta.id, nlpInput, parseFloat(gradStartX), parseFloat(gradLR));
        player.loadFrames(res.frames);
        setStats(res.stats);
      } else if (meta.category === 'trees') {
        setStats({ comparisons: treeNums.length, swaps: treeModel.logs.length });
        setTreeStatusMsg(`${meta.label} ready — drag circles to reposition, or Run Simulation.`);
        player.loadFrames([]);
      } else {
        player.loadFrames([]);
        setStats({ comparisons: 0, swaps: 0 });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [arrValues, targetVal, graphNodes, graphEdges, startNode, walls, lcsA, lcsB, nlpInput, gradStartX, gradLR, treeNums]
  );

  useEffect(() => {
    prepareStoppedPreview(PLAYGROUND_ALGOS.find((a) => a.id === 'bubble-sort')!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectAlgo = (meta: PlaygroundAlgoMeta) => {
    setSelectedId(meta.id);
    if (meta.category === 'blank') {
      setGraphNodes([]);
      setGraphEdges([]);
      setGraphPos({});
      setGraphTool('node');
      player.loadFrames([]);
      return;
    }
    if (meta.category === 'graphs' && graphNodes.length === 0) {
      setGraphNodes(['S', 'A', 'B', 'C', 'D', 'G']);
      setGraphEdges([
        { from: 'S', to: 'A', weight: 2 },
        { from: 'S', to: 'B', weight: 5 },
        { from: 'A', to: 'C', weight: 3 },
        { from: 'A', to: 'D', weight: 4 },
        { from: 'B', to: 'D', weight: 1 },
        { from: 'C', to: 'G', weight: 4 },
        { from: 'D', to: 'G', weight: 2 },
      ]);
      setGraphPos({
        S: { x: 90, y: 155 },
        A: { x: 220, y: 75 },
        B: { x: 220, y: 235 },
        C: { x: 375, y: 75 },
        D: { x: 375, y: 235 },
        G: { x: 515, y: 155 },
      });
    }
    prepareStoppedPreview(meta);
  };

  const handleRunSimulation = () => {
    if (currentMeta.category === 'linear' || currentMeta.category === 'searching' || currentMeta.category === 'sorting') {
      const res = generateLinearOrSortTrace(currentMeta.id, arrValues, parseInt(targetVal, 10) || arrValues[0]);
      setStats(res.stats);
      player.loadAndPlay(res.frames);
      return;
    }
    if (currentMeta.category === 'graphs' || currentMeta.category === 'blank') {
      if (graphNodes.length === 0) return;
      const root = graphNodes.includes(startNode) ? startNode : graphNodes[0];
      const algoKey = currentMeta.category === 'blank' ? 'graph-bfs' : currentMeta.id;
      const res = generateGraphAlgoTrace(algoKey, graphNodes, graphEdges, root);
      setStats(res.stats);
      setGraphFrameHistory({ visited: new Set(), frontier: new Set(), path: new Set() });
      player.loadAndPlay(res.frames);
      return;
    }
    if (currentMeta.category === 'grid') {
      setShowGridEditor(false);
      const res = generateGridPathfindingTrace(
        currentMeta.id === 'grid-astar' ? 'grid-astar' : 'grid-bfs',
        GRID_ROWS,
        GRID_COLS,
        GRID_START,
        GRID_GOAL,
        walls
      );
      setStats(res.stats);
      player.loadAndPlay(res.frames);
      return;
    }
    if (currentMeta.category === 'dp') {
      const res = generateDPMatrixSteps(currentMeta.id, lcsA, lcsB);
      setDpSteps(res.steps);
      setDpIdx(0);
      setStats(res.stats);
      setDpPlaying(true);
      return;
    }
    if (currentMeta.category === 'trees') {
      const order = traverseTreeOrder(treeModel.root, 'in');
      setTreeHighlightVals(order);
      setTreeActiveIdx(0);
      setTreeActiveLine(1);
      setTreeStatusMsg(`In-Order Visit: ${order.join(' -> ')}`);
      return;
    }
    if (currentMeta.category === 'ai' || currentMeta.category === 'nlp') {
      const res = generateAINLPTrace(currentMeta.id, nlpInput, parseFloat(gradStartX), parseFloat(gradLR));
      setStats(res.stats);
      player.loadAndPlay(res.frames);
    }
  };

  // Blank Current Playground Action -> completely blank canvas to experiment freely
  const handleBlankPlayground = () => {
    setOptionsOpen(false);
    setStats({ comparisons: 0, swaps: 0 });
    setDpPlaying(false);
    if (currentMeta.category === 'trees') {
      setTreeNums([]);
      setTreePosOverrides({});
      setTreeHighlightVals([]);
      setTreeActiveLine(-1);
      setTreeStatusMsg('Blank Tree — enter keys in Options or top bar to build from scratch.');
    } else if (currentMeta.category === 'graphs' || currentMeta.category === 'blank') {
      setGraphNodes([]);
      setGraphEdges([]);
      setGraphPos({});
      setGraphTool('node');
      setGraphFrameHistory({ visited: new Set(), frontier: new Set(), path: new Set() });
      player.loadFrames([{ step: 0, line: -1, engine: 'graph', action: 'clear', payload: {}, caption: '' }]);
    } else if (currentMeta.category === 'grid') {
      setWalls(new Set());
      setShowGridEditor(true);
      player.loadFrames([{ step: 0, line: -1, engine: 'graph', action: 'clear', payload: {}, caption: '' }]);
    } else if (currentMeta.category === 'dp') {
      setDpSteps([]);
      setDpIdx(0);
      setLcsA('');
      setLcsB('');
    } else if (currentMeta.category === 'nlp') {
      setNlpInput('');
      player.loadFrames([{ step: 0, line: -1, engine: 'nlp', action: 'clear', payload: {}, caption: '' }]);
    } else {
      setArrValues([]);
      setCustomArrText('');
      player.loadFrames([{ step: 0, line: -1, engine: 'linear', action: 'clear', payload: {}, caption: '' }]);
    }
  };

  // Array Controls
  const handleApplyCustomArray = () => {
    const parsed = customArrText
      .split(/[\s,]+/)
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n))
      .slice(0, 16);
    if (parsed.length === 0) return;
    setArrValues(parsed);
    setArraySize(parsed.length);
    prepareStoppedPreview(currentMeta, parsed);
  };

  const handleRandomizeArray = (sizeOverride?: number) => {
    const len = sizeOverride ?? arraySize;
    const next = Array.from({ length: len }, () => Math.floor(Math.random() * 89) + 10);
    setArrValues(next);
    setCustomArrText(next.join(', '));
    prepareStoppedPreview(currentMeta, next);
  };

  const handleInsertArray = () => {
    const v = parseInt(insertVal, 10);
    if (Number.isNaN(v)) return;
    const next = [...arrValues, v];
    setArrValues(next);
    setCustomArrText(next.join(', '));
    setInsertVal('');
    prepareStoppedPreview(currentMeta, next);
  };

  const handlePopArray = () => {
    if (arrValues.length <= 1) return;
    const next = arrValues.slice(0, -1);
    setArrValues(next);
    setCustomArrText(next.join(', '));
    prepareStoppedPreview(currentMeta, next);
  };

  // Tree Insert + Drag
  const handleTreeInsert = () => {
    const v = parseInt(treeInput, 10);
    if (Number.isNaN(v) || treeNums.includes(v)) return;
    const next = [...treeNums, v];
    setTreeNums(next);
    setTreePosOverrides({});
    setTreeHighlightVals([v]);
    setTreeActiveIdx(0);
    setTreeActiveLine(v < (treeNums[0] ?? v) ? 1 : 2);
    setTreeStatusMsg(`Inserted node ${v}`);
    setTreeInput('');
  };

  const handleTreeTraverse = (kind: 'pre' | 'in' | 'post') => {
    const order = traverseTreeOrder(treeModel.root, kind);
    setTreeHighlightVals(order);
    setTreeActiveIdx(0);
    setTreeActiveLine(kind === 'pre' ? 0 : kind === 'in' ? 1 : 2);
    setTreeStatusMsg(`${kind.toUpperCase()}-ORDER: ${order.join(' -> ')}`);
  };

  const handleTreeSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (draggingTreeNode === null || !treeSvgRef.current) return;
    const rect = treeSvgRef.current.getBoundingClientRect();
    const x = Math.max(24, Math.min(576, ((e.clientX - rect.left) / rect.width) * 600));
    const y = Math.max(24, Math.min(286, ((e.clientY - rect.top) / rect.height) * 310));
    setTreePosOverrides((prev) => ({ ...prev, [draggingTreeNode]: { x, y } }));
  };

  // Interactive Graph Canvas Handlers (Add Node / Edge / Drag Circles!)
  const handleGraphCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (graphTool !== 'node' || !graphSvgRef.current) return;
    const rect = graphSvgRef.current.getBoundingClientRect();
    const x = Math.round(Math.max(24, Math.min(576, ((e.clientX - rect.left) / rect.width) * 600)));
    const y = Math.round(Math.max(24, Math.min(276, ((e.clientY - rect.top) / rect.height) * 300)));
    let idx = graphNodes.length;
    let id = '';
    do {
      id = String.fromCharCode(65 + (idx % 26)) + (idx >= 26 ? String(Math.floor(idx / 26)) : '');
      idx++;
    } while (graphNodes.includes(id));
    setGraphNodes((prev) => [...prev, id]);
    setGraphPos((prev) => ({ ...prev, [id]: { x, y } }));
  };

  const handleGraphSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!draggingGraphNode || !graphSvgRef.current) return;
    const rect = graphSvgRef.current.getBoundingClientRect();
    const x = Math.max(24, Math.min(576, ((e.clientX - rect.left) / rect.width) * 600));
    const y = Math.max(24, Math.min(276, ((e.clientY - rect.top) / rect.height) * 300));
    setGraphPos((prev) => ({ ...prev, [draggingGraphNode]: { x, y } }));
  };

  const handleGraphNodeMouseDown = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (graphTool === 'drag') {
      setDraggingGraphNode(id);
      return;
    }
    if (graphTool === 'edge') {
      if (!edgePickFirst) {
        setEdgePickFirst(id);
      } else if (edgePickFirst !== id) {
        const w = Math.max(1, parseInt(edgeWeight, 10) || 1);
        setGraphEdges((prev) => [...prev, { from: edgePickFirst, to: id, weight: w }]);
        setEdgePickFirst(null);
      } else {
        setEdgePickFirst(null);
      }
    }
  };

  const handleAddGraphNodeBtn = () => {
    const id = newNodeId.trim().toUpperCase();
    if (!id || graphNodes.includes(id)) return;
    const angle = (graphNodes.length / Math.max(1, graphNodes.length + 1)) * Math.PI * 2;
    setGraphNodes((prev) => [...prev, id]);
    setGraphPos((prev) => ({ ...prev, [id]: { x: 300 + Math.cos(angle) * 140, y: 150 + Math.sin(angle) * 90 } }));
    setNewNodeId('');
  };

  const handleAddGraphEdgeBtn = () => {
    if (!edgeFrom || !edgeTo || edgeFrom === edgeTo) return;
    const w = Math.max(1, parseInt(edgeWeight, 10) || 1);
    setGraphEdges((prev) => [...prev, { from: edgeFrom, to: edgeTo, weight: w }]);
  };

  // Recursive SVG Tree Renderer with Dragging
  const renderTreeNodes = (node: TreeNode | null): React.ReactNode => {
    if (!node || node.x === undefined || node.y === undefined) return null;
    const activeTargetVal =
      treeActiveIdx >= 0 && treeActiveIdx < treeHighlightVals.length ? treeHighlightVals[treeActiveIdx] : null;
    const visitedSoFar = treeHighlightVals.slice(0, Math.max(0, treeActiveIdx)).includes(node.val);
    const isActive = activeTargetVal === node.val;
    const bf = (node.left?.height ?? 0) - (node.right?.height ?? 0);

    return (
      <g key={node.val}>
        {node.left && node.left.x !== undefined && node.left.y !== undefined && (
          <line x1={node.x} y1={node.y + 18} x2={node.left.x} y2={node.left.y - 18} stroke="var(--text-tertiary)" strokeWidth="2" />
        )}
        {node.right && node.right.x !== undefined && node.right.y !== undefined && (
          <line x1={node.x} y1={node.y + 18} x2={node.right.x} y2={node.right.y - 18} stroke="var(--text-tertiary)" strokeWidth="2" />
        )}
        <g
          onMouseDown={(e) => {
            e.stopPropagation();
            setDraggingTreeNode(node.val);
          }}
          style={{ cursor: 'grab' }}
        >
          <circle
            cx={node.x}
            cy={node.y}
            r={19}
            fill={isActive ? 'var(--accent-primary)' : visitedSoFar ? 'var(--accent-success)' : 'var(--bg-tertiary)'}
            stroke={isActive ? '#ffffff' : visitedSoFar ? 'var(--accent-success)' : 'var(--border-secondary)'}
            strokeWidth="2.5"
          />
          <text
            x={node.x}
            y={node.y + 4}
            textAnchor="middle"
            fill={isActive || visitedSoFar ? '#ffffff' : 'var(--text-primary)'}
            fontSize="12"
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            {node.val}
          </text>
          {currentMeta.id === 'avl' && (
            <text x={node.x + 23} y={node.y - 12} fill="var(--text-secondary)" fontSize="10" fontFamily="var(--font-mono)">
              bf:{bf}
            </text>
          )}
        </g>
        {renderTreeNodes(node.left)}
        {renderTreeNodes(node.right)}
      </g>
    );
  };

  const canvasEngine: VizEngine =
    currentMeta.category === 'grid' || currentMeta.id === 'ai-minimax'
      ? 'graph'
      : currentMeta.category === 'nlp'
      ? 'nlp'
      : currentMeta.id === 'ai-gd'
      ? 'plot'
      : 'linear';

  const activeDpSnapshot = dpSteps[dpIdx] ?? null;
  const activeCodeLine =
    currentMeta.category === 'dp'
      ? activeDpSnapshot?.line ?? -1
      : currentMeta.category === 'trees'
      ? treeActiveLine
      : player.currentFrame?.line ?? -1;

  return (
    <div
      className={`pg-shell ${railOpen ? 'rail-open' : 'rail-closed'}`}
      onMouseUp={() => {
        setIsPainting(false);
        setDraggingTreeNode(null);
        setDraggingGraphNode(null);
      }}
    >
      {/* Collapsible Left Simulator Rail */}
      <aside className="pg-rail">
        <div className="pg-rail-head">
          {railOpen && <span className="pg-rail-title">Simulators ({PLAYGROUND_ALGOS.length})</span>}
          <button
            type="button"
            className="pg-rail-toggle"
            onClick={() => setRailOpen((o) => !o)}
            title={railOpen ? 'Collapse Simulator Sidebar' : 'Expand Simulator Sidebar'}
          >
            {railOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>

        <div className="pg-rail-scroll">
          {groupedCategories.map(([catLabel, items]) => {
            const catId = items[0].category;
            const catActive = currentMeta.category === catId;
            if (!railOpen) {
              return (
                <button
                  key={catLabel}
                  type="button"
                  className={`pg-rail-icon-btn ${catActive ? 'active' : ''}`}
                  onClick={() => handleSelectAlgo(items[0])}
                  title={catLabel}
                >
                  {CAT_ICONS[catId]}
                </button>
              );
            }
            return (
              <div key={catLabel} className="pg-rail-group">
                <div className="pg-rail-cat">
                  {CAT_ICONS[catId]} <span>{catLabel}</span>
                </div>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`pg-rail-item ${selectedId === item.id ? 'active' : ''}`}
                    onClick={() => handleSelectAlgo(item)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Center Stage (Maximized Viewport Space) */}
      <div className="pg-main">
        {/* Compact Single Header Bar + Dropdown Options + Blank */}
        <div className="pg-topbar">
          <div className="pg-title-group">
            <h1>{currentMeta.label}</h1>
            <span className="pg-complexity">{currentMeta.complexity}</span>
          </div>

          <div className="pg-actions-group">
            <button type="button" className="pg-btn primary" onClick={handleRunSimulation}>
              <Play size={13} /> Run Sim
            </button>
            <button
              type="button"
              className="pg-btn"
              onClick={() => setOptionsOpen((o) => !o)}
            >
              <SlidersHorizontal size={13} /> Options <ChevronDown size={12} />
            </button>
            <button type="button" className="pg-btn" onClick={handleBlankPlayground} title="Blank / Clear canvas to experiment">
              <Eraser size={13} /> Blank
            </button>
            <button type="button" className="pg-btn" onClick={() => prepareStoppedPreview(currentMeta)} title="Reset">
              <RotateCcw size={13} />
            </button>
          </div>
        </div>

        {/* Collapsible Extra Options Dropbox */}
        {optionsOpen && (
          <div className="pg-panel">
            {(currentMeta.category === 'linear' || currentMeta.category === 'searching' || currentMeta.category === 'sorting') && (
              <div className="pg-row">
                <label className="pg-lbl">Size ({arraySize}):</label>
                <input
                  type="range"
                  min={5}
                  max={14}
                  value={arraySize}
                  onChange={(e) => {
                    const sz = parseInt(e.target.value, 10);
                    setArraySize(sz);
                    handleRandomizeArray(sz);
                  }}
                />
                <button type="button" className="pg-btn" onClick={() => handleRandomizeArray()}>
                  <Shuffle size={12} /> Randomize
                </button>
                <input
                  type="text"
                  value={customArrText}
                  onChange={(e) => setCustomArrText(e.target.value)}
                  placeholder="12, 5, 33, 9"
                  className="pg-input"
                  style={{ width: '150px' }}
                />
                <button type="button" className="pg-btn" onClick={handleApplyCustomArray}>Set Array</button>
                <input type="number" placeholder="Val" value={insertVal} onChange={(e) => setInsertVal(e.target.value)} className="pg-input xs" />
                <button type="button" className="pg-btn" onClick={handleInsertArray}><Plus size={12} /> Add</button>
                <button type="button" className="pg-btn" onClick={handlePopArray}><Trash2 size={12} /> Pop</button>
                {currentMeta.category === 'searching' && (
                  <>
                    <label className="pg-lbl">Target:</label>
                    <input type="number" value={targetVal} onChange={(e) => setTargetVal(e.target.value)} className="pg-input xs" />
                  </>
                )}
              </div>
            )}

            {currentMeta.category === 'trees' && (
              <div className="pg-row">
                <input type="number" placeholder="Key" value={treeInput} onChange={(e) => setTreeInput(e.target.value)} className="pg-input xs" />
                <button type="button" className="pg-btn" onClick={handleTreeInsert}><Plus size={12} /> Insert</button>
                <button type="button" className="pg-btn" onClick={() => handleTreeTraverse('pre')}>Pre-Order</button>
                <button type="button" className="pg-btn" onClick={() => handleTreeTraverse('in')}>In-Order</button>
                <button type="button" className="pg-btn" onClick={() => handleTreeTraverse('post')}>Post-Order</button>
                <button type="button" className="pg-btn" onClick={() => { setTreeNums([50, 30, 70, 20, 40, 60, 80]); setTreePosOverrides({}); }}>
                  Reset Seed
                </button>
              </div>
            )}

            {(currentMeta.category === 'graphs' || currentMeta.category === 'blank') && (
              <div className="pg-row">
                <input type="text" placeholder="Node ID" value={newNodeId} onChange={(e) => setNewNodeId(e.target.value)} className="pg-input xs" />
                <button type="button" className="pg-btn" onClick={handleAddGraphNodeBtn}><Plus size={12} /> Node</button>
                <select value={edgeFrom} onChange={(e) => setEdgeFrom(e.target.value)} className="pg-input xs">
                  {graphNodes.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
                <span>&rarr;</span>
                <select value={edgeTo} onChange={(e) => setEdgeTo(e.target.value)} className="pg-input xs">
                  {graphNodes.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
                <input type="number" value={edgeWeight} onChange={(e) => setEdgeWeight(e.target.value)} className="pg-input xs" />
                <button type="button" className="pg-btn" onClick={handleAddGraphEdgeBtn}><Plus size={12} /> Connect</button>
                <select value={startNode} onChange={(e) => setStartNode(e.target.value)} className="pg-input xs">
                  {graphNodes.map((n) => <option key={n} value={n}>Start: {n}</option>)}
                </select>
              </div>
            )}

            {currentMeta.category === 'grid' && (
              <div className="pg-row">
                <button type="button" className={`pg-btn ${showGridEditor ? 'primary' : ''}`} onClick={() => setShowGridEditor((v) => !v)}>
                  {showGridEditor ? 'Show Solved View' : 'Edit Grid Walls'}
                </button>
                <button type="button" className="pg-btn" onClick={() => setWalls(new Set())}>Clear Walls</button>
              </div>
            )}

            {currentMeta.category === 'dp' && currentMeta.id === 'dp-lcs' && (
              <div className="pg-row">
                <label className="pg-lbl">String A:</label>
                <input value={lcsA} onChange={(e) => setLcsA(e.target.value.toUpperCase())} className="pg-input sm" maxLength={6} />
                <label className="pg-lbl">String B:</label>
                <input value={lcsB} onChange={(e) => setLcsB(e.target.value.toUpperCase())} className="pg-input sm" maxLength={6} />
              </div>
            )}

            {currentMeta.category === 'nlp' && (
              <div className="pg-row">
                <input type="text" value={nlpInput} onChange={(e) => setNlpInput(e.target.value)} className="pg-input" style={{ flex: 1 }} />
              </div>
            )}

            {currentMeta.id === 'ai-gd' && (
              <div className="pg-row">
                <label className="pg-lbl">Start x:</label>
                <input type="number" step="0.5" value={gradStartX} onChange={(e) => setGradStartX(e.target.value)} className="pg-input xs" />
                <label className="pg-lbl">LR:</label>
                <input type="number" step="0.1" value={gradLR} onChange={(e) => setGradLR(e.target.value)} className="pg-input xs" />
              </div>
            )}
          </div>
        )}

        {/* Active Visualizer Canvas Stage */}
        {currentMeta.category === 'trees' ? (
          <div className="pg-svg-stage">
            <div className="pg-quick-strip">
              <input type="number" placeholder="Key" value={treeInput} onChange={(e) => setTreeInput(e.target.value)} className="pg-input xs" />
              <button type="button" className="pg-btn" onClick={handleTreeInsert}><Plus size={12} /> Insert</button>
              <button type="button" className="pg-btn" onClick={() => handleTreeTraverse('pre')}>Pre</button>
              <button type="button" className="pg-btn" onClick={() => handleTreeTraverse('in')}>In-Order</button>
              <button type="button" className="pg-btn" onClick={() => handleTreeTraverse('post')}>Post</button>
              <span className="pg-lbl">Drag any circle freely!</span>
            </div>
            <svg
              ref={treeSvgRef}
              viewBox="0 0 600 310"
              onMouseMove={handleTreeSvgMouseMove}
              style={{ width: '100%', height: '330px', display: 'block', userSelect: 'none' }}
            >
              {treeNums.length === 0 && (
                <text x="300" y="155" textAnchor="middle" fill="var(--text-tertiary)" fontSize="13">
                  Tree cleared — enter a key above and click Insert!
                </text>
              )}
              {renderTreeNodes(treeModel.root)}
            </svg>
            <div className="pg-caption">{treeStatusMsg}</div>
          </div>
        ) : currentMeta.category === 'graphs' || currentMeta.category === 'blank' ? (
          <div className="pg-svg-stage">
            <div className="pg-quick-strip">
              <button type="button" className={`pg-btn ${graphTool === 'drag' ? 'primary' : ''}`} onClick={() => { setGraphTool('drag'); setEdgePickFirst(null); }}>
                Move Circles
              </button>
              <button type="button" className={`pg-btn ${graphTool === 'node' ? 'primary' : ''}`} onClick={() => { setGraphTool('node'); setEdgePickFirst(null); }}>
                <Plus size={12} /> Add Node (Click)
              </button>
              <button type="button" className={`pg-btn ${graphTool === 'edge' ? 'primary' : ''}`} onClick={() => { setGraphTool('edge'); setEdgePickFirst(null); }}>
                <GitBranch size={12} /> Connect {edgePickFirst ? `(${edgePickFirst} -> ?)` : '2 Nodes'}
              </button>
              <input type="number" value={edgeWeight} onChange={(e) => setEdgeWeight(e.target.value)} className="pg-input xs" title="Edge Weight" />
              {currentMeta.category === 'blank' && (
                <button
                  type="button"
                  className="pg-btn"
                  onClick={() => {
                    setGraphNodes(['A', 'B', 'C', 'D']);
                    setGraphEdges([
                      { from: 'A', to: 'B', weight: 2 },
                      { from: 'A', to: 'C', weight: 4 },
                      { from: 'B', to: 'D', weight: 3 },
                      { from: 'C', to: 'D', weight: 1 },
                    ]);
                    setGraphPos({ A: { x: 130, y: 150 }, B: { x: 290, y: 70 }, C: { x: 290, y: 230 }, D: { x: 460, y: 150 } });
                  }}
                >
                  Seed Graph
                </button>
              )}
            </div>

            <svg
              ref={graphSvgRef}
              viewBox="0 0 600 300"
              onClick={handleGraphCanvasClick}
              onMouseMove={handleGraphSvgMouseMove}
              style={{
                width: '100%',
                height: '330px',
                display: 'block',
                userSelect: 'none',
                cursor: graphTool === 'node' ? 'crosshair' : graphTool === 'drag' ? 'grab' : 'pointer',
              }}
            >
              {graphNodes.length === 0 && (
                <text x="300" y="150" textAnchor="middle" fill="var(--text-tertiary)" fontSize="13">
                  Blank Graph Playground — Click anywhere to drop nodes, connect edges, or drag circles!
                </text>
              )}
              {graphEdges.map((edge, idx) => {
                const a = graphPos[edge.from];
                const b = graphPos[edge.to];
                if (!a || !b) return null;
                const onPath = graphFrameHistory.path.has(edge.from) && graphFrameHistory.path.has(edge.to);
                return (
                  <g key={idx}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={onPath ? 'var(--accent-success)' : 'var(--text-tertiary)'}
                      strokeWidth={onPath ? 3 : 2}
                    />
                    <text
                      x={(a.x + b.x) / 2}
                      y={(a.y + b.y) / 2 - 6}
                      textAnchor="middle"
                      fill="var(--text-primary)"
                      fontSize="11"
                      fontWeight="700"
                    >
                      {edge.weight}
                    </text>
                  </g>
                );
              })}
              {graphNodes.map((id) => {
                const pt = graphPos[id] ?? { x: 300, y: 150 };
                const isPath = graphFrameHistory.path.has(id);
                const isVisited = graphFrameHistory.visited.has(id);
                const isFrontier = graphFrameHistory.frontier.has(id);
                const isPicked = edgePickFirst === id || graphHighlight.current === id;
                const fill = isPath
                  ? 'var(--accent-success)'
                  : isPicked || isVisited
                  ? 'var(--accent-primary)'
                  : isFrontier
                  ? '#a855f7'
                  : 'var(--bg-tertiary)';
                return (
                  <g key={id} onMouseDown={(e) => handleGraphNodeMouseDown(e, id)} style={{ cursor: graphTool === 'drag' ? 'grab' : 'pointer' }}>
                    <circle cx={pt.x} cy={pt.y} r={20} fill={fill} stroke="#cdcbca" strokeWidth="2.2" />
                    <text
                      x={pt.x}
                      y={pt.y + 4}
                      textAnchor="middle"
                      fill={isPath || isVisited || isFrontier || isPicked ? '#ffffff' : 'var(--text-primary)'}
                      fontSize="12"
                      fontWeight="800"
                      fontFamily="var(--font-mono)"
                    >
                      {id}
                    </text>
                  </g>
                );
              })}
            </svg>

            <VizControls
              state={player.state}
              currentFrame={player.currentFrameIndex}
              totalFrames={player.totalFrames}
              speed={player.speed}
              progress={player.progress}
              onPlay={player.play}
              onPause={player.pause}
              onStepForward={player.stepForward}
              onStepBack={player.stepBack}
              onSeek={player.seekToFrame}
              onSpeedChange={player.setSpeed}
            />
            {player.currentFrame?.caption && <div className="pg-caption">{player.currentFrame.caption}</div>}
          </div>
        ) : currentMeta.category === 'dp' ? (
          <div className="pg-dp-stage">
            {activeDpSnapshot && (
              <>
                <div className="pg-dp-formula">{activeDpSnapshot.formula}</div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="pg-dp-table">
                    <thead>
                      <tr>
                        <th />
                        {activeDpSnapshot.colHeaders.map((c, idx) => <th key={idx}>{c}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {activeDpSnapshot.table.map((row, r) => (
                        <tr key={r}>
                          <th>{activeDpSnapshot.rowHeaders[r]}</th>
                          {row.map((val, c) => {
                            const isAct = activeDpSnapshot.activeCell[0] === r && activeDpSnapshot.activeCell[1] === c;
                            const isDep = activeDpSnapshot.depCells.some(([dr, dc]) => dr === r && dc === c);
                            return <td key={c} className={isAct ? 'active' : isDep ? 'dep' : ''}>{String(val)}</td>;
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="pg-dp-dock">
                  <button type="button" className="pg-btn" disabled={dpIdx <= 0} onClick={() => { setDpPlaying(false); setDpIdx((i) => Math.max(0, i - 1)); }}>
                    <SkipBack size={13} />
                  </button>
                  <button type="button" className="pg-btn primary" onClick={() => setDpPlaying((p) => !p)}>
                    {dpPlaying ? <Pause size={13} /> : <Play size={13} />} {dpPlaying ? 'Pause' : 'Play'}
                  </button>
                  <button type="button" className="pg-btn" disabled={dpIdx >= dpSteps.length - 1} onClick={() => { setDpPlaying(false); setDpIdx((i) => Math.min(dpSteps.length - 1, i + 1)); }}>
                    <SkipForward size={13} />
                  </button>
                  <span className="pg-lbl">Step {dpIdx + 1} / {dpSteps.length}</span>
                </div>
              </>
            )}
          </div>
        ) : currentMeta.category === 'grid' && showGridEditor ? (
          <div className="pg-svg-stage">
            <div className="pg-quick-strip">
              <span className="pg-lbl">Click &amp; drag cells to draw walls, then click Run Sim:</span>
              <button type="button" className="pg-btn" onClick={() => setWalls(new Set())}>Clear Walls</button>
            </div>
            <div className="pg-grid-paint">
              {Array.from({ length: GRID_ROWS }).map((_, r) => (
                <div key={r} className="pg-grid-row">
                  {Array.from({ length: GRID_COLS }).map((__, c) => {
                    const k = `${r},${c}`;
                    const isStart = r === GRID_START[0] && c === GRID_START[1];
                    const isGoal = r === GRID_GOAL[0] && c === GRID_GOAL[1];
                    const isWall = walls.has(k);
                    return (
                      <div
                        key={k}
                        onMouseDown={() => {
                          if (isStart || isGoal) return;
                          const nextMode = isWall ? 'remove' : 'add';
                          setPaintMode(nextMode);
                          setIsPainting(true);
                          setWalls((prev) => {
                            const copy = new Set(prev);
                            if (nextMode === 'add') copy.add(k);
                            else copy.delete(k);
                            return copy;
                          });
                        }}
                        onMouseEnter={() => {
                          if (!isPainting || isStart || isGoal) return;
                          setWalls((prev) => {
                            const copy = new Set(prev);
                            if (paintMode === 'add') copy.add(k);
                            else copy.delete(k);
                            return copy;
                          });
                        }}
                        className={`pg-grid-cell ${isStart ? 'start' : isGoal ? 'goal' : isWall ? 'wall' : ''}`}
                      >
                        {isStart ? 'S' : isGoal ? 'G' : ''}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <VizCanvas frame={player.currentFrame} engineOverride={canvasEngine} minHeight={340} />
            <VizControls
              state={player.state}
              currentFrame={player.currentFrameIndex}
              totalFrames={player.totalFrames}
              speed={player.speed}
              progress={player.progress}
              onPlay={player.play}
              onPause={player.pause}
              onStepForward={player.stepForward}
              onStepBack={player.stepBack}
              onSeek={player.seekToFrame}
              onSpeedChange={player.setSpeed}
            />
            {player.currentFrame?.caption && <div className="pg-caption">{player.currentFrame.caption}</div>}
          </>
        )}

        <div className="pg-stats-bar">
          <span>Checks: <strong>{stats.comparisons}</strong></span>
          <span>Swaps / Ops: <strong>{stats.swaps}</strong></span>
          <span>Complexity: <strong>{currentMeta.complexity}</strong></span>
        </div>
      </div>

      {/* Right Pseudocode Track Panel */}
      <aside className="pg-code-panel">
        <div className="pg-code-head">
          <Binary size={14} /> <span>Pseudocode Trace</span>
        </div>
        <div className="pg-code-body">
          {currentMeta.pseudocode.map((ln, idx) => (
            <div key={idx} className={`pg-code-line ${activeCodeLine === idx ? 'active' : ''}`}>
              <span className="pg-ln-num">{idx + 1}</span>
              <code>{ln}</code>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="pg-btn primary"
          style={{ width: '100%', justifyContent: 'center' }}
          onClick={() => navigate(`/studio?topic=${currentMeta.id}`)}
        >
          <Code2 size={14} /> Try Coding Yourself
        </button>
      </aside>

      <style>{`
        .pg-shell {
          display: grid;
          grid-template-columns: 216px minmax(0, 1fr) 256px;
          gap: 10px;
          padding: 8px 12px;
          width: 100%;
          height: 100%;
          overflow: hidden;
        }
        .pg-shell.rail-closed {
          grid-template-columns: 50px minmax(0, 1fr) 256px;
        }
        @media (max-width: 1060px) {
          .pg-shell, .pg-shell.rail-closed { grid-template-columns: 50px minmax(0, 1fr); overflow-y: auto; }
          .pg-code-panel { grid-column: 1 / -1; }
        }
        .pg-rail {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: 8px;
          display: flex;
          flex-direction: column;
          gap: 6px;
          overflow: hidden;
          height: 100%;
        }
        .pg-rail-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 6px;
          border-bottom: 1px solid var(--border-primary);
        }
        .pg-rail-title {
          font-size: 0.74rem;
          font-weight: 800;
          color: var(--text-primary);
          text-transform: uppercase;
        }
        .pg-rail-toggle {
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          padding: 4px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .pg-rail-scroll {
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 6px;
          flex: 1;
        }
        .pg-rail-icon-btn {
          width: 34px;
          height: 34px;
          margin: 0 auto;
          border-radius: var(--radius-sm);
          border: 1px solid transparent;
          background: transparent;
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .pg-rail-icon-btn.active, .pg-rail-icon-btn:hover {
          background: var(--accent-primary);
          color: #ffffff;
        }
        .pg-rail-group { display: flex; flex-direction: column; gap: 2px; }
        .pg-rail-cat {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 0.69rem;
          font-weight: 700;
          color: var(--text-tertiary);
          margin-top: 4px;
        }
        .pg-rail-item {
          text-align: left;
          padding: 5px 8px;
          border-radius: var(--radius-sm);
          border: 1px solid transparent;
          background: transparent;
          color: var(--text-secondary);
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
        }
        .pg-rail-item:hover { background: var(--bg-tertiary); color: var(--text-primary); }
        .pg-rail-item.active { background: var(--accent-primary); color: #ffffff; font-weight: 700; }
        .pg-main {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
          overflow-y: auto;
          height: 100%;
        }
        .pg-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 6px 10px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          flex-wrap: wrap;
        }
        .pg-title-group { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
        .pg-topbar h1 { font-size: 1.05rem; font-weight: 800; color: var(--text-primary); }
        .pg-complexity { font-size: 0.72rem; font-family: var(--font-mono); color: var(--text-tertiary); }
        .pg-actions-group { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
        .pg-panel {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          padding: 8px 10px;
        }
        .pg-row, .pg-quick-strip { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
        .pg-lbl { font-size: 0.74rem; color: var(--text-secondary); font-weight: 600; }
        .pg-input {
          padding: 4px 8px;
          background: var(--bg-tertiary);
          color: var(--text-primary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          font-size: 0.78rem;
          outline: none;
        }
        .pg-input.sm { width: 96px; }
        .pg-input.xs { width: 66px; }
        .pg-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 10px;
          background: var(--bg-tertiary);
          color: var(--text-primary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
        }
        .pg-btn:hover:not(:disabled) { border-color: var(--accent-primary); }
        .pg-btn.primary { background: var(--accent-primary); border-color: var(--accent-primary); color: #ffffff; }
        .pg-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .pg-svg-stage, .pg-dp-stage {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .pg-caption {
          padding: 7px 10px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          font-size: 0.82rem;
          color: var(--text-primary);
        }
        .pg-stats-bar {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
          padding: 7px 12px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          font-size: 0.75rem;
          color: var(--text-secondary);
          font-family: var(--font-mono);
        }
        .pg-stats-bar strong { color: var(--text-primary); }
        .pg-code-panel {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          height: fit-content;
        }
        .pg-code-head {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.78rem;
          font-weight: 800;
          color: var(--text-primary);
          text-transform: uppercase;
        }
        .pg-code-body {
          display: flex;
          flex-direction: column;
          gap: 2px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-sm);
          padding: 7px 5px;
          font-family: var(--font-mono);
          font-size: 0.74rem;
        }
        .pg-code-line {
          display: flex;
          gap: 7px;
          padding: 3px 5px;
          border-left: 2px solid transparent;
          color: var(--text-secondary);
          white-space: pre-wrap;
        }
        .pg-code-line.active {
          background: rgba(212, 21, 20, 0.16);
          border-left-color: var(--accent-primary);
          color: var(--text-primary);
          font-weight: 700;
        }
        .pg-ln-num { color: var(--text-tertiary); user-select: none; min-width: 14px; }
        .pg-grid-paint { display: flex; flex-direction: column; gap: 3px; user-select: none; margin: 0 auto; }
        .pg-grid-row { display: flex; gap: 3px; }
        .pg-grid-cell {
          width: 34px; height: 28px; border-radius: 4px;
          background: var(--bg-tertiary); border: 1px solid var(--border-primary);
          display: flex; align-items: center; justify-content: center;
          font-size: 0.74rem; font-weight: 800; color: var(--text-primary); cursor: pointer;
        }
        .pg-grid-cell.wall { background: var(--text-tertiary); border-color: var(--text-secondary); }
        .pg-grid-cell.start { background: var(--accent-primary); color: #ffffff; }
        .pg-grid-cell.goal { background: var(--accent-success); color: #ffffff; }
        .pg-dp-formula {
          padding: 7px 10px;
          background: var(--bg-tertiary);
          border-left: 3px solid var(--accent-primary);
          border-radius: var(--radius-sm);
          font-family: var(--font-mono);
          font-size: 0.8rem;
          color: var(--text-primary);
        }
        .pg-dp-table { border-collapse: collapse; width: 100%; font-family: var(--font-mono); font-size: 0.78rem; }
        .pg-dp-table th, .pg-dp-table td { border: 1px solid var(--border-primary); padding: 6px 8px; text-align: center; }
        .pg-dp-table th { background: var(--bg-tertiary); color: var(--text-secondary); }
        .pg-dp-table td { color: var(--text-primary); }
        .pg-dp-table td.active { background: var(--accent-primary); color: #ffffff; font-weight: 800; }
        .pg-dp-table td.dep { background: var(--bg-tertiary); border: 2px solid var(--accent-warning); font-weight: 700; }
        .pg-dp-dock { display: flex; align-items: center; gap: 8px; }
      `}</style>
    </div>
  );
}
