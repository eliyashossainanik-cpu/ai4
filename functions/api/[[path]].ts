/**
 * Optional Cloudflare Pages Edge handler for external deployment (e.g., restartai.pages.dev).
 * Reuses the exact same prompt, thinking-level sanitizer, extractor, and JSON validator
 * helpers as Express server.ts so both targets stay in sync.
 *
 * Also supports an optional per-request `x-gemini-api-key` header for power users on
 * your external Cloudflare site who want to route requests through their own AI Studio quota.
 * Keys sent via header are used in-memory for that single request only and never stored.
 */
import {
  detectLanguageFromPrompt,
  extractInteractionText,
  extractInteractionAudio,
  isValidLiveSketchPayload,
  normalizeLiveSketchLesson,
  repairAndParseJson,
  resolveVoiceName,
  sanitizeThinkingLevel,
  type ThinkingLevel,
} from '../../server/ai/helpers';
import { buildLiveSketchSystemPrompt, buildTutorSystemPrompt } from '../../server/ai/prompts';

interface Env {
  GEMINI_API_KEY?: string;
  GEMINI_API_KEYS?: string;
  GEMINI_PRIMARY_MODEL?: string;
}

const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function resolveKeys(request: Request, env: Env): string[] {
  const userKey = request.headers.get('x-gemini-api-key')?.trim();
  if (userKey && userKey.length > 20) {
    return [userKey];
  }
  const keys: string[] = [];
  if (env.GEMINI_API_KEY?.trim()) keys.push(env.GEMINI_API_KEY.trim());
  if (env.GEMINI_API_KEYS?.trim()) {
    for (const part of env.GEMINI_API_KEYS.split(',')) {
      const clean = part.trim();
      if (clean && !keys.includes(clean)) keys.push(clean);
    }
  }
  return keys;
}

async function callGeminiInteraction(apiKey: string, body: Record<string, unknown>, timeoutMs = 22_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'User-Agent': 'aistudio-build',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${JSON.stringify(data)}`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function onRequest(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  if (request.method === 'GET' && path === '/api/health') {
    const keys = resolveKeys(request, env);
    return json({ ok: true, configured: keys.length > 0, edge: true });
  }

  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const keys = resolveKeys(request, env);
  if (keys.length === 0) {
    return json(
      { error: 'GEMINI_API_KEY is not configured on this deployment.', code: 'MISSING_API_KEY' },
      503,
    );
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const language = body.language === 'en' ? 'en' : 'bn';

  if (path === '/api/generate-live-sketch') {
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    if (!question) return json({ error: 'Question cannot be empty.' }, 400);
    const lang = detectLanguageFromPrompt(question, language);
    const cascade: Array<{ model: string; thinking: ThinkingLevel }> = [
      ...(env.GEMINI_PRIMARY_MODEL ? [{ model: env.GEMINI_PRIMARY_MODEL, thinking: 'medium' as ThinkingLevel }] : []),
      { model: 'gemini-helium', thinking: 'low' },
      { model: 'gemini-4-hydrogen', thinking: 'low' },
      { model: 'gemini-3.5-flash-lite', thinking: 'minimal' },
    ];

    for (const item of cascade) {
      for (const apiKey of keys) {
        try {
          const interaction = await callGeminiInteraction(apiKey, {
            model: item.model,
            input: `Create a crisp 5-step 2D animated whiteboard lesson explaining: "${question}"`,
            system_instruction: buildLiveSketchSystemPrompt(lang),
            generation_config: { thinking_level: sanitizeThinkingLevel(item.model, item.thinking) },
            response_format: { type: 'text', mime_type: 'application/json' },
            store: false,
          });
          const rawText = extractInteractionText(interaction);
          const parsed = repairAndParseJson<Record<string, unknown>>(rawText);
          if (parsed && isValidLiveSketchPayload(parsed)) {
            return json({ lesson: normalizeLiveSketchLesson(parsed, question, lang), cached: false });
          }
        } catch {
          // Move immediately to next model/key slot without global lockout
        }
      }
    }
    return json({ error: 'AI service could not complete the lesson right now. Please retry.' }, 503);
  }

  if (path === '/api/teach') {
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    if (!question) return json({ error: 'Message cannot be empty.' }, 400);
    const lang = detectLanguageFromPrompt(question, language);
    const currentTopic = typeof body.currentTopic === 'string' ? body.currentTopic : undefined;

    for (const model of ['gemini-helium', 'gemini-3.5-flash-lite']) {
      for (const apiKey of keys) {
        try {
          const interaction = await callGeminiInteraction(
            apiKey,
            {
              model,
              input: question,
              system_instruction: buildTutorSystemPrompt(lang, currentTopic),
              generation_config: { thinking_level: sanitizeThinkingLevel(model, 'low') },
              response_format: { type: 'text', mime_type: 'application/json' },
              store: false,
            },
            14_000,
          );
          const rawText = extractInteractionText(interaction);
          const parsed = repairAndParseJson<Record<string, unknown>>(rawText);
          if (parsed && typeof parsed.answer === 'string') {
            return json(parsed);
          }
          if (rawText) return json({ answer: rawText });
        } catch {
          // Fast failover
        }
      }
    }
    return json({ error: 'Tutor is temporarily unavailable. Please retry.' }, 503);
  }

  if (path === '/api/tts-speech') {
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 800) : '';
    if (!text) return json({ error: 'Text is required.' }, 400);
    const voice = resolveVoiceName(typeof body.voice === 'string' ? body.voice : undefined);
    for (const model of ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts']) {
      for (const apiKey of keys) {
        try {
          const interaction = await callGeminiInteraction(
            apiKey,
            {
              model,
              input: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style: 'Warm, clear teacher' }] }],
              response_format: { type: 'audio' },
              generation_config: { speech_config: [{ language: language === 'bn' ? 'bn-BD' : 'en-US', voice }] },
              store: false,
            },
            16_000,
          );
          const audio = extractInteractionAudio(interaction);
          if (audio) return json({ audioBase64: audio.data, mimeType: audio.mimeType, cached: false });
        } catch {
          // Fast failover
        }
      }
    }
    return json({ error: 'Voice narration is unavailable right now.' }, 503);
  }

  if (path === '/api/transcribe') {
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.replace(/^data:[^;]+;base64,/, '') : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'audio/webm';
    if (!audioBase64) return json({ error: 'Audio clip is empty.' }, 400);
    for (const apiKey of keys) {
      try {
        const interaction = await callGeminiInteraction(
          apiKey,
          {
            model: 'gemini-3.5-transcribe',
            input: [
              { type: 'audio', data: audioBase64, mime_type: mimeType },
              { type: 'text', text: 'Transcribe this student question accurately. Return only the transcript text.' },
            ],
            store: false,
          },
          18_000,
        );
        const text = extractInteractionText(interaction);
        if (text) return json({ text });
      } catch {
        // Try next key
      }
    }
    return json({ error: 'Transcription unavailable right now.' }, 503);
  }

  return json({ error: 'Not found' }, 404);
}
