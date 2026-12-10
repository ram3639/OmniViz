/**
 * src/components/viz/MascotRive.tsx
 * ─────────────────────────────────
 * Placeholder mascot character component. For P0, renders a simple
 * SVG character with expression changes based on the `mascot_state`
 * field from the current VIZ_FRAME.
 *
 * States: idle → thinking → excited → sweating → facepalm → cheering
 *
 * Positioned as a floating overlay in the bottom-right corner of the
 * VizCanvas. Full Rive (.riv) animation integration planned for P1.
 */

import { AlertTriangle, Award, Bot, Brain, Sparkles, XOctagon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { MascotState } from '../../lib/vizFrameTypes';

const MASCOT_EXPRESSIONS: Record<MascotState, { icon: ReactNode; label: string; color: string }> = {
  idle: { icon: <Bot size={22} />, label: 'Ready!', color: 'var(--text-tertiary)' },
  thinking: { icon: <Brain size={22} />, label: 'Hmm...', color: 'var(--accent-info)' },
  excited: { icon: <Sparkles size={22} />, label: 'Nice!', color: 'var(--accent-success)' },
  sweating: { icon: <AlertTriangle size={22} />, label: 'Uh oh...', color: 'var(--accent-warning)' },
  facepalm: { icon: <XOctagon size={22} />, label: 'Oops!', color: 'var(--accent-warning)' },
  cheering: { icon: <Award size={22} />, label: 'Awesome!', color: 'var(--accent-success)' },
};

interface MascotRiveProps {
  state: MascotState;
  /** Whether to show the mascot */
  visible?: boolean;
}

export default function MascotRive({ state = 'idle', visible = true }: MascotRiveProps) {
  if (!visible) return null;

  const expression = MASCOT_EXPRESSIONS[state] ?? MASCOT_EXPRESSIONS.idle;

  return (
    <div className="mascot-container">
      <div className="mascot-emoji" style={{ color: expression.color }}>
        {expression.icon}
      </div>
      <span className="mascot-label" style={{ color: expression.color }}>
        {expression.label}
      </span>

      <style>{`
        .mascot-container {
          position: absolute;
          bottom: 50px;
          right: 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          z-index: 5;
          pointer-events: none;
          animation: mascot-bounce 0.3s ease-out;
        }
        @keyframes mascot-bounce {
          0% { transform: scale(0.8); opacity: 0; }
          50% { transform: scale(1.1); }
          100% { transform: scale(1); opacity: 1; }
        }
        .mascot-emoji {
          font-size: 2.5rem;
          filter: drop-shadow(0 2px 8px rgba(0,0,0,0.5));
        }
        .mascot-label {
          font-size: 0.7rem;
          font-weight: 600;
          background: var(--bg-secondary);
          padding: 2px 8px;
          border-radius: var(--radius-full);
          border: 1px solid var(--border-primary);
        }
      `}</style>
    </div>
  );
}
