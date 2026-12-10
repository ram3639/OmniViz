/**
 * src/styles/theme.ts
 * ───────────────────
 * Exported flat theme token sets for components and SVG/Canvas layers.
 * Strictly zero gradients; Dark (#080808 / #cdcbca / #d41514) and Projector (#ffffff / #080808 / #e10600).
 */

export const THEME = {
  dark: {
    bgPrimary: '#080808',
    bgSecondary: '#101010',
    bgTertiary: '#181818',
    textPrimary: '#cdcbca',
    textSecondary: '#a3a1a0',
    textTertiary: '#7a7877',
    accent: '#d41514',
    accentHover: '#f02827',
    border: '#2a2a2a',
    success: '#22c55e',
    warning: '#f59e0b',
    error: '#d41514',
  },
  projector: {
    bgPrimary: '#ffffff',
    bgSecondary: '#f4f4f4',
    bgTertiary: '#e6e6e6',
    textPrimary: '#080808',
    textSecondary: '#2a2a2a',
    textTertiary: '#4a4a4a',
    accent: '#e10600',
    accentHover: '#b50500',
    border: '#2a2a2a',
    success: '#0f766e',
    warning: '#b45309',
    error: '#e10600',
  },
} as const;
