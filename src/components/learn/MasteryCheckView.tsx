/**
 * src/components/learn/MasteryCheckView.tsx
 * ─────────────────────────────────────────
 * Checkpoint quiz view for mastery verification. Loads questions from
 * quiz.json. Shows one question at a time with radio buttons and a
 * "Check" button. Tracks correct answers. Passing threshold (≥ 70%)
 * marks quiz_passed in progressStore.
 *
 * When all 3 checks pass (sim + drill + quiz), module status → mastered.
 * Also includes the "Know this already? Prove It" fast-track button.
 */

import { useState, useCallback } from 'react';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

interface MasteryCheckViewProps {
  moduleId: string;
  questions: QuizQuestion[];
  /** Whether the sim checkpoint is done */
  simDone: boolean;
  /** Whether the drill is passed */
  drillDone: boolean;
  /** Whether quiz was already passed */
  quizPassed: boolean;
  /** Callback when quiz is passed */
  onQuizPassed?: () => void;
  /** Callback for "Prove It" fast-track */
  onProveIt?: () => void;
}

export default function MasteryCheckView({
  questions,
  simDone,
  drillDone,
  quizPassed,
  onQuizPassed,
  onProveIt,
}: MasteryCheckViewProps) {
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const question = questions[currentQ];
  const passingThreshold = 0.7;

  const handleCheck = useCallback(() => {
    if (selectedAnswer === null || !question) return;
    setAnswered(true);
    if (selectedAnswer === question.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  }, [selectedAnswer, question]);

  const handleNext = useCallback(() => {
    if (currentQ < questions.length - 1) {
      setCurrentQ((q) => q + 1);
      setSelectedAnswer(null);
      setAnswered(false);
    } else {
      // Finished all questions
      setFinished(true);
      const finalCorrect = selectedAnswer === question?.correctIndex
        ? correctCount + 1
        : correctCount;
      const percentage = finalCorrect / questions.length;
      if (percentage >= passingThreshold) {
        onQuizPassed?.();
      }
    }
  }, [currentQ, questions.length, selectedAnswer, question, correctCount, onQuizPassed]);

  if (questions.length === 0) {
    return (
      <div className="mastery-check-empty">
        <p>✅ Mastery quiz content coming soon.</p>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', marginTop: '8px' }}>
          Quiz packs will be built in Phase 0D.
        </p>
        {onProveIt && (
          <button className="prove-it-btn" onClick={onProveIt}>
            🚀 Know this already? Prove It
          </button>
        )}
      </div>
    );
  }

  // ── Mastery checklist ──
  const checklistItems = [
    { label: 'Watch Animation (50%+)', done: simDone },
    { label: 'Pass Coding Drill', done: drillDone },
    { label: 'Pass Checkpoint Quiz (70%+)', done: quizPassed },
  ];

  return (
    <div className="mastery-check-view">
      {/* Mastery checklist */}
      <div className="mcv-checklist">
        <h3 className="mcv-checklist-title">Mastery Checklist</h3>
        {checklistItems.map((item, i) => (
          <div key={i} className={`mcv-check-item ${item.done ? 'done' : ''}`}>
            <span className="mcv-check-icon">{item.done ? '✅' : '⬜'}</span>
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      {/* Prove It button */}
      {!quizPassed && onProveIt && (
        <button className="prove-it-btn" onClick={onProveIt}>
          🚀 Know this already? Prove It
        </button>
      )}

      {/* Quiz already passed */}
      {quizPassed && !finished && (
        <div className="mcv-passed">
          <p>✅ Quiz already passed! This module is mastered.</p>
        </div>
      )}

      {/* Quiz in progress */}
      {!quizPassed && !finished && question && (
        <div className="mcv-quiz">
          <div className="mcv-progress">
            Question {currentQ + 1} of {questions.length}
          </div>

          <div className="mcv-question">
            <p className="mcv-q-text">{question.question}</p>

            <div className="mcv-options">
              {question.options.map((option, idx) => {
                let optionClass = 'mcv-option';
                if (answered) {
                  if (idx === question.correctIndex) optionClass += ' correct';
                  else if (idx === selectedAnswer) optionClass += ' wrong';
                }
                if (!answered && idx === selectedAnswer) optionClass += ' selected';

                return (
                  <button
                    key={idx}
                    className={optionClass}
                    onClick={() => !answered && setSelectedAnswer(idx)}
                    disabled={answered}
                  >
                    <span className="mcv-option-letter">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>

            {answered && question.explanation && (
              <div className="mcv-explanation">
                <strong>Explanation:</strong> {question.explanation}
              </div>
            )}

            <div className="mcv-actions">
              {!answered ? (
                <button
                  className="mcv-btn check"
                  onClick={handleCheck}
                  disabled={selectedAnswer === null}
                >
                  Check Answer
                </button>
              ) : (
                <button className="mcv-btn next" onClick={handleNext}>
                  {currentQ < questions.length - 1 ? 'Next Question →' : 'Finish Quiz'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quiz finished */}
      {finished && (
        <div className="mcv-result">
          <h3>Quiz Complete!</h3>
          <p className="mcv-score">
            You got <strong>{correctCount}</strong> out of <strong>{questions.length}</strong> correct
            ({Math.round((correctCount / questions.length) * 100)}%)
          </p>
          <p className={correctCount / questions.length >= passingThreshold ? 'mcv-pass' : 'mcv-fail'}>
            {correctCount / questions.length >= passingThreshold
              ? '🎉 Passed! Module mastered.'
              : '📚 Keep practicing — concepts to revisit are highlighted above.'}
          </p>
        </div>
      )}

      <style>{`
        .mastery-check-view {
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .mastery-check-empty {
          text-align: center;
          padding: 48px 24px;
          color: var(--text-secondary);
        }
        .mcv-checklist {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: 14px 16px;
        }
        .mcv-checklist-title {
          font-size: 0.82rem;
          font-weight: 600;
          color: var(--text-tertiary);
          margin-bottom: 10px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .mcv-check-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 0;
          font-size: 0.88rem;
          color: var(--text-secondary);
        }
        .mcv-check-item.done { color: var(--accent-success); }
        .prove-it-btn {
          align-self: center;
          padding: 10px 24px;
          background: var(--bg-tertiary);
          border: 1px solid var(--accent-warning);
          border-radius: var(--radius-md);
          color: var(--accent-warning);
          font-size: 0.88rem;
          font-weight: 600;
          cursor: pointer;
          font-family: var(--font-sans);
          transition: all 0.2s;
        }
        .prove-it-btn:hover { background: rgba(251, 191, 36, 0.1); }
        .mcv-passed {
          text-align: center;
          padding: 24px;
          color: var(--accent-success);
          font-size: 1rem;
        }
        .mcv-quiz { max-width: 600px; }
        .mcv-progress {
          font-size: 0.78rem;
          color: var(--text-tertiary);
          margin-bottom: 12px;
          font-family: var(--font-mono);
        }
        .mcv-question {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: 20px;
        }
        .mcv-q-text {
          font-size: 1rem;
          color: var(--text-primary);
          line-height: 1.5;
          margin-bottom: 16px;
        }
        .mcv-options {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 16px;
        }
        .mcv-option {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 14px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          font-size: 0.88rem;
          cursor: pointer;
          text-align: left;
          font-family: var(--font-sans);
          transition: all 0.15s;
        }
        .mcv-option:hover:not(:disabled) { border-color: var(--accent-primary); }
        .mcv-option.selected { border-color: var(--accent-primary); background: rgba(96,165,250,0.1); }
        .mcv-option.correct { border-color: var(--accent-success); background: rgba(52,211,153,0.1); color: var(--accent-success); }
        .mcv-option.wrong { border-color: var(--accent-error); background: rgba(248,113,113,0.1); color: var(--accent-error); }
        .mcv-option:disabled { cursor: default; }
        .mcv-option-letter {
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: var(--bg-hover);
          font-size: 0.75rem;
          font-weight: 700;
          flex-shrink: 0;
        }
        .mcv-explanation {
          background: var(--bg-tertiary);
          padding: 10px 14px;
          border-radius: var(--radius-sm);
          font-size: 0.82rem;
          color: var(--text-secondary);
          line-height: 1.5;
          margin-bottom: 12px;
        }
        .mcv-actions { display: flex; justify-content: flex-end; }
        .mcv-btn {
          padding: 8px 20px;
          border: none;
          border-radius: var(--radius-sm);
          font-size: 0.88rem;
          font-weight: 600;
          cursor: pointer;
          font-family: var(--font-sans);
        }
        .mcv-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .mcv-btn.check { background: var(--accent-primary); color: var(--text-inverse); }
        .mcv-btn.next { background: var(--accent-success); color: var(--text-inverse); }
        .mcv-result {
          text-align: center;
          padding: 32px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
        }
        .mcv-score { font-size: 1.1rem; margin: 12px 0; color: var(--text-primary); }
        .mcv-pass { color: var(--accent-success); font-size: 1rem; }
        .mcv-fail { color: var(--accent-warning); font-size: 1rem; }
      `}</style>
    </div>
  );
}
