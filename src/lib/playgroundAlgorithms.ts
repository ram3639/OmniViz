/**
 * src/lib/playgroundAlgorithms.ts
 * ───────────────────────────────
 * Complete algorithm generator & trace library backing the Playground Simulator.
 * Covers all curriculum domains:
 *   Linear (Arrays, Stack/RPN, Linear Queue, Circular Queue, Deque, Priority Queue, Linked List, Hashing),
 *   Searching (Linear, Binary),
 *   Sorting (Bubble, Selection, Insertion, Merge, Quick),
 *   Trees (BST, Traversals Pre/In/Post, AVL Rotations),
 *   Graphs (BFS, DFS, Dijkstra, Prim MST, Kruskal MST, Topological Sort),
 *   Grid Pathfinding (BFS Grid, A* Grid with custom walls),
 *   DP (Fibonacci, Coin Change, 0/1 Knapsack 2D, LCS 2D),
 *   AI & Puzzles (Tower of Hanoi, 8-Puzzle, Minimax Alpha-Beta, Gradient Descent),
 *   NLP (Step-by-Step Tokenization, Subword BPE & Self-Attention).
 */

import type { VizFrame } from './vizFrameTypes';

export type PlaygroundCategoryId =
  | 'linear'
  | 'searching'
  | 'sorting'
  | 'trees'
  | 'graphs'
  | 'grid'
  | 'dp'
  | 'ai'
  | 'nlp'
  | 'blank';

export interface PlaygroundAlgoMeta {
  id: string;
  label: string;
  category: PlaygroundCategoryId;
  categoryLabel: string;
  complexity: string;
  pseudocode: string[];
}

export const PLAYGROUND_ALGOS: PlaygroundAlgoMeta[] = [
  // 1. Linear Structures
  {
    id: 'array-ops',
    label: 'Arrays (Insert/Delete/Search)',
    category: 'linear',
    categoryLabel: '1. Linear Structures',
    complexity: 'Access O(1) · Insert O(n)',
    pseudocode: [
      'function insertAt(arr, idx, val):',
      '  shift elements [idx..n-1] right by 1',
      '  arr[idx] = val',
      '  return arr',
    ],
  },
  {
    id: 'stack-lifo',
    label: 'Stack (LIFO & RPN)',
    category: 'linear',
    categoryLabel: '1. Linear Structures',
    complexity: 'Push/Pop O(1)',
    pseudocode: [
      'stack = []',
      'for token in expr:',
      '  if operand: stack.push(val)',
      '  else: b=pop(), a=pop(), push(a op b)',
    ],
  },
  {
    id: 'queue-fifo',
    label: 'Simple Linear Queue (FIFO)',
    category: 'linear',
    categoryLabel: '1. Linear Structures',
    complexity: 'Enqueue/Dequeue O(1)',
    pseudocode: [
      'queue.enqueue(item)  // insert at REAR',
      'frontItem = queue[0]',
      'queue.dequeue()      // remove at FRONT',
    ],
  },
  {
    id: 'deque-ops',
    label: 'Double-Ended Queue (Deque)',
    category: 'linear',
    categoryLabel: '1. Linear Structures',
    complexity: 'Both ends O(1)',
    pseudocode: [
      'deque.pushFront(x) / deque.pushBack(y)',
      'deque.popFront()   / deque.popBack()',
    ],
  },
  {
    id: 'circular-queue',
    label: 'Circular Queue',
    category: 'linear',
    categoryLabel: '1. Linear Structures',
    complexity: 'Fixed O(N) Ring Buffer',
    pseudocode: [
      'rear = (rear + 1) % capacity',
      'ring[rear] = val',
      'front = (front + 1) % capacity',
    ],
  },
  {
    id: 'priority-queue',
    label: 'Priority Queue',
    category: 'linear',
    categoryLabel: '1. Linear Structures',
    complexity: 'Heap Insert/Pop O(log n)',
    pseudocode: [
      'pq.insert(key) -> heapifyUp()',
      'minVal = pq.extractMin() -> heapifyDown()',
    ],
  },
  {
    id: 'linked-list',
    label: 'Singly Linked List & Reversal',
    category: 'linear',
    categoryLabel: '1. Linear Structures',
    complexity: 'Reverse O(n) · O(1) Space',
    pseudocode: [
      'prev = null; curr = head',
      'while curr != null:',
      '  nxt = curr.next; curr.next = prev',
      '  prev = curr; curr = nxt',
    ],
  },
  {
    id: 'hashing',
    label: 'Hashing & Collision Handling',
    category: 'linear',
    categoryLabel: '1. Linear Structures',
    complexity: 'Avg Lookup O(1)',
    pseudocode: [
      'idx = key % tableSize',
      'while table[idx] occupied:',
      '  idx = (idx + 1) % tableSize  // linear probe',
      'table[idx] = key',
    ],
  },

  // 2. Searching
  {
    id: 'linear-search',
    label: 'Linear Search',
    category: 'searching',
    categoryLabel: '2. Searching Algorithms',
    complexity: 'Time O(n) · Space O(1)',
    pseudocode: [
      'for i = 0 to n - 1:',
      '  if arr[i] == target:',
      '    return i',
      'return -1',
    ],
  },
  {
    id: 'binary-search',
    label: 'Binary Search',
    category: 'searching',
    categoryLabel: '2. Searching Algorithms',
    complexity: 'Time O(log n) · Sorted',
    pseudocode: [
      'lo = 0, hi = n - 1',
      'while lo <= hi:',
      '  mid = floor((lo + hi) / 2)',
      '  if arr[mid] == target: return mid',
      '  else if arr[mid] < target: lo = mid + 1',
      '  else: hi = mid - 1',
    ],
  },

  // 3. Sorting
  {
    id: 'bubble-sort',
    label: 'Bubble Sort',
    category: 'sorting',
    categoryLabel: '3. Sorting Algorithms',
    complexity: 'Time O(n^2) · Space O(1)',
    pseudocode: [
      'for i = 0 to n - 1:',
      '  for j = 0 to n - i - 2:',
      '    if arr[j] > arr[j+1]:',
      '      swap(arr[j], arr[j+1])',
    ],
  },
  {
    id: 'selection-sort',
    label: 'Selection Sort',
    category: 'sorting',
    categoryLabel: '3. Sorting Algorithms',
    complexity: 'Time O(n^2) · Swaps O(n)',
    pseudocode: [
      'for i = 0 to n - 2:',
      '  minIdx = i',
      '  for j = i + 1 to n - 1:',
      '    if arr[j] < arr[minIdx]: minIdx = j',
      '  swap(arr[i], arr[minIdx])',
    ],
  },
  {
    id: 'insertion-sort',
    label: 'Insertion Sort',
    category: 'sorting',
    categoryLabel: '3. Sorting Algorithms',
    complexity: 'Best O(n) · Worst O(n^2)',
    pseudocode: [
      'for i = 1 to n - 1:',
      '  key = arr[i]; j = i - 1',
      '  while j >= 0 and arr[j] > key:',
      '    arr[j + 1] = arr[j]; j--',
      '  arr[j + 1] = key',
    ],
  },
  {
    id: 'merge-sort',
    label: 'Merge Sort',
    category: 'sorting',
    categoryLabel: '3. Sorting Algorithms',
    complexity: 'Time O(n log n) · Space O(n)',
    pseudocode: [
      'function mergeSort(arr, l, r):',
      '  mid = (l + r) / 2',
      '  mergeSort(arr, l, mid)',
      '  mergeSort(arr, mid + 1, r)',
      '  merge(arr, l, mid, r)',
    ],
  },
  {
    id: 'quick-sort',
    label: 'Quick Sort',
    category: 'sorting',
    categoryLabel: '3. Sorting Algorithms',
    complexity: 'Avg O(n log n) · In-Place',
    pseudocode: [
      'pivot = arr[high]; i = low - 1',
      'for j = low to high - 1:',
      '  if arr[j] < pivot: i++; swap(arr[i], arr[j])',
      'swap(arr[i + 1], arr[high])',
      'recurse(low, i); recurse(i + 2, high)',
    ],
  },

  // 4. Trees
  {
    id: 'bst',
    label: 'Binary Search Tree (BST)',
    category: 'trees',
    categoryLabel: '4. Trees & Hierarchies',
    complexity: 'Avg O(log n)',
    pseudocode: [
      'if node == null: return Node(val)',
      'if val < node.val: node.left = insert(node.left, val)',
      'else: node.right = insert(node.right, val)',
    ],
  },
  {
    id: 'tree-traversals',
    label: 'Tree Traversals (Pre/In/Post)',
    category: 'trees',
    categoryLabel: '4. Trees & Hierarchies',
    complexity: 'Time O(n) · DFS Visit',
    pseudocode: [
      'Pre:  visit(node) -> left -> right',
      'In:   left -> visit(node) -> right  (Sorted!)',
      'Post: left -> right -> visit(node)',
    ],
  },
  {
    id: 'avl',
    label: 'AVL Tree & Rotations',
    category: 'trees',
    categoryLabel: '4. Trees & Hierarchies',
    complexity: 'Guaranteed O(log n)',
    pseudocode: [
      'bf = height(left) - height(right)',
      'if bf > 1 and val < node.left.val: rightRotate(node)',
      'if bf < -1 and val > node.right.val: leftRotate(node)',
    ],
  },

  // 5. Graphs
  {
    id: 'graph-bfs',
    label: 'Breadth-First Search (BFS)',
    category: 'graphs',
    categoryLabel: '5. Graph Algorithms',
    complexity: 'O(V + E)',
    pseudocode: [
      'queue.push(start); seen.add(start)',
      'while queue not empty:',
      '  u = queue.popFront()',
      '  for v in adj[u]: if not seen: enqueue(v)',
    ],
  },
  {
    id: 'graph-dfs',
    label: 'Depth-First Search (DFS)',
    category: 'graphs',
    categoryLabel: '5. Graph Algorithms',
    complexity: 'O(V + E)',
    pseudocode: [
      'function dfs(u):',
      '  visited.add(u)',
      '  for v in adj[u]: if v not visited: dfs(v)',
    ],
  },
  {
    id: 'dijkstra',
    label: "Dijkstra's Shortest Path",
    category: 'graphs',
    categoryLabel: '5. Graph Algorithms',
    complexity: 'O((V + E) log V)',
    pseudocode: [
      'dist[start] = 0',
      'while pq not empty:',
      '  u = extractMin(pq)',
      '  if dist[u] + w < dist[v]: dist[v] = dist[u] + w',
    ],
  },
  {
    id: 'prim-mst',
    label: "Prim's MST",
    category: 'graphs',
    categoryLabel: '5. Graph Algorithms',
    complexity: 'O(E log V)',
    pseudocode: [
      'mstSet = {start}',
      'while mstSet.size < V:',
      '  pick min weight edge (u, v) crossing cut',
      '  add v to mstSet',
    ],
  },
  {
    id: 'kruskal-mst',
    label: "Kruskal's MST & DSU",
    category: 'graphs',
    categoryLabel: '5. Graph Algorithms',
    complexity: 'O(E log E)',
    pseudocode: [
      'sort edges ascending by weight',
      'for (u, v, w) in edges:',
      '  if find(u) != find(v): union(u, v); addEdge()',
    ],
  },
  {
    id: 'topo-sort',
    label: 'Topological Sort (DAG)',
    category: 'graphs',
    categoryLabel: '5. Graph Algorithms',
    complexity: 'O(V + E) Kahn Algorithm',
    pseudocode: [
      'compute inDegree[v] for all v',
      'enqueue all v where inDegree[v] == 0',
      'while q not empty: pop u, decrement neighbors',
    ],
  },

  // 6. Grid Pathfinding
  {
    id: 'grid-bfs',
    label: 'BFS on 2D Grid',
    category: 'grid',
    categoryLabel: '6. 2D Grid Pathfinding',
    complexity: 'O(R * C) Unweighted',
    pseudocode: [
      'queue.push(startCell)',
      'for 4-neighbors not wall and not visited:',
      '  mark visited, parent[nb] = curr, push(nb)',
    ],
  },
  {
    id: 'grid-astar',
    label: 'A* Search on 2D Grid',
    category: 'grid',
    categoryLabel: '6. 2D Grid Pathfinding',
    complexity: 'f(n) = g(n) + h(n)',
    pseudocode: [
      'h(n) = |n.r - goal.r| + |n.c - goal.c|',
      'pop cell with lowest f = g + h',
      'if cell == goal: reconstruct path!',
    ],
  },

  // 7. Dynamic Programming
  {
    id: 'dp-fib',
    label: 'DP Fibonacci (Tabulation)',
    category: 'dp',
    categoryLabel: '7. Dynamic Programming',
    complexity: 'Time O(n) · Bottom-Up',
    pseudocode: [
      'dp[0] = 0; dp[1] = 1',
      'for i = 2 to n:',
      '  dp[i] = dp[i-1] + dp[i-2]',
    ],
  },
  {
    id: 'dp-knapsack',
    label: '0/1 Knapsack 2D Matrix',
    category: 'dp',
    categoryLabel: '7. Dynamic Programming',
    complexity: 'Time O(N * W)',
    pseudocode: [
      'if w[i] <= cap:',
      '  dp[i][cap] = max(dp[i-1][cap], val[i] + dp[i-1][cap-w[i]])',
      'else: dp[i][cap] = dp[i-1][cap]',
    ],
  },
  {
    id: 'dp-lcs',
    label: 'Longest Common Subsequence',
    category: 'dp',
    categoryLabel: '7. Dynamic Programming',
    complexity: 'Time O(M * N)',
    pseudocode: [
      'if A[i-1] == B[j-1]: dp[i][j] = 1 + dp[i-1][j-1]',
      'else: dp[i][j] = max(dp[i-1][j], dp[i][j-1])',
    ],
  },
  {
    id: 'dp-coin',
    label: 'Coin Change Problem',
    category: 'dp',
    categoryLabel: '7. Dynamic Programming',
    complexity: 'Time O(amount * coins)',
    pseudocode: [
      'dp[0] = 0; dp[1..amt] = INF',
      'for c in coins: for x = c..amt:',
      '  dp[x] = min(dp[x], 1 + dp[x - c])',
    ],
  },

  // 8. AI & Puzzles
  {
    id: 'ai-hanoi',
    label: 'Tower of Hanoi / Recursion',
    category: 'ai',
    categoryLabel: '8. AI & Classical Puzzles',
    complexity: 'O(2^n) Exponential Moves',
    pseudocode: [
      'hanoi(n-1, src, aux, dst)',
      'move disk n: src -> dst',
      'hanoi(n-1, aux, dst, src)',
    ],
  },
  {
    id: 'ai-minimax',
    label: 'Minimax & Alpha-Beta Pruning',
    category: 'ai',
    categoryLabel: '8. AI & Classical Puzzles',
    complexity: 'Best O(b^(d/2))',
    pseudocode: [
      'MAX chooses max child utility, updates alpha',
      'MIN chooses min child utility, updates beta',
      'if beta <= alpha: prune remaining branches!',
    ],
  },
  {
    id: 'ai-gd',
    label: 'Gradient Descent',
    category: 'ai',
    categoryLabel: '8. AI & Classical Puzzles',
    complexity: 'theta = theta - lr * grad',
    pseudocode: [
      'for step = 1 to K:',
      '  grad = dJ / dtheta',
      '  theta = theta - learningRate * grad',
    ],
  },

  // 9. NLP
  {
    id: 'nlp-tokenize',
    label: 'Text Tokenization (Step Split)',
    category: 'nlp',
    categoryLabel: '9. NLP Pipeline',
    complexity: 'Progressive Stream Chop',
    pseudocode: [
      'remaining = rawSentence',
      'for each word / punctuation boundary:',
      '  slice left token -> append to tokens[]',
    ],
  },
  {
    id: 'nlp-attention',
    label: 'Self-Attention & BPE',
    category: 'nlp',
    categoryLabel: '9. NLP Pipeline',
    complexity: 'softmax(Q·K^T / sqrt(d)) · V',
    pseudocode: [
      'tokens = tokenize(sentence)',
      'score = dot(Q[i], K[j]) / sqrt(d_k)',
      'weights = softmax(scores)',
    ],
  },

  // 10. Blank Freehand Canvas
  {
    id: 'blank-canvas',
    label: 'Blank Freehand Playground',
    category: 'blank',
    categoryLabel: '10. Blank Canvas',
    complexity: 'Draw Custom Graphs & Trees',
    pseudocode: [
      '// Click canvas to add nodes',
      '// Connect any 2 nodes with edge weight',
      '// Simulate BFS / DFS / Dijkstra live!',
    ],
  },
];

export interface TraceOutput {
  frames: VizFrame[];
  stats: { comparisons: number; swaps: number };
}

export function generateLinearOrSortTrace(
  algoId: string,
  arrValues: number[],
  targetVal: number
): TraceOutput {
  const frames: VizFrame[] = [];
  let comparisons = 0;
  let swaps = 0;
  let step = 0;
  const push = (line: number, action: string, payload: Record<string, unknown>, caption: string) => {
    frames.push({ step: ++step, line, engine: 'linear', action, payload, caption });
  };

  if (algoId === 'bubble-sort') {
    const a = [...arrValues];
    push(0, 'init_cells', { values: [...a], mode: 'bars' }, `Start Bubble Sort on [${a.join(', ')}]`);
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < a.length - i - 1; j++) {
        comparisons++;
        push(2, 'highlight', { indices: [j, j + 1], color: 'gold' }, `Compare ${a[j]} and ${a[j + 1]}`);
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          swaps++;
          push(3, 'swap', { indices: [j, j + 1] }, `Swap -> [${a.join(', ')}]`);
        }
      }
    }
    push(3, 'highlight', { indices: a.map((_, i) => i), color: 'green' }, `Sorted: [${a.join(', ')}]`);
    return { frames, stats: { comparisons, swaps } };
  }

  if (algoId === 'selection-sort') {
    const a = [...arrValues];
    push(0, 'init_cells', { values: [...a], mode: 'bars' }, `Start Selection Sort on [${a.join(', ')}]`);
    for (let i = 0; i < a.length - 1; i++) {
      let minIdx = i;
      for (let j = i + 1; j < a.length; j++) {
        comparisons++;
        push(3, 'highlight', { indices: [minIdx, j], color: 'gold' }, `Compare min=${a[minIdx]} vs ${a[j]}`);
        if (a[j] < a[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        [a[i], a[minIdx]] = [a[minIdx], a[i]];
        swaps++;
        push(4, 'swap', { indices: [i, minIdx] }, `Place minimum ${a[i]} at index ${i}`);
      }
    }
    push(4, 'highlight', { indices: a.map((_, i) => i), color: 'green' }, `Sorted: [${a.join(', ')}]`);
    return { frames, stats: { comparisons, swaps } };
  }

  if (algoId === 'insertion-sort') {
    const a = [...arrValues];
    push(0, 'init_cells', { values: [...a], mode: 'bars' }, `Start Insertion Sort on [${a.join(', ')}]`);
    for (let i = 1; i < a.length; i++) {
      const key = a[i];
      let j = i - 1;
      push(1, 'highlight', { indices: [i], color: 'gold' }, `Pick key ${key} at index ${i}`);
      while (j >= 0 && a[j] > key) {
        comparisons++;
        a[j + 1] = a[j];
        a[j] = key;
        swaps++;
        push(3, 'swap', { indices: [j, j + 1] }, `Shift ${a[j + 1]} right for key ${key}`);
        j--;
      }
    }
    push(4, 'highlight', { indices: a.map((_, i) => i), color: 'green' }, `Sorted: [${a.join(', ')}]`);
    return { frames, stats: { comparisons, swaps } };
  }

  if (algoId === 'merge-sort') {
    const a = [...arrValues];
    push(0, 'init_cells', { values: [...a], mode: 'bars' }, `Start Merge Sort on [${a.join(', ')}]`);
    const mergeSortRec = (l: number, r: number) => {
      if (l >= r) return;
      const mid = Math.floor((l + r) / 2);
      push(1, 'highlight', { indices: Array.from({ length: r - l + 1 }, (_, k) => l + k), color: 'cyan' }, `Divide range [${l}..${r}] at mid=${mid}`);
      mergeSortRec(l, mid);
      mergeSortRec(mid + 1, r);
      const left = a.slice(l, mid + 1);
      const right = a.slice(mid + 1, r + 1);
      let i = 0, j = 0, k = l;
      while (i < left.length && j < right.length) {
        comparisons++;
        if (left[i] <= right[j]) { a[k++] = left[i++]; }
        else { a[k++] = right[j++]; swaps++; }
      }
      while (i < left.length) a[k++] = left[i++];
      while (j < right.length) a[k++] = right[j++];
      push(4, 'init_cells', { values: [...a] }, `Merged [${l}..${r}] -> [${a.slice(l, r + 1).join(', ')}]`);
    };
    mergeSortRec(0, a.length - 1);
    push(4, 'highlight', { indices: a.map((_, i) => i), color: 'green' }, `Merge Sort complete: [${a.join(', ')}]`);
    return { frames, stats: { comparisons, swaps } };
  }

  if (algoId === 'quick-sort') {
    const a = [...arrValues];
    push(0, 'init_cells', { values: [...a], mode: 'bars' }, `Start Quick Sort (Lomuto Pivot) on [${a.join(', ')}]`);
    const qs = (lo: number, hi: number) => {
      if (lo >= hi) return;
      const pivot = a[hi];
      let i = lo - 1;
      push(0, 'highlight', { indices: [hi], color: 'crimson' }, `Partition [${lo}..${hi}] around pivot=${pivot}`);
      for (let j = lo; j < hi; j++) {
        comparisons++;
        push(2, 'highlight', { indices: [j, hi], color: 'gold' }, `Compare ${a[j]} < pivot ${pivot}`);
        if (a[j] < pivot) {
          i++;
          if (i !== j) {
            [a[i], a[j]] = [a[j], a[i]];
            swaps++;
            push(2, 'swap', { indices: [i, j] }, `Swap ${a[i]} into left partition`);
          }
        }
      }
      if (i + 1 !== hi) {
        [a[i + 1], a[hi]] = [a[hi], a[i + 1]];
        swaps++;
        push(3, 'swap', { indices: [i + 1, hi] }, `Place pivot ${pivot} at final index ${i + 1}`);
      }
      const pIdx = i + 1;
      qs(lo, pIdx - 1);
      qs(pIdx + 1, hi);
    };
    qs(0, a.length - 1);
    push(4, 'highlight', { indices: a.map((_, i) => i), color: 'green' }, `Quick Sort complete: [${a.join(', ')}]`);
    return { frames, stats: { comparisons, swaps } };
  }

  if (algoId === 'linear-search') {
    push(0, 'init_cells', { values: [...arrValues] }, `Linear Search for ${targetVal}`);
    for (let i = 0; i < arrValues.length; i++) {
      comparisons++;
      push(1, 'highlight', { indices: [i], color: 'gold' }, `Check index ${i}: ${arrValues[i]} == ${targetVal}?`);
      if (arrValues[i] === targetVal) {
        push(2, 'highlight', { indices: [i], color: 'green' }, `Found ${targetVal} at index ${i}!`);
        return { frames, stats: { comparisons, swaps } };
      }
    }
    push(3, 'highlight', { indices: [], color: 'crimson' }, `${targetVal} not found.`);
    return { frames, stats: { comparisons, swaps } };
  }

  if (algoId === 'binary-search') {
    const sorted = [...arrValues].sort((x, y) => x - y);
    push(0, 'init_cells', { values: sorted }, `Sorted array ready. Binary Search for ${targetVal}`);
    let lo = 0, hi = sorted.length - 1;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      comparisons++;
      push(2, 'highlight', { indices: [mid], color: 'gold' }, `Window [${lo}..${hi}], probe mid=${mid} (${sorted[mid]})`);
      if (sorted[mid] === targetVal) {
        push(3, 'highlight', { indices: [mid], color: 'green' }, `Found ${targetVal} at index ${mid}!`);
        return { frames, stats: { comparisons, swaps } };
      }
      if (sorted[mid] < targetVal) lo = mid + 1;
      else hi = mid - 1;
    }
    push(5, 'highlight', { indices: [], color: 'crimson' }, `${targetVal} not in array.`);
    return { frames, stats: { comparisons, swaps } };
  }

  if (algoId === 'stack-lifo') {
    push(0, 'init_cells', { values: [], mode: 'stack' }, 'Initialize empty LIFO Stack for RPN expression: 3 4 + 2 *');
    push(2, 'insert', { index: 0, value: 3 }, 'Push operand 3');
    push(2, 'insert', { index: 1, value: 4 }, 'Push operand 4');
    push(3, 'remove', { index: 1 }, 'Operator +: pop 4 and 3');
    push(3, 'remove', { index: 0 }, 'Compute 3 + 4 = 7');
    push(3, 'insert', { index: 0, value: 7 }, 'Push 7 back to stack');
    push(2, 'insert', { index: 1, value: 2 }, 'Push operand 2');
    push(3, 'remove', { index: 1 }, 'Operator *: pop 2 and 7 -> 14');
    push(3, 'init_cells', { values: [14], mode: 'stack' }, 'RPN Result = 14 on top of stack!');
    return { frames, stats: { comparisons: 2, swaps: 5 } };
  }

  if (algoId === 'queue-fifo' || algoId === 'deque-ops' || algoId === 'circular-queue' || algoId === 'priority-queue') {
    const labelMap: Record<string, string> = {
      'queue-fifo': 'FIFO Queue',
      'deque-ops': 'Double-Ended Queue (Deque)',
      'circular-queue': 'Circular Modulo Queue (cap=5)',
      'priority-queue': 'Min-Priority Queue',
    };
    const qMode = algoId === 'circular-queue' ? 'circular' : 'queue';
    const lbl = labelMap[algoId];
    const items = arrValues.slice(0, 4);
    push(0, 'init_cells', { values: [], mode: qMode }, `${lbl}: empty buffer`);
    items.forEach((v, i) => {
      swaps++;
      const insertAt = algoId === 'deque-ops' && i % 2 === 1 ? 0 : i;
      push(1, 'insert', { index: insertAt, value: v }, `${algoId === 'deque-ops' && i % 2 === 1 ? 'pushFront' : 'enqueue'}(${v})`);
    });
    if (algoId === 'priority-queue') {
      const sortedQ = [...items].sort((a, b) => a - b);
      push(1, 'init_cells', { values: sortedQ, mode: qMode }, `Heap ordered by priority key: [${sortedQ.join(', ')}]`);
    }
    push(2, 'remove', { index: 0 }, `${algoId === 'priority-queue' ? 'extractMin' : 'dequeue'} from FRONT`);
    return { frames, stats: { comparisons: items.length, swaps } };
  }

  if (algoId === 'linked-list') {
    const subset = arrValues.slice(0, 5);
    push(0, 'init_cells', { values: subset, pointers: true, nullTerminator: true }, `Singly Linked List: ${subset.join(' -> ')} -> NULL`);
    const rev = [...subset].reverse();
    for (let i = 0; i < subset.length; i++) {
      swaps++;
      push(2, 'highlight', { indices: [i], color: 'gold' }, `Step ${i + 1}: Rewire node ${subset[i]}.next -> prev`);
    }
    push(3, 'init_cells', { values: rev, pointers: true, nullTerminator: true }, `Reversed head-to-tail: ${rev.join(' -> ')} -> NULL`);
    return { frames, stats: { comparisons: subset.length, swaps } };
  }

  if (algoId === 'hashing') {
    const keys = arrValues.slice(0, 5);
    const table: (number | null)[] = Array(7).fill(null);
    push(0, 'init_cells', { values: [...table] }, 'Hash Table size=7 initialized (open addressing)');
    keys.forEach((k) => {
      let idx = Math.abs(k) % 7;
      while (table[idx] !== null) {
        comparisons++;
        push(1, 'highlight', { indices: [idx], color: 'gold' }, `Collision for ${k} at bucket ${idx} -> probe next`);
        idx = (idx + 1) % 7;
      }
      table[idx] = k;
      swaps++;
      push(3, 'insert_cell', { index: idx, value: k }, `Insert ${k} -> hash(${k}) landed at bucket ${idx}`);
    });
    return { frames, stats: { comparisons, swaps } };
  }

  // Fallback arrays
  push(0, 'init_cells', { values: [...arrValues] }, `Array (${arrValues.length} items) loaded`);
  return { frames, stats: { comparisons, swaps } };
}

// ── BST & AVL Tree Helpers (Recursive Coordinate Layout) ──
export interface TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
  height: number;
  x?: number;
  y?: number;
}

export function buildBST(nums: number[]): TreeNode | null {
  const ins = (root: TreeNode | null, val: number): TreeNode => {
    if (!root) return { val, left: null, right: null, height: 1 };
    if (val < root.val) root.left = ins(root.left, val);
    else if (val > root.val) root.right = ins(root.right, val);
    root.height = 1 + Math.max(root.left?.height ?? 0, root.right?.height ?? 0);
    return root;
  };
  let root: TreeNode | null = null;
  nums.forEach((v) => { root = ins(root, v); });
  return root;
}

export function buildAVL(nums: number[]): { root: TreeNode | null; logs: string[] } {
  const logs: string[] = [];
  const h = (n: TreeNode | null) => n?.height ?? 0;
  const rotRight = (y: TreeNode): TreeNode => {
    const x = y.left!;
    const t2 = x.right;
    x.right = y;
    y.left = t2;
    y.height = 1 + Math.max(h(y.left), h(y.right));
    x.height = 1 + Math.max(h(x.left), h(x.right));
    logs.push(`Right Rotation at node ${y.val}`);
    return x;
  };
  const rotLeft = (x: TreeNode): TreeNode => {
    const y = x.right!;
    const t2 = y.left;
    y.left = x;
    x.right = t2;
    x.height = 1 + Math.max(h(x.left), h(x.right));
    y.height = 1 + Math.max(h(y.left), h(y.right));
    logs.push(`Left Rotation at node ${x.val}`);
    return y;
  };
  const ins = (node: TreeNode | null, val: number): TreeNode => {
    if (!node) return { val, left: null, right: null, height: 1 };
    if (val < node.val) node.left = ins(node.left, val);
    else if (val > node.val) node.right = ins(node.right, val);
    else return node;
    node.height = 1 + Math.max(h(node.left), h(node.right));
    const bf = h(node.left) - h(node.right);
    if (bf > 1 && node.left && val < node.left.val) return rotRight(node);
    if (bf < -1 && node.right && val > node.right.val) return rotLeft(node);
    if (bf > 1 && node.left && val > node.left.val) {
      node.left = rotLeft(node.left);
      return rotRight(node);
    }
    if (bf < -1 && node.right && val < node.right.val) {
      node.right = rotRight(node.right);
      return rotLeft(node);
    }
    return node;
  };
  let root: TreeNode | null = null;
  nums.forEach((v) => { root = ins(root, v); });
  return { root, logs };
}

export function layoutTree(root: TreeNode | null, x = 300, y = 36, dx = 120): void {
  if (!root) return;
  root.x = x;
  root.y = y;
  layoutTree(root.left, x - dx, y + 66, Math.max(36, dx * 0.54));
  layoutTree(root.right, x + dx, y + 66, Math.max(36, dx * 0.54));
}

export function traverseTreeOrder(root: TreeNode | null, kind: 'pre' | 'in' | 'post'): number[] {
  const out: number[] = [];
  const walk = (n: TreeNode | null) => {
    if (!n) return;
    if (kind === 'pre') out.push(n.val);
    walk(n.left);
    if (kind === 'in') out.push(n.val);
    walk(n.right);
    if (kind === 'post') out.push(n.val);
  };
  walk(root);
  return out;
}

// ── Graph Trace Generators (BFS, DFS, Dijkstra, Prim, Kruskal, Topological) ──
export function generateGraphAlgoTrace(
  algoId: string,
  nodes: string[],
  edges: { from: string; to: string; weight: number }[],
  startNode: string
): TraceOutput {
  const frames: VizFrame[] = [];
  let s = 0;
  let comparisons = 0;
  let swaps = 0;
  const push = (line: number, action: string, payload: Record<string, unknown>, caption: string) => {
    frames.push({ step: ++s, line, engine: 'graph', action, payload, caption });
  };
  push(0, 'init', { nodes, edges }, `Initialized ${nodes.length} nodes, ${edges.length} edges.`);

  const adjUndir = new Map<string, { to: string; weight: number }[]>();
  const adjDir = new Map<string, { to: string; weight: number }[]>();
  nodes.forEach((n) => { adjUndir.set(n, []); adjDir.set(n, []); });
  edges.forEach((e) => {
    adjUndir.get(e.from)?.push({ to: e.to, weight: e.weight });
    adjUndir.get(e.to)?.push({ to: e.from, weight: e.weight });
    adjDir.get(e.from)?.push({ to: e.to, weight: e.weight });
  });

  if (algoId === 'graph-bfs') {
    const q = [startNode];
    const seen = new Set([startNode]);
    const order: string[] = [];
    while (q.length > 0) {
      const u = q.shift()!;
      order.push(u);
      push(2, 'visit', { node_id: u }, `Visit node ${u}`);
      for (const nb of adjUndir.get(u) ?? []) {
        comparisons++;
        if (!seen.has(nb.to)) {
          seen.add(nb.to);
          q.push(nb.to);
          swaps++;
          push(3, 'enqueue', { node_id: nb.to }, `Add ${nb.to} to Next in Queue`);
        }
      }
    }
    push(3, 'highlight_path', { path: order }, `BFS Traversal: ${order.join(' -> ')}`);
    return { frames, stats: { comparisons, swaps } };
  }

  if (algoId === 'graph-dfs') {
    const seen = new Set<string>();
    const order: string[] = [];
    const dfs = (u: string) => {
      seen.add(u);
      order.push(u);
      push(1, 'visit', { node_id: u }, `Explore ${u} (depth ${order.length})`);
      for (const nb of adjUndir.get(u) ?? []) {
        comparisons++;
        if (!seen.has(nb.to)) dfs(nb.to);
      }
    };
    dfs(startNode);
    push(2, 'highlight_path', { path: order }, `DFS Traversal: ${order.join(' -> ')}`);
    return { frames, stats: { comparisons, swaps: order.length } };
  }

  if (algoId === 'dijkstra') {
    const dist = new Map<string, number>();
    const prev = new Map<string, string>();
    const unvis = new Set(nodes);
    nodes.forEach((n) => dist.set(n, Infinity));
    dist.set(startNode, 0);
    while (unvis.size > 0) {
      let best: string | null = null;
      for (const n of unvis) {
        if (best === null || (dist.get(n) ?? Infinity) < (dist.get(best) ?? Infinity)) best = n;
      }
      if (!best || dist.get(best) === Infinity) break;
      unvis.delete(best);
      push(2, 'visit', { node_id: best }, `Settle ${best} (dist=${dist.get(best)})`);
      for (const nb of adjDir.get(best) ?? []) {
        comparisons++;
        const alt = (dist.get(best) ?? 0) + nb.weight;
        if (alt < (dist.get(nb.to) ?? Infinity)) {
          dist.set(nb.to, alt);
          prev.set(nb.to, best);
          swaps++;
          push(3, 'enqueue', { node_id: nb.to }, `Relax edge ${best}->${nb.to}: new dist=${alt}`);
        }
      }
    }
    const target = nodes[nodes.length - 1];
    const path: string[] = [];
    let cur: string | undefined = target;
    while (cur) { path.unshift(cur); cur = prev.get(cur); }
    if (path.length > 1) push(3, 'highlight_path', { path }, `Shortest path to ${target}: ${path.join(' -> ')}`);
    return { frames, stats: { comparisons, swaps } };
  }

  if (algoId === 'prim-mst') {
    const mst = new Set<string>([startNode]);
    const treeNodes: string[] = [startNode];
    push(0, 'visit', { node_id: startNode }, `Prim MST seed vertex ${startNode}`);
    let totalW = 0;
    while (mst.size < nodes.length) {
      let bestEdge: { u: string; v: string; w: number } | null = null;
      for (const u of mst) {
        for (const nb of adjUndir.get(u) ?? []) {
          comparisons++;
          if (!mst.has(nb.to) && (!bestEdge || nb.weight < bestEdge.w)) {
            bestEdge = { u, v: nb.to, w: nb.weight };
          }
        }
      }
      if (!bestEdge) break;
      mst.add(bestEdge.v);
      treeNodes.push(bestEdge.v);
      totalW += bestEdge.w;
      swaps++;
      push(2, 'visit', { node_id: bestEdge.v }, `Pick min cut edge ${bestEdge.u}-${bestEdge.v} (w=${bestEdge.w}), MST total=${totalW}`);
    }
    push(3, 'highlight_path', { path: treeNodes }, `Prim MST Total Cost = ${totalW}`);
    return { frames, stats: { comparisons, swaps } };
  }

  if (algoId === 'kruskal-mst') {
    const parent = new Map<string, string>();
    nodes.forEach((n) => parent.set(n, n));
    const find = (x: string): string => (parent.get(x) === x ? x : find(parent.get(x)!));
    const sorted = [...edges].sort((a, b) => a.weight - b.weight);
    const chosen: string[] = [];
    let totalW = 0;
    for (const e of sorted) {
      comparisons++;
      const ru = find(e.from);
      const rv = find(e.to);
      if (ru !== rv) {
        parent.set(ru, rv);
        totalW += e.weight;
        swaps++;
        if (!chosen.includes(e.from)) chosen.push(e.from);
        if (!chosen.includes(e.to)) chosen.push(e.to);
        push(2, 'visit', { node_id: e.to }, `Accept edge ${e.from}-${e.to} (w=${e.weight})`);
      } else {
        push(1, 'enqueue', { node_id: e.to }, `Skip ${e.from}-${e.to}: forms cycle`);
      }
    }
    push(2, 'highlight_path', { path: chosen }, `Kruskal MST Cost = ${totalW}`);
    return { frames, stats: { comparisons, swaps } };
  }

  // Topological Sort (Kahn's Algorithm)
  const indeg = new Map<string, number>();
  nodes.forEach((n) => indeg.set(n, 0));
  edges.forEach((e) => indeg.set(e.to, (indeg.get(e.to) ?? 0) + 1));
  const q = nodes.filter((n) => (indeg.get(n) ?? 0) === 0);
  const order: string[] = [];
  while (q.length > 0) {
    const u = q.shift()!;
    order.push(u);
    push(2, 'visit', { node_id: u }, `Emit zero-indegree node ${u}`);
    for (const nb of adjDir.get(u) ?? []) {
      comparisons++;
      const nextDeg = (indeg.get(nb.to) ?? 1) - 1;
      indeg.set(nb.to, nextDeg);
      if (nextDeg === 0) {
        q.push(nb.to);
        swaps++;
        push(2, 'enqueue', { node_id: nb.to }, `${nb.to} in-degree reached 0 -> enqueue`);
      }
    }
  }
  push(2, 'highlight_path', { path: order }, `Topological Order: ${order.join(' -> ')}`);
  return { frames, stats: { comparisons, swaps } };
}

// ── Dynamic Programming Matrix & Step Trace ──
export interface DPStepSnapshot {
  table: (number | string)[][];
  rowHeaders: string[];
  colHeaders: string[];
  activeCell: [number, number];
  depCells: [number, number][];
  formula: string;
  line: number;
}

export function generateDPMatrixSteps(
  algoId: string,
  strA: string,
  strB: string
): { steps: DPStepSnapshot[]; stats: { comparisons: number; swaps: number } } {
  const steps: DPStepSnapshot[] = [];
  let ops = 0;

  if (algoId === 'dp-knapsack') {
    const weights = [1, 3, 4];
    const values = [15, 20, 30];
    const W = 5;
    const rows = weights.length + 1;
    const cols = W + 1;
    const dp: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
    const rHeaders = ['0 items', 'w=1,v=15', 'w=3,v=20', 'w=4,v=30'];
    const cHeaders = Array.from({ length: cols }, (_, c) => `Cap=${c}`);
    for (let i = 1; i < rows; i++) {
      for (let w = 0; w < cols; w++) {
        ops++;
        const wi = weights[i - 1];
        const vi = values[i - 1];
        if (wi <= w) {
          const incl = vi + dp[i - 1][w - wi];
          const excl = dp[i - 1][w];
          dp[i][w] = Math.max(excl, incl);
          steps.push({
            table: dp.map((r) => [...r]),
            rowHeaders: rHeaders,
            colHeaders: cHeaders,
            activeCell: [i, w],
            depCells: [[i - 1, w], [i - 1, w - wi]],
            formula: `dp[${i}][${w}] = max(${excl}, ${vi} + dp[${i - 1}][${w - wi}]=${dp[i - 1][w - wi]}) = ${dp[i][w]}`,
            line: 1,
          });
        } else {
          dp[i][w] = dp[i - 1][w];
          steps.push({
            table: dp.map((r) => [...r]),
            rowHeaders: rHeaders,
            colHeaders: cHeaders,
            activeCell: [i, w],
            depCells: [[i - 1, w]],
            formula: `w=${wi} > cap=${w} -> carry dp[${i - 1}][${w}] = ${dp[i][w]}`,
            line: 2,
          });
        }
      }
    }
    return { steps, stats: { comparisons: ops, swaps: dp[rows - 1][cols - 1] } };
  }

  if (algoId === 'dp-lcs') {
    const A = (strA || 'AGGT').slice(0, 6);
    const B = (strB || 'GXTX').slice(0, 6);
    const dp: number[][] = Array.from({ length: A.length + 1 }, () => Array(B.length + 1).fill(0));
    const rHeaders = ['∅', ...A.split('')];
    const cHeaders = ['∅', ...B.split('')];
    for (let i = 1; i <= A.length; i++) {
      for (let j = 1; j <= B.length; j++) {
        ops++;
        if (A[i - 1] === B[j - 1]) {
          dp[i][j] = 1 + dp[i - 1][j - 1];
          steps.push({
            table: dp.map((r) => [...r]),
            rowHeaders: rHeaders,
            colHeaders: cHeaders,
            activeCell: [i, j],
            depCells: [[i - 1, j - 1]],
            formula: `'${A[i - 1]}' == '${B[j - 1]}' -> dp[${i}][${j}] = 1 + dp[${i - 1}][${j - 1}] = ${dp[i][j]}`,
            line: 0,
          });
        } else {
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
          steps.push({
            table: dp.map((r) => [...r]),
            rowHeaders: rHeaders,
            colHeaders: cHeaders,
            activeCell: [i, j],
            depCells: [[i - 1, j], [i, j - 1]],
            formula: `'${A[i - 1]}' != '${B[j - 1]}' -> max(${dp[i - 1][j]}, ${dp[i][j - 1]}) = ${dp[i][j]}`,
            line: 1,
          });
        }
      }
    }
    return { steps, stats: { comparisons: ops, swaps: dp[A.length][B.length] } };
  }

  if (algoId === 'dp-coin') {
    const coins = [1, 3, 4];
    const amt = 6;
    const dp: (number | string)[] = Array(amt + 1).fill('INF');
    dp[0] = 0;
    const colHeaders = Array.from({ length: amt + 1 }, (_, i) => `Amt=${i}`);
    for (let x = 1; x <= amt; x++) {
      let best = Infinity;
      for (const c of coins) {
        ops++;
        if (x - c >= 0 && typeof dp[x - c] === 'number') {
          best = Math.min(best, 1 + (dp[x - c] as number));
        }
      }
      dp[x] = best === Infinity ? 'INF' : best;
      steps.push({
        table: [dp.slice()],
        rowHeaders: ['minCoins'],
        colHeaders,
        activeCell: [0, x],
        depCells: coins.filter((c) => x - c >= 0).map((c) => [0, x - c] as [number, number]),
        formula: `dp[${x}] = min over coins {1,3,4} = ${dp[x]}`,
        line: 2,
      });
    }
    return { steps, stats: { comparisons: ops, swaps: typeof dp[amt] === 'number' ? (dp[amt] as number) : 0 } };
  }

  // dp-fib
  const dp = [0, 1, 0, 0, 0, 0, 0, 0];
  const colHeaders = dp.map((_, i) => `F(${i})`);
  for (let i = 2; i < dp.length; i++) {
    ops++;
    dp[i] = dp[i - 1] + dp[i - 2];
    steps.push({
      table: [dp.slice()],
      rowHeaders: ['Fib'],
      colHeaders,
      activeCell: [0, i],
      depCells: [[0, i - 1], [0, i - 2]],
      formula: `dp[${i}] = dp[${i - 1}](${dp[i - 1]}) + dp[${i - 2}](${dp[i - 2]}) = ${dp[i]}`,
      line: 2,
    });
  }
  return { steps, stats: { comparisons: ops, swaps: dp[dp.length - 1] } };
}

// ── AI / NLP Trace Generators ──
export function generateAINLPTrace(
  algoId: string,
  nlpText: string,
  gradStartX: number,
  gradLR: number
): TraceOutput {
  const frames: VizFrame[] = [];
  let s = 0;

  if (algoId === 'nlp-tokenize') {
    const clean = (nlpText || 'Transformers split raw text into tokens.').trim();
    const rawWords = clean.match(/\w+|[^\w\s]/g) ?? ['Token'];
    frames.push({
      step: ++s,
      line: 0,
      engine: 'nlp',
      action: 'init_tokens',
      payload: { text: clean },
      caption: `Part 1: Raw undivided input string loaded (${clean.length} chars).`,
    });
    const built: string[] = [];
    rawWords.forEach((tok, i) => {
      built.push(tok);
      const restWords = rawWords.slice(i + 1).join(' ');
      frames.push({
        step: ++s,
        line: 2,
        engine: 'nlp',
        action: 'split_step',
        payload: { tokens: [...built], remaining: restWords },
        caption: `Part ${i + 2}: Slice boundary -> isolated token "${tok}" (${built.length}/${rawWords.length}).`,
      });
    });
    frames.push({
      step: ++s,
      line: 2,
      engine: 'nlp',
      action: 'build_vocab',
      payload: { vocab: rawWords.map((w, idx) => `${w}->ID#${100 + idx}`) },
      caption: `Tokenization complete: ${rawWords.length} tokens mapped to vocabulary IDs.`,
    });
    return { frames, stats: { comparisons: rawWords.length, swaps: rawWords.length } };
  }

  if (algoId === 'nlp-attention') {
    const words = (nlpText || 'Neural models attend across distant tokens').trim().split(/\s+/).slice(0, 8);
    frames.push({ step: ++s, line: 0, engine: 'nlp', action: 'init_tokens', payload: { text: words.join(' ') }, caption: 'Raw sentence loaded before self-attention.' });
    frames.push({ step: ++s, line: 0, engine: 'nlp', action: 'split_step', payload: { tokens: words, remaining: '' }, caption: `Segmented ${words.length} tokens.` });
    words.forEach((w, idx) => {
      frames.push({ step: ++s, line: 1, engine: 'nlp', action: 'highlight', payload: { token_idx: idx, weight: 0.85 }, caption: `Query vector Q[${idx}] computed for "${w}".` });
    });
    if (words.length >= 3) {
      frames.push({ step: ++s, line: 2, engine: 'nlp', action: 'attention', payload: { pair_indices: [0, words.length - 1], weight: 0.92, reason: `Attn α=0.92 ("${words[0]}" → "${words[words.length - 1]}")` }, caption: `Scaled dot-product attention α = 0.92 links "${words[0]}" directly to "${words[words.length - 1]}" via high Q·K alignment.` });
      frames.push({ step: ++s, line: 2, engine: 'nlp', action: 'attention', payload: { pair_indices: [1, Math.min(2, words.length - 1)], weight: 0.81, reason: `Syntax Dep α=0.81 ("${words[1]}" → "${words[Math.min(2, words.length - 1)]}")` }, caption: `Secondary syntactic dependency weight α = 0.81 links modifier/subject "${words[1]}" to "${words[Math.min(2, words.length - 1)]}".` });
    }
    return { frames, stats: { comparisons: words.length * words.length, swaps: words.length } };
  }

  if (algoId === 'ai-gd') {
    let x = Number.isFinite(gradStartX) ? gradStartX : 7.0;
    const lr = Number.isFinite(gradLR) && gradLR > 0 && gradLR <= 1.5 ? gradLR : 0.3;
    frames.push({ step: ++s, line: 0, engine: 'plot', action: 'plot_loss', payload: { xRange: [-2, 9], marker: { x, label: 'Start' }, title: `Loss J(x) = 0.5*(x-3)^2 + 1 (lr=${lr})` }, caption: `Start at x=${x.toFixed(2)}.` });
    for (let i = 1; i <= 7; i++) {
      const grad = x - 3.0;
      x = x - lr * grad;
      const loss = 0.5 * (x - 3.0) * (x - 3.0) + 1.0;
      frames.push({ step: ++s, line: 2, engine: 'plot', action: 'gradient_step', payload: { x, y: loss, label: `Step ${i}` }, caption: `Step ${i}: grad=${grad.toFixed(2)} -> x=${x.toFixed(3)}, loss=${loss.toFixed(3)}` });
    }
    return { frames, stats: { comparisons: 7, swaps: 7 } };
  }

  if (algoId === 'ai-minimax') {
    frames.push({
      step: ++s, line: 0, engine: 'graph', action: 'init',
      payload: { nodes: ['MAX', 'MIN1', 'MIN2', 'L1(3)', 'L2(5)', 'L3(2)', 'L4(PRUNED)'], edges: [{ from: 'MAX', to: 'MIN1' }, { from: 'MAX', to: 'MIN2' }, { from: 'MIN1', to: 'L1(3)' }, { from: 'MIN1', to: 'L2(5)' }, { from: 'MIN2', to: 'L3(2)' }, { from: 'MIN2', to: 'L4(PRUNED)' }] },
      caption: 'Minimax tree initialized: root MAX picks max, MIN ply picks min.',
    });
    frames.push({ step: ++s, line: 1, engine: 'graph', action: 'visit', payload: { node_id: 'L1(3)' }, caption: 'Evaluate L1 = +3.' });
    frames.push({ step: ++s, line: 1, engine: 'graph', action: 'visit', payload: { node_id: 'L2(5)' }, caption: 'Evaluate L2 = +5 -> MIN1 = min(3,5) = 3; alpha=3.' });
    frames.push({ step: ++s, line: 2, engine: 'graph', action: 'visit', payload: { node_id: 'L3(2)' }, caption: 'MIN2 sees L3 = +2 <= alpha(3) -> Alpha-Beta PRUNES L4 immediately!' });
    frames.push({ step: ++s, line: 0, engine: 'graph', action: 'highlight_path', payload: { path: ['MAX', 'MIN1', 'L1(3)'] }, caption: 'Optimal backed-up utility = +3 along MAX -> MIN1 -> L1(3).' });
    return { frames, stats: { comparisons: 3, swaps: 1 } };
  }

  // ai-hanoi (3 vertical pegs with stacked proportional discs!)
  frames.push({
    step: ++s,
    line: 0,
    engine: 'linear',
    action: 'hanoi_state',
    payload: { pegs: { A: [3, 2, 1], B: [], C: [] }, moveCount: 0, totalMoves: 7 },
    caption: 'Initial state: 3 discs stacked in descending size order on Peg A (B and C empty). Optimal moves: 2^3 - 1 = 7.',
  });
  const moves = [
    { pegs: { A: [3, 2], B: [], C: [1] }, moving: { disk: 1, from: 'A', to: 'C' }, c: 'Move 1/7 (Base Case): Transfer Disc 1 from Peg A -> Peg C.' },
    { pegs: { A: [3], B: [2], C: [1] }, moving: { disk: 2, from: 'A', to: 'B' }, c: 'Move 2/7: Transfer Disc 2 from Peg A -> Auxiliary Peg B.' },
    { pegs: { A: [3], B: [2, 1], C: [] }, moving: { disk: 1, from: 'C', to: 'B' }, c: 'Move 3/7: Transfer Disc 1 from Peg C -> Peg B above Disc 2.' },
    { pegs: { A: [], B: [2, 1], C: [3] }, moving: { disk: 3, from: 'A', to: 'C' }, c: 'Move 4/7 (Pivot Transfer): Move largest Disc 3 directly onto empty Destination Peg C.' },
    { pegs: { A: [1], B: [2], C: [3] }, moving: { disk: 1, from: 'B', to: 'A' }, c: 'Move 5/7: Transfer Disc 1 from Peg B -> Peg A to uncover Disc 2.' },
    { pegs: { A: [1], B: [], C: [3, 2] }, moving: { disk: 2, from: 'B', to: 'C' }, c: 'Move 6/7: Stack Disc 2 atop Disc 3 on Peg C.' },
    { pegs: { A: [], B: [], C: [3, 2, 1] }, moving: { disk: 1, from: 'A', to: 'C' }, c: 'Move 7/7: Place final Disc 1 onto Peg C. Tower of Hanoi solved in 2^3 - 1 = 7 moves!' },
  ];
  moves.forEach((m, idx) =>
    frames.push({
      step: ++s,
      line: idx % 3 === 1 ? 2 : 1,
      engine: 'linear',
      action: 'hanoi_state',
      payload: { pegs: m.pegs, moving: m.moving, moveCount: idx + 1, totalMoves: 7 },
      caption: m.c,
    })
  );
  return { frames, stats: { comparisons: 7, swaps: 7 } };
}

// ── Live 2D Grid Pathfinding (BFS & A* over user-painted walls!) ──
export function generateGridPathfindingTrace(
  algoId: 'grid-bfs' | 'grid-astar',
  rows: number,
  cols: number,
  start: [number, number],
  goal: [number, number],
  walls: Set<string>
): TraceOutput {
  const frames: VizFrame[] = [];
  let s = 0;
  let visitedCount = 0;
  const wallCoords = Array.from(walls).map((k) => k.split(',').map(Number));
  frames.push({
    step: ++s,
    line: 0,
    engine: 'graph',
    action: 'init_grid',
    payload: { rows, cols, start, goal, walls: wallCoords },
    caption: `${algoId === 'grid-astar' ? 'A* Heuristic' : 'BFS Wavefront'} grid (${rows}x${cols}) initialized.`,
  });

  const key = (r: number, c: number) => `${r},${c}`;
  const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const gScore = new Map<string, number>([[key(start[0], start[1]), 0]]);
  const parent = new Map<string, [number, number]>();
  const closed = new Set<string>();
  const open: { r: number; c: number; f: number }[] = [
    { r: start[0], c: start[1], f: Math.abs(start[0] - goal[0]) + Math.abs(start[1] - goal[1]) },
  ];
  const openSet = new Set<string>([key(start[0], start[1])]);

  let found = false;
  while (open.length > 0) {
    if (algoId === 'grid-astar') {
      open.sort((a, b) => a.f - b.f);
    }
    const cur = open.shift()!;
    const ck = key(cur.r, cur.c);
    openSet.delete(ck);
    if (closed.has(ck)) continue;
    closed.add(ck);
    visitedCount++;

    frames.push({
      step: ++s,
      line: 1,
      engine: 'graph',
      action: 'visit_node',
      payload: { node: [cur.r, cur.c] },
      caption: `Visit (${cur.r},${cur.c})`,
    });

    if (cur.r === goal[0] && cur.c === goal[1]) {
      found = true;
      break;
    }

    const frontierBatch: [number, number][] = [];
    for (const [dr, dc] of dirs) {
      const nr = cur.r + dr;
      const nc = cur.c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const nk = key(nr, nc);
      if (walls.has(nk) || closed.has(nk)) continue;
      const tentG = (gScore.get(ck) ?? 0) + 1;
      if (tentG < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, tentG);
        parent.set(nk, [cur.r, cur.c]);
        const h = algoId === 'grid-astar' ? Math.abs(nr - goal[0]) + Math.abs(nc - goal[1]) : 0;
        open.push({ r: nr, c: nc, f: tentG + h });
        if (!openSet.has(nk)) {
          openSet.add(nk);
          frontierBatch.push([nr, nc]);
        }
      }
    }
    if (frontierBatch.length > 0) {
      frames.push({
        step: ++s,
        line: 2,
        engine: 'graph',
        action: 'expand_frontier',
        payload: { neighbors: frontierBatch },
        caption: `Expand ${frontierBatch.length} reachable neighbor(s).`,
      });
    }
  }

  if (found) {
    const path: [number, number][] = [];
    let p: [number, number] | undefined = goal;
    while (p) {
      path.unshift(p);
      p = parent.get(key(p[0], p[1]));
    }
    frames.push({
      step: ++s,
      line: 2,
      engine: 'graph',
      action: 'trace_path',
      payload: { path },
      caption: `Optimal path resolved in ${path.length - 1} steps (explored ${visitedCount} cells).`,
    });
    return { frames, stats: { comparisons: visitedCount, swaps: path.length - 1 } };
  }

  frames.push({
    step: ++s,
    line: 2,
    engine: 'graph',
    action: 'visit_node',
    payload: { node: start },
    caption: 'No unobstructed path found to Goal — try clearing a wall!',
  });
  return { frames, stats: { comparisons: visitedCount, swaps: 0 } };
}
