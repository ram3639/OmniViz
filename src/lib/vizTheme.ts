/**
 * src/lib/vizTheme.ts
 * ───────────────────
 * Shared theme-aware color palettes for all 4 Canvas visualization engines.
 * Provides distinct semantic colors for Compare, Swap, Track/Active, Frontier, and Sorted.
 */

import type { AppTheme } from '../stores/settingsStore';

export interface VizPalette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  stroke: string;
  text: string;
  muted: string;
  accent: string;     // Active Tracking / Visit (Crimson)
  compare: string;    // Comparing elements (Amber)
  swap: string;       // Swapping elements (Sky Cyan)
  frontier: string;   // Queued / Search window (Violet)
  success: string;    // Sorted / Path / Verified (Emerald)
  error: string;
  grid: string;
  edge: string;
  wall: string;
}

export function getVizPalette(theme: AppTheme): VizPalette {
  if (theme === 'projector') {
    return {
      bg: '#ffffff',
      surface: '#f4f4f4',
      surfaceAlt: '#e4e4e4',
      stroke: '#080808',
      text: '#080808',
      muted: '#2a2a2a',
      accent: '#e10600',
      compare: '#b45309',
      swap: '#0284c7',
      frontier: '#7c3aed',
      success: '#0f766e',
      error: '#e10600',
      grid: '#d4d4d4',
      edge: '#080808',
      wall: '#2a2a2a',
    };
  }

  return {
    bg: '#080808',
    surface: '#141414',
    surfaceAlt: '#1e1e1e',
    stroke: '#6e6c6b',
    text: '#cdcbca',
    muted: '#9e9c9b',
    accent: '#d41514',
    compare: '#f59e0b',
    swap: '#0ea5e9',
    frontier: '#a855f7',
    success: '#22c55e',
    error: '#d41514',
    grid: '#202020',
    edge: '#a3a1a0',
    wall: '#3a3a3a',
  };
}
