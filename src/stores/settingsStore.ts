/**
 * src/stores/settingsStore.ts
 * ───────────────────────────
 * Zustand store for application settings.
 * Manages theme preference, low-spec mode toggle,
 * preferred programming language, and animation speed.
 * Settings persist to SQLite app_config via Tauri commands.
 */

import { create } from 'zustand';

interface SettingsState {
  /** Current theme: 'dark' or 'projector' (light) */
  theme: 'dark' | 'projector';
  /** Low-spec mode: caps FPS, reduces context, disables effects */
  lowSpecMode: boolean;
  /** Preferred programming language for drills */
  preferredLanguage: 'python' | 'c' | 'cpp' | 'java';
  /** Default animation speed multiplier */
  animationSpeed: number;

  // Actions
  setTheme: (theme: 'dark' | 'projector') => void;
  toggleLowSpecMode: () => void;
  setPreferredLanguage: (lang: 'python' | 'c' | 'cpp' | 'java') => void;
  setAnimationSpeed: (speed: number) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  theme: 'dark',
  lowSpecMode: false,
  preferredLanguage: 'python',
  animationSpeed: 1,

  setTheme: (theme) => {
    // Toggle CSS class on body for theme switching
    if (theme === 'projector') {
      document.body.classList.add('theme-projector');
    } else {
      document.body.classList.remove('theme-projector');
    }
    set({ theme });
  },

  toggleLowSpecMode: () =>
    set((state) => ({ lowSpecMode: !state.lowSpecMode })),

  setPreferredLanguage: (lang) => set({ preferredLanguage: lang }),

  setAnimationSpeed: (speed) => set({ animationSpeed: speed }),
}));
