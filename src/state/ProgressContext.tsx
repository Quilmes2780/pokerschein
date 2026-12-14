import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  EMPTY_PROGRESS,
  type ExamRecord,
  type ProgressState,
  clearProgress,
  loadProgress,
  recordAnswer,
  recordExam,
  saveProgress,
} from './progress';

interface Ctx {
  progress: ProgressState;
  answer: (id: string, correct: boolean) => void;
  /** Mehrere Antworten auf einmal (z. B. nach Abgabe der Prüfung). */
  answerMany: (items: { id: string; correct: boolean }[]) => void;
  addExam: (exam: ExamRecord) => void;
  reset: () => void;
}

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<ProgressState>(loadProgress);
  useEffect(() => saveProgress(progress), [progress]);

  const answer = useCallback((id: string, correct: boolean) => setProgress((p) => recordAnswer(p, id, correct)), []);
  const answerMany = useCallback(
    (items: { id: string; correct: boolean }[]) =>
      setProgress((p) => items.reduce((s, it) => recordAnswer(s, it.id, it.correct), p)),
    [],
  );
  const addExam = useCallback((exam: ExamRecord) => setProgress((p) => recordExam(p, exam)), []);
  const reset = useCallback(() => {
    clearProgress();
    setProgress(EMPTY_PROGRESS);
  }, []);

  const value = useMemo(() => ({ progress, answer, answerMany, addExam, reset }), [progress, answer, answerMany, addExam, reset]);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): Ctx {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress außerhalb von ProgressProvider');
  return ctx;
}
