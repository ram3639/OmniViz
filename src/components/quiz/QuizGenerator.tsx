/**
 * src/components/quiz/QuizGenerator.tsx
 * ─────────────────────────────────────
 * Quiz generator supporting:
 *   - Topic presets or custom topic
 *   - Difficulty selection: Beginner | Intermediate | Advanced
 *   - Document / PDF upload (extracts text in-app via Rust PDF/text parser)
 *   - Uses local AI model when running, with clean offline quiz synthesis fallback
 *   - Records completed scores in SQLite for Dashboard Score Tracker
 */

import { useState, useCallback } from 'react';
import { FileText, FileUp, Loader2, Sparkles, X } from 'lucide-react';
import { useAI, type QuizQuestion } from '../../hooks/useAI';
import { aiApi, progressApi } from '../../lib/tauriApi';
import { useAuthStore } from '../../stores/authStore';
import QuizSession from './QuizSession';

type Difficulty = 'beginner' | 'intermediate' | 'advanced';

const TOPIC_PRESETS = [
  { label: 'Linked Lists & Reversal', value: 'linked-list' },
  { label: 'Hashing & Collision Handling', value: 'hashing' },
  { label: 'Sorting & Searching Algorithms', value: 'sorting-searching' },
  { label: 'Binary Search & AVL Trees', value: 'bst-avl' },
  { label: 'Graphs, Dijkstra & MST', value: 'graphs-mst' },
  { label: 'Dynamic Programming & Backtracking', value: 'dp-backtracking' },
  { label: 'AI Search (A*, AO*, CSP, Minimax)', value: 'a-star-ai' },
  { label: 'Tokenization, Embeddings & Transformers', value: 'nlp-transformers' },
];

function buildOfflineQuestions(
  title: string,
  difficulty: Difficulty,
  docText: string,
  count: number,
  theoryPercent: number
): QuizQuestion[] {
  const sentences = docText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 35 && s.length < 180);

  const theoryBank: QuizQuestion[] = [
    {
      question: `[THEORY · ${difficulty.toUpperCase()}] What core invariant or principle governs ${title}?`,
      options: [
        sentences[0] || `Structured state transitions, boundary termination, and complexity bounds in ${title}.`,
        'Ignoring input bounds and skipping termination checks',
        'Disabling memory allocation completely during execution',
        'Converting all loops into constant zero steps',
      ],
      correct: 0,
      explanation: `At the ${difficulty} level, ${title} relies on preserving clear state invariants.`,
    },
    {
      question: `[THEORY · ${difficulty.toUpperCase()}] Why do edge inputs (empty input, single item, duplicates) matter in ${title}?`,
      options: [
        'They expose off-by-one defects and confirm termination invariants',
        'They overclock CPU cache lines automatically',
        'They eliminate the need for asymptotic analysis',
        'They only affect display resolution',
      ],
      correct: 0,
      explanation: 'Edge inputs verify base conditions and boundary guards.',
    },
    {
      question: `[THEORY · ${difficulty.toUpperCase()}] Which trade-off distinguishes optimal designs in ${title}?`,
      options: [
        'Balancing asymptotic time complexity against auxiliary memory / heuristic cost',
        'Hardcoding network ports inside CSS styles',
        'Replacing logic with random timers',
        'Skipping validation tests completely',
      ],
      correct: 0,
      explanation: 'Time-space trade-offs determine practical scalability.',
    },
    {
      question: `[THEORY · ${difficulty.toUpperCase()}] What is the most reliable way to verify unexpected state transitions in ${title}?`,
      options: [
        'Inspect step-by-step state snapshots and check loop invariants',
        'Re-run untouched starter code without edits',
        'Remove all assertions and output logging',
        'Change color themes mid-run',
      ],
      correct: 0,
      explanation: 'Tracing intermediate frames isolates exact divergence points.',
    },
  ];

  sentences.slice(1, 8).forEach((sent, i) => {
    theoryBank.push({
      question: `[THEORY · ${difficulty.toUpperCase()}] From the uploaded document (${title}), which statement is accurate (#${i + 1})?`,
      options: [
        sent,
        'Termination checks are unnecessary for recursive or iterative pipelines.',
        'All computation occurs without state variables or structures.',
        'Dataset size never influences runtime steps.',
      ],
      correct: 0,
      explanation: `Derived from source: "${sent}"`,
    });
  });

  const sumsBank: QuizQuestion[] = [
    {
      question: `[SUM / TRACE · ${difficulty.toUpperCase()}] Applying Binary Search on a sorted array of 64 elements, what is the maximum number of comparisons?`,
      options: ['7 comparisons (ceil(log2(64)) + 1)', '32 comparisons', '64 comparisons', '2 comparisons'],
      correct: 0,
      explanation: 'Binary Search halves the search range each probe: log2(64) = 6 splits + final check = at most 7 probes.',
    },
    {
      question: `[SUM / TRACE · ${difficulty.toUpperCase()}] Using open addressing linear probing with table size M = 7, keys [10, 17, 24] map to indices:`,
      options: ['3, 4, 5 (10%7=3, 17%7 collides at 3 -> 4, 24%7 collides -> 5)', '3, 3, 3 without probing', '0, 1, 2', '10, 17, 24'],
      correct: 0,
      explanation: '10 % 7 = 3; 17 % 7 = 3 (probes to 4); 24 % 7 = 3 (probes to 5).',
    },
    {
      question: `[SUM / TRACE · ${difficulty.toUpperCase()}] Evaluate Reverse Polish Notation (RPN) expression "5 3 + 2 *" using a LIFO Stack:`,
      options: ['16', '11', '13', '30'],
      correct: 0,
      explanation: 'Push 5, push 3, + yields 8; push 2, * pops 2 and 8 -> 8 * 2 = 16.',
    },
    {
      question: `[SUM / TRACE · ${difficulty.toUpperCase()}] In A* Search, node N has path cost g(N) = 7 and Manhattan distance h(N) = 5. What is f(N)?`,
      options: ['12', '2', '35', '1.4'],
      correct: 0,
      explanation: 'f(N) = g(N) + h(N) = 7 + 5 = 12.',
    },
    {
      question: `[SUM / TRACE · ${difficulty.toUpperCase()}] For 1 pass of Bubble Sort on [42, 17, 58, 9], what is the array state after the full first outer pass?`,
      options: ['[17, 42, 9, 58]', '[9, 17, 42, 58]', '[42, 17, 9, 58]', '[17, 9, 58, 42]'],
      correct: 0,
      explanation: '42 & 17 swap -> [17, 42, 58, 9]; 42 < 58 stays; 58 & 9 swap -> [17, 42, 9, 58]. Largest 58 bubbles to end.',
    },
    {
      question: `[SUM / TRACE · ${difficulty.toUpperCase()}] In Gradient Descent, theta = 6.0, gradient dJ/dtheta = 4.0, learning rate alpha = 0.25. What is the new theta?`,
      options: ['5.0', '7.0', '2.0', '1.0'],
      correct: 0,
      explanation: 'theta_new = theta - alpha * grad = 6.0 - (0.25 * 4.0) = 5.0.',
    },
  ];

  const theoryCount = Math.round((count * theoryPercent) / 100);
  const sumsCount = Math.max(0, count - theoryCount);
  const out: QuizQuestion[] = [];
  for (let i = 0; i < theoryCount; i++) {
    out.push(theoryBank[i % theoryBank.length]);
  }
  for (let j = 0; j < sumsCount; j++) {
    out.push(sumsBank[j % sumsBank.length]);
  }
  return out;
}

export default function QuizGenerator() {
  const user = useAuthStore((s) => s.user);
  const { generateQuiz, isLoading, error, clearError, modelStatus } = useAI();

  const [topic, setTopic] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('intermediate');
  const [numQuestions, setNumQuestions] = useState(5);
  const [theoryPercent, setTheoryPercent] = useState(60);
  const [docName, setDocName] = useState<string | null>(null);
  const [docText, setDocText] = useState('');
  const [docError, setDocError] = useState<string | null>(null);
  const [extractingDoc, setExtractingDoc] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);

  const effectiveTopic = docName
    ? docName.replace(/\.[^.]+$/, '')
    : topic === '__custom__'
    ? customTopic
    : topic;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocError(null);
    setExtractingDoc(true);
    try {
      const buf = await file.arrayBuffer();
      const bytes = Array.from(new Uint8Array(buf));
      const extracted = await aiApi.extractDocumentText(bytes, file.name);
      setDocName(file.name);
      setDocText(extracted);
    } catch (err) {
      setDocError(String(err));
      setDocName(null);
      setDocText('');
    } finally {
      setExtractingDoc(false);
      e.target.value = '';
    }
  };

  const sumsPercent = 100 - theoryPercent;
  const theoryCount = Math.round((numQuestions * theoryPercent) / 100);
  const sumsCount = Math.max(0, numQuestions - theoryCount);

  const handleGenerate = useCallback(async () => {
    if (!effectiveTopic && !docText) return;
    clearError();
    setDocError(null);
    const label = effectiveTopic || 'Uploaded Document';
    const mixInstruction = `Mix EXACTLY ${theoryCount} conceptual/theory questions (${theoryPercent}%) and ${sumsCount} numerical/trace/problem-solving sum questions (${sumsPercent}%).`;
    const chunks = docText
      ? [`Source document (${docName}):\n${docText.slice(0, 6000)}\n\n${mixInstruction}`]
      : [`Topic: ${label}. Level: ${difficulty}. ${mixInstruction}`];

    if (modelStatus?.model_loaded) {
      try {
        const result = await generateQuiz(chunks, numQuestions, [], difficulty);
        setQuestions(result);
        return;
      } catch {
        // Fall through to offline synthesis if local model fails
      }
    }

    setQuestions(buildOfflineQuestions(label, difficulty, docText, numQuestions, theoryPercent));
  }, [effectiveTopic, docText, docName, difficulty, numQuestions, theoryPercent, sumsPercent, theoryCount, sumsCount, modelStatus, generateQuiz, clearError]);

  const handleQuizComplete = useCallback(
    (correct: number, total: number) => {
      if (!user) return;
      progressApi
        .recordQuizScore(
          user.id,
          docName ? 'pdf' : 'topic',
          effectiveTopic || 'Custom Quiz',
          difficulty,
          correct,
          total
        )
        .catch(() => {});
    },
    [user, docName, effectiveTopic, difficulty]
  );

  if (questions) {
    return (
      <div style={{ padding: '24px' }}>
        <QuizSession
          questions={questions}
          title={`${effectiveTopic || 'Quiz'} (${difficulty.toUpperCase()})`}
          onComplete={handleQuizComplete}
          onRestart={() => setQuestions(null)}
          onExit={() => setQuestions(null)}
        />
      </div>
    );
  }

  return (
    <div style={{ padding: '28px 32px', maxWidth: '620px', margin: '0 auto' }}>
      <div style={{ marginBottom: '22px' }}>
        <h1
          style={{
            fontSize: '1.45rem',
            fontWeight: 800,
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '6px',
          }}
        >
          <FileText size={22} /> Quiz Generator
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
          Choose a topic or upload a PDF/text document and select difficulty.
        </p>
      </div>

      {/* Document Upload (PDF / TXT / MD) */}
      <div style={{ marginBottom: '18px' }}>
        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
          Upload PDF or Study Document (Optional)
        </label>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '12px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-secondary)',
            border: '1px dashed var(--border-secondary)',
            flexWrap: 'wrap',
          }}
        >
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-primary)',
              color: 'var(--text-primary)',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <FileUp size={15} />
            {extractingDoc ? 'Reading...' : 'Choose PDF / TXT / MD'}
            <input
              type="file"
              accept=".pdf,.txt,.md,.csv"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
          </label>
          {docName && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-primary)' }}>
              <span>{docName} ({docText.length} chars)</span>
              <button
                type="button"
                onClick={() => {
                  setDocName(null);
                  setDocText('');
                }}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Topic Selector */}
      <div style={{ marginBottom: '18px' }}>
        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
          Topic {docName ? '(Using uploaded file)' : ''}
        </label>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={Boolean(docName)}
          style={{
            width: '100%',
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            fontSize: '0.88rem',
            outline: 'none',
          }}
        >
          <option value="">Select a topic...</option>
          {TOPIC_PRESETS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
          <option value="__custom__">Custom topic...</option>
        </select>

        {topic === '__custom__' && !docName && (
          <input
            type="text"
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder="Enter custom topic..."
            style={{
              width: '100%',
              padding: '10px 14px',
              marginTop: '10px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-primary)',
              fontSize: '0.88rem',
              outline: 'none',
            }}
          />
        )}
      </div>

      {/* Difficulty Level */}
      <div style={{ marginBottom: '18px' }}>
        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
          Difficulty Level
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
          {(['beginner', 'intermediate', 'advanced'] as Difficulty[]).map((lvl) => (
            <button
              type="button"
              key={lvl}
              onClick={() => setDifficulty(lvl)}
              style={{
                padding: '9px 10px',
                borderRadius: 'var(--radius-sm)',
                border: difficulty === lvl ? '1px solid var(--accent-primary)' : '1px solid var(--border-primary)',
                background: difficulty === lvl ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                color: difficulty === lvl ? '#ffffff' : 'var(--text-primary)',
                fontWeight: 700,
                fontSize: '0.82rem',
                textTransform: 'capitalize',
                cursor: 'pointer',
              }}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Question Count */}
      <div style={{ marginBottom: '18px' }}>
        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
          Number of Questions: {numQuestions}
        </label>
        <input
          type="range"
          min={3}
          max={15}
          value={numQuestions}
          onChange={(e) => setNumQuestions(Number(e.target.value))}
          style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
        />
      </div>

      {/* Theory % vs Sums % Split */}
      <div style={{ marginBottom: '22px', padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-secondary)', border: '1px solid var(--border-primary)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Question Mix: {theoryPercent}% Theory ({theoryCount}) / {sumsPercent}% Sums &amp; Traces ({sumsCount})
          </label>
          <div style={{ display: 'flex', gap: '5px' }}>
            {[100, 70, 50, 30, 0].map((pct) => (
              <button
                type="button"
                key={pct}
                onClick={() => setTheoryPercent(pct)}
                style={{
                  padding: '3px 8px',
                  borderRadius: 'var(--radius-sm)',
                  border: theoryPercent === pct ? '1px solid var(--accent-primary)' : '1px solid var(--border-primary)',
                  background: theoryPercent === pct ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                  color: theoryPercent === pct ? '#ffffff' : 'var(--text-secondary)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {pct}/{100 - pct}
              </button>
            ))}
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={10}
          value={theoryPercent}
          onChange={(e) => setTheoryPercent(Number(e.target.value))}
          style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
        />
      </div>

      {(error || docError) && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-secondary)',
            borderLeft: '3px solid var(--accent-primary)',
            border: '1px solid var(--border-primary)',
            color: 'var(--text-primary)',
            fontSize: '0.84rem',
            marginBottom: '16px',
          }}
        >
          {docError || error}
        </div>
      )}

      <button
        type="button"
        onClick={handleGenerate}
        disabled={(!effectiveTopic && !docText) || isLoading || extractingDoc}
        style={{
          width: '100%',
          padding: '12px',
          borderRadius: 'var(--radius-sm)',
          border: 'none',
          background:
            (effectiveTopic || docText) && !isLoading ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
          color: (effectiveTopic || docText) && !isLoading ? '#ffffff' : 'var(--text-tertiary)',
          fontWeight: 700,
          fontSize: '0.94rem',
          cursor: (effectiveTopic || docText) && !isLoading ? 'pointer' : 'not-allowed',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
        }}
      >
        {isLoading ? (
          <>
            <Loader2 size={18} /> Generating Quiz...
          </>
        ) : (
          <>
            <Sparkles size={18} /> Generate Quiz
          </>
        )}
      </button>
    </div>
  );
}
