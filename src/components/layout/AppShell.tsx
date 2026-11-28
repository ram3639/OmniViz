/**
 * src/components/layout/AppShell.tsx
 * ──────────────────────────────────
 * Root layout wrapper for authenticated pages. Renders the collapsible
 * Sidebar (subject/module navigation), Header (user info, settings, logout),
 * and an optional BottomNav (view tab switcher on module pages).
 * Children render in the main content area with scrollable overflow.
 */

import { useState } from 'react';
import Header from './Header';
import Sidebar from './Sidebar';

interface AppShellProps {
  children: React.ReactNode;
  /** Currently selected subject for header tab highlighting */
  activeSubject?: 'DSA' | 'NLP' | 'AI';
  /** Callback when a subject tab is clicked in the header */
  onSubjectChange?: (subject: 'DSA' | 'NLP' | 'AI') => void;
}

export default function AppShell({ children, activeSubject, onSubjectChange }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="app-shell">
      <Header activeSubject={activeSubject} onSubjectChange={onSubjectChange} />
      <div className="app-body">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
        <main className="app-content">
          {children}
        </main>
      </div>

      <style>{`
        .app-shell {
          display: flex;
          flex-direction: column;
          height: 100vh;
          overflow: hidden;
        }
        .app-body {
          display: flex;
          flex: 1;
          overflow: hidden;
        }
        .app-content {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
        }
      `}</style>
    </div>
  );
}
