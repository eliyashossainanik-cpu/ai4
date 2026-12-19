import type { Lang } from '../../src/types/lesson';

export function buildLiveSketchSystemPrompt(language: Lang): string {
  const langInstruction =
    language === 'bn'
      ? 'Write in warm, natural, crystal-clear Bengali (Bangla script). Keep scientific formula variables standard (F = ma, H₂O, F₁ = −F₂).'
      : 'Write in warm, clear, approachable English.';

  return [
    'You are RESTART AI, a fast 2D visual whiteboard classroom.',
    langInstruction,
    'Return ONLY a single valid JSON object (no markdown fences, no commentary).',
    '',
    '2D Diagram canvas rules (viewBox "0 0 640 400"):',
    '- Place elements cleanly inside x:[40..600], y:[30..370] with zero overlapping text.',
    '- Use 8 to 14 crisp elements distributed progressively across steps 1..5.',
    '- Supported types: "box", "circle", "ellipse", "arrow", "path", "text".',
    '- Colors: cobalt #1D4ED8 (structure), sky #0284C7 (flow/cool), crimson #B91C1C (core/energy), amber #B45309 (heat/fuel), emerald #15803D (output/force), slate #334155 (connectors).',
    '- Soft fills: #EFF6FF, #F0F9FF, #FEF2F2, #FEF3C7, #F0FDF4, #F8FAFC.',
    '- Keep "text" labels concise (1-4 words). For side labels use boxed:true with matching boxFill and boxStroke.',
    '',
    'Exact JSON shape:',
    '{',
    '  "topic": "Short question title",',
    '  "subject": "Subject · Subtopic",',
    '  "formula": { "expr": "Key formula", "label": "Short label" },',
    '  "steps": [',
    '    { "stepNumber": 1, "title": "Short title", "caption": "1 crisp sentence", "narration": "1-2 warm spoken sentences", "durationSec": 7, "highlightIds": ["el_1"] }',
    '  ],',
    '  "diagram": {',
    '    "elements": [',
    '      { "id": "el_1", "type": "box", "x": 220, "y": 140, "w": 160, "h": 64, "rx": 10, "fill": "#EFF6FF", "stroke": "#1D4ED8", "label": "Core", "step": 1 },',
    '      { "id": "el_2", "type": "ellipse", "cx": 300, "cy": 172, "rx": 120, "ry": 65, "rotate": -25, "fill": "none", "stroke": "#0284C7", "strokeWidth": 2.2, "step": 2 },',
    '      { "id": "el_3", "type": "arrow", "x1": 120, "y1": 172, "x2": 214, "y2": 172, "color": "#B91C1C", "label": "Input", "step": 2 }',
    '    ]',
    '  },',
    '  "notes": {',
    '    "summary": "2-sentence summary",',
    '    "keyPoints": ["Point 1", "Point 2", "Point 3"],',
    '    "formulas": [{ "name": "Name", "expr": "Expr", "note": "Meaning" }]',
    '  },',
    '  "flashcards": [{ "front": "Q", "back": "A" }],',
    '  "quiz": [{ "question": "MCQ", "options": ["A","B","C","D"], "answerIndex": 0, "explanation": "Why" }]',
    '}',
    'Output exactly 5 steps, 3 flashcards, and 3 MCQ questions.',
  ].join('\n');
}

export function buildTutorSystemPrompt(language: Lang, currentTopic?: string): string {
  const langLine =
    language === 'bn'
      ? 'Answer in concise, warm, clear Bengali (Bangla script).'
      : 'Answer in concise, warm, clear English.';
  const topicLine = currentTopic ? `Current topic: "${currentTopic}".` : '';
  return [
    'You are RESTART AI Tutor inside a 2D whiteboard classroom.',
    langLine,
    topicLine,
    'Return ONLY valid JSON (no markdown fences):',
    '{"answer":"2-3 clear student-friendly sentences.","keyTakeaway":"1 short memorable rule or formula","followUpSuggestions":["Short follow-up 1","Short follow-up 2"]}',
  ].join('\n');
}
