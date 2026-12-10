/**
 * src/lib/moduleRegistry.ts
 * ─────────────────────────
 * Complete curriculum registry across DSA, AI, and NLP.
 * Groups topics by domain/module category so Subject sidebars and the
 * Candy-Crush-style Mastery Path can render clear learning tracks.
 */

import type { VizEngine } from './vizFrameTypes';

export type SubjectKey = 'DSA' | 'NLP' | 'AI';

export interface ModuleDefinition {
  id: string;
  title: string;
  subject: SubjectKey;
  category: string;
  tier: 'basic' | 'enhanced' | 'advanced';
  vizEngine: VizEngine;
  codeAvailable?: boolean;
  prerequisites: string[];
  comedyConcept: string;
  description: string;
}

export const MODULE_REGISTRY: ModuleDefinition[] = [
  // ═══════════════════════════════════════════
  // DSA — 10 Groups / 37 Topics
  // ═══════════════════════════════════════════

  // 1. Linear Structures
  {
    id: 'dsa-arrays',
    title: 'Arrays (Insert, Delete, Search)',
    subject: 'DSA',
    category: '1. Linear Structures',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: [],
    comedyConcept: 'Contiguous Random-Access Memory Indexing',
    description: 'Indexed element append, insert at index, pop/remove, search, and in-place update.',
  },
  {
    id: 'dsa-stack',
    title: 'Stack (LIFO & RPN)',
    subject: 'DSA',
    category: '1. Linear Structures',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-arrays'],
    comedyConcept: 'LIFO Activation Stack & Postfix Evaluation',
    description: 'Push, Pop, Peek operations plus Postfix / Reverse Polish Notation evaluation.',
  },
  {
    id: 'dsa-linear-queue',
    title: 'Simple Linear Queue (FIFO)',
    subject: 'DSA',
    category: '1. Linear Structures',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-stack'],
    comedyConcept: 'FIFO Sequential Queue Discipline',
    description: 'First-In First-Out Enqueue, Dequeue, and Peek operations.',
  },
  {
    id: 'dsa-deque',
    title: 'Double-Ended Queue (Deque)',
    subject: 'DSA',
    category: '1. Linear Structures',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-linear-queue'],
    comedyConcept: 'Double-Ended Amortized O(1) Access',
    description: 'Insert and remove elements cleanly from both front and rear ends.',
  },
  {
    id: 'dsa-circular-queue',
    title: 'Circular Queue',
    subject: 'DSA',
    category: '1. Linear Structures',
    tier: 'enhanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-linear-queue'],
    comedyConcept: 'Modular Wrap-Around Ring Indexing',
    description: 'Wrap-around modulo indexing eliminating front wasted buffer slots.',
  },
  {
    id: 'dsa-priority-queue',
    title: 'Priority Queue',
    subject: 'DSA',
    category: '1. Linear Structures',
    tier: 'enhanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-circular-queue'],
    comedyConcept: 'Binary Min-Heap Priority Extraction',
    description: 'Element insertion and extraction ordered by priority key.',
  },
  {
    id: 'dsa-linked-list',
    title: 'Singly Linked List & Reversal',
    subject: 'DSA',
    category: '1. Linear Structures',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-arrays'],
    comedyConcept: 'Dynamic Node-Pointer Traversal',
    description: 'Node chaining, head/tail/position insert, delete by position, search, and in-place reversal.',
  },
  {
    id: 'dsa-hashing',
    title: 'Hashing & Collision Handling',
    subject: 'DSA',
    category: '1. Linear Structures',
    tier: 'enhanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-linked-list'],
    comedyConcept: 'Deterministic Key-to-Bucket Compression',
    description: 'Hash functions, separate chaining, open addressing (linear probing), and rehashing.',
  },

  // 2. Searching Algorithms
  {
    id: 'dsa-linear-search',
    title: 'Linear Search',
    subject: 'DSA',
    category: '2. Searching Algorithms',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-arrays'],
    comedyConcept: 'Sequential O(n) Element Scan',
    description: 'Sequential scan across elements in O(n) worst-case time.',
  },
  {
    id: 'dsa-binary-search',
    title: 'Binary Search',
    subject: 'DSA',
    category: '2. Searching Algorithms',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-linear-search'],
    comedyConcept: 'Monotonic Divide-and-Halve Interval Search',
    description: 'Iterative half-interval search on sorted collections in O(log n).',
  },

  // 3. Sorting Algorithms
  {
    id: 'dsa-bubble-sort',
    title: 'Bubble Sort',
    subject: 'DSA',
    category: '3. Sorting Algorithms',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-arrays'],
    comedyConcept: 'Adjacent Inversion Pass Bubbling',
    description: 'Adjacent comparison and swap passes until the array is sorted.',
  },
  {
    id: 'dsa-selection-sort',
    title: 'Selection Sort',
    subject: 'DSA',
    category: '3. Sorting Algorithms',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-bubble-sort'],
    comedyConcept: 'Prefix Minimum Selection Exchange',
    description: 'Selects the minimum unsorted element each pass and swaps it into position.',
  },
  {
    id: 'dsa-insertion-sort',
    title: 'Insertion Sort',
    subject: 'DSA',
    category: '3. Sorting Algorithms',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-selection-sort'],
    comedyConcept: 'Incremental Sorted-Subarray Insertion',
    description: 'Builds a sorted subarray one card at a time by shifting larger elements.',
  },
  {
    id: 'dsa-merge-sort',
    title: 'Merge Sort',
    subject: 'DSA',
    category: '3. Sorting Algorithms',
    tier: 'enhanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-insertion-sort'],
    comedyConcept: 'Recursive Divide-and-Two-Way Merge',
    description: 'Divide-and-Conquer recursive splitting followed by two-way sorted merge.',
  },
  {
    id: 'dsa-quick-sort',
    title: 'Quick Sort',
    subject: 'DSA',
    category: '3. Sorting Algorithms',
    tier: 'enhanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-merge-sort'],
    comedyConcept: 'In-Place Pivot Partitioning (Lomuto/Hoare)',
    description: 'Lomuto and Hoare partitioning around a pivot element in-place.',
  },

  // 4. Trees & Hierarchical Structures
  {
    id: 'dsa-bst',
    title: 'Binary Search Tree (BST)',
    subject: 'DSA',
    category: '4. Trees & Hierarchies',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-linked-list'],
    comedyConcept: 'Ordered Binary Search Invariant',
    description: 'Dynamic insertion, search, and deletion preserving left < root < right invariant.',
  },
  {
    id: 'dsa-avl',
    title: 'AVL Tree & Rotations',
    subject: 'DSA',
    category: '4. Trees & Hierarchies',
    tier: 'advanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-bst'],
    comedyConcept: 'Height-Balanced Single & Double Rotations',
    description: 'Height updates, balance factors, and LL, RR, LR, RL tree rotations.',
  },
  {
    id: 'dsa-tree-traversals',
    title: 'Tree Traversals (Pre/In/Post)',
    subject: 'DSA',
    category: '4. Trees & Hierarchies',
    tier: 'basic',
    vizEngine: 'graph',
    prerequisites: ['dsa-bst'],
    comedyConcept: 'Pre/In/Post-Order Recursive Depth Visits',
    description: 'Pre-Order, In-Order (sorted output), and Post-Order recursive tree visits.',
  },

  // 5. Graph Algorithms
  {
    id: 'dsa-graph-bfs',
    title: 'Breadth-First Search (BFS)',
    subject: 'DSA',
    category: '5. Graph Algorithms',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-linear-queue'],
    comedyConcept: 'Level-Order Breadth-First Frontier Expansion',
    description: 'Level-order queue traversal discovering shortest unweighted paths.',
  },
  {
    id: 'dsa-graph-dfs',
    title: 'Depth-First Search (DFS)',
    subject: 'DSA',
    category: '5. Graph Algorithms',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-stack'],
    comedyConcept: 'LIFO Backtracking Depth-First Traversal',
    description: 'Recursive / explicit-stack branch exploration with backtracking.',
  },
  {
    id: 'dsa-dijkstra',
    title: "Dijkstra's Shortest Path",
    subject: 'DSA',
    category: '5. Graph Algorithms',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-graph-bfs', 'dsa-priority-queue'],
    comedyConcept: 'Greedy Min-Heap Edge Relaxation',
    description: 'Single-source shortest path relaxation on non-negative weighted graphs.',
  },
  {
    id: 'dsa-prim',
    title: "Prim's MST Algorithm",
    subject: 'DSA',
    category: '5. Graph Algorithms',
    tier: 'advanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-dijkstra'],
    comedyConcept: 'Cut-Property Minimum Spanning Tree Growth',
    description: 'Grows a Minimum Spanning Tree from a start vertex by minimum cut edge.',
  },
  {
    id: 'dsa-kruskal',
    title: "Kruskal's MST & DSU",
    subject: 'DSA',
    category: '5. Graph Algorithms',
    tier: 'advanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-prim'],
    comedyConcept: 'Disjoint-Set Union Edge Selection',
    description: 'Edge-weight sorting paired with Disjoint-Set Union cycle detection.',
  },
  {
    id: 'dsa-topo-sort',
    title: 'Topological Sort (DAG)',
    subject: 'DSA',
    category: '5. Graph Algorithms',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-graph-dfs'],
    comedyConcept: 'DAG Zero In-Degree Topological Ordering',
    description: 'Linear dependency ordering of a Directed Acyclic Graph via in-degrees or DFS.',
  },

  // 6. 2D Grid Pathfinding
  {
    id: 'dsa-grid-bfs',
    title: 'BFS on 2D Grid',
    subject: 'DSA',
    category: '6. 2D Grid Pathfinding',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-graph-bfs'],
    comedyConcept: 'Unweighted Shortest-Path Grid Wavefront',
    description: 'Shortest path discovery on an unweighted 2D obstacle grid.',
  },
  {
    id: 'dsa-grid-dfs',
    title: 'DFS on 2D Grid',
    subject: 'DSA',
    category: '6. 2D Grid Pathfinding',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-graph-dfs'],
    comedyConcept: 'Recursive Grid State Exploration',
    description: 'Deep maze traversal and connected region exploration.',
  },
  {
    id: 'dsa-grid-dijkstra',
    title: 'Dijkstra on 2D Grid',
    subject: 'DSA',
    category: '6. 2D Grid Pathfinding',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-dijkstra', 'dsa-grid-bfs'],
    comedyConcept: 'Minimum Cumulative Cost g(n) Priority Search',
    description: 'Uniform-cost weighted grid search avoiding obstacles.',
  },
  {
    id: 'dsa-grid-astar',
    title: 'A* Search on 2D Grid',
    subject: 'DSA',
    category: '6. 2D Grid Pathfinding',
    tier: 'advanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-grid-dijkstra'],
    comedyConcept: 'Admissible Heuristic f(n) = g(n) + h(n) Grid Search',
    description: 'Heuristic-guided shortest path minimizing f(n) = g(n) + h(n).',
  },

  // 7. Recursion & Divide-and-Conquer
  {
    id: 'dsa-rec-factorial',
    title: 'Factorial Call Stack',
    subject: 'DSA',
    category: '7. Recursion & Divide-Conquer',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-stack'],
    comedyConcept: 'Base-Case Termination & Call Stack Unwinding',
    description: 'Stack frame push down to the base case followed by return unwinding.',
  },
  {
    id: 'dsa-rec-tree',
    title: 'Recursive Call Tree (Fibonacci)',
    subject: 'DSA',
    category: '7. Recursion & Divide-Conquer',
    tier: 'basic',
    vizEngine: 'graph',
    prerequisites: ['dsa-rec-factorial'],
    comedyConcept: 'Overlapping Recursive Call Expansion',
    description: 'Visualizes branching function invocations and overlapping subcalls.',
  },

  // 8. Dynamic Programming
  {
    id: 'dsa-dp-fib',
    title: 'DP Fibonacci (Tabulation)',
    subject: 'DSA',
    category: '8. Dynamic Programming',
    tier: 'enhanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-rec-tree'],
    comedyConcept: 'Memoized Optimal Substructure Caching',
    description: 'Eliminates overlapping subproblem recomputation via bottom-up table fill.',
  },
  {
    id: 'dsa-dp-coin-change',
    title: 'Coin Change Problem',
    subject: 'DSA',
    category: '8. Dynamic Programming',
    tier: 'enhanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-dp-fib'],
    comedyConcept: 'Bottom-Up Minimum Coin Recurrence',
    description: 'Optimal substructure array minimizing coins required per target sum.',
  },
  {
    id: 'dsa-dp-knapsack',
    title: '0/1 Knapsack Problem',
    subject: 'DSA',
    category: '8. Dynamic Programming',
    tier: 'advanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-dp-fib'],
    comedyConcept: '2D Capacity vs. Value DP Table',
    description: '2D DP decision table balancing include vs. exclude item weight and value.',
  },
  {
    id: 'dsa-dp-lcs',
    title: 'Longest Common Subsequence (LCS)',
    subject: 'DSA',
    category: '8. Dynamic Programming',
    tier: 'advanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-dp-knapsack'],
    comedyConcept: 'Two-Sequence Optimal Alignment Table',
    description: '2D character matching table with optimal alignment backtracking.',
  },

  // 9. Backtracking
  {
    id: 'dsa-n-queens',
    title: 'N-Queens Backtracking',
    subject: 'DSA',
    category: '9. Backtracking',
    tier: 'advanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-rec-tree'],
    comedyConcept: 'Constraint-Pruned Row/Diagonal Backtracking',
    description: 'Places N non-attacking queens on an N×N board with row/diagonal conflict rollback.',
  },

  // 10. String Matching
  {
    id: 'dsa-naive-string',
    title: 'Naive String Matching',
    subject: 'DSA',
    category: '10. String Matching',
    tier: 'basic',
    vizEngine: 'nlp',
    prerequisites: ['dsa-arrays'],
    comedyConcept: 'Amortized Two-Pointer Window Invariant',
    description: 'Window sliding and character-by-character pattern checks.',
  },
  {
    id: 'dsa-kmp',
    title: 'KMP String Matching',
    subject: 'DSA',
    category: '10. String Matching',
    tier: 'advanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-naive-string'],
    comedyConcept: 'Longest Proper Prefix-Suffix (LPS) Failure Function',
    description: 'Precomputes the pi/LPS table to skip redundant comparisons in O(n + m).',
  },

  // ═══════════════════════════════════════════
  // AI — 7 Groups / 22 Topics
  // ═══════════════════════════════════════════

  // Module 1: Problem Formulation & State-Space Search
  {
    id: 'ai-problem-formulation',
    codeAvailable: false,
    title: 'Problem Formulation & Production Systems',
    subject: 'AI',
    category: '1. Search & Production Systems',
    tier: 'basic',
    vizEngine: 'graph',
    prerequisites: [],
    comedyConcept: 'Production-Rule Symbolic Knowledge Inference',
    description: 'State-space formulation, problem characteristics, and production system control strategies.',
  },
  {
    id: 'ai-search',
    title: 'A* Search & Informed Strategies',
    subject: 'AI',
    category: '1. Search & Production Systems',
    tier: 'basic',
    vizEngine: 'graph',
    prerequisites: ['ai-problem-formulation'],
    comedyConcept: 'Optimal Admissible Evaluation f(n) = g(n) + h(n)',
    description: 'BFS, DFS, Best-First, A*, and AO* heuristic search strategies.',
  },
  {
    id: 'ai-best-first-ao',
    title: 'Best-First & AO* Search',
    subject: 'AI',
    category: '1. Search & Production Systems',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['ai-search'],
    comedyConcept: 'Contingency Tree Subgoal Decomposition',
    description: 'Greedy Best-First priority ordering and AO* AND-OR problem graph resolution.',
  },

  // Classical Puzzles & Game AI
  {
    id: 'ai-8-puzzle',
    title: '8-Puzzle (A* & BFS)',
    subject: 'AI',
    category: '2. Classical Puzzles & Game AI',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['ai-search'],
    comedyConcept: 'Manhattan Distance State-Space Search',
    description: 'Solving the 3×3 sliding tile puzzle via Manhattan/Misplaced heuristic search.',
  },
  {
    id: 'ai-water-jug',
    title: 'Water Jug Problem',
    subject: 'AI',
    category: '2. Classical Puzzles & Game AI',
    tier: 'basic',
    vizEngine: 'graph',
    prerequisites: ['ai-problem-formulation'],
    comedyConcept: 'State-Space Pour/Empty Reachability Graph',
    description: 'State transitions, fill/empty/pour production rules, and BFS reachability.',
  },
  {
    id: 'ai-missionaries',
    title: 'Missionaries & Cannibals',
    subject: 'AI',
    category: '2. Classical Puzzles & Game AI',
    tier: 'basic',
    vizEngine: 'graph',
    prerequisites: ['ai-water-jug'],
    comedyConcept: 'Admissible Constraint State-Space Search',
    description: 'Constraint-checked river boat state transitions without violating safety invariants.',
  },
  {
    id: 'ai-tictactoe-minimax',
    title: 'Tic-Tac-Toe AI (Minimax)',
    subject: 'AI',
    category: '2. Classical Puzzles & Game AI',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['ai-search'],
    comedyConcept: 'Zero-Sum Minimax with Alpha-Beta Pruning',
    description: 'Full decision-tree evaluation alternating MAX and MIN player turns.',
  },
  {
    id: 'ai-tower-hanoi',
    title: 'Tower of Hanoi',
    subject: 'AI',
    category: '2. Classical Puzzles & Game AI',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['ai-problem-formulation'],
    comedyConcept: 'Recursive Peg Transfer T(n) = 2T(n-1) + 1',
    description: 'Recursive Divide-and-Conquer peg transfer preserving disc size order.',
  },

  // Module 2: Problem Solving Methods & CSP
  {
    id: 'ai-hill-climbing',
    title: 'Hill Climbing & Local Search',
    subject: 'AI',
    category: '3. Problem Solving & CSP',
    tier: 'enhanced',
    vizEngine: 'plot',
    prerequisites: ['ai-search'],
    comedyConcept: 'Local Steepest-Ascent Gradient Heuristic',
    description: 'Steepest-ascent hill climbing, local maxima plateaus, ridges, and beam search.',
  },
  {
    id: 'ai-csp',
    title: 'Constraint Satisfaction & 8-Queen',
    subject: 'AI',
    category: '3. Problem Solving & CSP',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['ai-hill-climbing'],
    comedyConcept: 'Arc-Consistency AC-3 & Backtracking Search',
    description: 'Variables, domains, constraints, backtracking, MRV, and arc consistency.',
  },

  // Module 3: Knowledge Representation
  {
    id: 'ai-agents',
    codeAvailable: false,
    title: 'Intelligent Agents & PEAS',
    subject: 'AI',
    category: '4. Knowledge Representation',
    tier: 'basic',
    vizEngine: 'graph',
    prerequisites: [],
    comedyConcept: 'PEAS Rational Agent Architecture',
    description: 'Simple reflex, model-based, goal-based, utility-based, and knowledge-based agents.',
  },
  {
    id: 'ai-wumpus',
    codeAvailable: false,
    title: 'Wumpus World Problem',
    subject: 'AI',
    category: '4. Knowledge Representation',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['ai-agents'],
    comedyConcept: 'Propositional Logic Model Checking',
    description: 'Percepts, breeze/stench inference, pit avoidance, and logical knowledge-base updates.',
  },
  {
    id: 'ai-logic',
    codeAvailable: false,
    title: 'Propositional & First-Order Logic',
    subject: 'AI',
    category: '4. Knowledge Representation',
    tier: 'enhanced',
    vizEngine: 'nlp',
    prerequisites: ['ai-wumpus'],
    comedyConcept: 'First-Order Unification & Resolution',
    description: 'Truth tables, modus ponens, resolution, quantifiers, and FOL unification.',
  },

  // Module 4: Knowledge Inference & Uncertainty
  {
    id: 'ai-frames-rules',
    codeAvailable: false,
    title: 'Production & Frame-Based Systems',
    subject: 'AI',
    category: '5. Knowledge Inference & Bayes',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['ai-logic'],
    comedyConcept: 'Structured Semantic Networks & Frames',
    description: 'Rule-based productions, inheritance frames, slots, and demons.',
  },
  {
    id: 'ai-chaining',
    title: 'Forward & Backward Chaining',
    subject: 'AI',
    category: '5. Knowledge Inference & Bayes',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['ai-frames-rules'],
    comedyConcept: 'Forward Chaining vs. Backward Chaining Inference',
    description: 'Fact-to-conclusion forward inference vs. goal-to-subgoal backward chaining.',
  },
  {
    id: 'ai-bayesian',
    codeAvailable: false,
    title: 'Bayesian Networks & Certainty Factors',
    subject: 'AI',
    category: '5. Knowledge Inference & Bayes',
    tier: 'advanced',
    vizEngine: 'plot',
    prerequisites: ['ai-chaining'],
    comedyConcept: 'Bayesian Posterior Belief Conditioning',
    description: 'Bayes rule, conditional probability tables, belief networks, and certainty factors.',
  },
  {
    id: 'ai-dempster-shafer',
    codeAvailable: false,
    title: 'Dempster-Shafer Theory',
    subject: 'AI',
    category: '5. Knowledge Inference & Bayes',
    tier: 'advanced',
    vizEngine: 'plot',
    prerequisites: ['ai-bayesian'],
    comedyConcept: 'Dempster-Shafer Belief & Plausibility Interval',
    description: 'Mass functions, belief intervals [Bel, Pl], and Dempster combination rule.',
  },

  // Module 5: Planning & Learning
  {
    id: 'ai-strips',
    codeAvailable: false,
    title: 'STRIPS & K-STRIPS Planning',
    subject: 'AI',
    category: '6. Planning & Learning',
    tier: 'enhanced',
    vizEngine: 'linear',
    prerequisites: ['ai-chaining'],
    comedyConcept: 'STRIPS Precondition/Add/Delete Planning',
    description: 'Precondition, Add, and Delete lists for classical and hierarchical plan generation.',
  },
  {
    id: 'ai-ebl',
    codeAvailable: false,
    title: 'Explanation-Based Learning (EBL)',
    subject: 'AI',
    category: '6. Planning & Learning',
    tier: 'advanced',
    vizEngine: 'graph',
    prerequisites: ['ai-strips'],
    comedyConcept: 'Explanation-Based Deductive Generalization',
    description: 'Learning general operational rules from a single domain-theory proof tree.',
  },

  // Module 6: Expert Systems, Fuzzy Logic & Optimization
  {
    id: 'ai-fuzzy-expert',
    title: 'Expert Systems & Fuzzy Reasoning',
    subject: 'AI',
    category: '7. Expert Systems & Optimization',
    tier: 'enhanced',
    vizEngine: 'plot',
    prerequisites: ['ai-frames-rules'],
    comedyConcept: 'Fuzzy Membership Fuzzification & Defuzzification',
    description: 'Inference engine, knowledge base, membership functions, fuzzification & defuzzification.',
  },
  {
    id: 'ai-genetic',
    title: 'Genetic Algorithms',
    subject: 'AI',
    category: '7. Expert Systems & Optimization',
    tier: 'enhanced',
    vizEngine: 'linear',
    prerequisites: ['ai-hill-climbing'],
    comedyConcept: 'Population Fitness Selection, Crossover & Mutation',
    description: 'Population fitness, selection, crossover, and mutation across generations.',
  },
  {
    id: 'ai-gradient-descent',
    title: 'Gradient Descent & Neural Optimization',
    subject: 'AI',
    category: '7. Expert Systems & Optimization',
    tier: 'enhanced',
    vizEngine: 'plot',
    prerequisites: ['ai-hill-climbing'],
    comedyConcept: 'Iterative First-Order Optimization theta <- theta - eta*grad',
    description: 'Loss landscapes, learning rates, momentum, and convergence to minima.',
  },

  // ═══════════════════════════════════════════
  // NLP — 6 Modules / 22 Topics
  // ═══════════════════════════════════════════

  // Module 1: Text Preprocessing & Word Embeddings
  {
    id: 'nlp-text-cleaning',
    title: 'Text Wrangling, Cleaning & Regex',
    subject: 'NLP',
    category: '1. Preprocessing & Embeddings',
    tier: 'basic',
    vizEngine: 'nlp',
    prerequisites: [],
    comedyConcept: 'Regex Normalization, Case-Folding & Noise Removal',
    description: 'Lowercasing, punctuation/noise stripping, regex patterns, and sentence splitting.',
  },
  {
    id: 'nlp-tokenization',
    title: 'Tokenization (Word, Subword & BPE)',
    subject: 'NLP',
    category: '1. Preprocessing & Embeddings',
    tier: 'basic',
    vizEngine: 'nlp',
    prerequisites: ['nlp-text-cleaning'],
    comedyConcept: 'Deterministic & Subword Vocabulary Segmentation',
    description: 'Sentence splitting, whitespace tokens, Byte-Pair Encoding merges, and vocabularies.',
  },
  {
    id: 'nlp-stem-lemma',
    title: 'Stemming & Lemmatization',
    subject: 'NLP',
    category: '1. Preprocessing & Embeddings',
    tier: 'basic',
    vizEngine: 'nlp',
    prerequisites: ['nlp-tokenization'],
    comedyConcept: 'Rule-Based Stemming vs. Morphological Lemmatization',
    description: 'Porter stemmer heuristics vs. morphological dictionary-backed lemmatization.',
  },
  {
    id: 'nlp-stop-spell',
    title: 'Stop/Rare Words & Spell Correction',
    subject: 'NLP',
    category: '1. Preprocessing & Embeddings',
    tier: 'basic',
    vizEngine: 'nlp',
    prerequisites: ['nlp-stem-lemma'],
    comedyConcept: 'Levenshtein Edit Distance Spelling Correction',
    description: 'Stop-word filtering, rare-token pruning, and minimum edit distance spell correction.',
  },
  {
    id: 'nlp-bow-tfidf',
    title: 'One-Hot, BoW & TF-IDF',
    subject: 'NLP',
    category: '1. Preprocessing & Embeddings',
    tier: 'basic',
    vizEngine: 'plot',
    prerequisites: ['nlp-stop-spell'],
    comedyConcept: 'Term Frequency-Inverse Document Frequency Weighting',
    description: 'Sparse one-hot vectors, Bag of Words counts, and TF-IDF importance weighting.',
  },
  {
    id: 'nlp-embeddings',
    title: 'Static Embeddings (Word2Vec, GloVe, FastText)',
    subject: 'NLP',
    category: '1. Preprocessing & Embeddings',
    tier: 'enhanced',
    vizEngine: 'plot',
    prerequisites: ['nlp-bow-tfidf'],
    comedyConcept: 'Distributed Dense Semantic Vector Geometry',
    description: 'Skip-Gram, CBOW, GloVe co-occurrence, FastText subwords, and cosine similarity.',
  },

  // Module 2: POS & NER Tagging
  {
    id: 'nlp-pos-rule',
    title: 'POS Tagging (N-Gram, Regex & Brill)',
    subject: 'NLP',
    category: '2. POS & NER Tagging',
    tier: 'basic',
    vizEngine: 'nlp',
    prerequisites: ['nlp-tokenization'],
    comedyConcept: 'Hidden Markov & Neural Sequence POS Tagging',
    description: 'Parts-of-speech tagging using N-gram backoff, regex rules, and Brill transformations.',
  },
  {
    id: 'nlp-ner',
    title: 'Named Entity Recognition (NER)',
    subject: 'NLP',
    category: '2. POS & NER Tagging',
    tier: 'enhanced',
    vizEngine: 'nlp',
    prerequisites: ['nlp-pos-rule'],
    comedyConcept: 'BIO Span Sequence Labeling for Named Entities',
    description: 'Identifying PERSON, ORG, LOC, DATE spans using BIO sequence tagging.',
  },
  {
    id: 'nlp-ml-taggers',
    codeAvailable: false,
    title: 'Statistical Taggers (HMM, MEMM, CRF)',
    subject: 'NLP',
    category: '2. POS & NER Tagging',
    tier: 'advanced',
    vizEngine: 'graph',
    prerequisites: ['nlp-ner'],
    comedyConcept: 'Dynamic Programming Maximum-Likelihood Sequence Path',
    description: 'Generative Hidden Markov Models vs. discriminative MEMMs and Conditional Random Fields.',
  },

  // Module 3: Parsing Structure & Semantics
  {
    id: 'nlp-shallow-deep',
    codeAvailable: false,
    title: 'Shallow vs Deep & Regex Parsing',
    subject: 'NLP',
    category: '3. Parsing & Semantics',
    tier: 'basic',
    vizEngine: 'nlp',
    prerequisites: ['nlp-pos-rule'],
    comedyConcept: 'Shallow Constituent Span Parsing',
    description: 'Chunking noun/verb phrases with regex grammars vs. full syntactic trees.',
  },
  {
    id: 'nlp-dep-const',
    codeAvailable: false,
    title: 'Dependency & Constituency Parsing',
    subject: 'NLP',
    category: '3. Parsing & Semantics',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['nlp-shallow-deep'],
    comedyConcept: 'Context-Free Grammar & CKY Chart Parsing',
    description: 'Context-Free Grammar phrase trees vs. head-dependent directed arc graphs.',
  },
  {
    id: 'nlp-srl-dist',
    codeAvailable: false,
    title: 'Semantic Role Labeling & Distributional Semantics',
    subject: 'NLP',
    category: '3. Parsing & Semantics',
    tier: 'enhanced',
    vizEngine: 'nlp',
    prerequisites: ['nlp-dep-const'],
    comedyConcept: 'Predicate-Argument Semantic Role Labeling',
    description: 'Predicate-argument roles (Agent, Patient, Instrument) and contextual co-occurrence.',
  },
  {
    id: 'nlp-coref',
    codeAvailable: false,
    title: 'Anaphora & Coreference Resolution',
    subject: 'NLP',
    category: '3. Parsing & Semantics',
    tier: 'advanced',
    vizEngine: 'nlp',
    prerequisites: ['nlp-srl-dist'],
    comedyConcept: 'Anaphora & Entity Coreference Resolution',
    description: 'Linking pronouns and mentions across discourse to unified real-world entities.',
  },

  // Module 4: NLP Using Deep Learning
  {
    id: 'nlp-ie-re',
    codeAvailable: false,
    title: 'Chunking, Info & Relation Extraction',
    subject: 'NLP',
    category: '4. Deep Learning NLP',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['nlp-ner', 'nlp-dep-const'],
    comedyConcept: 'Subject-Predicate-Object Relation Extraction',
    description: 'Extracting structured (Entity1, Relation, Entity2) facts from unstructured text.',
  },
  {
    id: 'nlp-rnn-lstm',
    codeAvailable: false,
    title: 'RNNs, LSTMs & GRUs',
    subject: 'NLP',
    category: '4. Deep Learning NLP',
    tier: 'enhanced',
    vizEngine: 'plot',
    prerequisites: ['nlp-embeddings'],
    comedyConcept: 'Gated Recurrent State Retention (LSTM/GRU)',
    description: 'Sequential hidden states, vanishing gradients, forget/input/output gates in LSTMs & GRUs.',
  },
  {
    id: 'nlp-attention',
    title: 'Self-Attention & Positional Encoding',
    subject: 'NLP',
    category: '4. Deep Learning NLP',
    tier: 'enhanced',
    vizEngine: 'nlp',
    prerequisites: ['nlp-rnn-lstm'],
    comedyConcept: 'Scaled Dot-Product Self-Attention softmax(QK^T/sqrt(d))V',
    description: 'Query-Key-Value scaled dot-product attention and sinusoidal positional signals.',
  },
  {
    id: 'nlp-transformers',
    codeAvailable: false,
    title: 'Transformer Architecture',
    subject: 'NLP',
    category: '4. Deep Learning NLP',
    tier: 'advanced',
    vizEngine: 'graph',
    prerequisites: ['nlp-attention'],
    comedyConcept: 'Parallel Subspace Projection Multi-Head Attention',
    description: 'Multi-head attention, residual layer norms, feed-forward blocks, encoder-decoder flow.',
  },

  // Module 5: Web Crawling & Social Media Mining
  {
    id: 'nlp-scrapy',
    title: 'Web Crawling & Scrapy Data Flow',
    subject: 'NLP',
    category: '5. Crawling & Social Mining',
    tier: 'basic',
    vizEngine: 'graph',
    prerequisites: ['nlp-text-cleaning'],
    comedyConcept: 'Polite BFS Frontier Crawling & Robots Compliance',
    description: 'Frontier queues, robots.txt politeness, Scrapy scheduler/downloader/spider/pipeline loop.',
  },
  {
    id: 'nlp-social-geo',
    codeAvailable: false,
    title: 'Social Media Mining & Geo-Visualization',
    subject: 'NLP',
    category: '5. Crawling & Social Mining',
    tier: 'enhanced',
    vizEngine: 'plot',
    prerequisites: ['nlp-scrapy'],
    comedyConcept: 'Graph Centrality & Streaming Sentiment Aggregation',
    description: 'Streaming collection, noisy text extraction, and spatial coordinate mapping.',
  },

  // Module 6: PLMs, LLMs & Applications
  {
    id: 'nlp-plm-llm',
    codeAvailable: false,
    title: 'Contextual PLMs (ELMo, BERT, GPT) & LLMs',
    subject: 'NLP',
    category: '6. PLMs, LLMs & Applications',
    tier: 'advanced',
    vizEngine: 'nlp',
    prerequisites: ['nlp-transformers'],
    comedyConcept: 'Masked Encoder vs. Causal Autoregressive Decoding',
    description: 'Contextual embeddings from ELMo, masked pretraining (BERT), and autoregressive LLMs (GPT).',
  },
  {
    id: 'nlp-sentiment-ir',
    title: 'Sentiment Analysis & Information Retrieval',
    subject: 'NLP',
    category: '6. PLMs, LLMs & Applications',
    tier: 'enhanced',
    vizEngine: 'plot',
    prerequisites: ['nlp-bow-tfidf', 'nlp-plm-llm'],
    comedyConcept: 'Supervised Sequence Classification & Cosine Ranking',
    description: 'Polarity classification, BM25/dense retrieval ranking, and precision/recall evaluation.',
  },
  {
    id: 'nlp-sum-qa',
    codeAvailable: false,
    title: 'Text Summarization & Question Answering',
    subject: 'NLP',
    category: '6. PLMs, LLMs & Applications',
    tier: 'advanced',
    vizEngine: 'nlp',
    prerequisites: ['nlp-plm-llm'],
    comedyConcept: 'Extractive/Abstractive Summarization & Span QA',
    description: 'Extractive vs. abstractive summarization and span/generative QA pipelines.',
  },
];

// ── Helper Functions ──

function topoSortSubject(mods: ModuleDefinition[]): ModuleDefinition[] {
  const byId = new Map(mods.map((m, idx) => [m.id, { mod: m, order: idx }]));
  const inDegree = new Map<string, number>();
  const children = new Map<string, string[]>();

  for (const m of mods) {
    inDegree.set(m.id, 0);
    children.set(m.id, []);
  }
  for (const m of mods) {
    for (const pre of m.prerequisites) {
      if (byId.has(pre)) {
        inDegree.set(m.id, (inDegree.get(m.id) ?? 0) + 1);
        children.get(pre)!.push(m.id);
      }
    }
  }

  const ready = mods.filter((m) => (inDegree.get(m.id) ?? 0) === 0);
  const sorted: ModuleDefinition[] = [];
  const visited = new Set<string>();

  while (ready.length > 0) {
    ready.sort((a, b) => (byId.get(a.id)?.order ?? 0) - (byId.get(b.id)?.order ?? 0));
    const current = ready.shift()!;
    if (visited.has(current.id)) continue;
    visited.add(current.id);
    sorted.push(current);

    for (const nextId of children.get(current.id) ?? []) {
      const deg = (inDegree.get(nextId) ?? 1) - 1;
      inDegree.set(nextId, deg);
      if (deg <= 0 && !visited.has(nextId)) {
        const entry = byId.get(nextId);
        if (entry) ready.push(entry.mod);
      }
    }
  }

  for (const m of mods) {
    if (!visited.has(m.id)) sorted.push(m);
  }
  return sorted;
}

export function getSubjectModules(subject: SubjectKey): ModuleDefinition[] {
  return topoSortSubject(MODULE_REGISTRY.filter((m) => m.subject === subject));
}

export function getSubjectCategories(subject: SubjectKey): { category: string; modules: ModuleDefinition[] }[] {
  const map = new Map<string, ModuleDefinition[]>();
  for (const mod of getSubjectModules(subject)) {
    const arr = map.get(mod.category) ?? [];
    arr.push(mod);
    map.set(mod.category, arr);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => {
      const na = parseInt(a, 10);
      const nb = parseInt(b, 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
      return a.localeCompare(b);
    })
    .map(([category, modules]) => ({ category, modules }));
}

export function getModule(id: string): ModuleDefinition | undefined {
  return MODULE_REGISTRY.find((m) => m.id === id);
}

export function getModulesByTier(
  subject: SubjectKey,
  tier: 'basic' | 'enhanced' | 'advanced'
): ModuleDefinition[] {
  return MODULE_REGISTRY.filter((m) => m.subject === subject && m.tier === tier);
}

export function getCoreModuleCount(subject: SubjectKey): number {
  return MODULE_REGISTRY.filter(
    (m) => m.subject === subject && (m.tier === 'basic' || m.tier === 'enhanced')
  ).length;
}

export const FLAGSHIP_MODULE_IDS = [
  'dsa-linked-list',
  'dsa-hashing',
  'nlp-tokenization',
  'nlp-embeddings',
  'ai-search',
  'ai-gradient-descent',
] as const;
