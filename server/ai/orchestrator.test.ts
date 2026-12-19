import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractInteractionAudio,
  extractInteractionText,
  isValidLiveSketchPayload,
  repairAndParseJson,
  resolveVoiceName,
  sanitizeThinkingLevel,
} from './helpers';
import { BoundedLruCache, classifyUpstreamError, KeyCooldownPool } from './orchestrator';

test('sanitizeThinkingLevel prevents 400 errors across Gemini models', () => {
  assert.equal(sanitizeThinkingLevel('gemini-3.5-flash-lite', 'high'), 'minimal');
  assert.equal(sanitizeThinkingLevel('gemini-3.5-flash-lite', 'medium'), 'minimal');
  assert.equal(sanitizeThinkingLevel('gemini-4-neon', 'minimal'), 'low');
  assert.equal(sanitizeThinkingLevel('gemini-4-hydrogen', 'minimal'), 'low');
  assert.equal(sanitizeThinkingLevel('gemini-helium', 'low'), 'low');
  assert.equal(sanitizeThinkingLevel('gemini-helium', 'high'), 'high');
});

test('extractInteractionText reads output_text, steps model_output, and legacy outputs', () => {
  assert.equal(extractInteractionText({ output_text: '  Hello world  ' }), 'Hello world');
  assert.equal(
    extractInteractionText({
      steps: [
        { type: 'thought', content: [{ type: 'text', text: 'internal' }] },
        { type: 'model_output', content: [{ type: 'text', text: '{"topic":"Rocket"}' }] },
      ],
    }),
    '{"topic":"Rocket"}',
  );
  assert.equal(
    extractInteractionText({
      outputs: [{ content: [{ type: 'text', text: 'Legacy reply' }] }],
    }),
    'Legacy reply',
  );
  assert.equal(extractInteractionText({}), '');
});

test('extractInteractionAudio extracts WAV base64 from output_audio or steps', () => {
  const fromTop = extractInteractionAudio({
    output_audio: { data: 'UklGRg==', mime_type: 'audio/wav' },
  });
  assert.deepEqual(fromTop, { data: 'UklGRg==', mimeType: 'audio/wav' });

  const fromSteps = extractInteractionAudio({
    steps: [
      {
        type: 'model_output',
        content: [{ type: 'audio', data: 'QUJDRA==', mime_type: 'audio/wav' }],
      },
    ],
  });
  assert.deepEqual(fromSteps, { data: 'QUJDRA==', mimeType: 'audio/wav' });
});

test('repairAndParseJson handles markdown fences and trailing commas', () => {
  const raw = 'Here is the JSON:\n```json\n{"topic":"Atom","count":3,}\n```';
  const parsed = repairAndParseJson<{ topic: string; count: number }>(raw);
  assert.deepEqual(parsed, { topic: 'Atom', count: 3 });
  assert.equal(repairAndParseJson('not json at all'), null);
});

test('isValidLiveSketchPayload rejects malformed payloads before caching', () => {
  assert.equal(isValidLiveSketchPayload({}), false);
  assert.equal(
    isValidLiveSketchPayload({
      topic: 'Rocket',
      steps: [{ caption: 'One step', narration: 'Explaining one step.' }],
      diagram: { elements: [{ id: 'a', type: 'box' }, { id: 'b', type: 'arrow' }] },
    }),
    false,
  );
  assert.equal(
    isValidLiveSketchPayload({
      topic: 'Rocket',
      steps: [
        { caption: 'Fuel enters', narration: 'Liquid fuel enters the chamber.' },
        { caption: 'Ignition occurs', narration: 'Heat expands gases rapidly.' },
        { caption: 'Thrust lifts up', narration: 'Equal and opposite reaction lifts up.' },
      ],
      diagram: { elements: [{ id: 'a', type: 'box' }, { id: 'b', type: 'arrow' }] },
    }),
    true,
  );
});

test('resolveVoiceName maps neutral tones cleanly without fictional teacher names', () => {
  assert.equal(resolveVoiceName('natural'), 'Kore');
  assert.equal(resolveVoiceName('calm'), 'Charon');
  assert.equal(resolveVoiceName('bright'), 'Puck');
  assert.equal(resolveVoiceName(undefined), 'Kore');
});

test('KeyCooldownPool isolates cooldowns per (key, model) with short backoff', () => {
  let fakeNow = 1000;
  const pool = new KeyCooldownPool({ baseCooldownMs: 8000, maxCooldownMs: 30000, nowFn: () => fakeNow });

  const delay = pool.markRateLimited('key_0', 'gemini-helium');
  assert.ok(delay >= 8000 && delay <= 30000);
  assert.equal(pool.isAvailable('key_0', 'gemini-helium'), false);
  assert.equal(pool.isAvailable('key_0', 'gemini-3.5-flash-lite'), true);
  assert.equal(pool.isAvailable('key_1', 'gemini-helium'), true);

  fakeNow += 31000;
  assert.equal(pool.isAvailable('key_0', 'gemini-helium'), true);
});

test('classifyUpstreamError categorizes 429, auth, timeout, and 404 accurately', () => {
  assert.equal(classifyUpstreamError({ status: 429, message: 'RESOURCE_EXHAUSTED' }).kind, 'rate_limit');
  assert.equal(classifyUpstreamError({ status: 403, message: 'PERMISSION_DENIED' }).kind, 'auth');
  assert.equal(classifyUpstreamError({ status: 404, message: 'NOT_FOUND' }).kind, 'not_found');
  assert.equal(classifyUpstreamError({ name: 'AbortError', message: 'timed out' }).kind, 'timeout');
});

test('BoundedLruCache evicts oldest entry when capacity reached', () => {
  const cache = new BoundedLruCache<string>(2, 60000);
  cache.set('a', '1');
  cache.set('b', '2');
  cache.get('a');
  cache.set('c', '3');
  assert.equal(cache.get('b'), null);
  assert.equal(cache.get('a'), '1');
  assert.equal(cache.get('c'), '3');
});
