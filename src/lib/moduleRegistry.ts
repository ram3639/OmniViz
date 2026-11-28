/**
 * src/lib/moduleRegistry.ts
 * ─────────────────────────
 * Static registry of all curriculum modules across DSA, NLP, and AI.
 * Maps module IDs to metadata: title, subject, tier, viz engine,
 * prerequisites, comedy concept name, and paths to content JSON files.
 * Used by Sidebar, Dashboard, and ModulePage to look up module info.
 */

import type { VizEngine } from './vizFrameTypes';

/** Full definition of a curriculum module */
export interface ModuleDefinition {
  id: string;
  title: string;
  subject: 'DSA' | 'NLP' | 'AI';
  tier: 'basic' | 'enhanced' | 'advanced';
  vizEngine: VizEngine;
  prerequisites: string[];
  comedyConcept: string;
  contentPath: string;
  description: string;
}

/** All curriculum modules — the master registry */
export const MODULE_REGISTRY: ModuleDefinition[] = [
  // ═══════════════════════════════════════════
  // DSA Modules
  // ═══════════════════════════════════════════
  {
    id: 'dsa-arrays',
    title: 'Arrays',
    subject: 'DSA',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: [],
    comedyConcept: 'Array Apartment Building',
    contentPath: 'content/dsa/arrays/',
    description: 'Indexed sequential data storage, traversal, and manipulation.',
  },
  {
    id: 'dsa-linked-list',
    title: 'Linked Lists',
    subject: 'DSA',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-arrays'],
    comedyConcept: 'Linked List Treasure Hunt',
    contentPath: 'content/dsa/linked-list/',
    description: 'Dynamic node-based data structure with pointer traversal.',
  },
  {
    id: 'dsa-stacks-queues',
    title: 'Stacks & Queues',
    subject: 'DSA',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-arrays'],
    comedyConcept: 'Stack Overflow Pancake Chef',
    contentPath: 'content/dsa/stacks-queues/',
    description: 'LIFO and FIFO data structures for ordered processing.',
  },
  {
    id: 'dsa-recursion',
    title: 'Recursion',
    subject: 'DSA',
    tier: 'basic',
    vizEngine: 'linear',
    prerequisites: ['dsa-stacks-queues'],
    comedyConcept: 'Recursive Russian Dolls',
    contentPath: 'content/dsa/recursion/',
    description: 'Self-referencing function calls, base cases, and call stacks.',
  },
  {
    id: 'dsa-hashing',
    title: 'Hashing',
    subject: 'DSA',
    tier: 'enhanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-linked-list'],
    comedyConcept: 'Hashing Club Bouncer',
    contentPath: 'content/dsa/hashing/',
    description: 'Hash functions, collision resolution (chaining, probing).',
  },
  {
    id: 'dsa-trees',
    title: 'Trees (BST, AVL)',
    subject: 'DSA',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-recursion'],
    comedyConcept: 'BST Family Tree',
    contentPath: 'content/dsa/trees/',
    description: 'Binary search trees, AVL balancing, traversals.',
  },
  {
    id: 'dsa-graphs',
    title: 'Graphs (BFS/DFS, Dijkstra)',
    subject: 'DSA',
    tier: 'enhanced',
    vizEngine: 'graph',
    prerequisites: ['dsa-stacks-queues'],
    comedyConcept: 'Dijkstra Scooter Courier',
    contentPath: 'content/dsa/graphs/',
    description: 'Graph representations, traversals, shortest paths.',
  },
  {
    id: 'dsa-sorting',
    title: 'Sorting Algorithms',
    subject: 'DSA',
    tier: 'enhanced',
    vizEngine: 'linear',
    prerequisites: ['dsa-arrays', 'dsa-recursion'],
    comedyConcept: 'Sorting Dance-Off',
    contentPath: 'content/dsa/sorting/',
    description: 'Bubble, Selection, Merge, Quick Sort with comparisons.',
  },

  // ═══════════════════════════════════════════
  // NLP Modules
  // ═══════════════════════════════════════════
  {
    id: 'nlp-text-cleaning',
    title: 'Text Cleaning & Regex',
    subject: 'NLP',
    tier: 'basic',
    vizEngine: 'nlp',
    prerequisites: [],
    comedyConcept: 'Text Laundromat',
    contentPath: 'content/nlp/text-cleaning/',
    description: 'Preprocessing: lowercasing, punctuation removal, regex patterns.',
  },
  {
    id: 'nlp-tokenization',
    title: 'Tokenization (Word/BPE)',
    subject: 'NLP',
    tier: 'basic',
    vizEngine: 'nlp',
    prerequisites: ['nlp-text-cleaning'],
    comedyConcept: 'Token Chop-Shop',
    contentPath: 'content/nlp/tokenization/',
    description: 'Word-level, subword (BPE), and character tokenization.',
  },
  {
    id: 'nlp-bow-tfidf',
    title: 'BoW & TF-IDF',
    subject: 'NLP',
    tier: 'basic',
    vizEngine: 'nlp',
    prerequisites: ['nlp-tokenization'],
    comedyConcept: 'Word Frequency Scoreboard',
    contentPath: 'content/nlp/bow-tfidf/',
    description: 'Bag of Words and Term Frequency-Inverse Document Frequency.',
  },
  {
    id: 'nlp-embeddings',
    title: 'Word Embeddings',
    subject: 'NLP',
    tier: 'enhanced',
    vizEngine: 'plot',
    prerequisites: ['nlp-tokenization'],
    comedyConcept: 'Embedding Nightclub',
    contentPath: 'content/nlp/embeddings/',
    description: 'Word2Vec, cosine similarity, vector arithmetic (King-Queen).',
  },
  {
    id: 'nlp-attention',
    title: 'Self-Attention Mechanism',
    subject: 'NLP',
    tier: 'enhanced',
    vizEngine: 'nlp',
    prerequisites: ['nlp-embeddings'],
    comedyConcept: 'Attention Stage Spotlights',
    contentPath: 'content/nlp/attention/',
    description: 'Query/Key/Value, attention weights, multi-head attention.',
  },
  {
    id: 'nlp-transformers',
    title: 'Transformers Overview',
    subject: 'NLP',
    tier: 'enhanced',
    vizEngine: 'nlp',
    prerequisites: ['nlp-attention'],
    comedyConcept: 'Transformer Assembly Line',
    contentPath: 'content/nlp/transformers/',
    description: 'Encoder-decoder architecture, positional encoding, BERT/GPT.',
  },

  // ═══════════════════════════════════════════
  // AI Modules
  // ═══════════════════════════════════════════
  {
    id: 'ai-agents',
    title: 'Intelligent Agents',
    subject: 'AI',
    tier: 'basic',
    vizEngine: 'graph',
    prerequisites: [],
    comedyConcept: 'Robot Butler',
    contentPath: 'content/ai/agents/',
    description: 'Agent types, PEAS, environment properties.',
  },
  {
    id: 'ai-search',
    title: 'A* Search',
    subject: 'AI',
    tier: 'basic',
    vizEngine: 'graph',
    prerequisites: ['ai-agents'],
    comedyConcept: 'A* Cheese-Radar Robot',
    contentPath: 'content/ai/a-star/',
    description: 'BFS, DFS, heuristic search, A* algorithm.',
  },
  {
    id: 'ai-csp',
    title: 'Constraint Satisfaction',
    subject: 'AI',
    tier: 'basic',
    vizEngine: 'graph',
    prerequisites: ['ai-search'],
    comedyConcept: 'Sudoku Detective',
    contentPath: 'content/ai/csp/',
    description: 'CSP formulation, backtracking, arc consistency.',
  },
  {
    id: 'ai-gradient-descent',
    title: 'Gradient Descent',
    subject: 'AI',
    tier: 'enhanced',
    vizEngine: 'plot',
    prerequisites: ['ai-search'],
    comedyConcept: 'Blindfolded Mountain Hiker',
    contentPath: 'content/ai/gradient-descent/',
    description: 'Loss functions, learning rate, convergence, local minima.',
  },
  {
    id: 'ai-neural-nets',
    title: 'Neural Net Forward/Backprop',
    subject: 'AI',
    tier: 'enhanced',
    vizEngine: 'plot',
    prerequisites: ['ai-gradient-descent'],
    comedyConcept: 'Neural Network Factory',
    contentPath: 'content/ai/neural-nets/',
    description: 'Perceptrons, activation functions, backpropagation.',
  },
  {
    id: 'ai-overfitting',
    title: 'Overfitting vs. Underfitting',
    subject: 'AI',
    tier: 'enhanced',
    vizEngine: 'plot',
    prerequisites: ['ai-neural-nets'],
    comedyConcept: 'Overfitting Tailor',
    contentPath: 'content/ai/overfitting/',
    description: 'Bias-variance tradeoff, regularization, cross-validation.',
  },
];

// ── Helper Functions ──

/** Get all modules for a subject */
export function getSubjectModules(subject: 'DSA' | 'NLP' | 'AI'): ModuleDefinition[] {
  return MODULE_REGISTRY.filter((m) => m.subject === subject);
}

/** Get a single module by ID */
export function getModule(id: string): ModuleDefinition | undefined {
  return MODULE_REGISTRY.find((m) => m.id === id);
}

/** Get modules by tier within a subject */
export function getModulesByTier(
  subject: 'DSA' | 'NLP' | 'AI',
  tier: 'basic' | 'enhanced' | 'advanced'
): ModuleDefinition[] {
  return MODULE_REGISTRY.filter((m) => m.subject === subject && m.tier === tier);
}

/** Count core (basic + enhanced) modules for a subject */
export function getCoreModuleCount(subject: 'DSA' | 'NLP' | 'AI'): number {
  return MODULE_REGISTRY.filter(
    (m) => m.subject === subject && (m.tier === 'basic' || m.tier === 'enhanced')
  ).length;
}

/** Get the 6 P0 flagship module IDs */
export const FLAGSHIP_MODULE_IDS = [
  'dsa-linked-list',
  'dsa-hashing',
  'nlp-tokenization',
  'nlp-embeddings',
  'ai-search',
  'ai-gradient-descent',
] as const;
