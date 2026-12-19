import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Loader2,
  MessageSquare,
  Mic,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DiagramBoard } from './components/DiagramBoard';
import { WhiteboardCanvas } from './components/WhiteboardCanvas';
import { NotesQuizView } from './components/NotesQuizView';
import { DashboardView } from './components/DashboardView';
import { TutorDrawer } from './components/TutorDrawer';
import {
  getCuratedPresetLessons,
  getDefaultLesson,
  POPULAR_PROMPTS,
} from './data/curatedLessons';
import type {
  ActiveTab,
  Lang,
  LiveSketchLesson,
  TutorMessage,
  VoiceToneId,
} from './types/lesson';
import {
  formatStepLabel,
  formatTimeSec,
  getElapsedDurationAtStep,
  getLessonTotalDuration,
  getProgressPercent,
  getUiCopy,
  toBengaliDigits,
  VOICE_TONE_OPTIONS,
} from './utils/lessonState';

const STORAGE_KEYS = {
  savedLessons: 'restartai_saved_lessons_v2',
  lang: 'restartai_lang_v1',
  theme: 'restartai_theme_v1',
  quota: 'restartai_quota_v1',
  bestQuiz: 'restartai_best_quiz_v1',
  voiceTone: 'restartai_voice_tone_v1',
};

const QUOTA_DAILY_MAX = 100;
const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const stored = readJsonStorage<Lang>(STORAGE_KEYS.lang, 'bn');
    return stored === 'en' ? 'en' : 'bn';
  });

  const [darkMode, setDarkMode] = useState<boolean>(() =>
    readJsonStorage<boolean>(STORAGE_KEYS.theme, false),
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('classroom');
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [tutorOpen, setTutorOpen] = useState<boolean>(false);
  const [voiceMenuOpen, setVoiceMenuOpen] = useState<boolean>(false);
  const [voiceTone, setVoiceTone] = useState<VoiceToneId>(() => {
    const stored = readJsonStorage<VoiceToneId>(STORAGE_KEYS.voiceTone, 'natural');
    return stored === 'calm' || stored === 'bright' ? stored : 'natural';
  });

  const [lesson, setLesson] = useState<LiveSketchLesson>(() => getDefaultLesson(lang));
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(4);
  const [replayNonce, setReplayNonce] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);

  const [prompt, setPrompt] = useState<string>('');
  const [lastSubmittedPrompt, setLastSubmittedPrompt] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Voice recording & TTS state
  const [voiceState, setVoiceState] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const [isNarrating, setIsNarrating] = useState<boolean>(false);
  const [isTtsLoading, setIsTtsLoading] = useState<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const voiceMenuRef = useRef<HTMLDivElement | null>(null);

  // Persistent student data
  const [savedLessons, setSavedLessons] = useState<LiveSketchLesson[]>(() =>
    readJsonStorage<LiveSketchLesson[]>(STORAGE_KEYS.savedLessons, []),
  );
  const [bestQuizScore, setBestQuizScore] = useState<number | null>(() =>
    readJsonStorage<number | null>(STORAGE_KEYS.bestQuiz, null),
  );
  const [quotaRemaining, setQuotaRemaining] = useState<number>(() => {
    const stored = readJsonStorage<{ date: string; remaining: number } | null>(
      STORAGE_KEYS.quota,
      null,
    );
    if (!stored || stored.date !== getTodayIso()) return QUOTA_DAILY_MAX;
    return Math.max(0, Math.min(QUOTA_DAILY_MAX, stored.remaining));
  });

  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>([]);

  const copy = useMemo(() => getUiCopy(lang), [lang]);
  const presets = useMemo(() => getCuratedPresetLessons(lang), [lang]);
  const activeStep = lesson.steps[currentStepIndex] ?? lesson.steps[0];
  const totalDuration = useMemo(() => getLessonTotalDuration(lesson), [lesson]);
  const elapsedDuration = useMemo(
    () => getElapsedDurationAtStep(lesson, currentStepIndex, 1),
    [lesson, currentStepIndex],
  );
  const progressPct = useMemo(
    () => getProgressPercent(lesson, currentStepIndex),
    [lesson, currentStepIndex],
  );
  const isLessonSaved = useMemo(
    () => savedLessons.some((l) => l.id === lesson.id),
    [savedLessons, lesson.id],
  );

  // Close voice popover on outside click
  useEffect(() => {
    if (!voiceMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (voiceMenuRef.current && !voiceMenuRef.current.contains(e.target as Node)) {
        setVoiceMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [voiceMenuOpen]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(darkMode));
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.voiceTone, JSON.stringify(voiceTone));
  }, [voiceTone]);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem(STORAGE_KEYS.lang, JSON.stringify(lang));
    setLesson((prev) => {
      if (prev.source === 'builtin') {
        const list = getCuratedPresetLessons(lang);
        if (prev.id.includes('atom')) return list[1] ?? list[0];
        return list[0];
      }
      return prev;
    });
  }, [lang]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.savedLessons, JSON.stringify(savedLessons));
  }, [savedLessons]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.quota,
      JSON.stringify({ date: getTodayIso(), remaining: quotaRemaining }),
    );
  }, [quotaRemaining]);

  useEffect(() => {
    if (bestQuizScore !== null) {
      localStorage.setItem(STORAGE_KEYS.bestQuiz, JSON.stringify(bestQuizScore));
    }
  }, [bestQuizScore]);

  // Step auto-playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const stepDurMs = Math.max(1500, ((activeStep?.durationSec ?? 7) * 1000) / speed);
    const timer = window.setTimeout(() => {
      setCurrentStepIndex((prev) => {
        if (prev >= lesson.steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, stepDurMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, currentStepIndex, activeStep?.durationSec, speed, lesson.steps.length]);

  const stopAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    setIsNarrating(false);
  }, []);

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = speed;
    }
  }, [speed]);

  const handleToggleNarration = async () => {
    if (isNarrating) {
      stopAudio();
      return;
    }
    const text = activeStep?.narration || activeStep?.caption || lesson.topic;
    const cacheKey = `${lang}::${voiceTone}::${text}`;
    let dataUrl = ttsCacheRef.current.get(cacheKey);

    if (!dataUrl) {
      setIsTtsLoading(true);
      setErrorBanner(null);
      try {
        const res = await fetch('/api/tts-speech', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: lang, voice: voiceTone }),
        });
        const data = await res.json();
        if (!res.ok || !data?.audioBase64) {
          throw new Error(data?.error || 'Voice narration unavailable.');
        }
        dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
        ttsCacheRef.current.set(cacheKey, dataUrl);
      } catch (err) {
        setIsTtsLoading(false);
        setErrorBanner(
          err instanceof Error
            ? err.message
            : lang === 'bn'
              ? 'ভয়েস ন্যারেশন এখন পাওয়া যাচ্ছে না। ক্যাপশন পড়ে এগিয়ে যাও।'
              : 'Voice narration is temporarily unavailable. Please follow the captions.',
        );
        return;
      } finally {
        setIsTtsLoading(false);
      }
    }

    stopAudio();
    const audio = new Audio(dataUrl);
    audio.playbackRate = speed;
    audio.onended = () => setIsNarrating(false);
    audio.onerror = () => setIsNarrating(false);
    audioElRef.current = audio;
    setIsNarrating(true);
    audio.play().catch(() => setIsNarrating(false));
  };

  const handleGenerateLesson = async (questionInput: string) => {
    const clean = questionInput.trim();
    if (!clean || isGenerating) return;

    // Instant zero-token load if user clicks a curated built-in lesson title directly
    const matchedPreset = presets.find((p) => p.topic === clean);
    if (matchedPreset) {
      stopAudio();
      setErrorBanner(null);
      setLesson(matchedPreset);
      setCurrentStepIndex(0);
      setIsPlaying(false);
      setReplayNonce((n) => n + 1);
      setActiveTab('classroom');
      return;
    }

    setLastSubmittedPrompt(clean);
    setPrompt(clean);
    setErrorBanner(null);
    setIsGenerating(true);
    stopAudio();
    setActiveTab('classroom');

    try {
      const res = await fetch('/api/generate-live-sketch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: clean, language: lang }),
      });
      const data = await res.json();
      if (!res.ok || !data?.lesson) {
        throw new Error(data?.error || 'Failed to generate lesson.');
      }

      const nextLesson: LiveSketchLesson = data.lesson;
      setLesson(nextLesson);
      setCurrentStepIndex(0);
      setReplayNonce((n) => n + 1);
      setIsPlaying(false);
      if (!data.cached) {
        setQuotaRemaining((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'এই মুহূর্তে AI সার্ভিসটি সাময়িকভাবে ব্যস্ত আছে। কয়েক সেকেন্ড পর আবার চেষ্টা করো!'
            : 'AI service is temporarily busy. Please try again in a few seconds.',
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleVoiceInput = async () => {
    if (voiceState === 'transcribing') return;

    if (voiceState === 'recording' && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorBanner(
        lang === 'bn'
          ? 'তোমার ব্রাউজারে মাইক্রোফোন রেকর্ডিং চালু নেই। প্রশ্নটি লিখে জিজ্ঞেস করো।'
          : 'Microphone recording is not supported in this browser. Please type your question.',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setVoiceState('transcribing');
        try {
          const reader = new FileReader();
          const base64: string = await new Promise((resolve, reject) => {
            reader.onloadend = () => resolve(String(reader.result || ''));
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          const res = await fetch('/api/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType: blob.type || 'audio/webm',
              language: lang,
            }),
          });
          const data = await res.json();
          if (!res.ok || !data?.text) {
            throw new Error(data?.error || 'Could not transcribe voice input.');
          }
          setPrompt(data.text);
        } catch (err) {
          setErrorBanner(
            err instanceof Error
              ? err.message
              : lang === 'bn'
                ? 'কণ্ঠস্বর লেখা যায়নি। আবার চেষ্টা করো বা টাইপ করো।'
                : 'Could not transcribe audio. Please retry or type your question.',
          );
        } finally {
          setVoiceState('idle');
        }
      };

      recorder.start();
      setVoiceState('recording');
    } catch {
      setVoiceState('idle');
      setErrorBanner(
        lang === 'bn'
          ? 'মাইক্রোফোন অনুমতি দেওয়া হয়নি। প্রশ্নটি টাইপ করে জিজ্ঞেস করো।'
          : 'Microphone access was denied. Please type your question.',
      );
    }
  };

  const handleSaveToggle = () => {
    setSavedLessons((prev) => {
      if (prev.some((l) => l.id === lesson.id)) {
        return prev.filter((l) => l.id !== lesson.id);
      }
      return [lesson, ...prev].slice(0, 20);
    });
  };

  const fmtQuota = (n: number) => (lang === 'bn' ? toBengaliDigits(n) : String(n));
  const activeToneLabel = VOICE_TONE_OPTIONS.find((v) => v.id === voiceTone);

  return (
    <div className="notebook-backdrop min-h-screen text-[var(--ink)]">
      {/* Clean 3-Zone Top Bar (4 single-line tabs, zero 3D clutter) */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--paper-bg)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1260px] items-center justify-between gap-6 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('classroom')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span className="rounded-md bg-[#1c1917] px-2.5 py-1 text-sm font-extrabold tracking-tight text-white dark:bg-[#f5f2eb] dark:text-[#1c1917]">
              RESTART
            </span>
            <span className="text-sm font-extrabold tracking-tight text-[#b91c1c] dark:text-[#f87171]">
              AI
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {(['classroom', 'whiteboard', 'notes', 'dashboard'] as ActiveTab[]).map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#b91c1c] dark:text-[#f87171]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {copy.tabs[tab]}
                  {active && (
                    <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-[#b91c1c] dark:bg-[#f87171]" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label={copy.tutorTitle}
              onClick={() => setTutorOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
            </button>

            <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] p-0.5">
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  lang === 'bn'
                    ? 'bg-[#1c1917] text-white dark:bg-[#f5f2eb] dark:text-[#1c1917]'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                বাং
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#1c1917] text-white dark:bg-[#f5f2eb] dark:text-[#1c1917]'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              aria-label="Toggle color theme"
              onClick={() => setDarkMode((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <nav
          className="flex md:hidden items-center gap-5 overflow-x-auto border-t border-[var(--border-hairline)] px-4 py-1.5"
          aria-label="Mobile navigation"
        >
          {(['classroom', 'whiteboard', 'notes', 'dashboard'] as ActiveTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                activeTab === tab
                  ? 'border-b-2 border-[#b91c1c] text-[#b91c1c] dark:text-[#f87171]'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              {copy.tabs[tab]}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-[1260px] flex-col gap-4 px-4 py-5 sm:px-6">
        {activeTab === 'classroom' && (
          <>
            {/* Prompt Composer Card */}
            <section className="mx-auto w-full max-w-[1220px]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleGenerateLesson(prompt);
                }}
                className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-2 shadow-sm"
              >
                <div className="flex min-w-[200px] flex-1 items-center gap-2.5 px-2.5">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#b91c1c]" />
                  <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={copy.askPlaceholder}
                    className="w-full bg-transparent py-1.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleToggleVoiceInput()}
                    disabled={voiceState === 'transcribing'}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      voiceState === 'recording'
                        ? 'border-[#b91c1c] bg-[var(--crimson-soft)] text-[#b91c1c]'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-muted)] text-[var(--ink)] hover:bg-[var(--surface)]'
                    }`}
                  >
                    {voiceState === 'recording' ? (
                      <Square className="h-3.5 w-3.5 fill-current" />
                    ) : voiceState === 'transcribing' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Mic className="h-3.5 w-3.5 text-[#b91c1c]" />
                    )}
                    {voiceState === 'recording'
                      ? copy.listeningBtn
                      : voiceState === 'transcribing'
                        ? copy.transcribingBtn
                        : copy.voiceBtn}
                  </button>

                  <button
                    type="submit"
                    disabled={isGenerating || !prompt.trim()}
                    className="flex items-center gap-1.5 rounded-xl bg-[#b91c1c] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#991b1b] disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    {isGenerating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Play className="h-3 w-3 fill-current" />
                    )}
                    {isGenerating ? copy.generatingBtn : copy.explainBtn}
                  </button>
                </div>
              </form>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--ink-muted)]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-medium">{copy.popularLabel}</span>
                  {POPULAR_PROMPTS[lang].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void handleGenerateLesson(q)}
                      className="hover:text-[#b91c1c] hover:underline transition-colors whitespace-nowrap"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 font-medium tabular-nums shrink-0">
                  <Flame className="h-3.5 w-3.5 text-[#b91c1c]" />
                  <span>
                    {lang === 'bn'
                      ? `${copy.quotaLabel} ${fmtQuota(quotaRemaining)}/${fmtQuota(QUOTA_DAILY_MAX)}`
                      : `${fmtQuota(quotaRemaining)}/${fmtQuota(QUOTA_DAILY_MAX)} ${copy.quotaLabel}`}
                  </span>
                </div>
              </div>
            </section>

            {/* Honest retryable error banner */}
            {errorBanner && (
              <div
                role="alert"
                className="mx-auto flex w-full max-w-[1220px] items-center justify-between gap-3 rounded-xl border border-amber-400/70 bg-amber-50 px-4 py-2.5 text-sm text-amber-950 dark:border-amber-600/50 dark:bg-amber-950/60 dark:text-amber-100"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                  <span className="truncate">{errorBanner}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {lastSubmittedPrompt && (
                    <button
                      type="button"
                      onClick={() => void handleGenerateLesson(lastSubmittedPrompt)}
                      className="rounded-lg border border-amber-600/40 bg-white/70 px-2.5 py-1 text-xs font-semibold text-amber-950 hover:bg-white dark:bg-amber-900/60 dark:text-amber-50 whitespace-nowrap"
                    >
                      {copy.retryBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={copy.dismissBtn}
                    onClick={() => setErrorBanner(null)}
                    className="rounded p-1 hover:bg-amber-200/60 dark:hover:bg-amber-800/60"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Main 2D Classroom Stage Card */}
            <section className="mx-auto flex w-full max-w-[1220px] flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] shadow-sm">
              {/* Stage Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3 sm:px-5">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex items-center gap-1 rounded-lg bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-muted)] whitespace-nowrap shrink-0">
                    <Sparkles className="h-3 w-3 text-[#b91c1c]" />
                    {copy.lessonBadge}
                  </span>
                  <div className="min-w-0">
                    <h1 className="truncate text-base font-bold text-[var(--ink)] sm:text-lg">
                      {lesson.topic}
                    </h1>
                    <p className="truncate text-xs text-[var(--ink-muted)]">{lesson.subject}</p>
                  </div>
                </div>

                {/* Right controls: Redraw + CC + Neutral Voice Selector + Notes Drawer */}
                <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReplayNonce((n) => n + 1)}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {copy.redrawBtn}
                  </button>

                  <button
                    type="button"
                    aria-label="Toggle captions"
                    onClick={() => setShowCaptions((v) => !v)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                      showCaptions
                        ? 'border-[#b91c1c]/40 bg-[var(--crimson-soft)] text-[#b91c1c]'
                        : 'border-[var(--border-hairline)] text-[var(--ink-muted)]'
                    }`}
                  >
                    CC
                  </button>

                  {/* Split Listen button + neutral voice style menu (zero fictional names) */}
                  <div className="relative flex items-center" ref={voiceMenuRef}>
                    <button
                      type="button"
                      onClick={() => void handleToggleNarration()}
                      disabled={isTtsLoading}
                      className={`flex items-center gap-1.5 rounded-l-lg border border-r-0 px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isNarrating
                          ? 'border-emerald-600/40 bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                          : 'border-emerald-600/30 bg-emerald-50/75 text-emerald-800 hover:bg-emerald-100/80 dark:bg-emerald-950/35 dark:text-emerald-200'
                      }`}
                    >
                      {isTtsLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isNarrating ? (
                        <VolumeX className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                      {isNarrating ? copy.stopListenBtn : copy.listenBtn}
                    </button>
                    <button
                      type="button"
                      aria-label={copy.voiceStyleTitle}
                      aria-expanded={voiceMenuOpen}
                      onClick={() => setVoiceMenuOpen((v) => !v)}
                      className="flex items-center rounded-r-lg border border-emerald-600/30 bg-emerald-50/75 px-1.5 py-1.5 text-emerald-800 hover:bg-emerald-100/80 dark:bg-emerald-950/35 dark:text-emerald-200"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>

                    {voiceMenuOpen && (
                      <div className="absolute top-10 right-0 z-40 w-60 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-2 shadow-lg">
                        <p className="px-2 py-1 text-[11px] font-semibold text-[var(--ink-muted)]">
                          {copy.voiceStyleTitle}
                          {activeToneLabel
                            ? ` · ${lang === 'bn' ? activeToneLabel.labelBn : activeToneLabel.labelEn}`
                            : ''}
                        </p>
                        <div className="mt-1 space-y-1">
                          {VOICE_TONE_OPTIONS.map((opt) => {
                            const selected = opt.id === voiceTone;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  setVoiceTone(opt.id);
                                  setVoiceMenuOpen(false);
                                }}
                                className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                                  selected
                                    ? 'bg-[var(--crimson-soft)] text-[#b91c1c] dark:text-[#fca5a5]'
                                    : 'text-[var(--ink)] hover:bg-[var(--surface-muted)]'
                                }`}
                              >
                                <div>
                                  <p className="text-xs font-semibold">
                                    {lang === 'bn' ? opt.labelBn : opt.labelEn}
                                  </p>
                                  <p className="text-[11px] text-[var(--ink-muted)]">
                                    {lang === 'bn' ? opt.descBn : opt.descEn}
                                  </p>
                                </div>
                                {selected && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setTutorOpen(true)}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {copy.notesBtn}
                  </button>
                </div>
              </div>

              {/* Upgraded 2D Animated Whiteboard + Step Breakdown Panel */}
              <div className="relative grid items-stretch gap-3 p-3 sm:p-4 lg:grid-cols-12">
                {isGenerating && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[var(--surface)]/80 backdrop-blur-[2px]">
                    <Loader2 className="h-7 w-7 animate-spin text-[#b91c1c]" />
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {lang === 'bn'
                        ? 'নতুন ২ডি অ্যানিমেটেড লেসন আঁকা হচ্ছে...'
                        : 'Sketching your animated 2D lesson...'}
                    </p>
                  </div>
                )}

                <div className="min-w-0 w-full aspect-[16/10] sm:aspect-auto sm:h-[440px] lg:col-span-8">
                  <DiagramBoard
                    lesson={lesson}
                    currentStepIndex={currentStepIndex}
                    lang={lang}
                    replayNonce={replayNonce}
                  />
                </div>

                {/* Clean Step-by-Step Outline Rail */}
                <aside className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-muted)]/55 p-3.5 lg:col-span-4">
                  <div className="space-y-1.5 overflow-y-auto">
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-xs font-bold text-[var(--ink)]">
                        {lang === 'bn' ? 'ধাপসমূহ' : 'Lesson Steps'}
                      </span>
                      <span className="font-formula text-[11px] text-[var(--ink-muted)]">
                        {formatStepLabel(currentStepIndex, lesson.steps.length, lang)}
                      </span>
                    </div>

                    {lesson.steps.map((s, idx) => {
                      const active = idx === currentStepIndex;
                      const done = idx < currentStepIndex;
                      return (
                        <button
                          key={s.stepNumber}
                          type="button"
                          onClick={() => {
                            stopAudio();
                            setIsPlaying(false);
                            setCurrentStepIndex(idx);
                          }}
                          className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                            active
                              ? 'border-[#b91c1c]/40 bg-[var(--surface)] shadow-xs'
                              : 'border-transparent hover:bg-[var(--surface)]/65'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-formula text-[11px] font-bold ${
                              active
                                ? 'bg-[#b91c1c] text-white'
                                : done
                                  ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-[var(--surface)] text-[var(--ink-muted)]'
                            }`}
                          >
                            {s.stepNumber}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`text-xs font-semibold ${
                                active ? 'text-[var(--ink)]' : 'text-[var(--ink)]/80'
                              }`}
                            >
                              {s.title}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--ink-muted)]">
                              {s.narration}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick open Notes & Quiz */}
                  <button
                    type="button"
                    onClick={() => setActiveTab('notes')}
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[#b91c1c]/40 hover:text-[#b91c1c] transition-colors"
                  >
                    {lang === 'bn'
                      ? 'নোট, ফ্ল্যাশকার্ড ও কুইজে যাও →'
                      : 'Open Notes, Flashcards & Quiz →'}
                  </button>
                </aside>
              </div>

              {/* Caption Strip */}
              {showCaptions && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[#f4ead5]/70 px-5 py-2.5 text-sm dark:bg-[#221f1a]">
                  <p className="font-medium text-[var(--ink)]">{activeStep?.caption}</p>
                  <span className="text-xs font-semibold text-[var(--ink-muted)] tabular-nums whitespace-nowrap shrink-0">
                    {formatStepLabel(currentStepIndex, lesson.steps.length, lang)}
                  </span>
                </div>
              )}

              {/* Crimson Progress Bar */}
              <div className="h-1 w-full bg-[var(--surface-muted)]">
                <div
                  className="h-full bg-[#b91c1c] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* Unified Bottom Playback Dock */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous step"
                    onClick={() => {
                      stopAudio();
                      setIsPlaying(false);
                      setCurrentStepIndex((i) => Math.max(0, i - 1));
                    }}
                    disabled={currentStepIndex === 0}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink)] disabled:opacity-35"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (currentStepIndex >= lesson.steps.length - 1 && !isPlaying) {
                        setCurrentStepIndex(0);
                      }
                      setIsPlaying((p) => !p);
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-[#1c1917] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 dark:bg-[#f5f2eb] dark:text-[#1c1917] whitespace-nowrap"
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current" />
                    )}
                    {isPlaying ? copy.pauseBtn : copy.playBtn}
                  </button>

                  <button
                    type="button"
                    aria-label="Next step"
                    onClick={() => {
                      stopAudio();
                      setIsPlaying(false);
                      setCurrentStepIndex((i) => Math.min(lesson.steps.length - 1, i + 1));
                    }}
                    disabled={currentStepIndex >= lesson.steps.length - 1}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink)] disabled:opacity-35"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>

                  <span className="font-formula ml-2 text-xs font-medium text-[var(--ink-muted)]">
                    {formatTimeSec(elapsedDuration)} / {formatTimeSec(totalDuration)}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {lesson.steps.map((s, idx) => (
                    <button
                      key={s.stepNumber}
                      type="button"
                      onClick={() => {
                        stopAudio();
                        setIsPlaying(false);
                        setCurrentStepIndex(idx);
                      }}
                      className={`h-7 w-7 rounded-md font-formula text-xs font-semibold transition-colors ${
                        idx === currentStepIndex
                          ? 'bg-[#b91c1c] text-white'
                          : 'bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {s.stepNumber}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5 rounded-lg bg-[var(--surface-muted)] p-0.5">
                    {SPEEDS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        className={`rounded-md px-2 py-1 font-formula text-[11px] font-semibold transition-colors ${
                          speed === sp
                            ? 'bg-[#1c1917] text-white dark:bg-[#f5f2eb] dark:text-[#1c1917]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveToggle}
                    className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isLessonSaved
                        ? 'border-[#b91c1c]/40 bg-[var(--crimson-soft)] text-[#b91c1c]'
                        : 'border-[var(--border-hairline)] text-[var(--ink)] hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {isLessonSaved ? copy.savedBtn : copy.saveBtn}
                  </button>

                  <button
                    type="button"
                    aria-label={copy.resetBtn}
                    onClick={() => {
                      stopAudio();
                      setIsPlaying(false);
                      setCurrentStepIndex(0);
                      setReplayNonce((n) => n + 1);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'whiteboard' && <WhiteboardCanvas lang={lang} />}

        {activeTab === 'notes' && (
          <NotesQuizView
            lesson={lesson}
            lang={lang}
            onQuizComplete={(pct) =>
              setBestQuizScore((prev) => (prev === null ? pct : Math.max(prev, pct)))
            }
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            lang={lang}
            savedLessons={savedLessons}
            quotaRemaining={quotaRemaining}
            quotaTotal={QUOTA_DAILY_MAX}
            bestQuizScore={bestQuizScore}
            onOpenLesson={(saved) => {
              setLesson(saved);
              setCurrentStepIndex(0);
              setReplayNonce((n) => n + 1);
              setActiveTab('classroom');
            }}
            onDeleteLesson={(id) =>
              setSavedLessons((prev) => prev.filter((item) => item.id !== id))
            }
          />
        )}
      </main>

      <TutorDrawer
        open={tutorOpen}
        onClose={() => setTutorOpen(false)}
        lang={lang}
        lesson={lesson}
        messages={tutorMessages}
        onSendMessage={(msg) => setTutorMessages((prev) => [...prev, msg])}
      />
    </div>
  );
}
