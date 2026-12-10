/**
 * src/components/studio/CustomInputEditor.tsx
 * ───────────────────────────────────────────
 * Input editor for the Custom Algorithm Studio.
 * Provides mode tabs (Array | Graph | Text | Points) with appropriate
 * input UIs. All modes produce a string passed as stdin to the code runner.
 */

import { useState, type ReactNode } from 'react';
import { BarChart3, ChevronDown, ChevronRight, FileText, GitBranch, MapPin } from 'lucide-react';

type InputMode = 'array' | 'graph' | 'text' | 'points';

interface CustomInputEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const MODE_LABELS: Record<InputMode, { label: string; icon: ReactNode }> = {
  array: { label: 'Array', icon: <BarChart3 size={12} /> },
  graph: { label: 'Graph', icon: <GitBranch size={12} /> },
  text: { label: 'Text', icon: <FileText size={12} /> },
  points: { label: 'Points', icon: <MapPin size={12} /> },
};

const PLACEHOLDERS: Record<InputMode, string> = {
  array: 'Enter comma-separated values: 5, 3, 8, 1, 9, 2, 7',
  graph: 'Enter adjacency list:\n0: 1, 2\n1: 0, 3\n2: 0\n3: 1',
  text: 'Enter custom text input...',
  points: 'Enter x,y pairs (one per line):\n0.5, 1.2\n3.0, 4.5\n-1.0, 2.3',
};

export default function CustomInputEditor({
  value,
  onChange,
}: CustomInputEditorProps) {
  const [mode, setMode] = useState<InputMode>('text');
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div
      style={{
        borderTop: '1px solid var(--border-primary)',
        background: 'var(--bg-secondary)',
      }}
    >
      {/* Header with mode tabs */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '2px',
          padding: '4px 8px',
          borderBottom: isExpanded
            ? '1px solid var(--border-primary)'
            : 'none',
        }}
      >
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          style={{
            padding: '4px 10px',
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            fontSize: '0.78rem',
            cursor: 'pointer',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />} Input
        </button>

        {isExpanded && (
          <div style={{ display: 'flex', gap: '2px', marginLeft: '8px' }}>
            {(Object.keys(MODE_LABELS) as InputMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{
                  padding: '3px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none',
                  background:
                    mode === m ? 'var(--accent-primary)' : 'transparent',
                  color:
                    mode === m ? '#fff' : 'var(--text-secondary)',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  fontWeight: mode === m ? 600 : 400,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                {MODE_LABELS[m].icon}
                <span>{MODE_LABELS[m].label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Input area */}
      {isExpanded && (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={PLACEHOLDERS[mode]}
          rows={4}
          style={{
            width: '100%',
            padding: '10px 14px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)',
            border: 'none',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.82rem',
            resize: 'vertical',
            outline: 'none',
            lineHeight: 1.5,
            boxSizing: 'border-box',
          }}
        />
      )}
    </div>
  );
}
