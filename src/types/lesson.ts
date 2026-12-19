export type Lang = 'bn' | 'en';

export type ActiveTab = 'classroom' | 'whiteboard' | 'notes' | 'dashboard';

export type VoiceToneId = 'natural' | 'calm' | 'bright';

export interface DiagramBox {
  id: string;
  type: 'box';
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  rx?: number;
  textColor?: string;
  fontSize?: number;
  step: number;
}

export interface DiagramCircle {
  id: string;
  type: 'circle';
  cx: number;
  cy: number;
  r: number;
  label?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  textColor?: string;
  fontSize?: number;
  step: number;
}

export interface DiagramEllipse {
  id: string;
  type: 'ellipse';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotate?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  dashed?: boolean;
  step: number;
}

export interface DiagramArrow {
  id: string;
  type: 'arrow';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  strokeWidth?: number;
  label?: string;
  dashed?: boolean;
  step: number;
}

export interface DiagramText {
  id: string;
  type: 'text';
  x: number;
  y: number;
  text: string;
  color?: string;
  fontSize?: number;
  weight?: 'normal' | 'semibold' | 'bold';
  align?: 'start' | 'middle' | 'end';
  boxed?: boolean;
  boxFill?: string;
  boxStroke?: string;
  step: number;
}

export interface DiagramPath {
  id: string;
  type: 'path';
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  dashed?: boolean;
  label?: string;
  labelX?: number;
  labelY?: number;
  step: number;
}

export type DiagramElement =
  | DiagramBox
  | DiagramCircle
  | DiagramEllipse
  | DiagramArrow
  | DiagramText
  | DiagramPath;

export interface LessonStep {
  stepNumber: number;
  title: string;
  caption: string;
  narration: string;
  durationSec: number;
  highlightIds: string[];
}

export interface FormulaItem {
  name: string;
  expr: string;
  note: string;
}

export interface FlashcardItem {
  front: string;
  back: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface LiveSketchLesson {
  id: string;
  topic: string;
  subject: string;
  language: Lang;
  formula?: {
    expr: string;
    label?: string;
  };
  steps: LessonStep[];
  diagram: {
    elements: DiagramElement[];
  };
  notes: {
    summary: string;
    keyPoints: string[];
    formulas: FormulaItem[];
  };
  flashcards: FlashcardItem[];
  quiz: QuizQuestion[];
  source: 'builtin' | 'ai';
  createdAt: number;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  keyTakeaway?: string;
  createdAt: number;
}

export interface TutorReply {
  answer: string;
  keyTakeaway?: string;
  followUpSuggestions?: string[];
}
