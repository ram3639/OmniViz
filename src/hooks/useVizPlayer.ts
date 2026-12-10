/**
 * src/hooks/useVizPlayer.ts
 * ─────────────────────────
 * React hook managing VIZ_FRAME playback state machine.
 * Accepts a VizFrame[] array and exposes: play, pause, stepForward,
 * stepBack, setSpeed (0.25x–4x), seekToFrame, currentFrame, isPlaying.
 * Drives the VizCanvas and VizControls components.
 * Uses requestAnimationFrame for smooth 60fps playback.
 *
 * State machine:
 *   STOPPED → (play) → PLAYING → (pause) → PAUSED
 *   PAUSED  → (play) → PLAYING
 *   PLAYING → (end of frames) → STOPPED
 *   Any     → (seekToFrame) → PAUSED at target frame
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import type { VizFrame } from '../lib/vizFrameTypes';

export type PlaybackState = 'stopped' | 'playing' | 'paused';

/** Speed options available for playback (multipliers) */
export const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 4] as const;

/** Default ms per frame at 1x speed (readable teaching cadence) */
const BASE_FRAME_MS = 1250;

interface UseVizPlayerReturn {
  /** Current playback state */
  state: PlaybackState;
  /** Index of the current frame being displayed */
  currentFrameIndex: number;
  /** The current VizFrame object (or null if no frames) */
  currentFrame: VizFrame | null;
  /** Total number of frames in the loaded sequence */
  totalFrames: number;
  /** Current playback speed multiplier */
  speed: number;
  /** Progress as percentage (0-100) */
  progress: number;

  // Actions
  /** Load a new frame sequence (resets to frame 0, stopped) */
  loadFrames: (frames: VizFrame[]) => void;
  /** Atomically load frames and start playback from frame 0 */
  loadAndPlay: (frames: VizFrame[]) => void;
  /** Start or resume playback */
  play: () => void;
  /** Pause playback */
  pause: () => void;
  /** Toggle play/pause */
  togglePlayPause: () => void;
  /** Step forward one frame (pauses if playing) */
  stepForward: () => void;
  /** Step backward one frame (pauses if playing) */
  stepBack: () => void;
  /** Jump to a specific frame index (pauses playback) */
  seekToFrame: (index: number) => void;
  /** Set playback speed multiplier */
  setSpeed: (speed: number) => void;
  /** Reset to frame 0, stopped */
  reset: () => void;
}

export function useVizPlayer(): UseVizPlayerReturn {
  const [frames, setFrames] = useState<VizFrame[]>([]);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [state, setState] = useState<PlaybackState>('stopped');
  const [speed, setSpeedState] = useState(1);

  // Refs for animation loop (avoid stale closures)
  const framesRef = useRef<VizFrame[]>([]);
  const indexRef = useRef(0);
  const speedRef = useRef(1);
  const stateRef = useRef<PlaybackState>('stopped');
  const animFrameRef = useRef<number | null>(null);
  const lastTickRef = useRef(0);

  // Keep refs in sync with state
  useEffect(() => { framesRef.current = frames; }, [frames]);
  useEffect(() => { indexRef.current = currentFrameIndex; }, [currentFrameIndex]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { stateRef.current = state; }, [state]);

  /** Animation loop using requestAnimationFrame */
  const tick = useCallback((timestamp: number) => {
    if (stateRef.current !== 'playing') return;

    const elapsed = timestamp - lastTickRef.current;
    const interval = BASE_FRAME_MS / speedRef.current;

    if (elapsed >= interval) {
      const nextIndex = indexRef.current + 1;

      if (nextIndex >= framesRef.current.length) {
        // Reached the end — stop
        setState('stopped');
        stateRef.current = 'stopped';
        animFrameRef.current = null;
        return;
      }

      setCurrentFrameIndex(nextIndex);
      indexRef.current = nextIndex;
      lastTickRef.current = timestamp;
    }

    animFrameRef.current = requestAnimationFrame(tick);
  }, []);

  /** Start or resume playback */
  const play = useCallback(() => {
    if (framesRef.current.length === 0) return;

    // If stopped and at end, reset to beginning
    if (stateRef.current === 'stopped' && indexRef.current >= framesRef.current.length - 1) {
      setCurrentFrameIndex(0);
      indexRef.current = 0;
    }

    setState('playing');
    stateRef.current = 'playing';
    lastTickRef.current = performance.now();
    animFrameRef.current = requestAnimationFrame(tick);
  }, [tick]);

  /** Pause playback */
  const pause = useCallback(() => {
    setState('paused');
    stateRef.current = 'paused';
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  /** Toggle play/pause */
  const togglePlayPause = useCallback(() => {
    if (stateRef.current === 'playing') {
      pause();
    } else {
      play();
    }
  }, [play, pause]);

  /** Step forward one frame */
  const stepForward = useCallback(() => {
    pause();
    const nextIndex = Math.min(indexRef.current + 1, framesRef.current.length - 1);
    setCurrentFrameIndex(nextIndex);
    indexRef.current = nextIndex;
  }, [pause]);

  /** Step backward one frame */
  const stepBack = useCallback(() => {
    pause();
    const prevIndex = Math.max(indexRef.current - 1, 0);
    setCurrentFrameIndex(prevIndex);
    indexRef.current = prevIndex;
  }, [pause]);

  /** Jump to a specific frame */
  const seekToFrame = useCallback((index: number) => {
    pause();
    const clamped = Math.max(0, Math.min(index, framesRef.current.length - 1));
    setCurrentFrameIndex(clamped);
    indexRef.current = clamped;
  }, [pause]);

  /** Set playback speed */
  const setSpeed = useCallback((newSpeed: number) => {
    setSpeedState(newSpeed);
    speedRef.current = newSpeed;
  }, []);

  /** Load new frames (resets everything) */
  const loadFrames = useCallback((newFrames: VizFrame[]) => {
    pause();
    setFrames(newFrames);
    framesRef.current = newFrames;
    setCurrentFrameIndex(0);
    indexRef.current = 0;
    setState('stopped');
    stateRef.current = 'stopped';
  }, [pause]);

  /** Atomically load frames and start playback from frame 0 */
  const loadAndPlay = useCallback((newFrames: VizFrame[]) => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setFrames(newFrames);
    framesRef.current = newFrames;
    setCurrentFrameIndex(0);
    indexRef.current = 0;
    if (newFrames.length === 0) {
      setState('stopped');
      stateRef.current = 'stopped';
      return;
    }
    setState('playing');
    stateRef.current = 'playing';
    lastTickRef.current = performance.now();
    animFrameRef.current = requestAnimationFrame(tick);
  }, [tick]);

  /** Reset to beginning */
  const reset = useCallback(() => {
    pause();
    setCurrentFrameIndex(0);
    indexRef.current = 0;
    setState('stopped');
    stateRef.current = 'stopped';
  }, [pause]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  return {
    state,
    currentFrameIndex,
    currentFrame: frames[currentFrameIndex] ?? null,
    totalFrames: frames.length,
    speed,
    progress: frames.length > 0 ? (currentFrameIndex / (frames.length - 1)) * 100 : 0,

    loadFrames,
    loadAndPlay,
    play,
    pause,
    togglePlayPause,
    stepForward,
    stepBack,
    seekToFrame,
    setSpeed,
    reset,
  };
}
