import type { LiveSketchLesson } from '../../src/types/lesson';

export type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

/**
 * Clamp requested thinking_level to what each Gemini model actually supports,
 * preventing HTTP 400 errors (e.g., sending 'high' to flash-lite or 'minimal' to neon).
 */
export function sanitizeThinkingLevel(
  model: string,
  requested: ThinkingLevel = 'low',
): ThinkingLevel {
  const m = model.toLowerCase();
  if (m.includes('flash-lite')) {
    return 'minimal';
  }
  if (m.includes('helium')) {
    if (requested === 'minimal' || requested === 'low' || requested === 'medium' || requested === 'high') {
      return requested;
    }
    return 'low';
  }
  if (m.includes('hydrogen') || m.includes('neon') || m.includes('argon') || m.includes('carbon')) {
    return requested === 'minimal' ? 'low' : requested;
  }
  return 'low';
}

interface InteractionLike {
  output_text?: string;
  output_audio?: { data?: string; mime_type?: string };
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
      data?: string;
      mime_type?: string;
    }>;
  }>;
  outputs?: Array<{
    type?: string;
    text?: string;
    data?: string;
    mime_type?: string;
    content?: Array<{
      type?: string;
      text?: string;
      data?: string;
      mime_type?: string;
    }>;
  }>;
}

export function extractInteractionText(interaction: unknown): string {
  if (!interaction || typeof interaction !== 'object') return '';
  const data = interaction as InteractionLike;

  if (typeof data.output_text === 'string' && data.output_text.trim().length > 0) {
    return data.output_text.trim();
  }

  if (Array.isArray(data.steps)) {
    const parts: string[] = [];
    for (const step of data.steps) {
      if (step && step.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block && block.type === 'text' && typeof block.text === 'string') {
            parts.push(block.text);
          }
        }
      }
    }
    const joined = parts.join('').trim();
    if (joined.length > 0) return joined;
  }

  if (Array.isArray(data.outputs)) {
    const parts: string[] = [];
    for (const out of data.outputs) {
      if (out && typeof out.text === 'string') {
        parts.push(out.text);
      } else if (out && Array.isArray(out.content)) {
        for (const block of out.content) {
          if (block && block.type === 'text' && typeof block.text === 'string') {
            parts.push(block.text);
          }
        }
      }
    }
    return parts.join('').trim();
  }

  return '';
}

export function extractInteractionAudio(
  interaction: unknown,
): { data: string; mimeType: string } | null {
  if (!interaction || typeof interaction !== 'object') return null;
  const data = interaction as InteractionLike;

  if (data.output_audio?.data && typeof data.output_audio.data === 'string') {
    return {
      data: data.output_audio.data,
      mimeType: data.output_audio.mime_type || 'audio/wav',
    };
  }

  if (Array.isArray(data.steps)) {
    for (let i = data.steps.length - 1; i >= 0; i--) {
      const step = data.steps[i];
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (let j = step.content.length - 1; j >= 0; j--) {
          const block = step.content[j];
          if (block?.type === 'audio' && typeof block.data === 'string' && block.data.length > 0) {
            return {
              data: block.data,
              mimeType: block.mime_type || 'audio/wav',
            };
          }
        }
      }
    }
  }

  return null;
}

export function repairAndParseJson<T = unknown>(raw: string): T | null {
  if (!raw || typeof raw !== 'string') return null;
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  const tryParse = (candidate: string): T | null => {
    try {
      return JSON.parse(candidate) as T;
    } catch {
      return null;
    }
  };

  const direct = tryParse(cleaned);
  if (direct !== null) return direct;

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end > start) {
    const sliced = cleaned.slice(start, end + 1);
    const parsedSlice = tryParse(sliced);
    if (parsedSlice !== null) return parsedSlice;
    const noTrailingCommas = sliced.replace(/,\s*([}\]])/g, '$1');
    const repaired = tryParse(noTrailingCommas);
    if (repaired !== null) return repaired;
  }

  return null;
}

export function isValidLiveSketchPayload(payload: unknown): payload is Partial<LiveSketchLesson> & {
  topic: string;
  steps: LiveSketchLesson['steps'];
  diagram: LiveSketchLesson['diagram'];
} {
  if (!payload || typeof payload !== 'object') return false;
  const p = payload as Record<string, unknown>;

  if (typeof p.topic !== 'string' || p.topic.trim().length < 2) return false;
  if (!Array.isArray(p.steps) || p.steps.length < 3 || p.steps.length > 7) return false;

  for (const step of p.steps) {
    if (!step || typeof step !== 'object') return false;
    const s = step as Record<string, unknown>;
    if (typeof s.caption !== 'string' || s.caption.trim().length < 4) return false;
    if (typeof s.narration !== 'string' || s.narration.trim().length < 4) return false;
  }

  if (!p.diagram || typeof p.diagram !== 'object') return false;
  const diagram = p.diagram as Record<string, unknown>;
  if (!Array.isArray(diagram.elements) || diagram.elements.length < 2) return false;

  return true;
}

export function normalizeLiveSketchLesson(
  raw: Record<string, unknown>,
  question: string,
  language: 'bn' | 'en',
): LiveSketchLesson {
  const rawSteps = Array.isArray(raw.steps) ? raw.steps : [];
  const steps = rawSteps.slice(0, 5).map((item, idx) => {
    const s = (item ?? {}) as Record<string, unknown>;
    return {
      stepNumber: idx + 1,
      title:
        typeof s.title === 'string' && s.title.trim()
          ? s.title.trim()
          : language === 'bn'
            ? `ধাপ ${idx + 1}`
            : `Step ${idx + 1}`,
      caption: typeof s.caption === 'string' ? s.caption.trim() : '',
      narration: typeof s.narration === 'string' ? s.narration.trim() : '',
      durationSec:
        typeof s.durationSec === 'number' && Number.isFinite(s.durationSec)
          ? Math.max(4, Math.min(20, Math.round(s.durationSec)))
          : 7,
      highlightIds: Array.isArray(s.highlightIds)
        ? s.highlightIds.filter((id): id is string => typeof id === 'string')
        : [],
    };
  });

  const rawDiagram = (raw.diagram ?? {}) as Record<string, unknown>;
  const rawElements = Array.isArray(rawDiagram.elements) ? rawDiagram.elements : [];
  const allowedTypes = new Set(['box', 'circle', 'ellipse', 'arrow', 'text', 'path']);
  const elements = rawElements
    .filter((el): el is Record<string, unknown> =>
      Boolean(
        el &&
          typeof el === 'object' &&
          typeof (el as Record<string, unknown>).type === 'string' &&
          allowedTypes.has(String((el as Record<string, unknown>).type)),
      ),
    )
    .map((el, idx) => ({
      ...el,
      id: typeof el.id === 'string' && el.id.trim() ? el.id : `el_${idx + 1}`,
      step:
        typeof el.step === 'number' && Number.isFinite(el.step)
          ? Math.max(1, Math.min(steps.length || 5, Math.round(el.step)))
          : Math.min(steps.length || 5, (idx % (steps.length || 5)) + 1),
    })) as LiveSketchLesson['diagram']['elements'];

  const rawNotes = (raw.notes ?? {}) as Record<string, unknown>;
  const rawFormula = (raw.formula ?? null) as Record<string, unknown> | null;

  return {
    id: `lesson_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    topic:
      typeof raw.topic === 'string' && raw.topic.trim()
        ? raw.topic.trim()
        : question.trim(),
    subject:
      typeof raw.subject === 'string' && raw.subject.trim()
        ? raw.subject.trim()
        : language === 'bn'
          ? 'বিজ্ঞান ও ধারণা'
          : 'Science & Concept',
    language,
    formula:
      rawFormula && typeof rawFormula.expr === 'string' && rawFormula.expr.trim()
        ? {
            expr: rawFormula.expr.trim(),
            label: typeof rawFormula.label === 'string' ? rawFormula.label.trim() : undefined,
          }
        : undefined,
    steps,
    diagram: { elements },
    notes: {
      summary:
        typeof rawNotes.summary === 'string'
          ? rawNotes.summary.trim()
          : steps[0]?.narration ?? '',
      keyPoints: Array.isArray(rawNotes.keyPoints)
        ? rawNotes.keyPoints.filter((k): k is string => typeof k === 'string' && k.trim().length > 0).slice(0, 6)
        : [],
      formulas: Array.isArray(rawNotes.formulas)
        ? rawNotes.formulas
            .filter(
              (f): f is { name: string; expr: string; note: string } =>
                Boolean(
                  f &&
                    typeof f === 'object' &&
                    typeof (f as Record<string, unknown>).expr === 'string',
                ),
            )
            .slice(0, 4)
        : [],
    },
    flashcards: Array.isArray(raw.flashcards)
      ? raw.flashcards
          .filter(
            (c): c is { front: string; back: string } =>
              Boolean(
                c &&
                  typeof c === 'object' &&
                  typeof (c as Record<string, unknown>).front === 'string' &&
                  typeof (c as Record<string, unknown>).back === 'string',
              ),
          )
          .slice(0, 5)
      : [],
    quiz: Array.isArray(raw.quiz)
      ? raw.quiz
          .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
          .filter(
            (q) =>
              typeof q.question === 'string' &&
              Array.isArray(q.options) &&
              q.options.length >= 2 &&
              typeof q.answerIndex === 'number',
          )
          .slice(0, 4)
          .map((q) => ({
            question: String(q.question),
            options: (q.options as unknown[]).map((o) => String(o)).slice(0, 4),
            answerIndex: Math.max(0, Math.min((q.options as unknown[]).length - 1, Math.round(Number(q.answerIndex)))),
            explanation: typeof q.explanation === 'string' ? q.explanation : '',
          }))
      : [],
    source: 'ai',
    createdAt: Date.now(),
  };
}

export function detectLanguageFromPrompt(prompt: string, fallback: 'bn' | 'en' = 'bn'): 'bn' | 'en' {
  if (/[\u0980-\u09FF]/.test(prompt)) return 'bn';
  if (/\b(kivabe|kibhabe|keno|ki|chole|kore|hoy|ude|ure|bujhao|bojao|shikhbo|eta|ota|amar|tomar)\b/i.test(prompt)) {
    return 'bn';
  }
  return fallback;
}

export function resolveVoiceName(tone?: string): string {
  switch (tone) {
    case 'calm':
      return 'Charon';
    case 'bright':
      return 'Puck';
    case 'natural':
    default:
      return 'Kore';
  }
}
