/**
 * src/components/studio/CustomAlgoStudio.tsx
 * ──────────────────────────────────────────
 * Universal Algorithm Studio:
 *   - Includes ALL 34 Playground algorithms + Any-Algorithm Free Scratchpad across Python, C, C++, Java
 *   - Supports ?topic=<id> link directly from Playground "Try Coding Yourself"
 *   - Changing Canvas switches matching canvas starter code cleanly when on a preset
 *   - Runs & AUTOMATICALLY visualizes ANY arbitrary algorithm (even without [VIZ_FRAME] calls!):
 *       * Python without [VIZ_FRAME] -> auto-instrumented via sys.settrace variable/array tracer
 *       * C / C++ / Java / custom outputs -> parsed dynamically into live VizFrames on chosen canvas
 *   - Clear AI Prompt generator & Guide toggle
 */

import { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Check,
  Copy,
  FolderOpen,
  HelpCircle,
  Loader2,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import CodeEditor from '../editor/CodeEditor';
import VizCanvas from '../viz/VizCanvas';
import VizControls from '../viz/VizControls';
import CustomInputEditor from './CustomInputEditor';
import { useAuthStore } from '../../stores/authStore';
import { useVizPlayer } from '../../hooks/useVizPlayer';
import type { VizEngine, VizFrame } from '../../lib/vizFrameTypes';
import type { ExecutionResult } from '../../lib/tauriApi';
import {
  ALL_STUDIO_TEMPLATES,
  STUDIO_LANGUAGES,
  buildAutoFramesFromStdout,
  wrapPythonForAutoTrace,
  type StudioLanguage,
} from '../../lib/studioTemplates';

const AI_STUDIO_PROMPT = `Convert my algorithm into OmniViz Custom Algo Studio format (or write any plain Python/C/C++/Java code — OmniViz auto-visualizes!).
To emit explicit custom animation steps to stdout, prefix JSON lines with [VIZ_FRAME]:
{"step":<int>,"line":0,"engine":"<linear|graph|nlp|plot>","action":"<action>","payload":{...},"caption":"<short explanation>"}`;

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
  const player = useVizPlayer();
  const [searchParams] = useSearchParams();

  const initialTopic = searchParams.get('topic');
  const initialTpl =
    ALL_STUDIO_TEMPLATES.find((t) => t.id === initialTopic) ??
    ALL_STUDIO_TEMPLATES.find((t) => t.id === 'bubble-sort') ??
    ALL_STUDIO_TEMPLATES[0];

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(initialTpl.id);
  const [title, setTitle] = useState(initialTpl.label);
  const [subject, setSubject] = useState<string>(initialTpl.subject);
  const [language, setLanguage] = useState<StudioLanguage>('python');
  const [vizEngine, setVizEngine] = useState<VizEngine>(initialTpl.engine);
  const [code, setCode] = useState(initialTpl.codeByLang.python);
  const [stdinInput, setStdinInput] = useState(initialTpl.input);
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [savedList, setSavedList] = useState<SavedAlgorithm[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showAiPrompt, setShowAiPrompt] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showStdin, setShowStdin] = useState(false);
  const [needsRun, setNeedsRun] = useState(true);

  const resetExecutionState = useCallback(() => {
    player.loadFrames([]);
    setStdout('');
    setStderr('');
    setNeedsRun(true);
  }, [player]);

  const applyTemplateAndLanguage = useCallback(
    (tplId: string, lang: StudioLanguage) => {
      const tpl = ALL_STUDIO_TEMPLATES.find((t) => t.id === tplId) ?? ALL_STUDIO_TEMPLATES[0];
      setSelectedTemplateId(tpl.id);
      setTitle(tpl.label);
      setSubject(tpl.subject);
      setLanguage(lang);
      setVizEngine(tpl.engine);
      setCode(tpl.codeByLang[lang]);
      setStdinInput(tpl.input);
      setSavedId(null);
      resetExecutionState();
    },
    [resetExecutionState]
  );

  // Sync if ?topic=... query changes dynamically
  useEffect(() => {
    if (initialTopic) {
      const match = ALL_STUDIO_TEMPLATES.find((t) => t.id === initialTopic);
      if (match && match.id !== selectedTemplateId) {
        applyTemplateAndLanguage(match.id, language);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTopic]);

  const handleCopyAiPrompt = () => {
    navigator.clipboard.writeText(AI_STUDIO_PROMPT).catch(() => {});
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const handleRun = useCallback(async () => {
    setIsRunning(true);
    setStdout('');
    setStderr('');
    player.loadFrames([]);

    const hasExplicitViz = code.includes('[VIZ_FRAME]');
    const runSource =
      language === 'python' && !hasExplicitViz ? wrapPythonForAutoTrace(code, vizEngine) : code;

    try {
      const result = await invoke<ExecutionResult>('run_code_with_viz', {
        language,
        sourceCode: runSource,
        stdinInput: stdinInput || undefined,
      });
      setStdout(result.stdout);
      setStderr(result.stderr);
      setNeedsRun(false);

      let frames = (result.viz_frames ?? []) as unknown as VizFrame[];
      if (result.exit_code === 0 && frames.length === 0 && result.stdout.trim()) {
        frames = buildAutoFramesFromStdout(result.stdout, vizEngine);
      }
      if (result.exit_code === 0 && frames.length > 0) {
        if (frames[0]?.engine) {
          setVizEngine(frames[0].engine as VizEngine);
        }
        player.loadAndPlay(frames);
      } else {
        player.loadFrames([]);
      }
    } catch (err) {
      setStderr(String(err));
      player.loadFrames([]);
    } finally {
      setIsRunning(false);
    }
  }, [language, code, stdinInput, vizEngine, player]);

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
          vizEngine,
        });
        setSavedId(result.id);
      }
    } catch (err) {
      setStderr(String(err));
    } finally {
      setIsSaving(false);
    }
  }, [user, savedId, title, subject, language, code, stdinInput, vizEngine]);

  const handleLoadList = useCallback(async () => {
    if (!user) return;
    try {
      const list = await invoke<SavedAlgorithm[]>('get_algorithms', { userId: user.id });
      setSavedList(list);
      setShowSaved(true);
    } catch (err) {
      setStderr(String(err));
    }
  }, [user]);

  const handleLoadAlgorithm = useCallback(
    (algo: SavedAlgorithm) => {
      setTitle(algo.title);
      setCode(algo.source_code);
      setLanguage(algo.language as StudioLanguage);
      setSubject(algo.subject);
      setVizEngine((algo.viz_engine as VizEngine) || 'linear');
      setSavedId(algo.id);
      setStdinInput(algo.custom_input_json ?? '');
      setShowSaved(false);
      resetExecutionState();
    },
    [resetExecutionState]
  );

  const handleDelete = useCallback(async () => {
    if (!savedId) return;
    try {
      await invoke('delete_algorithm', { id: savedId });
      applyTemplateAndLanguage('free-scratchpad', language);
    } catch (err) {
      setStderr(String(err));
    }
  }, [savedId, language, applyTemplateAndLanguage]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', width: '100%' }}>
      {/* Clean Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px',
          background: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border-primary)',
          flexWrap: 'wrap',
        }}
      >
        <select
          value={selectedTemplateId}
          onChange={(e) => applyTemplateAndLanguage(e.target.value, language)}
          style={{
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            fontSize: '0.8rem',
            fontWeight: 600,
            maxWidth: '240px',
          }}
        >
          {ALL_STUDIO_TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Algorithm Title"
          style={{
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-sm)',
            padding: '6px 10px',
            color: 'var(--text-primary)',
            fontWeight: 600,
            fontSize: '0.82rem',
            flex: '1 1 130px',
            minWidth: '110px',
            outline: 'none',
          }}
        />

        <select
          value={language}
          onChange={(e) => applyTemplateAndLanguage(selectedTemplateId, e.target.value as StudioLanguage)}
          style={{
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            fontSize: '0.8rem',
          }}
        >
          {STUDIO_LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l.toUpperCase()}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setShowStdin((s) => !s)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '5px 10px',
            borderRadius: 'var(--radius-sm)',
            background: showStdin || stdinInput.trim() ? 'var(--bg-tertiary)' : 'var(--bg-primary)',
            color: 'var(--text-primary)',
            border: showStdin || stdinInput.trim() ? '1px solid var(--accent-primary)' : '1px solid var(--border-primary)',
            fontSize: '0.76rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
          title="Toggle optional stdin input"
        >
          Input {stdinInput.trim() ? '(Set)' : ''}
        </button>

        <button
          type="button"
          onClick={handleRun}
          disabled={isRunning}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--accent-primary)',
            color: '#ffffff',
            border: 'none',
            fontWeight: 700,
            fontSize: '0.8rem',
            cursor: 'pointer',
          }}
        >
          {isRunning ? <Loader2 size={14} /> : <Play size={14} />}
          Run &amp; Visualize
        </button>

        <button
          type="button"
          onClick={() => applyTemplateAndLanguage(selectedTemplateId, language)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            fontSize: '0.78rem',
            cursor: 'pointer',
          }}
          title="Reset template"
        >
          <RotateCcw size={13} />
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 11px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            fontWeight: 600,
            fontSize: '0.78rem',
            cursor: 'pointer',
          }}
        >
          <Save size={13} /> {savedId ? 'Update' : 'Save'}
        </button>

        <button
          type="button"
          onClick={handleLoadList}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 11px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            fontWeight: 600,
            fontSize: '0.78rem',
            cursor: 'pointer',
          }}
        >
          <FolderOpen size={13} /> Saved
        </button>

        {savedId && (
          <button
            type="button"
            onClick={handleDelete}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--accent-primary)',
              fontSize: '0.78rem',
              cursor: 'pointer',
            }}
          >
            <Trash2 size={13} />
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowGuide((g) => !g)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 10px',
            borderRadius: 'var(--radius-sm)',
            background: showGuide ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
            color: showGuide ? '#ffffff' : 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            fontWeight: 600,
            fontSize: '0.78rem',
            cursor: 'pointer',
          }}
        >
          <HelpCircle size={13} /> Guide
        </button>
      </div>

      {showGuide && (
        <div
          style={{
            padding: '10px 14px',
            background: 'var(--bg-tertiary)',
            borderBottom: '1px solid var(--border-primary)',
            fontSize: '0.79rem',
            color: 'var(--text-secondary)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', flex: '1 1 360px' }}>
              <BookOpen size={15} style={{ marginTop: '2px', flexShrink: 0 }} />
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>Universal Algo Studio:</strong>{' '}
                Run ANY Python, C, C++, or Java algorithm—even WITHOUT manual <code>[VIZ_FRAME]</code> calls! Plain Python code is auto-traced line by line, and C/C++/Java outputs are automatically visualized onto the selected canvas.
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setShowAiPrompt((p) => !p)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-primary)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Sparkles size={13} /> {showAiPrompt ? 'Hide Prompt' : 'AI Guide Prompt'}
              </button>
              <button
                type="button"
                onClick={handleCopyAiPrompt}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: copiedPrompt ? 'var(--accent-success)' : 'var(--accent-primary)',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {copiedPrompt ? <Check size={13} /> : <Copy size={13} />}
                {copiedPrompt ? 'Copied!' : 'Copy Prompt'}
              </button>
            </div>
          </div>

          {showAiPrompt && (
            <pre
              style={{
                margin: 0,
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-primary)',
                color: 'var(--text-primary)',
                fontSize: '0.73rem',
                fontFamily: 'var(--font-mono)',
                whiteSpace: 'pre-wrap',
              }}
            >
              {AI_STUDIO_PROMPT}
            </pre>
          )}
        </div>
      )}

      {showSaved && (
        <div
          style={{
            position: 'absolute',
            top: '110px',
            left: '24px',
            right: '24px',
            zIndex: 100,
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-secondary)',
            padding: '16px',
            maxHeight: '300px',
            overflowY: 'auto',
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
            <strong style={{ color: 'var(--text-primary)' }}>Saved Algorithms</strong>
            <button
              type="button"
              onClick={() => setShowSaved(false)}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              Close
            </button>
          </div>
          {savedList.length === 0 ? (
            <p style={{ color: 'var(--text-tertiary)', fontSize: '0.84rem' }}>No saved algorithms yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {savedList.map((a) => (
                <div
                  key={a.id}
                  onClick={() => handleLoadAlgorithm(a)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-tertiary)',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{a.title}</span>
                  <span style={{ color: 'var(--text-tertiary)', fontSize: '0.78rem' }}>{a.language.toUpperCase()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Split Workspace */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            borderRight: '1px solid var(--border-primary)',
            overflow: 'hidden',
          }}
        >
          <div style={{ flex: 1, overflow: 'auto' }}>
            <CodeEditor
              value={code}
              onChange={(val) => {
                setCode(val);
                if (!needsRun) {
                  resetExecutionState();
                }
              }}
              language={language}
              minHeight={420}
            />
          </div>
          {showStdin && <CustomInputEditor value={stdinInput} onChange={setStdinInput} />}
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ flex: 1, padding: '10px 12px', overflow: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <VizCanvas frame={player.currentFrame} engineOverride={player.currentFrame?.engine ?? vizEngine} minHeight={270} />
            <VizControls
              state={player.state}
              currentFrame={player.currentFrameIndex}
              totalFrames={player.totalFrames}
              speed={player.speed}
              progress={player.progress}
              onPlay={player.play}
              onPause={player.pause}
              onStepForward={player.stepForward}
              onStepBack={player.stepBack}
              onSeek={player.seekToFrame}
              onSpeedChange={player.setSpeed}
            />
            {player.currentFrame?.caption && (
              <div
                style={{
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-primary)',
                  fontSize: '0.82rem',
                  color: 'var(--text-primary)',
                }}
              >
                {player.currentFrame.caption}
              </div>
            )}
          </div>

          <div
            style={{
              height: '120px',
              borderTop: '1px solid var(--border-primary)',
              background: 'var(--bg-secondary)',
              padding: '8px 12px',
              overflowY: 'auto',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.78rem',
            }}
          >
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-tertiary)', marginBottom: '4px' }}>
              OUTPUT
            </div>
            {stdout && <pre style={{ color: 'var(--text-primary)', margin: 0, whiteSpace: 'pre-wrap' }}>{stdout}</pre>}
            {stderr && (
              <pre
                style={{
                  color: 'var(--text-primary)',
                  borderLeft: '3px solid var(--accent-primary)',
                  paddingLeft: '8px',
                  margin: '4px 0 0',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {stderr}
              </pre>
            )}
            {!stdout && !stderr && <span style={{ color: 'var(--text-tertiary)' }}>Run code to see output &amp; live visualization...</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
