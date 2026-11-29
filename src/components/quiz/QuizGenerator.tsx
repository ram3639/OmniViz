/**
 * src/components/quiz/QuizGenerator.tsx
 * ─────────────────────────────────────
 * Upload-and-generate quiz UI for OmniViz.
 * Supports topic selection from module registry or free-text input.
 * Configurable question count. On generate, calls AI quiz generation
 * and renders a QuizSession. Practice-only, no grading.
 */

import { useState, useCallback } from 'react';
import { FileText, Sparkles, Loader2, AlertCircle } from 'lucide-react';
import { useAI, type QuizQuestion } from '../../hooks/useAI';
import QuizSession from './QuizSession';

/** Preset topics matching module registry subjects */
const TOPIC_PRESETS = [
  { label: 'Linked Lists', value: 'linked-list' },
  { label: 'Hashing', value: 'hashing' },
  { label: 'Binary Search Trees', value: 'bst' },
  { label: 'Graph Traversal', value: 'graph-bfs-dfs' },
  { label: 'Tokenization (NLP)', value: 'tokenization' },
  { label: 'Word Embeddings', value: 'embeddings' },
  { label: 'A* Search', value: 'a-star' },
  { label: 'Gradient Descent', value: 'gradient-descent' },
];

export default function QuizGenerator() {
  const { generateQuiz, isLoading, error, clearError, modelStatus } = useAI();

  const [topic, setTopic] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  const [numQuestions, setNumQuestions] = useState(5);
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);

  const effectiveTopic =
    topic === '__custom__' ? customTopic : topic;

  const handleGenerate = useCallback(async () => {
    if (!effectiveTopic) return;
    clearError();
    try {
      const topicText = `Topic: ${effectiveTopic}. Generate educational multiple-choice questions about this computer science topic. Cover key concepts, common pitfalls, and practical applications.`;
      const result = await generateQuiz([topicText], numQuestions);
      setQuestions(result);
    } catch {
      // Error is already set in the hook
    }
  }, [effectiveTopic, numQuestions, generateQuiz, clearError]);

  const handleRestart = useCallback(() => {
    setQuestions(null);
  }, []);

  // Show quiz session if questions are generated
  if (questions) {
    return (
      <div style={{ padding: '24px' }}>
        <QuizSession
          questions={questions}
          title={`Practice: ${effectiveTopic}`}
          onRestart={handleRestart}
          onExit={handleRestart}
        />
      </div>
    );
  }

  return (
    <div style={{ padding: '32px', maxWidth: '580px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <h1
          style={{
            fontSize: '1.5rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '8px',
          }}
        >
          <FileText size={24} /> Quiz Generator
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Pick a topic and generate practice quizzes powered by the local AI
          model.
        </p>
      </div>

      {/* Model status warning */}
      {modelStatus && !modelStatus.model_loaded && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(251, 191, 36, 0.08)',
            border: '1px solid var(--accent-warning)',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <AlertCircle size={18} color="var(--accent-warning)" />
          <span
            style={{ color: 'var(--accent-warning)', fontSize: '0.85rem' }}
          >
            AI model not loaded. Start it from Model Hub before generating
            quizzes.
          </span>
        </div>
      )}

      {/* Topic Selection */}
      <div style={{ marginBottom: '20px' }}>
        <label
          style={{
            display: 'block',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            marginBottom: '8px',
          }}
        >
          Topic
        </label>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            fontSize: '0.9rem',
            outline: 'none',
          }}
        >
          <option value="">Select a topic...</option>
          {TOPIC_PRESETS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
          <option value="__custom__">✏️ Custom topic...</option>
        </select>

        {topic === '__custom__' && (
          <input
            type="text"
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder="Enter your topic..."
            style={{
              width: '100%',
              padding: '10px 14px',
              marginTop: '10px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-primary)',
              fontSize: '0.9rem',
              outline: 'none',
            }}
          />
        )}
      </div>

      {/* Question Count */}
      <div style={{ marginBottom: '24px' }}>
        <label
          style={{
            display: 'block',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            marginBottom: '8px',
          }}
        >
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
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.75rem',
            color: 'var(--text-tertiary)',
            marginTop: '4px',
          }}
        >
          <span>3</span>
          <span>15</span>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(248, 113, 113, 0.08)',
            border: '1px solid var(--accent-error)',
            color: 'var(--accent-error)',
            fontSize: '0.85rem',
            marginBottom: '16px',
          }}
        >
          {error}
        </div>
      )}

      {/* Generate Button */}
      <button
        onClick={handleGenerate}
        disabled={!effectiveTopic || isLoading}
        style={{
          width: '100%',
          padding: '12px',
          borderRadius: 'var(--radius-sm)',
          border: 'none',
          background:
            effectiveTopic && !isLoading
              ? 'var(--accent-primary)'
              : 'var(--bg-tertiary)',
          color:
            effectiveTopic && !isLoading
              ? '#fff'
              : 'var(--text-tertiary)',
          fontWeight: 700,
          fontSize: '0.95rem',
          cursor:
            effectiveTopic && !isLoading ? 'pointer' : 'not-allowed',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
        }}
      >
        {isLoading ? (
          <>
            <Loader2 size={18} /> Generating...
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
