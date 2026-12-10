/**
 * src/hooks/useAI.ts
 * ──────────────────
 * React hook wrapping all Tauri AI engine commands.
 * Provides state management for model status, loading indicators,
 * and error handling. Used by QuizGenerator, MasteryCheckView,
 * CustomAlgoStudio, and ModelHub.
 */

import { useState, useCallback, useEffect } from 'react';
import { aiApi } from '../lib/tauriApi';

/** Single active model instance */
export interface ActiveModelInfo {
  display_name: string;
  active_model_name: string;
  port: number;
  using_ollama: boolean;
}

/** Model status returned by ai_status command */
export interface ModelStatus {
  model_loaded: boolean;
  port: number | null;
  model_name: string;
  active_models?: ActiveModelInfo[];
  ctx_size: number;
  threads: number;
}

/** Single quiz question from ai_generate_quiz */
export interface QuizQuestion {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

/** Prove-It diagnostic result */
export interface ProveItDiagnostic {
  coding_task: {
    description: string;
    starter_code: string;
    test_input: string;
    expected_output: string;
  };
  questions: QuizQuestion[];
}

export function useAI() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modelStatus, setModelStatus] = useState<ModelStatus | null>(null);

  /** Clear error state */
  const clearError = useCallback(() => setError(null), []);

  /** Check model status */
  const checkStatus = useCallback(async () => {
    try {
      const status = (await aiApi.status()) as ModelStatus;
      setModelStatus(status);
      return status;
    } catch (err) {
      setError(String(err));
      return null;
    }
  }, []);

  /** Start the local AI model */
  const startModel = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      await aiApi.start();
      await checkStatus();
    } catch (err) {
      setError(String(err));
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [checkStatus]);

  /** Stop the local AI model (or all models if omitted) */
  const stopModel = useCallback(async (modelFilename?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await aiApi.stop(modelFilename);
      await checkStatus();
    } catch (err) {
      setError(String(err));
    } finally {
      setIsLoading(false);
    }
  }, [checkStatus]);

  /** Send a chat message to the AI */
  const chat = useCallback(
    async (
      messages: Array<{ role: string; content: string }>,
      systemPrompt?: string,
      temperature?: number,
    ): Promise<string> => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await aiApi.chat(messages, systemPrompt, temperature);
        return response;
      } catch (err) {
        setError(String(err));
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  /** Generate quiz questions from text chunks with optional difficulty level */
  const generateQuiz = useCallback(
    async (
      chunks: string[],
      numQuestions: number,
      coveredConcepts: string[] = [],
      difficulty?: string,
    ): Promise<QuizQuestion[]> => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await aiApi.generateQuiz(
          chunks,
          numQuestions,
          coveredConcepts,
          difficulty,
        );
        return result as QuizQuestion[];
      } catch (err) {
        setError(String(err));
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  /** Inject viz SDK calls into user code */
  const injectViz = useCallback(
    async (sourceCode: string, language: string): Promise<string> => {
      setIsLoading(true);
      setError(null);
      try {
        return await aiApi.injectViz(sourceCode, language);
      } catch (err) {
        setError(String(err));
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  /** Get a contextual hint from the AI tutor */
  const getHint = useCallback(
    async (
      moduleId: string,
      errorContext: string,
      attemptNum: number,
    ): Promise<string> => {
      setIsLoading(true);
      setError(null);
      try {
        return await aiApi.tutorHint(moduleId, errorContext, attemptNum);
      } catch (err) {
        setError(String(err));
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  /** Generate a Prove-It mastery diagnostic */
  const proveIt = useCallback(
    async (moduleId: string): Promise<ProveItDiagnostic> => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await aiApi.proveIt(moduleId);
        return result as ProveItDiagnostic;
      } catch (err) {
        setError(String(err));
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // Check status on mount
  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  return {
    isLoading,
    error,
    modelStatus,
    clearError,
    checkStatus,
    startModel,
    stopModel,
    chat,
    generateQuiz,
    injectViz,
    getHint,
    proveIt,
  };
}
