import React, { useState } from 'react';
import { Loader2, Send, X } from 'lucide-react';
import type { Lang, LiveSketchLesson, TutorMessage } from '../types/lesson';
import { getUiCopy } from '../utils/lessonState';

interface TutorDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  lesson: LiveSketchLesson;
  messages: TutorMessage[];
  onSendMessage: (msg: TutorMessage) => void;
}

export const TutorDrawer: React.FC<TutorDrawerProps> = ({
  open,
  onClose,
  lang,
  lesson,
  messages,
  onSendMessage,
}) => {
  const copy = getUiCopy(lang);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const submitQuestion = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;
    setError(null);
    setDraft('');

    onSendMessage({
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
      createdAt: Date.now(),
    });
    setLoading(true);

    try {
      const res = await fetch('/api/teach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          language: lang,
          currentTopic: lesson.topic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Tutor request failed.');
      }

      onSendMessage({
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: data.answer,
        keyTakeaway: data.keyTakeaway,
        createdAt: Date.now(),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'এই মুহূর্তে উত্তর দেওয়া যাচ্ছে না। আবার চেষ্টা করো।'
            : 'Could not respond right now. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35"
      role="dialog"
      aria-modal="true"
      aria-label={copy.tutorTitle}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-hairline)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-start justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[var(--ink)]">{copy.tutorTitle}</h2>
            <p className="text-xs text-[var(--ink-muted)]">{copy.tutorSubtitle}</p>
          </div>
          <button
            type="button"
            aria-label="Close tutor drawer"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-hairline)] p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-muted)] px-5 py-3">
          <p className="text-xs font-semibold text-[var(--ink)]">{lesson.topic}</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
            {lesson.notes.summary}
          </p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {messages.length === 0 && (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline)] p-4 text-xs leading-relaxed text-[var(--ink-muted)]">
              {lang === 'bn'
                ? 'এই বিষয় নিয়ে যেকোনো প্রশ্ন করো—যেমন: "আরও সহজ উদাহরণ দাও" বা "সূত্রটি কীভাবে এলো?"'
                : 'Ask anything about this topic — e.g., "Give a simpler example" or "Where does this formula come from?"'}
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'ml-8 bg-[#1c1917] text-white dark:bg-[#f5f2eb] dark:text-[#1c1917]'
                  : 'mr-6 border border-[var(--border-hairline)] bg-[var(--surface-muted)] text-[var(--ink)]'
              }`}
            >
              <p>{m.text}</p>
              {m.keyTakeaway && (
                <p className="mt-2 border-t border-[var(--border-hairline)] pt-1.5 text-xs font-semibold text-[#b91c1c] dark:text-[#fca5a5]">
                  {m.keyTakeaway}
                </p>
              )}
            </div>
          ))}

          {loading && (
            <div className="mr-6 flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-xs text-[var(--ink-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {lang === 'bn' ? 'উত্তর লিখছি...' : 'Thinking...'}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-amber-400/60 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
              {error}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitQuestion(draft);
          }}
          className="flex items-center gap-2 border-t border-[var(--border-hairline)] p-4"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={copy.tutorPlaceholder}
            className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
          />
          <button
            type="submit"
            disabled={loading || !draft.trim()}
            aria-label={copy.tutorSend}
            className="flex items-center gap-1.5 rounded-xl bg-[#b91c1c] px-4 py-2 text-sm font-medium text-white hover:bg-[#991b1b] disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            {copy.tutorSend}
          </button>
        </form>
      </div>
    </div>
  );
};
