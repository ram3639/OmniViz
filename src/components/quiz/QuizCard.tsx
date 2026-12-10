/**
 * src/components/quiz/QuizCard.tsx
 * ────────────────────────────────
 * Single MCQ question card with radio-button options,
 * "Check Answer" button, and green/red correctness feedback
 * with explanation text. Used inside QuizSession.
 */

import { useState } from 'react';
import { Check, CheckCircle2, X, XCircle } from 'lucide-react';
import type { QuizQuestion } from '../../hooks/useAI';

interface QuizCardProps {
  question: QuizQuestion;
  questionNum: number;
  totalQuestions: number;
  onAnswer: (selectedIndex: number, isCorrect: boolean) => void;
}

export default function QuizCard({
  question,
  questionNum,
  totalQuestions,
  onAnswer,
}: QuizCardProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  const isCorrect = selected === question.correct;

  const handleCheck = () => {
    if (selected === null) return;
    setChecked(true);
    onAnswer(selected, selected === question.correct);
  };

  return (
    <div
      style={{
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--radius-md)',
        padding: '24px',
        border: '1px solid var(--border-primary)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}
      >
        <span
          style={{
            fontSize: '0.8rem',
            color: 'var(--text-tertiary)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          Question {questionNum} of {totalQuestions}
        </span>
      </div>

      {/* Question Text */}
      <h3
        style={{
          fontSize: '1.05rem',
          fontWeight: 600,
          color: 'var(--text-primary)',
          marginBottom: '20px',
          lineHeight: 1.5,
        }}
      >
        {question.question}
      </h3>

      {/* Options */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          marginBottom: '20px',
        }}
      >
        {question.options.map((option, idx) => {
          const isThis = selected === idx;
          const showCorrect = checked && idx === question.correct;
          const showWrong = checked && isThis && !isCorrect;

          let borderColor = 'var(--border-primary)';
          let bgColor = 'transparent';
          if (showCorrect) {
            borderColor = 'var(--accent-success)';
            bgColor = 'rgba(52, 211, 153, 0.08)';
          } else if (showWrong) {
            borderColor = 'var(--accent-error)';
            bgColor = 'rgba(248, 113, 113, 0.08)';
          } else if (isThis && !checked) {
            borderColor = 'var(--accent-primary)';
            bgColor = 'rgba(96, 165, 250, 0.06)';
          }

          return (
            <label
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                border: `1px solid ${borderColor}`,
                borderRadius: 'var(--radius-sm)',
                cursor: checked ? 'default' : 'pointer',
                background: bgColor,
                transition: 'all 0.15s ease',
              }}
            >
              <input
                type="radio"
                name={`q-${questionNum}`}
                checked={isThis}
                disabled={checked}
                onChange={() => setSelected(idx)}
                style={{ accentColor: 'var(--accent-primary)' }}
              />
              <span
                style={{
                  color: 'var(--text-primary)',
                  fontSize: '0.95rem',
                  flex: 1,
                }}
              >
                {option}
              </span>
              {showCorrect && (
                <Check size={18} color="var(--accent-success)" />
              )}
              {showWrong && <X size={18} color="var(--accent-error)" />}
            </label>
          );
        })}
      </div>

      {/* Check / Feedback */}
      {!checked ? (
        <button
          onClick={handleCheck}
          disabled={selected === null}
          style={{
            padding: '10px 24px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background:
              selected !== null
                ? 'var(--accent-primary)'
                : 'var(--bg-tertiary)',
            color:
              selected !== null ? '#fff' : 'var(--text-tertiary)',
            fontWeight: 600,
            cursor: selected !== null ? 'pointer' : 'not-allowed',
            fontSize: '0.9rem',
          }}
        >
          Check Answer
        </button>
      ) : (
        <div
          style={{
            padding: '14px 16px',
            borderRadius: 'var(--radius-sm)',
            background: isCorrect
              ? 'rgba(52, 211, 153, 0.08)'
              : 'rgba(248, 113, 113, 0.08)',
            border: `1px solid ${isCorrect ? 'var(--accent-success)' : 'var(--accent-error)'}`,
          }}
        >
          <div
            style={{
              fontWeight: 600,
              fontSize: '0.9rem',
              color: isCorrect
                ? 'var(--accent-success)'
                : 'var(--accent-error)',
              marginBottom: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {isCorrect ? <><CheckCircle2 size={15} /> Correct!</> : <><XCircle size={15} /> Incorrect</>}
          </div>
          {question.explanation && (
            <p
              style={{
                color: 'var(--text-secondary)',
                fontSize: '0.85rem',
                lineHeight: 1.5,
                margin: 0,
              }}
            >
              {question.explanation}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
