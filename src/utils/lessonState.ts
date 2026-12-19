import type { Lang, LiveSketchLesson, VoiceToneId } from '../types/lesson';

export function formatTimeSec(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getLessonTotalDuration(lesson: LiveSketchLesson): number {
  return lesson.steps.reduce((acc, s) => acc + Math.max(1, s.durationSec), 0);
}

export function getElapsedDurationAtStep(
  lesson: LiveSketchLesson,
  stepIndex: number,
  withinStepFraction = 1,
): number {
  const clampedIdx = Math.max(0, Math.min(lesson.steps.length - 1, stepIndex));
  let elapsed = 0;
  for (let i = 0; i < clampedIdx; i++) {
    elapsed += Math.max(1, lesson.steps[i]?.durationSec ?? 0);
  }
  const current = Math.max(1, lesson.steps[clampedIdx]?.durationSec ?? 0);
  return Math.min(
    getLessonTotalDuration(lesson),
    elapsed + current * Math.max(0, Math.min(1, withinStepFraction)),
  );
}

export function getProgressPercent(lesson: LiveSketchLesson, stepIndex: number): number {
  if (lesson.steps.length <= 1) return 100;
  const clamped = Math.max(0, Math.min(lesson.steps.length - 1, stepIndex));
  return Math.round(((clamped + 1) / lesson.steps.length) * 100);
}

export function scoreQuiz(
  answers: Record<number, number>,
  quiz: LiveSketchLesson['quiz'],
): { correct: number; total: number; percentage: number } {
  const total = quiz.length;
  if (total === 0) return { correct: 0, total: 0, percentage: 0 };
  let correct = 0;
  for (let i = 0; i < total; i++) {
    if (answers[i] === quiz[i]?.answerIndex) {
      correct++;
    }
  }
  return { correct, total, percentage: Math.round((correct / total) * 100) };
}

export function toBengaliDigits(value: number | string): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(value).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

export function formatStepLabel(stepIndex: number, total: number, lang: Lang): string {
  const cur = stepIndex + 1;
  if (lang === 'bn') {
    return `ধাপ ${toBengaliDigits(cur)}/${toBengaliDigits(total)}`;
  }
  return `Step ${cur}/${total}`;
}

export interface VoiceToneOption {
  id: VoiceToneId;
  labelBn: string;
  labelEn: string;
  descBn: string;
  descEn: string;
}

export const VOICE_TONE_OPTIONS: VoiceToneOption[] = [
  {
    id: 'natural',
    labelBn: 'স্বাভাবিক',
    labelEn: 'Natural',
    descBn: 'স্পষ্ট ও প্রাণবন্ত ব্যাখ্যা',
    descEn: 'Clear and balanced tone',
  },
  {
    id: 'calm',
    labelBn: 'ধীর ও স্থির',
    labelEn: 'Calm & Clear',
    descBn: 'মনোযোগ দিয়ে বোঝার জন্য শান্ত স্বর',
    descEn: 'Measured pace for careful study',
  },
  {
    id: 'bright',
    labelBn: 'উদ্যমী',
    labelEn: 'Upbeat',
    descBn: 'সহজ ও প্রাণবন্ত গতি',
    descEn: 'Energetic and engaging delivery',
  },
];

export interface UiCopy {
  tabs: Record<'classroom' | 'whiteboard' | 'notes' | 'dashboard', string>;
  askPlaceholder: string;
  voiceBtn: string;
  listeningBtn: string;
  transcribingBtn: string;
  explainBtn: string;
  generatingBtn: string;
  popularLabel: string;
  quotaLabel: string;
  lessonBadge: string;
  redrawBtn: string;
  exportDiagramBtn: string;
  listenBtn: string;
  stopListenBtn: string;
  voiceStyleTitle: string;
  notesBtn: string;
  playBtn: string;
  pauseBtn: string;
  saveBtn: string;
  savedBtn: string;
  resetBtn: string;
  retryBtn: string;
  dismissBtn: string;
  tutorTitle: string;
  tutorSubtitle: string;
  tutorPlaceholder: string;
  tutorSend: string;
}

export function getUiCopy(lang: Lang): UiCopy {
  if (lang === 'en') {
    return {
      tabs: {
        classroom: 'Classroom',
        whiteboard: 'Whiteboard',
        notes: 'Notes & Quiz',
        dashboard: 'Dashboard',
      },
      askPlaceholder: 'Type or speak any question — e.g., How does a satellite orbit?',
      voiceBtn: 'Speak',
      listeningBtn: 'Listening...',
      transcribingBtn: 'Transcribing...',
      explainBtn: 'Draw & Explain',
      generatingBtn: 'Drawing...',
      popularLabel: 'Popular:',
      quotaLabel: 'left',
      lessonBadge: 'Lesson',
      redrawBtn: 'Redraw',
      exportDiagramBtn: 'PNG',
      listenBtn: 'Listen',
      stopListenBtn: 'Stop',
      voiceStyleTitle: 'Voice style',
      notesBtn: 'Explain & Notes',
      playBtn: 'Play',
      pauseBtn: 'Pause',
      saveBtn: 'Save',
      savedBtn: 'Saved',
      resetBtn: 'Reset',
      retryBtn: 'Retry',
      dismissBtn: 'Dismiss',
      tutorTitle: 'AI Tutor',
      tutorSubtitle: 'Ask a follow-up question about this lesson',
      tutorPlaceholder: 'Ask why, how, or request a simpler example...',
      tutorSend: 'Send',
    };
  }
  return {
    tabs: {
      classroom: 'ক্লাসরুম',
      whiteboard: 'হোয়াইটবোর্ড',
      notes: 'নোট ও কুইজ',
      dashboard: 'ড্যাশবোর্ড',
    },
    askPlaceholder: 'যেকোনো প্রশ্ন লিখুন বা বলুন — যেমন: স্যাটেলাইট কীভাবে চলে?',
    voiceBtn: 'বলুন',
    listeningBtn: 'শুনছি...',
    transcribingBtn: 'লিখছি...',
    explainBtn: 'এঁকে বোঝাও',
    generatingBtn: 'আঁকছি...',
    popularLabel: 'জনপ্রিয়:',
    quotaLabel: 'বাকি',
    lessonBadge: 'লেসন',
    redrawBtn: 'আবার আঁকো',
    exportDiagramBtn: 'PNG',
    listenBtn: 'শুনুন',
    stopListenBtn: 'থামুন',
    voiceStyleTitle: 'কণ্ঠের ধরন',
    notesBtn: 'ব্যাখ্যা ও নোট',
    playBtn: 'চালান',
    pauseBtn: 'থামান',
    saveBtn: 'সেভ',
    savedBtn: 'সেভ হয়েছে',
    resetBtn: 'রিসেট',
    retryBtn: 'আবার চেষ্টা',
    dismissBtn: 'বন্ধ',
    tutorTitle: 'এআই টিউটর',
    tutorSubtitle: 'এই লেসন নিয়ে যেকোনো ফলো-আপ প্রশ্ন করো',
    tutorPlaceholder: 'কেন, কীভাবে, বা সহজ উদাহরণ জানতে প্রশ্ন করুন...',
    tutorSend: 'পাঠান',
  };
}
