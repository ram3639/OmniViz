/**
 * src/hooks/useLowSpec.ts
 * ───────────────────────
 * Hook that adapts rendering behavior based on Low-Spec Mode setting.
 * When enabled: caps animation to 30fps, reduces max VIZ_FRAME context,
 * disables backdrop-filter effects, and suggests Cloud API fallback.
 * Reads from the global settingsStore.
 */

import { useMemo } from 'react';
import { useSettingsStore } from '../stores/settingsStore';

/** Performance settings derived from Low-Spec Mode toggle */
export interface LowSpecConfig {
  /** Maximum frames per second for animations */
  targetFps: number;
  /** Milliseconds per frame (1000 / targetFps) */
  frameInterval: number;
  /** Maximum VIZ_FRAME context window for AI */
  maxContextTokens: number;
  /** Whether to show backdrop-filter effects */
  enableBlur: boolean;
  /** Whether to suggest cloud API over local model */
  preferCloudApi: boolean;
  /** Maximum VIZ_FRAME history to keep in memory */
  maxFrameHistory: number;
  /** Whether low-spec mode is active */
  isLowSpec: boolean;
}

/**
 * Returns performance configuration based on the low-spec mode setting.
 * Components should use these values instead of hardcoded constants.
 */
export function useLowSpec(): LowSpecConfig {
  const lowSpecMode = useSettingsStore((s) => s.lowSpecMode);

  return useMemo((): LowSpecConfig => {
    if (lowSpecMode) {
      return {
        targetFps: 30,
        frameInterval: 33.33,
        maxContextTokens: 2048,
        enableBlur: false,
        preferCloudApi: true,
        maxFrameHistory: 200,
        isLowSpec: true,
      };
    }

    return {
      targetFps: 60,
      frameInterval: 16.67,
      maxContextTokens: 4096,
      enableBlur: true,
      preferCloudApi: false,
      maxFrameHistory: 1000,
      isLowSpec: false,
    };
  }, [lowSpecMode]);
}
