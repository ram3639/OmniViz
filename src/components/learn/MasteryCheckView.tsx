/**
 * src/components/learn/MasteryCheckView.tsx
 * ─────────────────────────────────────────
 * Checkpoint quiz view using crisp SVG icons and normalized QuizQuestion data.
 */

import { useState, useCallback, useEffect } from 'react';
import { CheckCircle2, Circle, Lock, Rocket, ArrowRight, RotateCcw } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { progressApi } from '../../lib/tauriApi';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

interface MasteryCheckViewProps {
  moduleId: string;
  moduleTitle?: string;
  subject?: string;
  questions: QuizQuestion[];
  simDone: boolean;
  drillDone: boolean;
  quizPassed: boolean;
  testsLocked?: boolean;
  unmetPrereqModules?: { id: string; title: string }[];
  onNavigateModule?: (id: string) => void;
  onQuizPassed?: () => void;
  onProveIt?: () => void;
}

export default function MasteryCheckView({
  moduleId,
  moduleTitle,
  subject,
  questions,
  simDone,
  drillDone,
  quizPassed,
  testsLocked = false,
  unmetPrereqModules = [],
  onNavigateModule,
  onQuizPassed,
  onProveIt,
}: MasteryCheckViewProps) {
  const user = useAuthStore((s) => s.user);
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setCurrentQ(0);
    setSelectedAnswer(null);
    setAnswered(false);
    setCorrectCount(0);
    setFinished(false);
  }, [moduleId]);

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
      setFinished(true);
      const total = Math.max(1, questions.length);
      const percentage = correctCount / total;
      if (user) {
        progressApi
          .recordQuizScore(user.id, 'module', `${subject ?? 'CORE'}: ${moduleTitle ?? moduleId}`, 'mastery', correctCount, total)
          .catch(() => {});
      }
      if (percentage >= passingThreshold) {
        onQuizPassed?.();
      }
    }
  }, [currentQ, questions.length, correctCount, user, subject, moduleTitle, moduleId, onQuizPassed]);

  const handleRetry = useCallback(() => {
    setCurrentQ(0);
    setSelectedAnswer(null);
    setAnswered(false);
    setCorrectCount(0);
    setFinished(false);
  }, []);

  const checklistItems = [
    { label: 'Watch Animation (50%+)', done: simDone },
    { label: 'Pass Coding Drill', done: drillDone },
    { label: 'Pass Checkpoint Quiz (70%+)', done: quizPassed },
  ];

  if (testsLocked) {
    return (
      <div className="mastery-check-view">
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Lock size={22} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>
              Mastery Check Locked
            </h3>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Visualizations are unlocked for all topics. Master the prerequisites below to unlock this checkpoint quiz:
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {unmetPrereqModules.map((p) => (
              <button
                key={p.id}
                type="button"
                className="mcv-btn next"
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

  return (
    <div className="mastery-check-view">
      <div className="mcv-checklist">
        <h3 className="mcv-checklist-title">Mastery Checklist</h3>
        {checklistItems.map((item, i) => (
          <div key={i} className={`mcv-check-item ${item.done ? 'done' : ''}`}>
            {item.done ? (
              <CheckCircle2 size={16} color="var(--accent-success)" />
            ) : (
              <Circle size={16} color="var(--text-tertiary)" />
            )}
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      {!quizPassed && onProveIt && (
        <button type="button" className="prove-it-btn" onClick={onProveIt}>
          <Rocket size={15} /> Know this already? Fast-Track Prove It
        </button>
      )}

      {quizPassed && !finished && (
        <div className="mcv-passed">
          <CheckCircle2 size={20} color="var(--accent-success)" />
          <span>Checkpoint quiz passed. Module mastery unlocked.</span>
        </div>
      )}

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
                } else if (idx === selectedAnswer) {
                  optionClass += ' selected';
                }

                return (
                  <button
                    type="button"
                    key={idx}
                    className={optionClass}
                    onClick={() => !answered && setSelectedAnswer(idx)}
                    disabled={answered}
                  >
                    <span className="mcv-option-letter">{String.fromCharCode(65 + idx)}</span>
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
                  type="button"
                  className="mcv-btn check"
                  onClick={handleCheck}
                  disabled={selectedAnswer === null}
                >
                  Check Answer
                </button>
              ) : (
                <button type="button" className="mcv-btn next" onClick={handleNext}>
                  {currentQ < questions.length - 1 ? (
                    <>
                      Next Question <ArrowRight size={14} />
                    </>
                  ) : (
                    'Finish Quiz'
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {finished && (
        <div className="mcv-result">
          <h3>Quiz Complete</h3>
          <p className="mcv-score">
            You answered <strong>{correctCount}</strong> out of <strong>{questions.length}</strong> correctly
            ({Math.round((correctCount / Math.max(1, questions.length)) * 100)}%)
          </p>
          <p className={correctCount / Math.max(1, questions.length) >= passingThreshold ? 'mcv-pass' : 'mcv-fail'}>
            {correctCount / Math.max(1, questions.length) >= passingThreshold
              ? 'Passed! This topic is now marked Mastered on your path.'
              : 'Need 70%+ to master this topic. Review the animation and retry.'}
          </p>
          {correctCount / Math.max(1, questions.length) < passingThreshold && (
            <button type="button" className="mcv-btn check" onClick={handleRetry} style={{ marginTop: '14px' }}>
              <RotateCcw size={14} /> Retry Quiz
            </button>
          )}
        </div>
      )}

      <style>{`
        .mastery-check-view {
          padding: 16px 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .mcv-checklist {
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: 14px 16px;
        }
        .mcv-checklist-title {
          font-size: 0.78rem;
          font-weight: 700;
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
          align-self: flex-start;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 18px;
          background: var(--bg-tertiary);
          border: 1px solid var(--accent-primary);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          font-family: var(--font-sans);
        }
        .prove-it-btn:hover { background: var(--bg-hover); }
        .mcv-passed {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 16px;
          background: var(--bg-secondary);
          border: 1px solid var(--accent-success);
          border-radius: var(--radius-md);
          color: var(--accent-success);
          font-weight: 600;
        }
        .mcv-quiz { max-width: 660px; }
        .mcv-progress {
          font-size: 0.78rem;
          color: var(--text-tertiary);
          margin-bottom: 10px;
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
          gap: 8px;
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
        }
        .mcv-option:hover:not(:disabled) { border-color: var(--accent-primary); }
        .mcv-option.selected { border-color: var(--accent-primary); background: var(--bg-hover); }
        .mcv-option.correct { border-color: var(--accent-success); color: var(--accent-success); }
        .mcv-option.wrong { border-color: var(--accent-primary); background: var(--bg-hover); color: var(--text-primary); }
        .mcv-option-letter {
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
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
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 18px;
          border: none;
          border-radius: var(--radius-sm);
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          font-family: var(--font-sans);
        }
        .mcv-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .mcv-btn.check { background: var(--accent-primary); color: #ffffff; }
        .mcv-btn.next { background: var(--accent-success); color: #ffffff; }
        .mcv-result {
          text-align: center;
          padding: 28px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
        }
        .mcv-score { font-size: 1.05rem; margin: 12px 0; color: var(--text-primary); }
        .mcv-pass { color: var(--accent-success); font-weight: 600; }
        .mcv-fail { color: var(--accent-warning); font-weight: 600; }
      `}</style>
    </div>
  );
}
