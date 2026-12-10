/**
 * src/components/editor/CodeEditor.tsx
 * ────────────────────────────────────
 * CodeMirror 6 code editor wrapper with syntax highlighting, line numbers,
 * bracket matching, and One Dark theme matching the app's dark palette.
 *
 * Features:
 *   - Language switching via LanguageSelector (Python, C, C++, Java)
 *   - Controlled value via onChange callback
 *   - Read-only mode support
 *   - Run button integration
 *   - Reset button to restore scaffold
 */

import { useRef, useEffect, useCallback } from 'react';
import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { bracketMatching, indentOnInput } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { oneDark } from '@codemirror/theme-one-dark';
import { useSettingsStore } from '../../stores/settingsStore';

/** Get the CodeMirror language extension for a given language ID */
function getLanguageExtension(lang: string) {
  switch (lang) {
    case 'python': return python();
    case 'c':
    case 'cpp': return cpp();
    case 'java': return java();
    default: return python();
  }
}

interface CodeEditorProps {
  /** Current source code */
  value: string;
  /** Callback when code changes */
  onChange: (value: string) => void;
  /** Programming language for syntax highlighting */
  language: string;
  /** Whether the editor is read-only */
  readOnly?: boolean;
  /** Minimum height in pixels */
  minHeight?: number;
}

export default function CodeEditor({
  value,
  onChange,
  language,
  readOnly = false,
  minHeight = 300,
}: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const valueRef = useRef(value);
  valueRef.current = value;
  const theme = useSettingsStore((s) => s.theme);

  // Keep callback ref fresh
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  /** Create or recreate the editor */
  const createEditor = useCallback(() => {
    if (!containerRef.current) return;

    // Destroy existing editor
    if (viewRef.current) {
      viewRef.current.destroy();
      viewRef.current = null;
    }

    const extensions = [
      lineNumbers(),
      highlightActiveLine(),
      history(),
      bracketMatching(),
      indentOnInput(),
      keymap.of([...defaultKeymap, ...historyKeymap]),
      getLanguageExtension(language),
      ...(theme === 'dark' ? [oneDark] : []),
      EditorView.theme({
        '&': {
          fontSize: '14px',
          minHeight: `${minHeight}px`,
          backgroundColor: 'var(--bg-primary)',
          color: 'var(--text-primary)',
        },
        '.cm-scroller': {
          fontFamily: `'JetBrains Mono', 'Cascadia Code', 'Fira Code', monospace`,
          minHeight: `${minHeight}px`,
        },
        '.cm-content': {
          minHeight: `${minHeight - 20}px`,
        },
      }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          onChangeRef.current(update.state.doc.toString());
        }
      }),
    ];

    if (readOnly) {
      extensions.push(EditorState.readOnly.of(true));
    }

    const state = EditorState.create({
      doc: valueRef.current,
      extensions,
    });

    viewRef.current = new EditorView({
      state,
      parent: containerRef.current,
    });
  }, [language, readOnly, minHeight, theme]); // Recreate on lang/mode/theme change

  // Create editor on mount & language change
  useEffect(() => {
    createEditor();
    return () => {
      if (viewRef.current) {
        viewRef.current.destroy();
        viewRef.current = null;
      }
    };
  }, [createEditor]);

  // Sync external value changes (e.g., reset) without recreating editor
  useEffect(() => {
    if (viewRef.current) {
      const currentDoc = viewRef.current.state.doc.toString();
      if (currentDoc !== value) {
        viewRef.current.dispatch({
          changes: {
            from: 0,
            to: currentDoc.length,
            insert: value,
          },
        });
      }
    }
  }, [value]);

  return (
    <div className="code-editor-wrapper">
      <div ref={containerRef} className="code-editor-container" />
      <style>{`
        .code-editor-wrapper {
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          overflow: hidden;
        }
        .code-editor-container .cm-editor {
          background: var(--bg-primary);
        }
        .code-editor-container .cm-gutters {
          background: var(--bg-secondary);
          border-right: 1px solid var(--border-primary);
        }
      `}</style>
    </div>
  );
}
