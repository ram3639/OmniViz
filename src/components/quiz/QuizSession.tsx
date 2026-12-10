/**
 * src/components/quiz/QuizSession.tsx
 * ───────────────────────────────────
 * Quiz session player showing one question at a time with a progress bar,
 * prev/next navigation, and a summary at the end (practice-only, no grades).
 * Tracks answers for the summary but does NOT persist scores.
 */

import { useState, useCallback } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Minus,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import QuizCard from './QuizCard';
import type { QuizQuestion } from '../../hooks/useAI';

interface QuizSessionProps {
  questions: QuizQuestion[];
  title?: string;
  onRestart?: () => void;
  onExit?: () => void;
  onComplete?: (correct: number, total: number) => void;
}

interface AnswerRecord {
  selected: number;
  correct: boolean;
}

export default function QuizSession({
  questions,
  title = 'Practice Quiz',
  onRestart,
  onExit,
  onComplete,
}: QuizSessionProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Map<number, AnswerRecord>>(
    new Map(),
  );
  const [showSummary, setShowSummary] = useState(false);

  const handleAnswer = useCallback(
    (questionIdx: number, selectedIndex: number, isCorrect: boolean) => {
      setAnswers((prev) => {
        const next = new Map(prev);
        next.set(questionIdx, { selected: selectedIndex, correct: isCorrect });
        return next;
      });
    },
    [],
  );

  const correctCount = Array.from(answers.values()).filter(
    (a) => a.correct,
  ).length;
  const progress = ((currentIdx + 1) / questions.length) * 100;

  // ── Summary View ──
  if (showSummary) {
    return (
      <div style={{ padding: '32px', maxWidth: '540px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <Trophy
            size={48}
            color="var(--accent-warning)"
            style={{ marginBottom: '16px' }}
          />
          <h2
            style={{
              fontSize: '1.4rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              marginBottom: '8px',
            }}
          >
            Practice Complete!
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            You got {correctCount} out of {questions.length} correct.
          </p>
        </div>

        {/* Per-question summary */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginBottom: '28px',
          }}
        >
          {questions.map((q, idx) => {
            const answer = answers.get(idx);
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-primary)',
                }}
              >
                <span
                  style={{
                    color: answer?.correct
                      ? 'var(--accent-success)'
                      : answer
                        ? 'var(--accent-error)'
                        : 'var(--text-tertiary)',
                    fontSize: '1rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  {answer?.correct ? (
                    <CheckCircle2 size={15} />
                  ) : answer ? (
                    <XCircle size={15} />
                  ) : (
                    <Minus size={15} />
                  )}
                </span>
                <span
                  style={{
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem',
                    flex: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Q{idx + 1}: {q.question}
                </span>
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div
          style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}
        >
          {onRestart && (
            <button
              onClick={onRestart}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 20px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-primary)',
                color: '#fff',
                border: 'none',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={16} /> Try Again
            </button>
          )}
          {onExit && (
            <button
              onClick={onExit}
              style={{
                padding: '10px 20px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-tertiary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-primary)',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Back to Generator
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── Question View ──
  return (
    <div style={{ maxWidth: '640px', margin: '0 auto' }}>
      {/* Title & Progress */}
      <div style={{ marginBottom: '20px' }}>
        <h2
          style={{
            fontSize: '1.1rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '12px',
          }}
        >
          {title}
        </h2>
        <div
          style={{
            height: '4px',
            borderRadius: '2px',
            background: 'var(--bg-tertiary)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progress}%`,
              background: 'var(--accent-primary)',
              borderRadius: '2px',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>

      {/* Current Question */}
      <QuizCard
        key={currentIdx}
        question={questions[currentIdx]}
        questionNum={currentIdx + 1}
        totalQuestions={questions.length}
        onAnswer={(sel, correct) => handleAnswer(currentIdx, sel, correct)}
      />

      {/* Navigation */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '20px',
        }}
      >
        <button
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((i) => i - 1)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '8px 16px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-primary)',
            cursor: currentIdx === 0 ? 'not-allowed' : 'pointer',
            opacity: currentIdx === 0 ? 0.5 : 1,
          }}
        >
          <ChevronLeft size={16} /> Previous
        </button>

        {currentIdx < questions.length - 1 ? (
          <button
            onClick={() => setCurrentIdx((i) => i + 1)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '8px 16px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--accent-primary)',
              color: '#fff',
              border: 'none',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Next <ChevronRight size={16} />
          </button>
        ) : (
          <button
            onClick={() => {
              setShowSummary(true);
              onComplete?.(correctCount, questions.length);
            }}
            style={{
              padding: '8px 20px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--accent-success)',
              color: '#fff',
              border: 'none',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Finish Quiz
          </button>
        )}
      </div>
    </div>
  );
}
