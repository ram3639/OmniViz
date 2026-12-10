/**
 * src/components/editor/IOPanel.tsx
 * ─────────────────────────────────
 * Right-side panel showing:
 *   Tab 1 "Input": editable textarea for stdin input
 *   Tab 2 "Output": read-only console showing stdout + stderr
 *   Tab 3 "Test Cases": list of predefined test cases with
 *     expected vs actual output, pass/fail badges, and run-all button
 */

import { useState } from 'react';
import { Check, CheckCircle2, Clock, Download, FlaskConical, Play, Square, Timer, Upload, XCircle } from 'lucide-react';

export interface TestCase {
  id: string;
  input: string;
  expectedOutput: string;
  actualOutput?: string;
  passed?: boolean;
}

type IOTab = 'input' | 'output' | 'tests';

interface IOPanelProps {
  /** Current stdin input text */
  stdinInput: string;
  /** Callback when stdin changes */
  onStdinChange: (value: string) => void;
  /** Stdout from code execution */
  stdout: string;
  /** Stderr from code execution */
  stderr: string;
  /** Whether code is currently running */
  isRunning: boolean;
  /** Execution duration in ms */
  durationMs?: number;
  /** Whether the execution timed out */
  timedOut?: boolean;
  /** Pre-defined test cases for the drill */
  testCases?: TestCase[];
  /** Callback to run all test cases */
  onRunTests?: () => void;
}

export default function IOPanel({
  stdinInput,
  onStdinChange,
  stdout,
  stderr,
  isRunning,
  durationMs,
  timedOut,
  testCases = [],
  onRunTests,
}: IOPanelProps) {
  const [activeTab, setActiveTab] = useState<IOTab>('output');

  return (
    <div className="io-panel">
      {/* Tab headers */}
      <div className="io-tabs">
        {(['input', 'output', 'tests'] as const).map((tab) => (
          <button
            key={tab}
            className={`io-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'input' && <span className="inline-flex items-center gap-1"><Download size={13} /> Input</span>}
            {tab === 'output' && <span className="inline-flex items-center gap-1"><Upload size={13} /> Output</span>}
            {tab === 'tests' && (
              <span className="inline-flex items-center gap-1">
                <FlaskConical size={13} /> Tests{testCases.length > 0 ? ` (${testCases.length})` : ''}
              </span>
            )}
          </button>
        ))}

        {/* Status indicator */}
        {isRunning && (
          <span className="io-status running inline-flex items-center gap-1">
            <Clock size={12} /> Running...
          </span>
        )}
        {durationMs !== undefined && !isRunning && (
          <span className={`io-status ${timedOut ? 'timeout' : 'done'} inline-flex items-center gap-1`}>
            {timedOut ? <><Timer size={12} /> Timeout!</> : <><Check size={12} /> {durationMs}ms</>}
          </span>
        )}
      </div>

      {/* Tab content */}
      <div className="io-content">
        {activeTab === 'input' && (
          <textarea
            className="io-textarea"
            value={stdinInput}
            onChange={(e) => onStdinChange(e.target.value)}
            placeholder="Enter stdin input here..."
            spellCheck={false}
          />
        )}

        {activeTab === 'output' && (
          <div className="io-output">
            {stdout && <pre className="io-stdout">{stdout}</pre>}
            {stderr && <pre className="io-stderr">{stderr}</pre>}
            {!stdout && !stderr && (
              <p className="io-empty">Run your code to see output here.</p>
            )}
          </div>
        )}

        {activeTab === 'tests' && (
          <div className="io-tests">
            {testCases.length === 0 ? (
              <p className="io-empty">No test cases for this drill.</p>
            ) : (
              <>
                {onRunTests && (
                  <button
                    className="io-run-tests-btn inline-flex items-center gap-1.5"
                    onClick={onRunTests}
                    disabled={isRunning}
                  >
                    <Play size={12} /> Run All Tests
                  </button>
                )}
                {testCases.map((tc) => (
                  <div
                    key={tc.id}
                    className={`io-test-case ${tc.passed === true ? 'pass' : tc.passed === false ? 'fail' : ''}`}
                  >
                    <div className="tc-header">
                      <span className="tc-badge inline-flex items-center">
                        {tc.passed === true ? (
                          <CheckCircle2 size={14} style={{ color: 'var(--accent-success)' }} />
                        ) : tc.passed === false ? (
                          <XCircle size={14} style={{ color: 'var(--accent-error)' }} />
                        ) : (
                          <Square size={14} style={{ color: 'var(--text-tertiary)' }} />
                        )}
                      </span>
                      <span className="tc-label">Test {tc.id}</span>
                    </div>
                    <div className="tc-row">
                      <span className="tc-key">Input:</span>
                      <code className="tc-val">{tc.input || '(none)'}</code>
                    </div>
                    <div className="tc-row">
                      <span className="tc-key">Expected:</span>
                      <code className="tc-val">{tc.expectedOutput}</code>
                    </div>
                    {tc.actualOutput !== undefined && (
                      <div className="tc-row">
                        <span className="tc-key">Got:</span>
                        <code className={`tc-val ${tc.passed === false ? 'tc-wrong' : ''}`}>
                          {tc.actualOutput}
                        </code>
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      <style>{`
        .io-panel {
          display: flex;
          flex-direction: column;
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          overflow: hidden;
          min-height: 200px;
        }
        .io-tabs {
          display: flex;
          gap: 0;
          border-bottom: 1px solid var(--border-primary);
          padding: 0 4px;
          align-items: center;
        }
        .io-tab {
          padding: 8px 12px;
          background: transparent;
          border: none;
          border-bottom: 2px solid transparent;
          color: var(--text-secondary);
          font-size: 0.78rem;
          font-weight: 500;
          cursor: pointer;
          font-family: var(--font-sans);
          transition: all 0.15s;
        }
        .io-tab:hover { color: var(--text-primary); }
        .io-tab.active {
          color: var(--text-primary);
          border-bottom-color: var(--accent-primary);
          font-weight: 600;
        }
        .io-status {
          margin-left: auto;
          font-size: 0.72rem;
          padding: 2px 8px;
          border-radius: var(--radius-full);
        }
        .io-status.running { color: var(--accent-warning); }
        .io-status.done { color: var(--accent-success); }
        .io-status.timeout { color: var(--text-primary); border: 1px solid var(--accent-primary); }
        .io-content {
          flex: 1;
          overflow: auto;
          min-height: 120px;
        }
        .io-textarea {
          width: 100%;
          height: 100%;
          min-height: 120px;
          padding: 10px 12px;
          background: var(--bg-primary);
          border: none;
          color: var(--text-primary);
          font-family: var(--font-mono);
          font-size: 0.85rem;
          resize: none;
          outline: none;
        }
        .io-output {
          padding: 10px 12px;
          min-height: 120px;
        }
        .io-stdout {
          color: var(--text-primary);
          font-family: var(--font-mono);
          font-size: 0.85rem;
          white-space: pre-wrap;
          word-break: break-all;
          margin: 0;
        }
        .io-stderr {
          color: var(--text-primary);
          border-left: 3px solid var(--accent-primary);
          padding-left: 8px;
          font-family: var(--font-mono);
          font-size: 0.82rem;
          white-space: pre-wrap;
          word-break: break-all;
          margin: 8px 0 0 0;
          padding-top: 8px;
          border-top: 1px solid var(--border-primary);
        }
        .io-empty {
          color: var(--text-tertiary);
          font-size: 0.85rem;
          text-align: center;
          padding: 32px 16px;
        }
        .io-tests { padding: 10px; }
        .io-run-tests-btn {
          width: 100%;
          padding: 8px;
          margin-bottom: 10px;
          background: var(--accent-primary);
          color: #ffffff;
          border: none;
          border-radius: var(--radius-sm);
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
          font-family: var(--font-sans);
        }
        .io-run-tests-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .io-test-case {
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          padding: 8px 10px;
          margin-bottom: 6px;
          font-size: 0.8rem;
        }
        .io-test-case.pass { border-color: var(--accent-success); }
        .io-test-case.fail { border-color: var(--accent-error); }
        .tc-header {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 6px;
          font-weight: 600;
        }
        .tc-row {
          display: flex;
          gap: 8px;
          margin-bottom: 2px;
        }
        .tc-key {
          color: var(--text-tertiary);
          min-width: 60px;
          font-size: 0.75rem;
        }
        .tc-val {
          font-family: var(--font-mono);
          font-size: 0.78rem;
          color: var(--text-primary);
        }
        .tc-wrong { color: var(--text-primary); text-decoration: underline; text-decoration-color: var(--accent-primary); }
      `}</style>
    </div>
  );
}
