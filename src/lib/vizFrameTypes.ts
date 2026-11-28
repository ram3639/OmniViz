/**
 * src/lib/vizFrameTypes.ts
 * ────────────────────────
 * TypeScript type definitions for the [VIZ_FRAME] IPC contract.
 * This is the single source of truth for the data shape flowing from
 * Rust stdout parser → React state → Canvas renderers.
 *
 * Every visualization frame carries:
 *   - step: sequential frame number
 *   - line: source code line that produced this frame
 *   - engine: which canvas engine should render it
 *   - action: what operation to animate
 *   - payload: engine-specific data
 *   - mascot_state: optional character emotion trigger
 *   - caption: optional explanation text overlay
 */

/** Which visualization engine renders this frame */
export type VizEngine = 'linear' | 'graph' | 'nlp' | 'plot';

/** Mascot character emotional states */
export type MascotState = 'idle' | 'thinking' | 'excited' | 'sweating' | 'facepalm' | 'cheering';

/** Core VIZ_FRAME structure — the universal IPC contract */
export interface VizFrame {
  step: number;
  line: number;
  engine: VizEngine;
  action: string;
  payload: Record<string, unknown>;
  mascot_state?: MascotState;
  caption?: string;
}

/** Linear engine payload types (arrays, stacks, queues, linked lists) */
export interface LinearPayload {
  indices?: number[];
  values?: (number | string)[];
  index?: number;
  value?: number | string;
  color?: string;
  label?: string;
  from?: number | string;
  to?: number | string;
}

/** Graph/Tree engine payload types */
export interface GraphPayload {
  node_id?: string | number;
  from?: string | number;
  to?: string | number;
  weight?: number;
  color?: string;
  path?: (string | number)[];
  direction?: 'left' | 'right';
}

/** NLP engine payload types */
export interface NLPPayload {
  tokens?: string[];
  token_idx?: number;
  pair_indices?: [number, number];
  result?: string;
  weight?: number;
  x?: number;
  y?: number;
  similarity?: number;
  token_a?: string;
  token_b?: string;
}

/** Plot/Neural engine payload types */
export interface PlotPayload {
  x?: number;
  y?: number;
  label?: string;
  epoch?: number;
  loss?: number;
  gradient?: number;
  layer?: number;
  neuron_index?: number;
  activation?: number;
  old_weight?: number;
  new_weight?: number;
}
