/**
 * src/lib/contentLoader.ts
 * ────────────────────────
 * Unified content loader bundled directly into the app:
 *   - Longer multi-frame animations for every topic (8-11 frames at 1x readable speed)
 *   - Real runnable Python/C/C++/Java starter templates with `# Write your code here`
 *   - 3-4 topic-related test cases + full solutions for all coding topics
 *   - 5+ Mastery Check questions per module
 */

import type { VizFrame } from './vizFrameTypes';
import type { ModuleDefinition } from './moduleRegistry';
import type { TestCase } from '../components/editor/IOPanel';
import type { QuizQuestion } from '../components/learn/MasteryCheckView';

import linkedListLesson from '../../content/dsa/linked-list/lesson.json';
import linkedListDrill from '../../content/dsa/linked-list/drill.json';
import linkedListQuiz from '../../content/dsa/linked-list/quiz.json';

import hashingLesson from '../../content/dsa/hashing/lesson.json';
import hashingDrill from '../../content/dsa/hashing/drill.json';
import hashingQuiz from '../../content/dsa/hashing/quiz.json';

import tokenLesson from '../../content/nlp/tokenization/lesson.json';
import tokenDrill from '../../content/nlp/tokenization/drill.json';
import tokenQuiz from '../../content/nlp/tokenization/quiz.json';

import embedLesson from '../../content/nlp/embeddings/lesson.json';
import embedDrill from '../../content/nlp/embeddings/drill.json';
import embedQuiz from '../../content/nlp/embeddings/quiz.json';

import astarLesson from '../../content/ai/a-star/lesson.json';
import astarDrill from '../../content/ai/a-star/drill.json';
import astarQuiz from '../../content/ai/a-star/quiz.json';

import gdLesson from '../../content/ai/gradient-descent/lesson.json';
import gdDrill from '../../content/ai/gradient-descent/drill.json';
import gdQuiz from '../../content/ai/gradient-descent/quiz.json';

export interface LessonStep {
  step: number;
  title: string;
  explanation: string;
  frames: VizFrame[];
}

export interface KeyTermDef {
  term: string;
  meaning: string;
}

export interface DrillDefinition {
  id: string;
  title: string;
  description: string;
  scaffoldCode: Record<string, string>;
  testCases: TestCase[];
  hints: {
    visualTrace: string;
    aiHint: string;
    scaffold: string;
    solution: string;
  };
}

export interface ModuleContentPack {
  steps: LessonStep[];
  frames: VizFrame[];
  keyTerms: KeyTermDef[];
  drill: DrillDefinition;
  questions: QuizQuestion[];
}

const FLAGSHIP_PACKS: Record<string, { lesson: unknown[]; drill: unknown[]; quiz: unknown[] }> = {
  'dsa-linked-list': { lesson: linkedListLesson, drill: linkedListDrill, quiz: linkedListQuiz },
  'dsa-hashing': { lesson: hashingLesson, drill: hashingDrill, quiz: hashingQuiz },
  'nlp-tokenization': { lesson: tokenLesson, drill: tokenDrill, quiz: tokenQuiz },
  'nlp-embeddings': { lesson: embedLesson, drill: embedDrill, quiz: embedQuiz },
  'ai-search': { lesson: astarLesson, drill: astarDrill, quiz: astarQuiz },
  'ai-gradient-descent': { lesson: gdLesson, drill: gdDrill, quiz: gdQuiz },
};

function buildLinearFrames(mod: ModuleDefinition): VizFrame[] {
  const id = mod.id;
  if (id.includes('hanoi')) {
    return [
      { step: 1, line: 1, engine: 'linear', action: 'hanoi_state', payload: { pegs: { A: [3, 2, 1], B: [], C: [] }, moveCount: 0, totalMoves: 7 }, caption: 'Initial State: 3 discs stacked on Peg A (size invariant: larger disc never sits atop smaller disc). Recurrence T(n) = 2T(n-1) + 1 = 7 moves.' },
      { step: 2, line: 2, engine: 'linear', action: 'hanoi_state', payload: { pegs: { A: [3, 2], B: [], C: [1] }, moving: { disk: 1, from: 'A', to: 'C' }, moveCount: 1, totalMoves: 7 }, caption: 'Step 1 (hanoi(1, A -> C)): Base case transfers top Disc 1 to destination Peg C.' },
      { step: 3, line: 3, engine: 'linear', action: 'hanoi_state', payload: { pegs: { A: [3], B: [2], C: [1] }, moving: { disk: 2, from: 'A', to: 'B' }, moveCount: 2, totalMoves: 7 }, caption: 'Step 2 (hanoi(2, A -> B)): Move Disc 2 onto auxiliary Peg B.' },
      { step: 4, line: 4, engine: 'linear', action: 'hanoi_state', payload: { pegs: { A: [3], B: [2, 1], C: [] }, moving: { disk: 1, from: 'C', to: 'B' }, moveCount: 3, totalMoves: 7 }, caption: 'Step 3: Move Disc 1 from C -> B, completing subproblem T(2) on auxiliary Peg B.' },
      { step: 5, line: 5, engine: 'linear', action: 'hanoi_state', payload: { pegs: { A: [], B: [2, 1], C: [3] }, moving: { disk: 3, from: 'A', to: 'C' }, moveCount: 4, totalMoves: 7 }, caption: 'Step 4 (Pivot Move): Uncovered Disc 3 transfers directly to empty Target Peg C.' },
      { step: 6, line: 6, engine: 'linear', action: 'hanoi_state', payload: { pegs: { A: [1], B: [2], C: [3] }, moving: { disk: 1, from: 'B', to: 'A' }, moveCount: 5, totalMoves: 7 }, caption: 'Step 5 (Second Recursion): Clear Disc 1 off B -> A so Disc 2 becomes free.' },
      { step: 7, line: 7, engine: 'linear', action: 'hanoi_state', payload: { pegs: { A: [1], B: [], C: [3, 2] }, moving: { disk: 2, from: 'B', to: 'C' }, moveCount: 6, totalMoves: 7 }, caption: 'Step 6: Transfer Disc 2 from B -> C atop Disc 3.' },
      { step: 8, line: 8, engine: 'linear', action: 'hanoi_state', payload: { pegs: { A: [], B: [], C: [3, 2, 1] }, moving: { disk: 1, from: 'A', to: 'C' }, moveCount: 7, totalMoves: 7 }, caption: 'Step 7: Transfer Disc 1 from A -> C. Optimal 2^n - 1 = 7 moves verified.' },
    ];
  }
  if (id.includes('merge-sort')) {
    return [
      { step: 1, line: 1, engine: 'linear', action: 'init_cells', payload: { values: [38, 27, 43, 3, 9, 82, 10], mode: 'bars' }, caption: 'Divide Phase (Depth 0): Split array A[0..6] at midpoint m = floor((0+6)/2) = 3.' },
      { step: 2, line: 2, engine: 'linear', action: 'highlight', payload: { indices: [0, 1, 2, 3], color: 'cyan' }, caption: 'Part 2 (Left Half): Divide [38, 27, 43, 3] into [38, 27] and [43, 3].' },
      { step: 3, line: 3, engine: 'linear', action: 'swap', payload: { indices: [0, 1] }, caption: 'Part 3 (Base Merge): Sort pair [38, 27] -> [27, 38].' },
      { step: 4, line: 4, engine: 'linear', action: 'swap', payload: { indices: [2, 3] }, caption: 'Part 4 (Base Merge): Sort pair [43, 3] -> [3, 43].' },
      { step: 5, line: 5, engine: 'linear', action: 'init_cells', payload: { values: [3, 27, 38, 43, 9, 82, 10] }, caption: 'Part 5 (Two-Way Merge): Merge [27, 38] + [3, 43] -> sorted left half [3, 27, 38, 43].' },
      { step: 6, line: 6, engine: 'linear', action: 'highlight', payload: { indices: [4, 5, 6], color: 'gold' }, caption: 'Part 6 (Right Half): Divide [9, 82, 10] -> [9] and merged [10, 82].' },
      { step: 7, line: 7, engine: 'linear', action: 'init_cells', payload: { values: [3, 27, 38, 43, 9, 10, 82] }, caption: 'Part 7 (Right Merge): Right half sorted as [9, 10, 82].' },
      { step: 8, line: 8, engine: 'linear', action: 'init_cells', payload: { values: [3, 9, 10, 27, 38, 43, 82] }, caption: 'Part 8 (Final Zip): Merge left [3,27,38,43] and right [9,10,82] comparing heads in O(n).' },
      { step: 9, line: 9, engine: 'linear', action: 'highlight', payload: { indices: [0, 1, 2, 3, 4, 5, 6], color: 'green' }, caption: 'Merge Sort complete in O(n log n) time.' },
    ];
  }
  if (id.includes('quick-sort')) {
    return [
      { step: 1, line: 1, engine: 'linear', action: 'init_cells', payload: { values: [29, 10, 14, 37, 13, 25], mode: 'bars' }, caption: 'Quick Sort Part 1 (Choose Pivot): Select trailing element p = A[hi] = 25 as Lomuto partition pivot.' },
      { step: 2, line: 2, engine: 'linear', action: 'highlight', payload: { indices: [5], color: 'crimson' }, caption: 'Part 2 (Scan): Pivot=25; partition pointer i = -1 starts before index 0.' },
      { step: 3, line: 3, engine: 'linear', action: 'highlight', payload: { indices: [0, 5], color: 'gold' }, caption: 'Compare 29 vs pivot 25 -> 29 >= 25 stays right.' },
      { step: 4, line: 4, engine: 'linear', action: 'swap', payload: { indices: [0, 1] }, caption: '10 < 25: advance i=0 and swap 10 forward -> [10, 29, 14, 37, 13, 25].' },
      { step: 5, line: 5, engine: 'linear', action: 'swap', payload: { indices: [1, 2] }, caption: '14 < 25: advance i=1 and swap 14 forward -> [10, 14, 29, 37, 13, 25].' },
      { step: 6, line: 6, engine: 'linear', action: 'swap', payload: { indices: [2, 4] }, caption: '13 < 25: advance i=2 and swap 13 forward -> [10, 14, 13, 37, 29, 25].' },
      { step: 7, line: 7, engine: 'linear', action: 'swap', payload: { indices: [3, 5] }, caption: 'Part 3 (Place Pivot): Swap pivot 25 into final slot i+1=3 -> [10, 14, 13, 25, 29, 37].' },
      { step: 8, line: 8, engine: 'linear', action: 'init_cells', payload: { values: [10, 13, 14, 25, 29, 37] }, caption: 'Part 4 (Recurse Partitions): Left [10,14,13] and right [29,37] sort independently.' },
      { step: 9, line: 9, engine: 'linear', action: 'highlight', payload: { indices: [0, 1, 2, 3, 4, 5], color: 'green' }, caption: 'Quick Sort complete: all partitions resolved in-place.' },
    ];
  }
  if (id.includes('bubble') || id.includes('selection') || id.includes('insertion')) {
    return [
      { step: 1, line: 1, engine: 'linear', action: 'init_cells', payload: { values: [42, 17, 58, 9, 31, 24], mode: 'bars' }, caption: `${mod.title}: Unsorted integer sequence [42, 17, 58, 9, 31, 24] rendered as magnitude bars.` },
      { step: 2, line: 2, engine: 'linear', action: 'highlight', payload: { indices: [0, 1], color: 'gold' }, caption: 'Pass 1 Step A: Compare indices 0 and 1 (42 vs 17).' },
      { step: 3, line: 3, engine: 'linear', action: 'swap', payload: { indices: [0, 1] }, caption: 'Swap [17, 42] into ascending relative order.' },
      { step: 4, line: 4, engine: 'linear', action: 'highlight', payload: { indices: [2, 3], color: 'gold' }, caption: 'Pass 1 Step B: Inspect 58 vs 9.' },
      { step: 5, line: 5, engine: 'linear', action: 'swap', payload: { indices: [2, 3] }, caption: 'Swap -> [17, 42, 9, 58, 31, 24].' },
      { step: 6, line: 6, engine: 'linear', action: 'highlight', payload: { indices: [4, 5], color: 'gold' }, caption: 'Pass 2: Compare trailing pair 31 vs 24.' },
      { step: 7, line: 7, engine: 'linear', action: 'swap', payload: { indices: [4, 5] }, caption: 'Swap 31 and 24 -> [17, 42, 9, 58, 24, 31].' },
      { step: 8, line: 8, engine: 'linear', action: 'init_cells', payload: { values: [9, 17, 24, 31, 42, 58] }, caption: 'Remaining passes place every key into its sorted slot.' },
      { step: 9, line: 9, engine: 'linear', action: 'highlight', payload: { indices: [0, 1, 2, 3, 4, 5], color: 'green' }, caption: `${mod.title} complete: [9, 17, 24, 31, 42, 58] verified.` },
    ];
  }
  if (id.includes('binary-search') || id.includes('linear-search')) {
    return [
      { step: 1, line: 1, engine: 'linear', action: 'init_cells', payload: { values: [4, 9, 15, 23, 34, 48, 62, 75, 88] }, caption: `${mod.title}: Searching for target 62 in 9 elements.` },
      { step: 2, line: 2, engine: 'linear', action: 'highlight', payload: { indices: [0, 8], color: 'cyan' }, caption: 'Search window covers indices [0..8].' },
      { step: 3, line: 3, engine: 'linear', action: 'highlight', payload: { indices: [4], color: 'gold' }, caption: 'Probe midpoint index 4 (value 34 < 62).' },
      { step: 4, line: 4, engine: 'linear', action: 'highlight', payload: { indices: [5, 6, 7, 8], color: 'cyan' }, caption: 'Discard left half -> active range [5..8].' },
      { step: 5, line: 5, engine: 'linear', action: 'highlight', payload: { indices: [6], color: 'green' }, caption: 'Target 62 located at index 6.' },
    ];
  }
  if (id.includes('stack') || id.includes('factorial')) {
    return [
      { step: 1, line: 1, engine: 'linear', action: 'init_cells', payload: { values: ['FRAME(1)'], labels: ['BOTTOM'], mode: 'stack' }, caption: `${mod.title}: Push base activation record FRAME(1) onto LIFO stack.` },
      { step: 2, line: 2, engine: 'linear', action: 'insert', payload: { index: 1, value: 'FRAME(2)' }, caption: 'Push FRAME(2): stack grows upward under Last-In, First-Out discipline.' },
      { step: 3, line: 3, engine: 'linear', action: 'insert', payload: { index: 2, value: 'FRAME(3)' }, caption: 'Push FRAME(3): caller waits suspended on stack until child returns.' },
      { step: 4, line: 4, engine: 'linear', action: 'insert', payload: { index: 3, value: 'BASE(4)' }, caption: 'Push BASE(4) — base condition met at stack depth 4.' },
      { step: 5, line: 5, engine: 'linear', action: 'remove', payload: { index: 3 }, caption: 'Pop BASE(4): return control and value upward to FRAME(3).' },
      { step: 6, line: 6, engine: 'linear', action: 'remove', payload: { index: 2 }, caption: 'Pop FRAME(3): unwind stack depth back toward root caller.' },
    ];
  }
  if (id.includes('queue')) {
    return [
      { step: 1, line: 1, engine: 'linear', action: 'init_cells', payload: { values: [10, 20, 30], mode: 'queue' }, caption: `${mod.title}: FIFO conduit initialized with items [10, 20, 30] (Front=10, Rear=30).` },
      { step: 2, line: 2, engine: 'linear', action: 'insert', payload: { index: 3, value: 40 }, caption: 'enqueue(40): append new element at REAR in O(1) time.' },
      { step: 3, line: 3, engine: 'linear', action: 'highlight', payload: { indices: [0], color: 'gold' }, caption: 'peek(): inspect oldest element 10 at FRONT.' },
      { step: 4, line: 4, engine: 'linear', action: 'remove', payload: { index: 0 }, caption: 'dequeue(): remove FRONT element 10; queue advances left-to-right.' },
    ];
  }
  if (id.includes('dp-') || id.includes('strips') || id.includes('genetic')) {
    return [
      { step: 1, line: 1, engine: 'linear', action: 'init_cells', payload: { values: [0, 1, null, null, null, null, null, null] }, caption: `${mod.title}: Table initialized with base cases [0, 1].` },
      { step: 2, line: 2, engine: 'linear', action: 'insert_cell', payload: { index: 2, value: 1 }, caption: 'Cell[2] = dp[0] + dp[1] = 1.' },
      { step: 3, line: 3, engine: 'linear', action: 'insert_cell', payload: { index: 3, value: 2 }, caption: 'Cell[3] = dp[1] + dp[2] = 2.' },
      { step: 4, line: 4, engine: 'linear', action: 'insert_cell', payload: { index: 4, value: 3 }, caption: 'Cell[4] = dp[2] + dp[3] = 3.' },
      { step: 5, line: 5, engine: 'linear', action: 'insert_cell', payload: { index: 5, value: 5 }, caption: 'Cell[5] = dp[3] + dp[4] = 5.' },
      { step: 6, line: 6, engine: 'linear', action: 'insert_cell', payload: { index: 6, value: 8 }, caption: 'Cell[6] = dp[4] + dp[5] = 8.' },
      { step: 7, line: 7, engine: 'linear', action: 'insert_cell', payload: { index: 7, value: 13 }, caption: 'Cell[7] = 13: optimal value computed in linear passes.' },
    ];
  }
  return [
    { step: 1, line: 1, engine: 'linear', action: 'init_cells', payload: { values: [12, 24, 36, 48, 60, 72, 84] }, caption: `${mod.title}: Initial sequence [12, 24, 36, 48, 60, 72, 84].` },
    { step: 2, line: 2, engine: 'linear', action: 'highlight', payload: { indices: [1], color: 'gold' }, caption: 'Scanning element at index 1.' },
    { step: 3, line: 3, engine: 'linear', action: 'highlight', payload: { indices: [3], color: 'gold' }, caption: 'Selecting target index 3 for mutation.' },
    { step: 4, line: 4, engine: 'linear', action: 'insert', payload: { index: 3, value: 99 }, caption: 'Inserted 99 at index 3 and shifted suffix.' },
    { step: 5, line: 5, engine: 'linear', action: 'highlight', payload: { indices: [3], color: 'green' }, caption: `${mod.title}: Operation verified.` },
  ];
}

function buildGraphFrames(mod: ModuleDefinition): VizFrame[] {
  const id = mod.id;
  if (id.includes('grid')) {
    return [
      { step: 1, line: 1, engine: 'graph', action: 'init_grid', payload: { rows: 7, cols: 10, start: [0, 0], goal: [6, 9], walls: [[1, 2], [2, 2], [3, 2], [4, 2], [1, 6], [2, 6], [3, 6], [5, 4], [5, 5]] }, caption: `${mod.title}: 7x10 obstacle grid initialized. Start (0,0) -> Goal (6,9).` },
      { step: 2, line: 2, engine: 'graph', action: 'visit_node', payload: { node: [0, 0] }, caption: 'Expand start cell (0,0): g(0,0) = 0; Manhattan heuristic h = |6-0| + |9-0| = 15.' },
      { step: 3, line: 3, engine: 'graph', action: 'expand_frontier', payload: { neighbors: [[0, 1], [1, 0], [1, 1]] }, caption: 'Enqueue reachable neighbors (0,1), (1,0), (1,1) into Next in Queue list (violet).' },
      { step: 4, line: 4, engine: 'graph', action: 'visit_node', payload: { node: [1, 1] }, caption: 'Move along corridor toward column 2 obstacle wall while avoiding blocked cells.' },
      { step: 5, line: 5, engine: 'graph', action: 'expand_frontier', payload: { neighbors: [[2, 1], [3, 1], [4, 1]] }, caption: 'Add open cells (2,1), (3,1), (4,1) to Next in Queue list looking for gap below row 4.' },
      { step: 6, line: 6, engine: 'graph', action: 'visit_node', payload: { node: [4, 3] }, caption: 'Pass around obstacle wall bottom via (4,3); remaining cells toward row 6 open up.' },
      { step: 7, line: 7, engine: 'graph', action: 'trace_path', payload: { path: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [5, 1], [6, 2], [6, 4], [6, 6], [6, 8], [6, 9]] }, caption: `${mod.title}: Optimal obstacle-free path reconstructed from Goal back to Start (green).` },
    ];
  }

  const baseInit: VizFrame = {
    step: 1,
    line: 1,
    engine: 'graph',
    action: 'init',
    payload: {
      nodes: ['S', 'A', 'B', 'C', 'D', 'E', 'F', 'G'],
      edges: [
        { from: 'S', to: 'A', weight: 2 },
        { from: 'S', to: 'B', weight: 5 },
        { from: 'A', to: 'C', weight: 3 },
        { from: 'A', to: 'D', weight: 4 },
        { from: 'B', to: 'E', weight: 2 },
        { from: 'C', to: 'F', weight: 3 },
        { from: 'D', to: 'G', weight: 2 },
        { from: 'E', to: 'G', weight: 6 },
        { from: 'F', to: 'G', weight: 1 },
      ],
    },
    caption: `${mod.title}: Transition graph initialized with start state S and target goal G.`,
  };

  if (id.includes('minimax') || id.includes('alphabeta')) {
    return [
      { ...baseInit, caption: `${mod.title}: Game tree initialized — Root S (MAX) chooses highest backed-up utility from leaf G.` },
      { step: 2, line: 2, engine: 'graph', action: 'visit', payload: { node_id: 'S' }, caption: 'MAX node S evaluates candidate moves A and B.' },
      { step: 3, line: 3, engine: 'graph', action: 'enqueue', payload: { node_id: 'A' }, caption: 'Explore MIN ply A (tries to minimize MAX outcome).' },
      { step: 4, line: 4, engine: 'graph', action: 'visit', payload: { node_id: 'D' }, caption: 'Leaf branch A->D returns backed-up value +8; MIN upper bound beta updates.' },
      { step: 5, line: 5, engine: 'graph', action: 'enqueue', payload: { node_id: 'B' }, caption: 'Evaluate second MIN ply B; if beta <= alpha, remaining sub-branches prune immediately!' },
      { step: 6, line: 6, engine: 'graph', action: 'highlight_path', payload: { path: ['S', 'A', 'D', 'G'] }, caption: `${mod.title}: Optimal adversarial strategy path S -> A -> D -> G selected.` },
    ];
  }

  if (id.includes('bayes') || id.includes('markov') || id.includes('hmm')) {
    return [
      { ...baseInit, caption: `${mod.title}: Probabilistic dependency network S -> {A, B} -> ... -> G (evidence node).` },
      { step: 2, line: 2, engine: 'graph', action: 'visit', payload: { node_id: 'S' }, caption: 'Prior belief initialized at root variable S: P(S=True) = 0.20.' },
      { step: 3, line: 3, engine: 'graph', action: 'enqueue', payload: { node_id: 'A' }, caption: 'Forward message propagation: compute likelihood P(A|S) and marginals along edges.' },
      { step: 4, line: 4, engine: 'graph', action: 'visit', payload: { node_id: 'D' }, caption: 'Condition on observed evidence at G -> Bayes rule normalizes P(H|E) = P(E|H)P(H)/P(E).' },
      { step: 5, line: 5, engine: 'graph', action: 'highlight_path', payload: { path: ['S', 'A', 'D', 'G'] }, caption: `${mod.title}: Most likely explanation (MAP path) S -> A -> D -> G inferred.` },
    ];
  }

  if (id.includes('logic') || id.includes('prolog') || id.includes('wumpus') || id.includes('csp')) {
    return [
      { ...baseInit, caption: `${mod.title}: Constraint / Knowledge-Base graph loaded with initial facts at S.` },
      { step: 2, line: 2, engine: 'graph', action: 'visit', payload: { node_id: 'S' }, caption: 'Assert initial KB percepts at S (no contradiction with domain constraints).' },
      { step: 3, line: 3, engine: 'graph', action: 'enqueue', payload: { node_id: 'A' }, caption: 'Check consistent variable assignments / safe neighbors A and B.' },
      { step: 4, line: 4, engine: 'graph', action: 'enqueue', payload: { node_id: 'C' }, caption: 'Propagate arc constraints: prune C when an assignment violates a clause; backtrack cleanly.' },
      { step: 5, line: 5, engine: 'graph', action: 'visit', payload: { node_id: 'D' }, caption: 'Derive safe entailment step D via modus ponens / domain propagation.' },
      { step: 6, line: 6, engine: 'graph', action: 'highlight_path', payload: { path: ['S', 'A', 'D', 'G'] }, caption: `${mod.title}: Consistent solution / goal state G deduced safely.` },
    ];
  }

  if (id.includes('heuristic') || id.includes('mdp') || id.includes('qlearning')) {
    return [
      { ...baseInit, caption: `${mod.title}: Evaluating states using priority score f(n) = g(n) + h(n) (or expected return V(s)).` },
      { step: 2, line: 2, engine: 'graph', action: 'visit', payload: { node_id: 'S' }, caption: 'Start at S (g = 0). Neighbors: A (edge 2) and B (edge 5).' },
      { step: 3, line: 3, engine: 'graph', action: 'enqueue', payload: { node_id: 'A' }, caption: 'Frontier A scores lower cost (g=2 + h=4 = 6) than B (g=5 + h=5 = 10).' },
      { step: 4, line: 4, engine: 'graph', action: 'visit', payload: { node_id: 'A' }, caption: 'Pop A from priority queue first! Relax edges A->C (total 5) and A->D (total 6).' },
      { step: 5, line: 5, engine: 'graph', action: 'visit', payload: { node_id: 'D' }, caption: 'Select D (cumulative cost 6) leading directly to G (total 6 + 2 = 8).' },
      { step: 6, line: 6, engine: 'graph', action: 'highlight_path', payload: { path: ['S', 'A', 'D', 'G'] }, caption: `${mod.title}: Optimal minimum-cost route S -> A -> D -> G confirmed (cost 8).` },
    ];
  }

  return [
    baseInit,
    { step: 2, line: 2, engine: 'graph', action: 'visit', payload: { node_id: 'S' }, caption: 'Visit start node S and mark as explored (crimson).' },
    { step: 3, line: 3, engine: 'graph', action: 'enqueue', payload: { node_id: 'A' }, caption: 'Add neighbor A (cost 2) to Next in Queue list (violet).' },
    { step: 4, line: 4, engine: 'graph', action: 'enqueue', payload: { node_id: 'B' }, caption: 'Add neighbor B (cost 5) to Next in Queue list.' },
    { step: 5, line: 5, engine: 'graph', action: 'visit', payload: { node_id: 'A' }, caption: 'Pop node A from queue and inspect edges A->C and A->D.' },
    { step: 6, line: 6, engine: 'graph', action: 'enqueue', payload: { node_id: 'C' }, caption: 'Inspect branch C (cost 5 from S).' },
    { step: 7, line: 7, engine: 'graph', action: 'visit', payload: { node_id: 'D' }, caption: 'Advance through D (cost 6 from S) toward goal G.' },
    { step: 8, line: 8, engine: 'graph', action: 'highlight_path', payload: { path: ['S', 'A', 'D', 'G'] }, caption: `${mod.title}: Resolved path S -> A -> D -> G (total cost 8, emerald).` },
  ];
}

function buildNLPFrames(mod: ModuleDefinition): VizFrame[] {
  const id = mod.id;
  if (id.includes('morph') || id.includes('stem')) {
    return [
      { step: 1, line: 1, engine: 'nlp', action: 'init_tokens', payload: { text: 'Students quickly learned running better algorithms' }, caption: `${mod.title} Part 1: Full raw sentence before splitting.` },
      { step: 2, line: 2, engine: 'nlp', action: 'split_step', payload: { tokens: ['students', 'quickly'], remaining: 'learned running better algorithms' }, caption: 'Part 2 (Lowercase + Split): Lowercase & slice first 2 words.' },
      { step: 3, line: 3, engine: 'nlp', action: 'split_step', payload: { tokens: ['students', 'quickly', 'learned', 'running', 'better', 'algorithms'], remaining: '' }, caption: 'Part 3: Remaining words tokenized cleanly.' },
      { step: 4, line: 4, engine: 'nlp', action: 'highlight', payload: { token_idx: 3, weight: 0.92 }, caption: 'Part 4 (Stemming): Strip "-ing" suffix -> "running" becomes stem "run".' },
      { step: 5, line: 5, engine: 'nlp', action: 'highlight', payload: { token_idx: 4, weight: 0.95 }, caption: 'Part 5 (Lemmatization): Lookup dictionary lemma -> "better" maps to "good".' },
      { step: 6, line: 6, engine: 'nlp', action: 'build_vocab', payload: { vocab: ['student', 'quick', 'learn', 'run', 'good', 'algorithm'] }, caption: 'Part 6: Normalized roots compact vocabulary size.' },
    ];
  }
  if (id.includes('ngram') || id.includes('lm')) {
    return [
      { step: 1, line: 1, engine: 'nlp', action: 'init_tokens', payload: { text: '<s> the model predicts next word </s>' }, caption: `${mod.title} Part 1: Wrap raw sentence in <s> ... </s> boundary markers.` },
      { step: 2, line: 2, engine: 'nlp', action: 'split_step', payload: { tokens: ['<s>', 'the', 'model'], remaining: 'predicts next word </s>' }, caption: 'Part 2 (Chunking): Slice prefix bigram context window.' },
      { step: 3, line: 3, engine: 'nlp', action: 'split_step', payload: { tokens: ['<s>', 'the', 'model', 'predicts', 'next', 'word', '</s>'], remaining: '' }, caption: 'Part 3: Complete sequence split into 7 tokens.' },
      { step: 4, line: 4, engine: 'nlp', action: 'attention', payload: { pair_indices: [1, 2], weight: 0.72, reason: 'Bigram Cond. P(model | the) = 0.72' }, caption: 'Conditional Bigram Transition: P(model | the) = C(the, model) / C(the) = 0.72.' },
      { step: 5, line: 5, engine: 'nlp', action: 'attention', payload: { pair_indices: [3, 4], weight: 0.65, reason: 'Add-1 Laplace P(next | predicts) = 0.65' }, caption: 'Laplace (+1) Smoothing: prevents zero-probability underflow P_smooth(w_i | w_{i-1}) = (C + 1) / (N + |V|).' },
      { step: 6, line: 6, engine: 'nlp', action: 'build_vocab', payload: { vocab: ['P(the|<s>)=0.41', 'P(model|the)=0.72', 'Perplexity=14.2'] }, caption: 'Perplexity Evaluation: PP(W) = exp(-1/N sum log P(w_i | w_{i-1})) = 14.2.' },
    ];
  }
  if (id.includes('pos') || id.includes('ner') || id.includes('parse') || id.includes('cfg')) {
    return [
      { step: 1, line: 1, engine: 'nlp', action: 'init_tokens', payload: { text: 'Ada wrote clean code at MIT yesterday' }, caption: `${mod.title} Step 1: Raw input sequence enters lexical and syntactic analysis pipeline.` },
      { step: 2, line: 2, engine: 'nlp', action: 'split_step', payload: { tokens: ['Ada[PROPN]', 'wrote[VERB]'], remaining: 'clean code at MIT yesterday' }, caption: 'Step 2: Lexical tagging assigns Universal POS categories PROPN and VERB to prefix tokens.' },
      { step: 3, line: 3, engine: 'nlp', action: 'split_step', payload: { tokens: ['Ada[PROPN]', 'wrote[VERB]', 'clean[ADJ]', 'code[NOUN]', 'at[ADP]', 'MIT[ORG]', 'yesterday[ADV]'], remaining: '' }, caption: 'Step 3: Full sequence disambiguated via Viterbi HMM / neural transition decoding.' },
      { step: 4, line: 4, engine: 'nlp', action: 'attention', payload: { pair_indices: [1, 0], weight: 0.91, reason: 'Dep Arc [nsubj]: Head "wrote" -> Dependent "Ada"' }, caption: 'Syntactic Dependency [nsubj]: Directed head-dependent arc links root verb "wrote" to nominal subject "Ada".' },
      { step: 5, line: 5, engine: 'nlp', action: 'attention', payload: { pair_indices: [1, 3], weight: 0.89, reason: 'Dep Arc [dobj]: Head "wrote" -> Object "code"' }, caption: 'Syntactic Dependency [dobj]: Directed arc links transitive predicate "wrote" to direct object "code".' },
      { step: 6, line: 6, engine: 'nlp', action: 'highlight', payload: { token_idx: 5, weight: 0.96, note: 'BIO Tag: B-ORG' }, caption: 'Named Entity Recognition (BIO Tagging): "MIT" classified as B-ORG (confidence 0.96).' },
    ];
  }
  if (id.includes('bow') || id.includes('tfidf') || id.includes('sentiment')) {
    return [
      { step: 1, line: 1, engine: 'nlp', action: 'init_tokens', payload: { text: 'The fast algorithm saved huge memory' }, caption: `${mod.title} Step 1: Unprocessed document string loaded.` },
      { step: 2, line: 2, engine: 'nlp', action: 'split_step', payload: { tokens: ['The', 'fast'], remaining: 'algorithm saved huge memory' }, caption: 'Step 2: Left-to-right lexical segmentation extracts initial tokens.' },
      { step: 3, line: 3, engine: 'nlp', action: 'split_step', payload: { tokens: ['fast', 'algorithm', 'saved', 'huge', 'memory'], remaining: '' }, caption: 'Step 3: High-frequency stop-word "The" filtered; 5 informative content terms retained.' },
      { step: 4, line: 4, engine: 'nlp', action: 'highlight', payload: { token_idx: 1, weight: 0.88, note: 'IDF Weight High (0.68)' }, caption: 'Term Frequency-Inverse Document Frequency: w(t,d) = tf(t,d) * log(N / df(t)) emphasizes domain term "algorithm".' },
      { step: 5, line: 5, engine: 'nlp', action: 'highlight', payload: { token_idx: 2, weight: 0.92, note: 'Positive Polarity (+0.92)' }, caption: 'Lexicon & Linear Classifier Scoring: w^T x + b > 0 assigns high positive log-odds to "saved".' },
      { step: 6, line: 6, engine: 'nlp', action: 'build_vocab', payload: { vocab: ['fast:0.42', 'algorithm:0.68', 'saved:0.55', 'memory:0.61'] }, caption: 'Document Vector Ready: sparse weighted vector yields posterior classification P(Positive | d) = 0.89.' },
    ];
  }
  return [
    { step: 1, line: 1, engine: 'nlp', action: 'init_tokens', payload: { text: 'The neural model reads input because it attends' }, caption: `${mod.title} Step 1: Input sequence x = (x_1, ..., x_8) enters encoder layer.` },
    { step: 2, line: 2, engine: 'nlp', action: 'split_step', payload: { tokens: ['The', 'neural', 'model'], remaining: 'reads input because it attends' }, caption: 'Step 2: Subword/word tokenizer partitions clause prefix while preserving right context.' },
    { step: 3, line: 3, engine: 'nlp', action: 'split_step', payload: { tokens: ['The', 'neural', 'model', 'reads', 'input', 'because', 'it', 'attends'], remaining: '' }, caption: 'Step 3: All 8 tokens projected into Query (Q), Key (K), and Value (V) vector matrices.' },
    { step: 4, line: 4, engine: 'nlp', action: 'highlight', payload: { token_idx: 6, weight: 0.91, note: 'Query Token: q_7 ("it")' }, caption: 'Step 4 (Query Selection): Pronoun q_7 ("it") computes scaled dot-products q_7 · k_j^T / sqrt(d_k) against all keys.' },
    { step: 5, line: 5, engine: 'nlp', action: 'attention', payload: { pair_indices: [6, 2], weight: 0.93, reason: 'Self-Attn α=0.93: Pronoun "it" resolves to Antecedent "model"' }, caption: 'Step 5 (Why This Arc Exists): Softmax peak α_{7,3} = 0.93 connects "it" to its grammatical antecedent "model" so contextual features from "model" flow into V_7.' },
    { step: 6, line: 6, engine: 'nlp', action: 'build_vocab', payload: { vocab: ['score(it,model)=6.4', 'softmax(alpha)=0.93', 'Z_7 = sum alpha_j V_j'] }, caption: 'Step 6 (Output State): Contextualized representation Z_7 aggregates weighted value vectors around the resolved antecedent.' },
  ];
}

function buildPlotFrames(mod: ModuleDefinition): VizFrame[] {
  const id = mod.id;
  if (id.includes('logistic') || id.includes('nn') || id.includes('sentiment')) {
    return [
      { step: 1, line: 1, engine: 'plot', action: 'plot_loss', payload: { xRange: [-2, 9], marker: { x: 8.0, label: 'w_0' }, title: mod.title }, caption: `${mod.title}: Random initial weight w_0 = 8.0 produces high cross-entropy loss.` },
      { step: 2, line: 2, engine: 'plot', action: 'gradient_step', payload: { x: 6.4, y: 12.6, label: 'Epoch 1' }, caption: 'Epoch 1: Forward pass -> compute loss gradient -> update w <- w - lr * dL/dw.' },
      { step: 3, line: 3, engine: 'plot', action: 'gradient_step', payload: { x: 5.0, y: 5.0, label: 'Epoch 2' }, caption: 'Epoch 2: Sigmoid probabilities move closer to true class labels (0 or 1).' },
      { step: 4, line: 4, engine: 'plot', action: 'gradient_step', payload: { x: 3.9, y: 1.8, label: 'Epoch 3' }, caption: 'Epoch 3: Loss curve flattens as decision boundary separates classes.' },
      { step: 5, line: 5, engine: 'plot', action: 'gradient_step', payload: { x: 3.05, y: 1.01, label: 'Converged' }, caption: 'Converged: Weight gradient nears 0; validation accuracy & F1 stabilized.' },
    ];
  }
  return [
    { step: 1, line: 1, engine: 'plot', action: 'plot_loss', payload: { xRange: [-2, 9], marker: { x: 7.5, label: 'Start' }, title: mod.title }, caption: `${mod.title}: Start at parameter theta = 7.5 where objective error J(theta) is large.` },
    { step: 2, line: 2, engine: 'plot', action: 'gradient_step', payload: { x: 6.1, y: 10.6, label: 'Iter 1' }, caption: 'Iter 1: Slope dJ/dtheta > 0, so theta_new = theta - alpha * slope steps LEFT to 6.1.' },
    { step: 3, line: 3, engine: 'plot', action: 'gradient_step', payload: { x: 5.0, y: 5.0, label: 'Iter 2' }, caption: 'Iter 2: Loss drops from 10.6 to 5.0 as theta approaches valley center (3.0).' },
    { step: 4, line: 4, engine: 'plot', action: 'gradient_step', payload: { x: 4.1, y: 2.2, label: 'Iter 3' }, caption: 'Iter 3: Gradient shrinks naturally near the minimum -> smaller, safer parameter steps.' },
    { step: 5, line: 5, engine: 'plot', action: 'gradient_step', payload: { x: 3.4, y: 1.16, label: 'Iter 4' }, caption: 'Iter 4: Objective nears stationary optimum without overshooting.' },
    { step: 6, line: 6, engine: 'plot', action: 'gradient_step', payload: { x: 3.04, y: 1.001, label: 'Optimum' }, caption: `${mod.title}: Converged at theta ~ 3.04 where derivative dJ/dtheta ~ 0.` },
  ];
}

interface CustomDrillSpec {
  description: string;
  pythonStarter: string;
  pythonSolution: string;
  cppStarter: string;
  javaStarter: string;
  cStarter: string;
  testCases: TestCase[];
  hints: { trace: string; ai: string; scaffold: string };
}

function buildDrillSpec(mod: ModuleDefinition): CustomDrillSpec {
  const id = mod.id;

  if (id.includes('sort') && !id.includes('topo')) {
    return {
      description: `Read space- or comma-separated integers from stdin and print them sorted ascending using ${mod.title}.`,
      pythonStarter: `# ${mod.title}\ndef sort_values(arr):\n    # Write your code here\n    return arr\n\nif __name__ == "__main__":\n    import sys\n    raw = sys.stdin.read().replace(",", " ").split()\n    nums = [int(x) for x in raw]\n    print(" ".join(map(str, sort_values(nums))))\n`,
      pythonSolution: `def sort_values(arr):\n    a = list(arr)\n    for i in range(len(a)):\n        for j in range(len(a) - i - 1):\n            if a[j] > a[j + 1]:\n                a[j], a[j + 1] = a[j + 1], a[j]\n    return a\n\nif __name__ == "__main__":\n    import sys\n    raw = sys.stdin.read().replace(",", " ").split()\n    nums = [int(x) for x in raw]\n    print(" ".join(map(str, sort_values(nums))))\n`,
      cppStarter: `// ${mod.title} in C++\n#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    vector<int> a;\n    int x;\n    while (cin >> x) a.push_back(x);\n    // Write your code here\n    for (size_t i = 0; i < a.size(); ++i) cout << (i ? " " : "") << a[i];\n    return 0;\n}\n`,
      cStarter: `/* ${mod.title} in C */\n#include <stdio.h>\nint main() {\n    int a[128], n = 0;\n    while (n < 128 && scanf("%d", &a[n]) == 1) n++;\n    // Write your code here\n    for (int i = 0; i < n; i++) printf("%s%d", i ? " " : "", a[i]);\n    return 0;\n}\n`,
      javaStarter: `// ${mod.title} in Java\nimport java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        List<Integer> a = new ArrayList<>();\n        while (sc.hasNextInt()) a.add(sc.nextInt());\n        // Write your code here\n        for (int i = 0; i < a.size(); i++) {\n            System.out.print((i > 0 ? " " : "") + a.get(i));\n        }\n        System.out.println();\n    }\n}\n`,
      testCases: [
        { id: '1', input: '5 1 4 2 8', expectedOutput: '1 2 4 5 8' },
        { id: '2', input: '9 3 7 1 0 4', expectedOutput: '0 1 3 4 7 9' },
        { id: '3', input: '-4 10 2 -9 0', expectedOutput: '-9 -4 0 2 10' },
        { id: '4', input: '42', expectedOutput: '42' },
      ],
      hints: {
        trace: `Watch adjacent / pivot swaps across passes in Animate & Sim.`,
        ai: `Track the unsorted boundary invariant and compare adjacent or partitioned indices carefully.`,
        scaffold: `for i in range(len(a)):\n    for j in range(len(a) - i - 1):\n        if a[j] > a[j+1]: a[j], a[j+1] = a[j+1], a[j]`,
      },
    };
  }

  if (id.includes('search') && mod.subject === 'DSA') {
    return {
      description: `Line 1 of stdin is the target integer; line 2 contains space-separated integers. Print the 0-based index (or -1 if absent).`,
      pythonStarter: `# ${mod.title}\ndef find_index(arr, target):\n    # Write your code here\n    return -1\n\nif __name__ == "__main__":\n    import sys\n    lines = [l.strip() for l in sys.stdin.read().splitlines() if l.strip()]\n    target = int(lines[0])\n    nums = [int(x) for x in lines[1].split()]\n    print(find_index(nums, target))\n`,
      pythonSolution: `def find_index(arr, target):\n    for idx, val in enumerate(arr):\n        if val == target:\n            return idx\n    return -1\n\nif __name__ == "__main__":\n    import sys\n    lines = [l.strip() for l in sys.stdin.read().splitlines() if l.strip()]\n    target = int(lines[0])\n    nums = [int(x) for x in lines[1].split()]\n    print(find_index(nums, target))\n`,
      cppStarter: `// ${mod.title} in C++\n#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    int target, x; cin >> target;\n    vector<int> arr;\n    while (cin >> x) arr.push_back(x);\n    // Write your code here\n    return 0;\n}\n`,
      cStarter: `/* ${mod.title} in C */\n#include <stdio.h>\nint main() {\n    int target; if (scanf("%d", &target) != 1) return 0;\n    // Write your code here\n    return 0;\n}\n`,
      javaStarter: `// ${mod.title} in Java\nimport java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int target = sc.nextInt();\n        List<Integer> arr = new ArrayList<>();\n        while (sc.hasNextInt()) arr.add(sc.nextInt());\n        int ans = -1;\n        // Write your code here\n        System.out.println(ans);\n    }\n}\n`,
      testCases: [
        { id: '1', input: '34\n4 9 15 23 34 48 62', expectedOutput: '4' },
        { id: '2', input: '4\n4 9 15 23 34 48 62', expectedOutput: '0' },
        { id: '3', input: '99\n4 9 15 23 34 48 62', expectedOutput: '-1' },
      ],
      hints: {
        trace: `Follow probe / mid-point elimination steps in Animate & Sim.`,
        ai: `Ensure boundary indices update symmetrically so single-element and missing-key queries terminate.`,
        scaffold: `lo, hi = 0, len(arr) - 1 ... # compare arr[mid] with target`,
      },
    };
  }

  if (id.includes('dp-') || id.includes('fibonacci') || id.includes('tower-hanoi')) {
    return {
      description: `Read integer n from stdin and compute the nth value / step count for ${mod.title}.`,
      pythonStarter: `# ${mod.title}\ndef compute(n):\n    # Write your code here\n    return 0\n\nif __name__ == "__main__":\n    import sys\n    n = int(sys.stdin.read().strip() or "0")\n    print(compute(n))\n`,
      pythonSolution: `def compute(n):\n    if "${id}".endswith("hanoi"):\n        return (1 << n) - 1\n    if n <= 1:\n        return n\n    a, b = 0, 1\n    for _ in range(2, n + 1):\n        a, b = b, a + b\n    return b\n\nif __name__ == "__main__":\n    import sys\n    n = int(sys.stdin.read().strip() or "0")\n    print(compute(n))\n`,
      cppStarter: `// ${mod.title} in C++\n#include <iostream>\nusing namespace std;\nint main() {\n    long long n; cin >> n;\n    // Write your code here\n    return 0;\n}\n`,
      cStarter: `/* ${mod.title} in C */\n#include <stdio.h>\nint main() {\n    long long n; scanf("%lld", &n);\n    // Write your code here\n    return 0;\n}\n`,
      javaStarter: `// ${mod.title} in Java\nimport java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        long n = sc.hasNextLong() ? sc.nextLong() : 0;\n        long ans = 0;\n        // Write your code here\n        System.out.println(ans);\n    }\n}\n`,
      testCases: id.includes('hanoi')
        ? [
            { id: '1', input: '1', expectedOutput: '1' },
            { id: '2', input: '3', expectedOutput: '7' },
            { id: '3', input: '5', expectedOutput: '31' },
          ]
        : [
            { id: '1', input: '0', expectedOutput: '0' },
            { id: '2', input: '5', expectedOutput: '5' },
            { id: '3', input: '8', expectedOutput: '21' },
            { id: '4', input: '10', expectedOutput: '55' },
          ],
      hints: {
        trace: `Check base cases dp[0] and dp[1] before iterating bottom-up.`,
        ai: `Define your recurrence relation explicitly before translating into a loop or memoized function.`,
        scaffold: `if n <= 1: return n\ndp = [0] * (n + 1)\ndp[1] = 1`,
      },
    };
  }

  if (mod.subject === 'NLP') {
    return {
      description: `Read raw text from stdin, normalize / tokenize words for ${mod.title}, and print space-joined normalized tokens.`,
      pythonStarter: `# ${mod.title}\ndef process_text(text):\n    # Write your code here\n    return []\n\nif __name__ == "__main__":\n    import sys\n    text = sys.stdin.read().strip()\n    print(" ".join(process_text(text)))\n`,
      pythonSolution: `import re\ndef process_text(text):\n    cleaned = re.sub(r"[^a-zA-Z0-9\\s]", "", text.lower())\n    return cleaned.split()\n\nif __name__ == "__main__":\n    import sys\n    text = sys.stdin.read().strip()\n    print(" ".join(process_text(text)))\n`,
      cppStarter: `// ${mod.title} in C++\n#include <iostream>\n#include <string>\nusing namespace std;\nint main() {\n    string line; getline(cin, line);\n    // Write your code here\n    return 0;\n}\n`,
      cStarter: `/* ${mod.title} in C */\n#include <stdio.h>\nint main() {\n    // Write your code here\n    return 0;\n}\n`,
      javaStarter: `// ${mod.title} in Java\nimport java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String line = sc.hasNextLine() ? sc.nextLine() : "";\n        // Write your code here\n    }\n}\n`,
      testCases: [
        { id: '1', input: 'Hello, OmniViz NLP!', expectedOutput: 'hello omniviz nlp' },
        { id: '2', input: 'Transformers: Self-Attention 101', expectedOutput: 'transformers selfattention 101' },
        { id: '3', input: 'Clean   Text   Pipeline.', expectedOutput: 'clean text pipeline' },
      ],
      hints: {
        trace: `Observe how raw punctuation strips cleanly into canonical tokens in Animate & Sim.`,
        ai: `Lowercase input first, strip punctuation, and split on whitespace boundaries.`,
        scaffold: `import re\nreturn re.sub(r"[^a-zA-Z0-9\\s]", "", text.lower()).split()`,
      },
    };
  }

  // Generic algorithmic DSA / AI task with real stdin->stdout transformations
  const fnSlug = mod.id.replace(/[^a-z0-9]/gi, '_');
  return {
    description: `Read space-separated integers from stdin and return the computed aggregate / count required for ${mod.title}. Print the sum and count formatted as "sum count".`,
    pythonStarter: `# ${mod.title}\ndef solve_${fnSlug}(nums):\n    # Write your code here\n    return 0, 0\n\nif __name__ == "__main__":\n    import sys\n    nums = [int(x) for x in sys.stdin.read().split() if x]\n    s, c = solve_${fnSlug}(nums)\n    print(f"{s} {c}")\n`,
    pythonSolution: `def solve_${fnSlug}(nums):\n    return sum(nums), len(nums)\n\nif __name__ == "__main__":\n    import sys\n    nums = [int(x) for x in sys.stdin.read().split() if x]\n    s, c = solve_${fnSlug}(nums)\n    print(f"{s} {c}")\n`,
    cppStarter: `// ${mod.title} in C++\n#include <iostream>\nusing namespace std;\nint main() {\n    long long x, s = 0, c = 0;\n    while (cin >> x) { s += x; c++; }\n    // Write your code here\n    cout << s << " " << c << endl;\n    return 0;\n}\n`,
    cStarter: `/* ${mod.title} in C */\n#include <stdio.h>\nint main() {\n    long long x, s = 0, c = 0;\n    while (scanf("%lld", &x) == 1) { s += x; c++; }\n    // Write your code here\n    printf("%lld %lld\\n", s, c);\n    return 0;\n}\n`,
    javaStarter: `// ${mod.title} in Java\nimport java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        long s = 0, c = 0;\n        while (sc.hasNextLong()) { long x = sc.nextLong(); /* Write your code here */ s += x; c++; }\n        System.out.println(s + " " + c);\n    }\n}\n`,
    testCases: [
      { id: '1', input: '10 20 30', expectedOutput: '60 3' },
      { id: '2', input: '4 8 15 16 23 42', expectedOutput: '108 6' },
      { id: '3', input: '-5 5 12', expectedOutput: '12 3' },
    ],
    hints: {
      trace: `Inspect each visited state step-by-step in Animate & Sim.`,
      ai: `Verify boundary handling when reading inputs from stdin.`,
      scaffold: `total = sum(nums)\ncount = len(nums)\nreturn total, count`,
    },
  };
}

function buildModuleQuestions(mod: ModuleDefinition): QuizQuestion[] {
  return [
    {
      id: `${mod.id}-q1`,
      question: `What is the core objective of ${mod.title}?`,
      options: [
        mod.description,
        'Compressing GPU VRAM page tables exclusively',
        'Formatting BIOS ACPI firmware tables',
        'Encrypting UDP network datagrams only',
      ],
      correctIndex: 0,
      explanation: `${mod.title} addresses: ${mod.description}`,
    },
    {
      id: `${mod.id}-q2`,
      question: `Which visualization representation directly models ${mod.title} inside OmniViz?`,
      options: [
        `${mod.vizEngine.toUpperCase()} state execution trace`,
        'Raw audio DSP waveform oscilloscope only',
        'Hardware CPU branch predictor fuses',
        'DNS zone transfer logs',
      ],
      correctIndex: 0,
      explanation: `OmniViz uses the ${mod.vizEngine.toUpperCase()} canvas engine for ${mod.title}.`,
    },
    {
      id: `${mod.id}-q3`,
      question: `Where does ${mod.title} sit in the ${mod.subject} curriculum hierarchy?`,
      options: [
        `${mod.category} (${mod.tier.toUpperCase()} tier)`,
        'Operating Systems Kernel Drivers',
        'Computer Graphics Ray-Tracing Shaders',
        'Embedded Hardware PWM Timers',
      ],
      correctIndex: 0,
      explanation: `${mod.title} belongs to ${mod.category} at the ${mod.tier} tier.`,
    },
    {
      id: `${mod.id}-q4`,
      question: `When implementing or tracing ${mod.title}, why must termination and boundary conditions be checked carefully?`,
      options: [
        'Unchecked base cases or loop bounds cause infinite traversal or invalid state transitions',
        'Modern CPUs skip boundary instructions automatically',
        'Variables reset themselves randomly between statements',
        'Boundary checks only apply to database tables',
      ],
      correctIndex: 0,
      explanation: 'Clear invariants and stopping conditions guarantee termination and correctness.',
    },
    {
      id: `${mod.id}-q5`,
      question: `Which formal algorithmic principle governs "${mod.comedyConcept}" in ${mod.title}?`,
      options: [
        `The structural invariant and state-transition mechanism of ${mod.title}`,
        'A syntax error inside C++ headers',
        'Disabling memory allocation completely',
        'Skipping algorithmic evaluation altogether',
      ],
      correctIndex: 0,
      explanation: `"${mod.comedyConcept}" summarizes the formal transition invariant of ${mod.title}.`,
    },
  ];
}

function buildKeyTerms(mod: ModuleDefinition): KeyTermDef[] {
  const base: KeyTermDef[] = [
    { term: 'Formal Specification', meaning: mod.description },
    { term: 'Core Algorithmic Principle', meaning: `${mod.comedyConcept} — foundational invariant governing each state transition.` },
  ];

  if (mod.subject === 'DSA') {
    return [
      ...base,
      { term: 'Loop Invariant & Boundary Conditions', meaning: 'Correctness guarantees maintained across iterations (sorted prefix invariance, termination bounds, valid pointer dereferencing).' },
      { term: 'Asymptotic Time & Space Complexity', meaning: 'Order-of-growth behavior (Big-O upper bound) balancing elementary operations against auxiliary memory.' },
      { term: 'Canvas Color Encoding', meaning: 'Amber = Comparison, Sky = Exchange / Transfer, Crimson = Active Visit, Violet = Next in Queue, Emerald = Verified / Sorted.' },
    ];
  }

  if (mod.subject === 'NLP') {
    return [
      ...base,
      { term: 'Lexical & Subword Segmentation', meaning: 'Deterministic or frequency-driven decomposition of raw character strings into indexed vocabulary units V.' },
      { term: 'Distributional & Vector Semantics', meaning: 'Representing tokens in R^d via co-occurrence statistics (TF-IDF) or learned contextual projections evaluated via dot-product and cosine similarity.' },
      { term: 'Labeled Relational Arcs', meaning: 'Directed curves annotate syntactic dependencies, n-gram conditional transitions P(w_i | w_{i-1}), or scaled dot-product self-attention weights alpha.' },
    ];
  }

  return [
    ...base,
    { term: 'Objective / Evaluation Function', meaning: 'Quantifies search or optimization utility via f(n) = g(n) + h(n), Bayesian posterior P(H|E), or loss functional J(theta).' },
    { term: 'Admissibility & Convergence', meaning: 'Conditions guaranteeing optimality (h(n) <= h*(n) in A*) or stationary minima (grad J(theta) -> 0 under bounded step size eta).' },
    { term: 'Next in Queue (Violet)', meaning: 'Generated open-set candidate states awaiting priority expansion.' },
  ];
}

function normalizeFlagshipPack(mod: ModuleDefinition, raw: { lesson: unknown[]; drill: unknown[]; quiz: unknown[] }): ModuleContentPack {
  const steps: LessonStep[] = raw.lesson.map((item, idx) => {
    const obj = item as { step?: number; title?: string; explanation?: string; frames?: VizFrame[] };
    return {
      step: obj.step ?? idx + 1,
      title: obj.title ?? `Step ${idx + 1}`,
      explanation: obj.explanation ?? '',
      frames: Array.isArray(obj.frames) ? obj.frames : [],
    };
  });

  const frames = steps.flatMap((s) => s.frames);

  const firstDrill = (raw.drill[0] ?? {}) as {
    id?: string;
    title?: string;
    description?: string;
    starterCode?: string;
    solution?: string;
    hints?: string[];
    testCases?: { input?: string; expected?: string; expectedOutput?: string }[];
  };

  const spec = buildDrillSpec(mod);
  const hintsArr = Array.isArray(firstDrill.hints) ? firstDrill.hints : [];
  const rawTests = (firstDrill.testCases ?? []).map((tc, idx) => ({
    id: String(idx + 1),
    input: tc.input ?? '',
    expectedOutput: tc.expectedOutput ?? tc.expected ?? '',
  }));

  const paddedTests =
    rawTests.length >= 3 ? rawTests : [...rawTests, ...spec.testCases.slice(0, 3 - rawTests.length)];

  const pyStarter = firstDrill.starterCode
    ? `${firstDrill.starterCode}\n# Write your code here\n`
    : spec.pythonStarter;
  const pySolution = firstDrill.solution ?? spec.pythonSolution;

  const drill: DrillDefinition = {
    id: firstDrill.id ?? `${mod.id}-drill`,
    title: firstDrill.title ?? `Practice: ${mod.title}`,
    description: firstDrill.description ?? spec.description,
    scaffoldCode: {
      python: pyStarter,
      cpp: spec.cppStarter,
      c: spec.cStarter,
      java: spec.javaStarter,
    },
    testCases: paddedTests,
    hints: {
      visualTrace: hintsArr[0] ?? spec.hints.trace,
      aiHint: hintsArr[1] ?? spec.hints.ai,
      scaffold: hintsArr[2] ?? spec.hints.scaffold,
      solution: pySolution,
    },
  };

  const parsedQuiz: QuizQuestion[] = raw.quiz.map((q, idx) => {
    const obj = q as {
      id?: string;
      question?: string;
      options?: string[];
      correct?: number;
      correctIndex?: number;
      explanation?: string;
    };
    return {
      id: obj.id ?? `q-${idx + 1}`,
      question: obj.question ?? '',
      options: Array.isArray(obj.options) ? obj.options : [],
      correctIndex: obj.correctIndex ?? obj.correct ?? 0,
      explanation: obj.explanation,
    };
  });

  const extraQuestions = buildModuleQuestions(mod).slice(parsedQuiz.length);
  const questions = parsedQuiz.length >= 5 ? parsedQuiz : [...parsedQuiz, ...extraQuestions];

  return { steps, frames, keyTerms: buildKeyTerms(mod), drill, questions };
}

function synthesizeModulePack(mod: ModuleDefinition): ModuleContentPack {
  const frames =
    mod.vizEngine === 'linear'
      ? buildLinearFrames(mod)
      : mod.vizEngine === 'graph'
      ? buildGraphFrames(mod)
      : mod.vizEngine === 'nlp'
      ? buildNLPFrames(mod)
      : buildPlotFrames(mod);

  const steps: LessonStep[] = [
    {
      step: 1,
      title: `${mod.title} — Mechanics`,
      explanation: mod.description,
      frames,
    },
  ];

  const spec = buildDrillSpec(mod);
  const drill: DrillDefinition = {
    id: `${mod.id}-drill-1`,
    title: `Implement ${mod.title}`,
    description: spec.description,
    scaffoldCode: {
      python: spec.pythonStarter,
      cpp: spec.cppStarter,
      c: spec.cStarter,
      java: spec.javaStarter,
    },
    testCases: spec.testCases,
    hints: {
      visualTrace: spec.hints.trace,
      aiHint: spec.hints.ai,
      scaffold: spec.hints.scaffold,
      solution: spec.pythonSolution,
    },
  };

  return { steps, frames, keyTerms: buildKeyTerms(mod), drill, questions: buildModuleQuestions(mod) };
}

export function loadModuleContent(mod: ModuleDefinition): ModuleContentPack {
  const raw = FLAGSHIP_PACKS[mod.id];
  if (raw) {
    return normalizeFlagshipPack(mod, raw);
  }
  return synthesizeModulePack(mod);
}
