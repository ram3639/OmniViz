/**
 * src/components/layout/AppShell.tsx
 * ──────────────────────────────────
 * Main authenticated layout shell:
 *   - Subtle ReactiveBg across the workspace so screens never feel empty
 *   - Translucent frosted Header overlays cleanly over scrollable content
 *   - Hover Sidebar on left; centered main stage
 */

import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import ReactiveBg from '../common/ReactiveBg';

interface AppShellProps {
  children: React.ReactNode;
  activeSubject?: 'DSA' | 'NLP' | 'AI';
  onSubjectChange?: (subject: 'DSA' | 'NLP' | 'AI') => void;
}

export default function AppShell({ children, activeSubject, onSubjectChange }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { pathname } = useLocation();
  const hideBg = pathname.startsWith('/playground') || pathname.startsWith('/studio');

  return (
    <div className="app-shell">
      {!hideBg && <ReactiveBg subtle />}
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
          position: relative;
          display: flex;
          flex-direction: column;
          height: 100vh;
          overflow: hidden;
          background: transparent;
        }
        .app-body {
          position: relative;
          z-index: 2;
          display: flex;
          flex: 1;
          overflow: hidden;
        }
        .app-content {
          position: relative;
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
        }
      `}</style>
    </div>
  );
}
