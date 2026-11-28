/**
 * src/styles/theme.ts
 * ───────────────────
 * TypeScript theme token constants mirroring CSS custom properties.
 * Used for inline styles and JavaScript-driven theming where CSS
 * variables aren't directly accessible (e.g., Canvas rendering).
 */

export const theme = {
  colors: {
    bgPrimary: '#0f1117',
    bgSecondary: '#1a1d27',
    bgTertiary: '#242837',
    bgHover: '#2d3148',
    textPrimary: '#e8eaed',
    textSecondary: '#9aa0b0',
    textTertiary: '#636980',
    accentPrimary: '#60a5fa',
    accentSuccess: '#34d399',
    accentWarning: '#fbbf24',
    accentError: '#f87171',
    border: '#2d3148',
  },
  radius: {
    sm: '6px',
    md: '10px',
    lg: '16px',
    full: '9999px',
  },
  sizing: {
    sidebarWidth: 260,
    headerHeight: 56,
    bottomNavHeight: 48,
  },
} as const;

export type Theme = typeof theme;
