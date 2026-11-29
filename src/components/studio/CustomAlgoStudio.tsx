/**
 * src/components/studio/CustomAlgoStudio.tsx
 * ──────────────────────────────────────────
 * Full-page Custom Algorithm Studio with split-pane layout:
 *   Left: CodeEditor with language selector, title, save/load/delete
 *   Right: VizCanvas showing live visualization from code execution
 * Runs user code via invoke('run_code_with_viz') and renders frames.
 */

import { useState, useCallback } from 'react';
import { Play, Save, Trash2, FolderOpen, Loader2 } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import CodeEditor from '../editor/CodeEditor';
import VizCanvas from '../viz/VizCanvas';
import CustomInputEditor from './CustomInputEditor';
import MakeItVisualBtn from './MakeItVisualBtn';
import { useAuthStore } from '../../stores/authStore';
import type { VizFrame } from '../../lib/vizFrameTypes';
import type { ExecutionResult } from '../../lib/tauriApi';

const LANGUAGES = ['python', 'c', 'cpp', 'java'] as const;
type Language = (typeof LANGUAGES)[number];

const SUBJECTS = ['dsa', 'nlp', 'ai', 'other'] as const;

interface SavedAlgorithm {
  id: string;
  title: string;
  subject: string;
  language: string;
  source_code: string;
  custom_input_json: string | null;
  viz_engine: string;
}

export default function CustomAlgoStudio() {
  const user = useAuthStore((s) => s.user);
  const [title, setTitle] = useState('Untitled Algorithm');
  const [subject, setSubject] = useState<string>('dsa');
  const [language, setLanguage] = useState<Language>('python');
  const [code, setCode] = useState('# Write your algorithm here\n');
  const [stdinInput, setStdinInput] = useState('');
  const [currentFrame, setCurrentFrame] = useState<VizFrame | null>(null);
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [savedList, setSavedList] = useState<SavedAlgorithm[]>([]);
  const [showSaved, setShowSaved] = useState(false);

  /** Run code with viz SDK and render frames */
  const handleRun = useCallback(async () => {
    setIsRunning(true);
    setStdout('');
    setStderr('');
    setCurrentFrame(null);
    try {
      const result = await invoke<ExecutionResult>('run_code_with_viz', {
        language,
        sourceCode: code,
        stdinInput: stdinInput || undefined,
      });
      setStdout(result.stdout);
      setStderr(result.stderr);
      if (result.viz_frames.length > 0) {
        setCurrentFrame(
          result.viz_frames[result.viz_frames.length - 1] as unknown as VizFrame,
        );
      }
    } catch (err) {
      setStderr(String(err));
    } finally {
      setIsRunning(false);
    }
  }, [language, code, stdinInput]);

  /** Save algorithm to SQLite */
  const handleSave = useCallback(async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      if (savedId) {
        await invoke('update_algorithm', {
          id: savedId,
          title,
          sourceCode: code,
          customInputJson: stdinInput || null,
        });
      } else {
        const result = await invoke<SavedAlgorithm>('save_algorithm', {
          userId: user.id,
          title,
          subject,
          language,
          sourceCode: code,
          customInputJson: stdinInput || null,
          vizEngine: 'linear',
        });
        setSavedId(result.id);
      }
    } catch (err) {
      setStderr(String(err));
    } finally {
      setIsSaving(false);
    }
  }, [user, savedId, title, subject, language, code, stdinInput]);

  /** Load saved algorithms list */
  const handleLoadList = useCallback(async () => {
    if (!user) return;
    try {
      const list = await invoke<SavedAlgorithm[]>('get_algorithms', {
        userId: user.id,
      });
      setSavedList(list);
      setShowSaved(true);
    } catch (err) {
      setStderr(String(err));
    }
  }, [user]);

  /** Load a specific saved algorithm */
  const handleLoadAlgorithm = useCallback((algo: SavedAlgorithm) => {
    setTitle(algo.title);
    setCode(algo.source_code);
    setLanguage(algo.language as Language);
    setSubject(algo.subject);
    setSavedId(algo.id);
    setStdinInput(algo.custom_input_json ?? '');
    setShowSaved(false);
  }, []);

  /** Delete current algorithm */
  const handleDelete = useCallback(async () => {
    if (!savedId) return;
    try {
      await invoke('delete_algorithm', { id: savedId });
      setSavedId(null);
      setTitle('Untitled Algorithm');
      setCode('# Write your algorithm here\n');
    } catch (err) {
      setStderr(String(err));
    }
  }, [savedId]);

  /** Update code after AI viz injection */
  const handleVizInjected = useCallback((newCode: string) => {
    setCode(newCode);
  }, []);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Top Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '10px 16px',
          background: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border-primary)',
          flexWrap: 'wrap',
        }}
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-sm)',
            padding: '6px 12px',
            color: 'var(--text-primary)',
            fontWeight: 600,
            fontSize: '0.9rem',
            flex: '1 1 180px',
            minWidth: '120px',
            outline: 'none',
          }}
        />

        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          style={{
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            fontSize: '0.82rem',
          }}
        >
          {SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {s.toUpperCase()}
            </option>
          ))}
        </select>

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
          style={{
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            fontSize: '0.82rem',
          }}
        >
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        <MakeItVisualBtn
          sourceCode={code}
          language={language}
          onAccept={handleVizInjected}
        />

        <button
          onClick={handleRun}
          disabled={isRunning}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--accent-success)',
            color: '#fff',
            border: 'none',
            fontWeight: 600,
            fontSize: '0.82rem',
            cursor: 'pointer',
          }}
        >
          {isRunning ? <Loader2 size={14} /> : <Play size={14} />}
          Run
        </button>

        <button
          onClick={handleSave}
          disabled={isSaving}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--accent-primary)',
            color: '#fff',
            border: 'none',
            fontWeight: 600,
            fontSize: '0.82rem',
            cursor: 'pointer',
          }}
        >
          <Save size={14} /> {savedId ? 'Update' : 'Save'}
        </button>

        <button
          onClick={handleLoadList}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            fontWeight: 600,
            fontSize: '0.82rem',
            cursor: 'pointer',
          }}
        >
          <FolderOpen size={14} /> Load
        </button>

        {savedId && (
          <button
            onClick={handleDelete}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(248, 113, 113, 0.1)',
              color: 'var(--accent-error)',
              border: '1px solid var(--accent-error)',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <Trash2 size={14} /> Delete
          </button>
        )}
      </div>

      {/* Saved Algorithms Modal */}
      {showSaved && (
        <div
          style={{
            position: 'absolute',
            top: '56px',
            left: '16px',
            right: '16px',
            zIndex: 100,
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-primary)',
            padding: '16px',
            maxHeight: '300px',
            overflowY: 'auto',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          }}
        >
          <h3 style={{ marginBottom: '12px', color: 'var(--text-primary)' }}>
            Saved Algorithms
          </h3>
          {savedList.length === 0 ? (
            <p
              style={{
                color: 'var(--text-tertiary)',
                fontSize: '0.85rem',
              }}
            >
              No saved algorithms yet.
            </p>
          ) : (
            savedList.map((algo) => (
              <div
                key={algo.id}
                onClick={() => handleLoadAlgorithm(algo)}
                style={{
                  padding: '10px 14px',
                  cursor: 'pointer',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-primary)',
                  marginBottom: '6px',
                }}
              >
                <div
                  style={{
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                  }}
                >
                  {algo.title}
                </div>
                <div
                  style={{
                    color: 'var(--text-tertiary)',
                    fontSize: '0.78rem',
                  }}
                >
                  {algo.language} · {algo.subject}
                </div>
              </div>
            ))
          )}
          <button
            onClick={() => setShowSaved(false)}
            style={{
              marginTop: '8px',
              padding: '6px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-primary)',
              cursor: 'pointer',
            }}
          >
            Close
          </button>
        </div>
      )}

      {/* Split Pane: Editor + Viz */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left: Code Editor */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            borderRight: '1px solid var(--border-primary)',
          }}
        >
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <CodeEditor language={language} value={code} onChange={setCode} />
          </div>
          <CustomInputEditor value={stdinInput} onChange={setStdinInput} />
        </div>

        {/* Right: Visualization + Output */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'auto',
          }}
        >
          <div style={{ flex: 1, padding: '12px' }}>
            <VizCanvas frame={currentFrame} />
          </div>
          {/* Output Panel */}
          {(stdout || stderr) && (
            <div
              style={{
                padding: '12px 16px',
                borderTop: '1px solid var(--border-primary)',
                background: 'var(--bg-primary)',
                maxHeight: '180px',
                overflowY: 'auto',
              }}
            >
              {stdout && (
                <pre
                  style={{
                    color: 'var(--accent-success)',
                    fontSize: '0.8rem',
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {stdout}
                </pre>
              )}
              {stderr && (
                <pre
                  style={{
                    color: 'var(--accent-error)',
                    fontSize: '0.8rem',
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {stderr}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
