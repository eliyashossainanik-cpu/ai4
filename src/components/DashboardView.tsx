import React from 'react';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import type { Lang, LiveSketchLesson } from '../types/lesson';
import { toBengaliDigits } from '../utils/lessonState';

interface DashboardViewProps {
  lang: Lang;
  savedLessons: LiveSketchLesson[];
  quotaRemaining: number;
  quotaTotal: number;
  bestQuizScore: number | null;
  onOpenLesson: (lesson: LiveSketchLesson) => void;
  onDeleteLesson: (id: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  savedLessons,
  quotaRemaining,
  quotaTotal,
  bestQuizScore,
  onOpenLesson,
  onDeleteLesson,
}) => {
  const fmt = (n: number) => (lang === 'bn' ? toBengaliDigits(n) : String(n));

  return (
    <section className="mx-auto flex w-full max-w-[1220px] flex-col gap-5">
      {/* Clean 3-column summary row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5">
          <p className="text-xs font-medium text-[var(--ink-muted)]">
            {lang === 'bn' ? 'সংরক্ষিত লেসন' : 'Saved Lessons'}
          </p>
          <p className="font-formula mt-1 text-3xl font-bold text-[var(--ink)]">
            {fmt(savedLessons.length)}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5">
          <p className="text-xs font-medium text-[var(--ink-muted)]">
            {lang === 'bn' ? 'সর্বোচ্চ কুইজ স্কোর' : 'Best Quiz Score'}
          </p>
          <p className="font-formula mt-1 text-3xl font-bold text-[var(--ink)]">
            {bestQuizScore === null ? '—' : `${fmt(bestQuizScore)}%`}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5">
          <p className="text-xs font-medium text-[var(--ink-muted)]">
            {lang === 'bn' ? 'আজকের প্রশ্ন বাকি' : 'Daily Questions Left'}
          </p>
          <p className="font-formula mt-1 text-3xl font-bold text-[var(--ink)]">
            {fmt(quotaRemaining)}/{fmt(quotaTotal)}
          </p>
        </div>
      </div>

      {/* Saved history list */}
      <article className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-6">
        <h2 className="text-base font-bold text-[var(--ink)]">
          {lang === 'bn' ? 'তোমার সংরক্ষিত লেসন' : 'Saved Lesson History'}
        </h2>
        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
          {lang === 'bn'
            ? 'ক্লাসরুম থেকে সেভ করা যেকোনো লেসন এখান থেকে পুনরায় খুলতে পারবে।'
            : 'Reopen any lesson you saved from the classroom playback dock.'}
        </p>

        {savedLessons.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-[var(--border-hairline)] py-12 text-center text-sm text-[var(--ink-muted)]">
            {lang === 'bn'
              ? 'এখনো কোনো লেসন সেভ করা হয়নি। ক্লাসরুমে গিয়ে "সেভ" বাটনে ক্লিক করো।'
              : 'No saved lessons yet. Open the Classroom and click "Save" to keep one here.'}
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border-hairline)]">
            {savedLessons.map((lesson) => (
              <div
                key={lesson.id}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--ink)]">
                    {lesson.topic}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    {lesson.subject} · {fmt(lesson.steps.length)}{' '}
                    {lang === 'bn' ? 'ধাপ' : 'steps'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenLesson(lesson)}
                    className="flex items-center gap-1 rounded-lg bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[#b91c1c] hover:text-white transition-colors whitespace-nowrap"
                  >
                    {lang === 'bn' ? 'খুলুন' : 'Open'}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${lesson.topic}`}
                    onClick={() => onDeleteLesson(lesson.id)}
                    className="rounded-lg border border-[var(--border-hairline)] p-1.5 text-[var(--ink-muted)] hover:border-rose-500 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>
    </section>
  );
};
