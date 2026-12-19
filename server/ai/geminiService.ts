import { GoogleGenAI } from '@google/genai';
import type { Lang, LiveSketchLesson, TutorReply } from '../../src/types/lesson';
import {
  detectLanguageFromPrompt,
  extractInteractionAudio,
  extractInteractionText,
  isValidLiveSketchPayload,
  normalizeLiveSketchLesson,
  repairAndParseJson,
  resolveVoiceName,
  sanitizeThinkingLevel,
  type ThinkingLevel,
} from './helpers';
import {
  BoundedLruCache,
  classifyUpstreamError,
  KeyCooldownPool,
  withTimeout,
} from './orchestrator';
import { buildLiveSketchSystemPrompt, buildTutorSystemPrompt } from './prompts';

interface ClientSlot {
  id: string;
  ai: GoogleGenAI;
  audioAi: GoogleGenAI;
}

const HEADERS = { 'User-Agent': 'aistudio-build' };

function loadApiKeys(): string[] {
  const keys: string[] = [];
  const single = process.env.GEMINI_API_KEY?.trim();
  if (single && single !== 'MY_GEMINI_API_KEY') keys.push(single);

  const pool = process.env.GEMINI_API_KEYS?.trim();
  if (pool) {
    for (const candidate of pool.split(',')) {
      const clean = candidate.trim();
      if (clean && !keys.includes(clean)) keys.push(clean);
    }
  }
  return keys;
}

// Module-scope clients reused across requests (avoiding per-request instantiation).
const clientSlots: ClientSlot[] = loadApiKeys().map((apiKey, index) => ({
  id: `key_${index}`,
  ai: new GoogleGenAI({
    apiKey,
    httpOptions: { headers: HEADERS },
  }),
  audioAi: new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: HEADERS },
  }),
}));

const cooldownPool = new KeyCooldownPool({
  baseCooldownMs: 8_000,
  maxCooldownMs: 30_000,
});

const ttsCooldownPool = new KeyCooldownPool({
  baseCooldownMs: 12_000,
  maxCooldownMs: 60_000,
});

const lessonCache = new BoundedLruCache<LiveSketchLesson>(40, 1000 * 60 * 30);
const audioCache = new BoundedLruCache<{ audioBase64: string; mimeType: string }>(60, 1000 * 60 * 20);

function getTextModelCascade(task: 'sketch' | 'tutor'): Array<{ model: string; thinking: ThinkingLevel; timeoutMs: number }> {
  const customPrimary = process.env.GEMINI_PRIMARY_MODEL?.trim();
  if (task === 'sketch') {
    const models = [
      customPrimary && customPrimary !== 'gemini-helium'
        ? { model: customPrimary, thinking: 'medium' as ThinkingLevel, timeoutMs: 24_000 }
        : null,
      { model: 'gemini-helium', thinking: 'low' as ThinkingLevel, timeoutMs: 18_000 },
      { model: 'gemini-4-hydrogen', thinking: 'low' as ThinkingLevel, timeoutMs: 16_000 },
      { model: 'gemini-3.5-flash-lite', thinking: 'minimal' as ThinkingLevel, timeoutMs: 14_000 },
    ];
    return models.filter((m): m is { model: string; thinking: ThinkingLevel; timeoutMs: number } => Boolean(m));
  }
  return [
    { model: 'gemini-helium', thinking: 'low', timeoutMs: 12_000 },
    { model: 'gemini-3.5-flash-lite', thinking: 'minimal', timeoutMs: 10_000 },
  ];
}

export class AiServiceError extends Error {
  public readonly status: number;
  public readonly code: string;
  constructor(message: string, status = 503, code = 'UPSTREAM_BUSY') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getHealthSnapshot() {
  return {
    ok: true,
    configured: clientSlots.length > 0,
    keyPoolSize: clientSlots.length,
    cachedLessons: lessonCache.size(),
    textCooldowns: cooldownPool.getStatusSummary().activeCooldowns,
    ttsCooldowns: ttsCooldownPool.getStatusSummary().activeCooldowns,
  };
}

function ensureConfigured(): ClientSlot[] {
  if (clientSlots.length === 0) {
    throw new AiServiceError(
      'GEMINI_API_KEY is not configured. Check Settings > Secrets to attach a key.',
      503,
      'MISSING_API_KEY',
    );
  }
  return clientSlots;
}

async function runTextCascade(params: {
  task: 'sketch' | 'tutor';
  prompt: string;
  systemInstruction: string;
  expectJson: boolean;
}): Promise<string> {
  const slots = ensureConfigured();
  const cascade = getTextModelCascade(params.task);
  let lastError: ReturnType<typeof classifyUpstreamError> | null = null;

  const attempts: Array<{ slot: ClientSlot; model: string; thinking: ThinkingLevel; timeoutMs: number }> = [];
  for (const entry of cascade) {
    for (const slot of slots) {
      if (cooldownPool.isAvailable(slot.id, entry.model)) {
        attempts.push({ slot, ...entry });
      }
    }
  }
  if (attempts.length === 0 && slots[0] && cascade[0]) {
    attempts.push({ slot: slots[0], ...cascade[0] });
  }

  for (const attempt of attempts) {
    const level = sanitizeThinkingLevel(attempt.model, attempt.thinking);
    try {
      const interaction = await withTimeout(
        attempt.slot.ai.interactions.create({
          model: attempt.model,
          input: params.prompt,
          system_instruction: params.systemInstruction,
          generation_config: {
            thinking_level: level,
          },
          ...(params.expectJson
            ? { response_format: { type: 'text' as const, mime_type: 'application/json' as const } }
            : {}),
          store: false,
        }),
        attempt.timeoutMs,
        `${attempt.model} (${params.task})`,
      );

      const text = extractInteractionText(interaction);
      if (!text) {
        throw new Error(`Empty response text from ${attempt.model}`);
      }

      cooldownPool.markSuccess(attempt.slot.id, attempt.model);
      return text;
    } catch (error) {
      const info = classifyUpstreamError(error);
      lastError = info;

      if (info.kind === 'rate_limit') {
        cooldownPool.markRateLimited(attempt.slot.id, attempt.model);
      } else if (info.kind === 'server' || info.kind === 'timeout') {
        cooldownPool.markTransientError(attempt.slot.id, attempt.model);
      } else if (info.kind === 'auth') {
        throw new AiServiceError(
          'API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
          info.status,
          'AUTH_ERROR',
        );
      }
    }
  }

  if (lastError?.kind === 'rate_limit') {
    throw new AiServiceError(
      'AI rate limit reached briefly. Please try again in a few seconds.',
      429,
      'RATE_LIMITED',
    );
  }
  throw new AiServiceError(
    'AI service could not complete the lesson right now. Please retry in a moment.',
    lastError?.status ?? 503,
    'UPSTREAM_UNAVAILABLE',
  );
}

export async function generateLiveSketchLesson(
  question: string,
  requestedLang: Lang = 'bn',
): Promise<{ lesson: LiveSketchLesson; cached: boolean }> {
  const cleanQ = question.trim();
  if (!cleanQ) {
    throw new AiServiceError('Question cannot be empty.', 400, 'EMPTY_PROMPT');
  }

  const lang = detectLanguageFromPrompt(cleanQ, requestedLang);
  const cacheKey = `${lang}::${cleanQ.toLowerCase().replace(/\s+/g, ' ')}`;
  const cached = lessonCache.get(cacheKey);
  if (cached) {
    return { lesson: cached, cached: true };
  }

  const systemInstruction = buildLiveSketchSystemPrompt(lang);
  const userPrompt = `Create a crisp 5-step 2D animated whiteboard lesson explaining: "${cleanQ}"`;

  const rawText = await runTextCascade({
    task: 'sketch',
    prompt: userPrompt,
    systemInstruction,
    expectJson: true,
  });

  const parsed = repairAndParseJson<Record<string, unknown>>(rawText);
  if (!parsed || !isValidLiveSketchPayload(parsed)) {
    const retryRaw = await runTextCascade({
      task: 'sketch',
      prompt: `Return ONLY valid JSON for the 2D lesson about "${cleanQ}". Ensure topic, 5 steps (caption + narration), and diagram.elements (8-12 clean elements inside x 40..600, y 30..370).`,
      systemInstruction,
      expectJson: true,
    });
    const retryParsed = repairAndParseJson<Record<string, unknown>>(retryRaw);
    if (!retryParsed || !isValidLiveSketchPayload(retryParsed)) {
      throw new AiServiceError(
        'Received an incomplete lesson format. Please try again.',
        502,
        'INVALID_LESSON_JSON',
      );
    }
    const normalized = normalizeLiveSketchLesson(retryParsed, cleanQ, lang);
    lessonCache.set(cacheKey, normalized);
    return { lesson: normalized, cached: false };
  }

  const lesson = normalizeLiveSketchLesson(parsed, cleanQ, lang);
  lessonCache.set(cacheKey, lesson);
  return { lesson, cached: false };
}

export async function generateTutorReply(params: {
  question: string;
  language: Lang;
  currentTopic?: string;
}): Promise<TutorReply> {
  const cleanQ = params.question.trim();
  if (!cleanQ) {
    throw new AiServiceError('Message cannot be empty.', 400, 'EMPTY_PROMPT');
  }
  const lang = detectLanguageFromPrompt(cleanQ, params.language);
  const rawText = await runTextCascade({
    task: 'tutor',
    prompt: cleanQ,
    systemInstruction: buildTutorSystemPrompt(lang, params.currentTopic),
    expectJson: true,
  });

  const parsed = repairAndParseJson<Record<string, unknown>>(rawText);
  if (!parsed || typeof parsed.answer !== 'string' || !parsed.answer.trim()) {
    return { answer: rawText.trim() };
  }

  return {
    answer: parsed.answer.trim(),
    keyTakeaway:
      typeof parsed.keyTakeaway === 'string' && parsed.keyTakeaway.trim()
        ? parsed.keyTakeaway.trim()
        : undefined,
    followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
      ? parsed.followUpSuggestions
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .slice(0, 3)
      : undefined,
  };
}

export async function synthesizeSpeech(params: {
  text: string;
  language: Lang;
  voice?: string;
}): Promise<{ audioBase64: string; mimeType: string; cached: boolean }> {
  const cleanText = params.text.trim().slice(0, 800);
  if (!cleanText) {
    throw new AiServiceError('Text is required for speech narration.', 400, 'EMPTY_TEXT');
  }

  const voice = resolveVoiceName(params.voice);
  const cacheKey = `${params.language}::${voice}::${cleanText}`;
  const cached = audioCache.get(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const slots = ensureConfigured();
  const ttsModels = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
  let lastError: ReturnType<typeof classifyUpstreamError> | null = null;

  for (const model of ttsModels) {
    for (const slot of slots) {
      if (!ttsCooldownPool.isAvailable(slot.id, model)) continue;
      try {
        const interaction = await withTimeout(
          slot.audioAi.interactions.create({
            model,
            input: [
              {
                type: 'text',
                text: cleanText,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style:
                      params.language === 'bn'
                        ? 'Warm, clear, encouraging Bangladeshi teacher speaking natural Bengali'
                        : 'Warm, clear, engaging science teacher',
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [
                {
                  language: params.language === 'bn' ? 'bn-BD' : 'en-US',
                  voice,
                },
              ],
            },
            store: false,
          }),
          16_000,
          `${model} (tts)`,
        );

        const audio = extractInteractionAudio(interaction);
        if (!audio) {
          throw new Error(`No audio returned from ${model}`);
        }
        ttsCooldownPool.markSuccess(slot.id, model);
        const result = { audioBase64: audio.data, mimeType: audio.mimeType || 'audio/wav' };
        audioCache.set(cacheKey, result);
        return { ...result, cached: false };
      } catch (error) {
        const info = classifyUpstreamError(error);
        lastError = info;
        if (info.kind === 'rate_limit') {
          ttsCooldownPool.markRateLimited(slot.id, model);
        } else if (info.kind === 'server' || info.kind === 'timeout') {
          ttsCooldownPool.markTransientError(slot.id, model);
        } else if (info.kind === 'auth') {
          throw new AiServiceError(
            'API key was rejected for speech synthesis.',
            info.status,
            'AUTH_ERROR',
          );
        }
      }
    }
  }

  throw new AiServiceError(
    'Voice narration is temporarily unavailable. You can still follow the captions or retry.',
    lastError?.status ?? 503,
    'TTS_UNAVAILABLE',
  );
}

export async function transcribeVoiceInput(params: {
  audioBase64: string;
  mimeType: string;
  language: Lang;
}): Promise<{ text: string }> {
  const cleanAudio = params.audioBase64.replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanAudio) {
    throw new AiServiceError('Audio clip is empty.', 400, 'EMPTY_AUDIO');
  }
  const slots = ensureConfigured();
  const prompt =
    params.language === 'bn'
      ? 'Transcribe this student question accurately in Bengali (or Banglish/English if spoken in English). Return only the transcript text.'
      : 'Transcribe this student question accurately. Return only the transcript text.';

  let lastError: ReturnType<typeof classifyUpstreamError> | null = null;
  for (const slot of slots) {
    try {
      const interaction = await withTimeout(
        slot.audioAi.interactions.create({
          model: 'gemini-3.5-transcribe',
          input: [
            {
              type: 'audio',
              data: cleanAudio,
              mime_type: params.mimeType || 'audio/webm',
            },
            {
              type: 'text',
              text: prompt,
            },
          ],
          store: false,
        }),
        18_000,
        'gemini-3.5-transcribe',
      );
      const transcript = extractInteractionText(interaction);
      if (!transcript) {
        throw new Error('Empty transcription returned.');
      }
      return { text: transcript };
    } catch (error) {
      lastError = classifyUpstreamError(error);
    }
  }

  throw new AiServiceError(
    'Could not transcribe the audio clip right now. Please try typing your question.',
    lastError?.status ?? 503,
    'TRANSCRIBE_UNAVAILABLE',
  );
}
