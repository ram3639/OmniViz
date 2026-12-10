/**
 * src/stores/settingsStore.ts
 * ───────────────────────────
 * Zustand store for application settings.
 * Supports 2 explicit flat high-contrast visual modes:
 *   - 'dark'      : Obsidian Black (#080808), Chrome Silver (#cdcbca), Crimson Highlight (#d41514)
 *   - 'projector' : Classroom Chalk White (#ffffff), Obsidian Ink (#080808), Signal Red Highlight (#e10600)
 */

import { create } from 'zustand';

export type AppTheme = 'dark' | 'projector';

const THEME_STORAGE_KEY = 'omniviz_theme';

function applyThemeClass(theme: AppTheme) {
  if (typeof document === 'undefined') return;
  document.body.classList.remove('theme-dark', 'theme-light', 'theme-projector');
  document.body.classList.add(`theme-${theme}`);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota errors
  }
}

function getInitialTheme(): AppTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'projector') {
      applyThemeClass(saved);
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  applyThemeClass('dark');
  return 'dark';
}

interface SettingsState {
  theme: AppTheme;
  lowSpecMode: boolean;
  preferredLanguage: 'python' | 'c' | 'cpp' | 'java';
  animationSpeed: number;

  setTheme: (theme: AppTheme) => void;
  toggleLowSpecMode: () => void;
  setPreferredLanguage: (lang: 'python' | 'c' | 'cpp' | 'java') => void;
  setAnimationSpeed: (speed: number) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  theme: getInitialTheme(),
  lowSpecMode: false,
  preferredLanguage: 'python',
  animationSpeed: 1,

  setTheme: (theme) => {
    applyThemeClass(theme);
    set({ theme });
  },

  toggleLowSpecMode: () =>
    set((state) => ({ lowSpecMode: !state.lowSpecMode })),

  setPreferredLanguage: (lang) => set({ preferredLanguage: lang }),

  setAnimationSpeed: (speed) => set({ animationSpeed: speed }),
}));
