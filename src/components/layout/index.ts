/**
 * src/components/layout/index.ts
 * ──────────────────────────────
 * Barrel export for layout components. Provides a single import point
 * for AppShell, Header, Sidebar, and BottomNav.
 */

export { default as AppShell } from './AppShell';
export { default as Header } from './Header';
export { default as Sidebar } from './Sidebar';
export { default as BottomNav } from './BottomNav';
export type { ViewTab } from './BottomNav';
