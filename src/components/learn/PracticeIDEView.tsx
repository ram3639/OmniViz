/**
 * src/components/learn/PracticeIDEView.tsx
 * ────────────────────────────────────────
 * Coding lab enforcing:
 *   - Subject language scoping: Python only for AI/NLP; Python/C/C++/Java for DSA
 *   - Conceptual topics (`codeAvailable === false`) render a clear non-code state
 *   - Admin / Faculty get instant "Auto-Fill Solution" + unlocked Solution
 *   - Student Run & Run Tests automatically verify real code effort — unchanged
 *     boilerplate runs never increment attempts or unlock Solutions
 */

import { useState, useCallback, useEffect } from 'react';
import { BookOpen, CheckCircle2, Loader2, Lock, Play, RotateCcw, Wand2 } from 'lucide-react';
import { CodeEditor, LanguageSelector, IOPanel, HintSolutionTabs } from '../editor';
import type { TestCase } from '../editor/IOPanel';
import type { DrillDefinition } from '../../lib/contentLoader';
import type { SubjectKey } from '../../lib/moduleRegistry';
import { useAuthStore } from '../../stores/authStore';
import { aiApi } from '../../lib/tauriApi';
import { invoke } from '@tauri-apps/api/core';

interface PracticeIDEViewProps {
  moduleId: string;
  subject: SubjectKey;
  codeAvailable?: boolean;
  testsLocked?: boolean;
  unmetPrereqModules?: { id: string; title: string }[];
  onNavigateModule?: (id: string) => void;
  drill: DrillDefinition;
  drillAttempts: number;
  onAttempt?: () => void;
  onDrillPassed?: () => void;
}

function stripCommentsAndSpace(src: string): string {
  return src
    .replace(/#.*$/gm, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, '');
}

function buildPythonTestSource(userCode: string, testInput: string): { source: string; stdin: string | null } {
  if (userCode.includes('sys.stdin') || userCode.includes('input(')) {
    return { source: userCode, stdin: testInput || null };
  }
  const lines = userCode.split(/\r?\n/);
  const cleaned: string[] = [];
  let skippingMain = false;
  for (const ln of lines) {
    if (/^if\s+__name__\s*==\s*['"]__main__['"]\s*:/.test(ln)) {
      skippingMain = true;
      continue;
    }
    if (skippingMain) {
      if (ln.trim() === '' || /^\s+/.test(ln)) continue;
      skippingMain = false;
    }
    if (/^print\s*\(/.test(ln)) continue;
    cleaned.push(ln);
  }
  const body = cleaned.join('\n');
  const trimmed = testInput.trim();
  const isCallExpr = /^[a-zA-Z_]\w*\s*\(.*\)(?:\[[^\]]+\])*$/s.test(trimmed);
  const isTryStmt = /^try\s*:/m.test(trimmed);

  const llHelper = trimmed.startsWith('build_list(')
    ? `\ndef build_list(_vals):\n    _head = None\n    _tail = None\n    for _x in _vals:\n        _n = Node(_x)\n        if _head is None:\n            _head = _n; _tail = _n\n        else:\n            _tail.next = _n; _tail = _n\n    return traverse(_head) if 'traverse' in globals() else _head\n`
    : '';

  if (isCallExpr) {
    return {
      source: `${body}\n${llHelper}\n_res = ${trimmed}\nprint(_res)\n`,
      stdin: null,
    };
  }

  if (isTryStmt) {
    return {
      source: `import ast as _ast\n${body}\n_tree = _ast.parse(${JSON.stringify(trimmed)})\n_body = _tree.body\nexec(compile(_ast.Module(body=_body, type_ignores=[]), '<test>', 'exec'))\nfor _stmt in _body:\n    if isinstance(_stmt, _ast.Try):\n        for _h in _stmt.handlers:\n            if _h.body and isinstance(_h.body[-1], _ast.Expr):\n                print(eval(compile(_ast.Expression(body=_h.body[-1].value), '<t>', 'eval')))\n`,
      stdin: null,
    };
  }

  const fnMatch = body.match(/^def\s+([a-zA-Z_]\w*)\s*\(/m);
  if (fnMatch) {
    const fnName = fnMatch[1];
    return {
      source: `import sys as _sys\n${body}\n_raw = _sys.stdin.read()\nprint(repr(${fnName}(_raw)))\n`,
      stdin: testInput,
    };
  }
  return { source: userCode, stdin: testInput || null };
}

export default function PracticeIDEView({
  moduleId,
  subject,
  codeAvailable = true,
  testsLocked = false,
  unmetPrereqModules = [],
  onNavigateModule,
  drill,
  drillAttempts,
  onAttempt,
  onDrillPassed,
}: PracticeIDEViewProps) {
  const user = useAuthStore((s) => s.user);
  const isPrivileged = user?.role === 'admin' || user?.role === 'faculty';
  const allowedLanguages = subject === 'DSA' ? ['python', 'c', 'cpp', 'java'] : ['python'];

  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(drill.scaffoldCode.python ?? '# Write your code here\n');
  const [stdinInput, setStdinInput] = useState('');
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [codeVerified, setCodeVerified] = useState(false);
  const [verificationFeedback, setVerificationFeedback] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | undefined>();
  const [timedOut, setTimedOut] = useState(false);
  const [testCases, setTestCases] = useState<TestCase[]>(drill.testCases);

  useEffect(() => {
    const defaultLang = 'python';
    setLanguage(defaultLang);
    setCode(drill.scaffoldCode[defaultLang] ?? '# Write your code here\n');
    setTestCases(drill.testCases);
    setStdout('');
    setStderr('');
    setCodeVerified(false);
    setVerificationFeedback(null);
  }, [moduleId, subject, drill]);

  const handleLanguageChange = useCallback(
    (lang: string) => {
      setLanguage(lang);
      if (drill.scaffoldCode[lang]) {
        setCode(drill.scaffoldCode[lang]);
      }
      setStdout('');
      setStderr('');
      setCodeVerified(false);
      setVerificationFeedback(null);
    },
    [drill]
  );

  const handleReset = useCallback(() => {
    if (drill.scaffoldCode[language]) {
      setCode(drill.scaffoldCode[language]);
    }
    setStdout('');
    setStderr('');
    setCodeVerified(false);
    setVerificationFeedback(null);
  }, [drill, language]);

  const handleAutoFillSolution = useCallback(() => {
    setLanguage('python');
    setCode(drill.hints.solution);
    setVerificationFeedback('Solution loaded (Faculty / Admin access).');
    setCodeVerified(true);
  }, [drill.hints.solution]);

  const isSubstantialEdit = useCallback((): { ok: boolean; reason?: string } => {
    const starter = drill.scaffoldCode[language] ?? drill.scaffoldCode.python ?? '';
    const cleanedUser = stripCommentsAndSpace(code);
    const cleanedStarter = stripCommentsAndSpace(starter);

    if (cleanedUser === cleanedStarter || cleanedUser.length < cleanedStarter.length + 10) {
      return {
        ok: false,
        reason: 'Write your implementation logic first (run was not counted as a valid attempt).',
      };
    }

    const hasLogicConstruct =
      /(\bfor\b|\bwhile\b|\bif\b|\breturn\b|\bsort\b|\bappend\b|\bpush|\bswap|\bscanf|\bcin\b|\bScanner|\bArrays\b)/.test(
        code
      );
    if (!hasLogicConstruct) {
      return {
        ok: false,
        reason: 'Include algorithmic control flow/logic beyond a bare print statement.',
      };
    }

    return { ok: true };
  }, [code, drill.scaffoldCode, language]);

  const verifyWithModelOrStructure = useCallback(
    async (execSucceeded: boolean): Promise<boolean> => {
      if (isPrivileged) {
        setCodeVerified(true);
        return true;
      }

      const check = isSubstantialEdit();
      if (!check.ok) {
        setCodeVerified(false);
        setVerificationFeedback(check.reason ?? 'Write real code first.');
        return false;
      }

      if (!execSucceeded) {
        setCodeVerified(false);
        setVerificationFeedback('Fix compile/runtime errors before verifying your attempt.');
        return false;
      }

      try {
        const status = (await aiApi.status()) as { model_loaded?: boolean };
        if (status?.model_loaded) {
          const reply = await aiApi.chat(
            [
              {
                role: 'user',
                content: `Problem: ${drill.title} — ${drill.description}\nLanguage: ${language}\nCode:\n${code}\n\nDid the student write a genuine algorithmic attempt (not a trivial stub)? Reply with VERIFIED: or REJECTED: followed by 1 short sentence.`,
              },
            ],
            'Check if a student made an honest algorithmic attempt. Reject fake stubs or untouched boilerplate.',
            0.1
          );
          const accepted = reply.trim().toUpperCase().startsWith('VERIFIED');
          setCodeVerified(accepted);
          setVerificationFeedback(reply.trim());
          return accepted;
        }
      } catch {
        // Fallback cleanly to structural verification
      }

      setCodeVerified(true);
      setVerificationFeedback('Code attempt verified cleanly.');
      return true;
    },
    [isPrivileged, isSubstantialEdit, drill, language, code]
  );

  const executeTestCases = useCallback(async () => {
    if (!drill.testCases.length) {
      return { results: [] as TestCase[], allPassed: false, hadExecError: false };
    }
    const results: TestCase[] = [];
    let allPassed = true;
    let hadExecError = false;

    for (const tc of drill.testCases) {
      try {
        const prepared =
          language === 'python'
            ? buildPythonTestSource(code, tc.input)
            : { source: code, stdin: tc.input || null };

        const result = await invoke<{
          stdout: string;
          stderr: string;
          exit_code: number;
        }>('run_code', {
          language,
          sourceCode: prepared.source,
          stdinInput: prepared.stdin,
        });

        if (result.exit_code !== 0) hadExecError = true;
        const actual = result.stdout.trim();
        const passed = result.exit_code === 0 && actual === tc.expectedOutput.trim();
        if (!passed) allPassed = false;

        results.push({
          ...tc,
          actualOutput: result.exit_code === 0 ? actual : result.stderr.trim() || `Exit ${result.exit_code}`,
          passed,
        });
      } catch (err) {
        hadExecError = true;
        results.push({ ...tc, actualOutput: String(err), passed: false });
        allPassed = false;
      }
    }

    setTestCases(results);
    return { results, allPassed, hadExecError };
  }, [drill.testCases, language, code]);

  const handleRun = useCallback(async () => {
    setIsRunning(true);
    setStdout('');
    setStderr('');
    setDurationMs(undefined);
    setTimedOut(false);

    const edited = isSubstantialEdit();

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

      const execOk = result.exit_code === 0 && !result.timed_out;
      let allTestsPassed = false;

      if (execOk && drill.testCases.length > 0) {
        const tcSummary = await executeTestCases();
        allTestsPassed = tcSummary.allPassed;
      }

      if (edited.ok) {
        onAttempt?.();
        const verified = await verifyWithModelOrStructure(execOk);
        if (allTestsPassed && (isPrivileged || verified)) {
          setCodeVerified(true);
          setVerificationFeedback('Code verified and all test cases passed!');
          onDrillPassed?.();
        }
      } else if (isPrivileged && allTestsPassed) {
        setCodeVerified(true);
        setVerificationFeedback('All test cases passed (Faculty / Admin access).');
        onDrillPassed?.();
      } else {
        setCodeVerified(false);
        setVerificationFeedback(edited.reason ?? null);
      }
    } catch (err) {
      setStderr(String(err));
      setVerificationFeedback('Execution error — check syntax and installed compiler.');
    } finally {
      setIsRunning(false);
    }
  }, [
    language,
    code,
    stdinInput,
    drill.testCases.length,
    executeTestCases,
    isSubstantialEdit,
    onAttempt,
    verifyWithModelOrStructure,
    isPrivileged,
    onDrillPassed,
  ]);

  const handleRunTests = useCallback(async () => {
    if (!drill.testCases.length) return;
    setIsRunning(true);

    const edited = isSubstantialEdit();
    const { allPassed, hadExecError } = await executeTestCases();
    setIsRunning(false);

    if (edited.ok) {
      onAttempt?.();
      await verifyWithModelOrStructure(!hadExecError);
    } else {
      setCodeVerified(false);
      setVerificationFeedback(edited.reason ?? null);
    }

    if (allPassed && (isPrivileged || edited.ok)) {
      setCodeVerified(true);
      setVerificationFeedback('All test cases passed and verified!');
      onDrillPassed?.();
    }
  }, [drill.testCases.length, executeTestCases, isSubstantialEdit, onAttempt, verifyWithModelOrStructure, isPrivileged, onDrillPassed]);

  if (testsLocked) {
    return (
      <div className="practice-ide-view">
        <div
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-primary)',
            borderLeft: '4px solid var(--accent-primary)',
            borderRadius: 'var(--radius-md)',
            padding: '28px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Lock size={24} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>
              Practice Lab &amp; Tests Locked
            </h3>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            You can watch <strong>Animate &amp; Sim</strong> freely for this topic, while graded coding tests unlock once prerequisite topics are mastered:
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {unmetPrereqModules.map((p) => (
              <button
                key={p.id}
                type="button"
                className="piv-btn run"
                onClick={() => onNavigateModule?.(p.id)}
              >
                Master {p.title}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!codeAvailable) {
    return (
      <div className="practice-ide-view">
        <div
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-primary)',
            borderLeft: '4px solid var(--accent-primary)',
            borderRadius: 'var(--radius-md)',
            padding: '28px',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <BookOpen size={28} color="var(--text-primary)" />
          <div>
            <h3 style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '6px' }}>
              No Code Lab for This Topic
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              This topic is conceptual. Complete <strong>Animate &amp; Sim</strong> and pass the{' '}
              <strong>Mastery Check</strong> quiz to master it.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="practice-ide-view">
      <div className="piv-brief">
        <div className="piv-brief-title">{drill.title}</div>
        <p className="piv-brief-desc">{drill.description}</p>
      </div>

      <div className="piv-toolbar">
        <LanguageSelector
          value={language}
          onChange={handleLanguageChange}
          disabled={isRunning}
          allowedLanguages={allowedLanguages}
        />
        <div className="piv-toolbar-actions">
          {isPrivileged && (
            <button
              type="button"
              className="piv-btn autofill"
              onClick={handleAutoFillSolution}
              disabled={isRunning}
              title="Available for Faculty & Admin"
            >
              <Wand2 size={14} /> Auto-Fill Solution
            </button>
          )}
          {!isPrivileged && codeVerified && (
            <span className="piv-verified-pill">
              <CheckCircle2 size={13} color="var(--accent-success)" /> Verified
            </span>
          )}
          <button type="button" className="piv-btn reset" onClick={handleReset} disabled={isRunning}>
            <RotateCcw size={14} /> Reset
          </button>
          <button type="button" className="piv-btn run" onClick={handleRun} disabled={isRunning}>
            {isRunning ? <Loader2 size={14} /> : <Play size={14} />}
            {isRunning ? 'Running & Verifying...' : 'Run & Verify'}
          </button>
        </div>
      </div>

      <div className="piv-split">
        <div className="piv-editor-pane">
          <CodeEditor
            value={code}
            onChange={(nextVal) => {
              setCode(nextVal);
              if (!isPrivileged) {
                setCodeVerified(false);
              }
            }}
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

      <HintSolutionTabs
        attempts={drillAttempts}
        visualTrace={drill.hints.visualTrace}
        aiHint={drill.hints.aiHint}
        scaffold={drill.hints.scaffold}
        solution={drill.hints.solution}
        isPrivileged={isPrivileged}
        codeVerified={codeVerified}
        verificationFeedback={verificationFeedback}
      />

      <style>{`
        .practice-ide-view { display: flex; flex-direction: column; gap: 12px; padding: 16px 20px; }
        .piv-brief {
          background: var(--bg-secondary); border: 1px solid var(--border-primary);
          border-radius: var(--radius-md); padding: 12px 16px;
        }
        .piv-brief-title { font-size: 0.94rem; font-weight: 700; color: var(--text-primary); margin-bottom: 4px; }
        .piv-brief-desc { font-size: 0.84rem; color: var(--text-secondary); }
        .piv-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
        .piv-toolbar-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .piv-verified-pill {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 5px 10px; border-radius: var(--radius-full);
          background: var(--bg-secondary); border: 1px solid var(--accent-success);
          font-size: 0.76rem; font-weight: 700; color: var(--text-primary);
        }
        .piv-btn {
          display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px;
          border: 1px solid var(--border-primary); border-radius: var(--radius-sm);
          font-size: 0.82rem; font-weight: 600; cursor: pointer; font-family: var(--font-sans);
        }
        .piv-btn.reset, .piv-btn.autofill { background: var(--bg-secondary); color: var(--text-primary); }
        .piv-btn.autofill:hover { border-color: var(--accent-primary); }
        .piv-btn.run { background: var(--accent-primary); border-color: var(--accent-primary); color: #ffffff; }
        .piv-btn.run:hover:not(:disabled) { background: var(--accent-primary-hover); }
        .piv-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .piv-split { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        @media (max-width: 900px) { .piv-split { grid-template-columns: 1fr; } }
        .piv-editor-pane, .piv-io-pane { min-width: 0; }
      `}</style>
    </div>
  );
}
