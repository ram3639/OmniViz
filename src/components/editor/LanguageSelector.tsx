/**
 * src/components/editor/LanguageSelector.tsx
 * ──────────────────────────────────────────
 * Switch between allowed programming languages (Python only for AI/NLP;
 * Python, C, C++, Java for DSA).
 */

import { Code2, Coffee, Cpu, FileCode2, Terminal } from 'lucide-react';
import type { ReactNode } from 'react';
import { LANGUAGES } from '../../lib/constants';

const LANG_LABELS: Record<string, { label: string; icon: ReactNode }> = {
  python: { label: 'Python', icon: <Terminal size={13} /> },
  c: { label: 'C', icon: <Code2 size={13} /> },
  cpp: { label: 'C++', icon: <Cpu size={13} /> },
  java: { label: 'Java', icon: <Coffee size={13} /> },
};

interface LanguageSelectorProps {
  value: string;
  onChange: (lang: string) => void;
  disabled?: boolean;
  allowedLanguages?: string[];
}

export default function LanguageSelector({
  value,
  onChange,
  disabled,
  allowedLanguages,
}: LanguageSelectorProps) {
  const list = allowedLanguages && allowedLanguages.length > 0 ? allowedLanguages : LANGUAGES;

  return (
    <div className="lang-selector">
      {list.map((lang) => {
        const info = LANG_LABELS[lang] ?? { label: lang, icon: <FileCode2 size={13} /> };
        return (
          <button
            type="button"
            key={lang}
            className={`lang-btn ${value === lang ? 'active' : ''}`}
            onClick={() => onChange(lang)}
            disabled={disabled}
            title={info.label}
          >
            <span className="lang-emoji">{info.icon}</span>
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
          border: 1px solid var(--border-primary);
        }
        .lang-btn {
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 5px 10px;
          background: transparent;
          border: none;
          border-radius: 4px;
          color: var(--text-secondary);
          font-size: 0.78rem;
          font-weight: 600;
          cursor: pointer;
          font-family: var(--font-sans);
          transition: all 0.15s;
        }
        .lang-btn:hover:not(:disabled) { color: var(--text-primary); background: var(--bg-hover); }
        .lang-btn.active {
          background: var(--accent-primary);
          color: #ffffff;
        }
        .lang-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .lang-emoji { display: inline-flex; align-items: center; }
      `}</style>
    </div>
  );
}
