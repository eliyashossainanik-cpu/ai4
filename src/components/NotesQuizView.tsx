import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { Lang, LiveSketchLesson } from '../types/lesson';
import { scoreQuiz, toBengaliDigits } from '../utils/lessonState';

interface NotesQuizViewProps {
  lesson: LiveSketchLesson;
  lang: Lang;
  onQuizComplete: (percentage: number) => void;
}

export const NotesQuizView: React.FC<NotesQuizViewProps> = ({
  lesson,
  lang,
  onQuizComplete,
}) => {
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const quizScore = scoreQuiz(answers, lesson.quiz);
  const fmtNum = (n: number) => (lang === 'bn' ? toBengaliDigits(n) : String(n));

  const handleSubmit = () => {
    setSubmitted(true);
    onQuizComplete(quizScore.percentage);
  };

  const handleResetQuiz = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <section className="mx-auto grid w-full max-w-[1220px] gap-5 lg:grid-cols-12">
      {/* Notes & Formulas */}
      <div className="flex flex-col gap-5 lg:col-span-7">
        <article className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-6">
          <p className="text-xs font-medium text-[var(--ink-muted)]">
            {lesson.subject}
          </p>
          <h2 className="mt-1 text-xl font-bold text-[var(--ink)]">{lesson.topic}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink)]/90">
            {lesson.notes.summary}
          </p>

          {lesson.notes.keyPoints.length > 0 && (
            <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
              <h3 className="text-sm font-bold text-[var(--ink)]">
                {lang === 'bn' ? 'মূল পয়েন্টসমূহ' : 'Key Takeaways'}
              </h3>
              <ul className="mt-3 space-y-2.5">
                {lesson.notes.keyPoints.map((pt, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink)]/90"
                  >
                    <span className="mt-0.5 font-formula text-xs font-semibold text-[#b91c1c]">
                      0{i + 1}.
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {lesson.notes.formulas.length > 0 && (
            <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
              <h3 className="text-sm font-bold text-[var(--ink)]">
                {lang === 'bn' ? 'গুরুত্বপূর্ণ সূত্র' : 'Key Formulas'}
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {lesson.notes.formulas.map((f, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-3.5"
                  >
                    <p className="text-xs font-medium text-[var(--ink-muted)]">{f.name}</p>
                    <p className="font-formula mt-1 text-lg font-bold text-[#1d4ed8] dark:text-[#60a5fa]">
                      {f.expr}
                    </p>
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">{f.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* Flashcards */}
        {lesson.flashcards.length > 0 && (
          <article className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-6">
            <div className="flex items-baseline justify-between">
              <h3 className="text-base font-bold text-[var(--ink)]">
                {lang === 'bn' ? 'ফ্ল্যাশকার্ড' : 'Flashcards'}
              </h3>
              <span className="text-xs text-[var(--ink-muted)]">
                {lang === 'bn' ? 'উত্তর দেখতে কার্ডে ক্লিক করুন' : 'Click a card to flip'}
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {lesson.flashcards.map((card, idx) => {
                const isFlipped = Boolean(flippedMap[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setFlippedMap((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                    className={`flex min-h-[132px] flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                      isFlipped
                        ? 'border-[#b91c1c]/40 bg-[var(--crimson-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-muted)] hover:bg-[var(--surface)]'
                    }`}
                  >
                    <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                      {isFlipped
                        ? lang === 'bn'
                          ? 'উত্তর'
                          : 'Answer'
                        : `${lang === 'bn' ? 'প্রশ্ন' : 'Question'} ${fmtNum(idx + 1)}`}
                    </span>
                    <span className="mt-2 text-sm font-medium leading-snug text-[var(--ink)]">
                      {isFlipped ? card.back : card.front}
                    </span>
                  </button>
                );
              })}
            </div>
          </article>
        )}
      </div>

      {/* Interactive MCQ Quiz */}
      <div className="lg:col-span-5">
        <article className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-6">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
            <div>
              <h3 className="text-base font-bold text-[var(--ink)]">
                {lang === 'bn' ? 'কুইজ পরীক্ষা' : 'Quick Quiz'}
              </h3>
              <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                {fmtNum(lesson.quiz.length)}{' '}
                {lang === 'bn' ? 'টি প্রশ্ন' : 'questions'}
                {submitted && ` · ${fmtNum(quizScore.correct)}/${fmtNum(quizScore.total)} (${fmtNum(quizScore.percentage)}%)`}
              </p>
            </div>
            {submitted && (
              <button
                type="button"
                onClick={handleResetQuiz}
                className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'আবার দিন' : 'Retake'}
              </button>
            )}
          </div>

          <div className="mt-4 space-y-5">
            {lesson.quiz.map((q, qIdx) => {
              const selected = answers[qIdx];
              const isCorrect = selected === q.answerIndex;
              return (
                <div key={qIdx} className="space-y-2.5">
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    {fmtNum(qIdx + 1)}. {q.question}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const active = selected === optIdx;
                      let stateCls =
                        'border-[var(--border-hairline)] bg-[var(--surface-muted)]/60 text-[var(--ink)] hover:bg-[var(--surface-muted)]';
                      if (submitted) {
                        if (optIdx === q.answerIndex) {
                          stateCls =
                            'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200';
                        } else if (active) {
                          stateCls =
                            'border-rose-600 bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200';
                        }
                      } else if (active) {
                        stateCls =
                          'border-[#1d4ed8] bg-blue-50 text-[#1e3a8a] dark:bg-blue-950/50 dark:text-blue-200';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                          }
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${stateCls}`}
                        >
                          <span>{opt}</span>
                          {submitted && optIdx === q.answerIndex && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          )}
                          {submitted && active && optIdx !== q.answerIndex && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p
                      className={`text-xs ${
                        isCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!submitted && lesson.quiz.length > 0 && (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={Object.keys(answers).length === 0}
              className="mt-5 w-full rounded-xl bg-[#b91c1c] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#991b1b] disabled:opacity-45"
            >
              {lang === 'bn' ? 'উত্তর যাচাই করুন' : 'Check Answers'}
            </button>
          )}
        </article>
      </div>
    </section>
  );
};
