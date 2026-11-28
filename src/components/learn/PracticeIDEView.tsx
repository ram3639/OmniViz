/**
 * src/components/learn/PracticeIDEView.tsx
 * ────────────────────────────────────────
 * Coding practice view within a module. Loads the drill definition
 * (scaffold code, test cases, hints, solution). Embeds CodeEditor,
 * IOPanel, and HintSolutionTabs. Connects Run output to VizCanvas for
 * live visualization of user code, and tracks drill_attempts in
 * progressStore for effort-gated hint unlocking.
 */

import { useState, useCallback } from 'react';
import { CodeEditor, LanguageSelector, IOPanel, HintSolutionTabs } from '../editor';
import type { TestCase } from '../editor/IOPanel';
import { invoke } from '@tauri-apps/api/core';

interface DrillDefinition {
  scaffoldCode: Record<string, string>; // { python: "...", cpp: "...", java: "..." }
  testCases: TestCase[];
  hints: { visualTrace: string; aiHint: string; scaffold: string; solution: string };
}

interface PracticeIDEViewProps {
  moduleId: string;
  drill?: DrillDefinition;
  drillAttempts: number;
  onAttempt?: () => void;
  onDrillPassed?: () => void;
}

export default function PracticeIDEView({
  drill,
  drillAttempts,
  onAttempt,
  onDrillPassed,
}: PracticeIDEViewProps) {
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(drill?.scaffoldCode?.python ?? '# Write your code here\n');
  const [stdinInput, setStdinInput] = useState('');
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [durationMs, setDurationMs] = useState<number | undefined>();
  const [timedOut, setTimedOut] = useState(false);
  const [testCases, setTestCases] = useState<TestCase[]>(drill?.testCases ?? []);

  const handleLanguageChange = useCallback((lang: string) => {
    setLanguage(lang);
    if (drill?.scaffoldCode?.[lang]) {
      setCode(drill.scaffoldCode[lang]);
    }
  }, [drill]);

  const handleReset = useCallback(() => {
    if (drill?.scaffoldCode?.[language]) {
      setCode(drill.scaffoldCode[language]);
    }
  }, [drill, language]);

  const handleRun = useCallback(async () => {
    setIsRunning(true);
    setStdout('');
    setStderr('');
    setDurationMs(undefined);
    setTimedOut(false);
    onAttempt?.();

    try {
      const result = await invoke<{
        stdout: string;
        stderr: string;
        exit_code: number;
        timed_out: boolean;
        duration_ms: number;
      }>('run_code', {
        language,
        sourceCode: code,
        stdinInput: stdinInput || null,
      });

      setStdout(result.stdout);
      setStderr(result.stderr);
      setDurationMs(result.duration_ms);
      setTimedOut(result.timed_out);
    } catch (err) {
      setStderr(String(err));
    } finally {
      setIsRunning(false);
    }
  }, [language, code, stdinInput, onAttempt]);

  const handleRunTests = useCallback(async () => {
    if (!drill?.testCases) return;
    setIsRunning(true);

    const results: TestCase[] = [];
    let allPassed = true;

    for (const tc of drill.testCases) {
      try {
        const result = await invoke<{
          stdout: string;
          stderr: string;
          exit_code: number;
        }>('run_code', {
          language,
          sourceCode: code,
          stdinInput: tc.input || null,
        });

        const actual = result.stdout.trim();
        const passed = actual === tc.expectedOutput.trim();
        if (!passed) allPassed = false;

        results.push({ ...tc, actualOutput: actual, passed });
      } catch (err) {
        results.push({ ...tc, actualOutput: String(err), passed: false });
        allPassed = false;
      }
    }

    setTestCases(results);
    setIsRunning(false);

    if (allPassed) {
      onDrillPassed?.();
    }
  }, [drill, language, code, onDrillPassed]);

  if (!drill) {
    return (
      <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <p>💻 Coding drill content coming soon for this module.</p>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', marginTop: '8px' }}>
          Drills will be built in Phase 0D (Tasks 39–44).
        </p>
      </div>
    );
  }

  return (
    <div className="practice-ide-view">
      {/* Toolbar */}
      <div className="piv-toolbar">
        <LanguageSelector value={language} onChange={handleLanguageChange} disabled={isRunning} />
        <div className="piv-toolbar-actions">
          <button className="piv-btn reset" onClick={handleReset} disabled={isRunning}>
            ↩ Reset
          </button>
          <button className="piv-btn run" onClick={handleRun} disabled={isRunning}>
            {isRunning ? '⏳ Running...' : '▶ Run'}
          </button>
        </div>
      </div>

      {/* Split pane: Editor + IO */}
      <div className="piv-split">
        <div className="piv-editor-pane">
          <CodeEditor
            value={code}
            onChange={setCode}
            language={language}
            minHeight={280}
          />
        </div>
        <div className="piv-io-pane">
          <IOPanel
            stdinInput={stdinInput}
            onStdinChange={setStdinInput}
            stdout={stdout}
            stderr={stderr}
            isRunning={isRunning}
            durationMs={durationMs}
            timedOut={timedOut}
            testCases={testCases}
            onRunTests={handleRunTests}
          />
        </div>
      </div>

      {/* Effort-gated hints */}
      <HintSolutionTabs
        attempts={drillAttempts}
        visualTrace={drill.hints.visualTrace}
        aiHint={drill.hints.aiHint}
        scaffold={drill.hints.scaffold}
        solution={drill.hints.solution}
      />

      <style>{`
        .practice-ide-view {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 16px;
        }
        .piv-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .piv-toolbar-actions {
          display: flex;
          gap: 6px;
        }
        .piv-btn {
          padding: 7px 16px;
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
          font-family: var(--font-sans);
          transition: all 0.15s;
        }
        .piv-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .piv-btn.reset {
          background: var(--bg-tertiary);
          color: var(--text-secondary);
        }
        .piv-btn.reset:hover:not(:disabled) { background: var(--bg-hover); }
        .piv-btn.run {
          background: var(--accent-primary);
          color: var(--text-inverse);
          border-color: var(--accent-primary);
        }
        .piv-btn.run:hover:not(:disabled) { opacity: 0.9; }
        .piv-split {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        @media (max-width: 900px) {
          .piv-split { grid-template-columns: 1fr; }
        }
        .piv-editor-pane, .piv-io-pane {
          min-height: 280px;
        }
      `}</style>
    </div>
  );
}
