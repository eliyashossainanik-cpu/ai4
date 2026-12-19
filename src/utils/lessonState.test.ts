import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatStepLabel,
  formatTimeSec,
  getElapsedDurationAtStep,
  getLessonTotalDuration,
  getProgressPercent,
  scoreQuiz,
} from './lessonState';
import type { LiveSketchLesson } from '../types/lesson';

const sampleLesson: LiveSketchLesson = {
  id: 't1',
  topic: 'Test Rocket',
  subject: 'Physics',
  language: 'en',
  steps: [
    { stepNumber: 1, title: 'S1', caption: 'C1', narration: 'N1', durationSec: 8, highlightIds: [] },
    { stepNumber: 2, title: 'S2', caption: 'C2', narration: 'N2', durationSec: 10, highlightIds: [] },
    { stepNumber: 3, title: 'S3', caption: 'C3', narration: 'N3', durationSec: 12, highlightIds: [] },
  ],
  diagram: { elements: [] },
  notes: { summary: 'S', keyPoints: [], formulas: [] },
  flashcards: [],
  quiz: [
    { question: 'Q1', options: ['A', 'B'], answerIndex: 1, explanation: 'E1' },
    { question: 'Q2', options: ['A', 'B'], answerIndex: 0, explanation: 'E2' },
  ],
  source: 'builtin',
  createdAt: 0,
};

test('formatTimeSec formats mm:ss with leading zeroes', () => {
  assert.equal(formatTimeSec(0), '00:00');
  assert.equal(formatTimeSec(38), '00:38');
  assert.equal(formatTimeSec(125), '02:05');
});

test('duration and progress calculations stay consistent', () => {
  assert.equal(getLessonTotalDuration(sampleLesson), 30);
  assert.equal(getElapsedDurationAtStep(sampleLesson, 0, 1), 8);
  assert.equal(getElapsedDurationAtStep(sampleLesson, 2, 1), 30);
  assert.equal(getProgressPercent(sampleLesson, 0), 33);
  assert.equal(getProgressPercent(sampleLesson, 2), 100);
});

test('formatStepLabel renders Bengali and English digits correctly', () => {
  assert.equal(formatStepLabel(4, 5, 'bn'), 'ধাপ ৫/৫');
  assert.equal(formatStepLabel(4, 5, 'en'), 'Step 5/5');
});

test('scoreQuiz computes correct counts and percentages', () => {
  assert.deepEqual(scoreQuiz({ 0: 1, 1: 0 }, sampleLesson.quiz), { correct: 2, total: 2, percentage: 100 });
  assert.deepEqual(scoreQuiz({ 0: 0, 1: 0 }, sampleLesson.quiz), { correct: 1, total: 2, percentage: 50 });
  assert.deepEqual(scoreQuiz({}, sampleLesson.quiz), { correct: 0, total: 2, percentage: 0 });
});
