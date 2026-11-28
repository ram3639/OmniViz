/**
 * src/components/editor/LanguageSelector.tsx
 * ──────────────────────────────────────────
 * Dropdown component to switch between Python, C, C++, and Java.
 * Styled as a segmented button group matching the dark theme.
 */

import { LANGUAGES } from '../../lib/constants';

const LANG_LABELS: Record<string, { label: string; emoji: string }> = {
  python: { label: 'Python', emoji: '🐍' },
  c: { label: 'C', emoji: '©️' },
  cpp: { label: 'C++', emoji: '⚡' },
  java: { label: 'Java', emoji: '☕' },
};

interface LanguageSelectorProps {
  value: string;
  onChange: (lang: string) => void;
  disabled?: boolean;
}

export default function LanguageSelector({ value, onChange, disabled }: LanguageSelectorProps) {
  return (
    <div className="lang-selector">
      {LANGUAGES.map((lang) => {
        const info = LANG_LABELS[lang] ?? { label: lang, emoji: '📄' };
        return (
          <button
            key={lang}
            className={`lang-btn ${value === lang ? 'active' : ''}`}
            onClick={() => onChange(lang)}
            disabled={disabled}
            title={info.label}
          >
            <span className="lang-emoji">{info.emoji}</span>
            <span className="lang-label">{info.label}</span>
          </button>
        );
      })}

      <style>{`
        .lang-selector {
          display: flex;
          gap: 2px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-sm);
          padding: 2px;
        }
        .lang-btn {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 5px 10px;
          background: transparent;
          border: none;
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          font-size: 0.78rem;
          font-weight: 500;
          cursor: pointer;
          font-family: var(--font-sans);
          transition: all 0.15s;
        }
        .lang-btn:hover:not(:disabled) { color: var(--text-primary); background: var(--bg-hover); }
        .lang-btn.active {
          background: var(--bg-primary);
          color: var(--text-primary);
          font-weight: 600;
        }
        .lang-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .lang-emoji { font-size: 0.85rem; }
      `}</style>
    </div>
  );
}
