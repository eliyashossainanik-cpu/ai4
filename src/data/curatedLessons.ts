import type { Lang, LiveSketchLesson } from '../types/lesson';

export const ROCKET_LESSON_BN: LiveSketchLesson = {
  id: 'builtin_rocket_bn',
  topic: 'রকেট কীভাবে উড়ে?',
  subject: 'পদার্থবিজ্ঞান · গতিসূত্র · থ্রাস্ট ও নিউটনের ৩য় সূত্র',
  language: 'bn',
  formula: { expr: 'F₁ = −F₂', label: 'নিউটনের ৩য় সূত্র' },
  steps: [
    {
      stepNumber: 1,
      title: 'জ্বালানি ও অক্সিডাইজার',
      caption: 'রকেটের ভেতরে আলাদা ট্যাংকে জ্বালানি এবং অক্সিডাইজার সংরক্ষিত থাকে।',
      narration: 'মহাকাশে বাতাস নেই, তাই রকেটকে নিজের অক্সিজেন সাথেই নিতে হয়। ভেতরের দুটি আলাদা ট্যাংকে থাকে জ্বালানি আর অক্সিডাইজার।',
      durationSec: 7,
      highlightIds: ['rk_shell', 'rk_fuel', 'rk_ox', 'rk_fuel_arrow', 'rk_ox_arrow'],
    },
    {
      stepNumber: 2,
      title: 'দহনকক্ষে আগুন',
      caption: 'জ্বালানি আর অক্সিডাইজার দহনকক্ষে মিশে প্রচণ্ড তাপে গ্যাস তৈরি করে।',
      narration: 'পাম্পের সাহায্যে জ্বালানি আর অক্সিডাইজার দহনকক্ষে পৌঁছায়। সেখানে দহনের ফলে অত্যন্ত গরম ও উচ্চচাপের গ্যাস তৈরি হয়।',
      durationSec: 8,
      highlightIds: ['rk_chamber', 'rk_chamber_arrow'],
    },
    {
      stepNumber: 3,
      title: 'নজল দিয়ে গ্যাস নির্গমন',
      caption: 'উচ্চচাপের গরম গ্যাস নজল দিয়ে তীব্র বেগে নিচের দিকে বেরিয়ে যায়।',
      narration: 'এই উত্তপ্ত গ্যাস নিচের সরু নজলের মধ্য দিয়ে সুপারসনিক গতিতে বেরিয়ে যায়। এটিই হলো নিচের দিকের ক্রিয়া বল।',
      durationSec: 8,
      highlightIds: ['rk_nozzle', 'rk_nozzle_arrow', 'rk_flame', 'rk_action_tag'],
    },
    {
      stepNumber: 4,
      title: 'উপরের দিকে থ্রাস্ট',
      caption: 'গ্যাসের নিচের ধাক্কার বিপরীতে রকেট সমান ও বিপরীতমুখী থ্রাস্ট পায়।',
      narration: 'নিউটনের তৃতীয় সূত্র অনুযায়ী, গ্যাস যত জোরে নিচে ধাক্কা দেয়, ঠিক তত জোরেই রকেট উপরের দিকে ধাক্কা বা থ্রাস্ট লাভ করে।',
      durationSec: 7,
      highlightIds: ['rk_thrust_arrow', 'rk_thrust_label', 'rk_formula'],
    },
    {
      stepNumber: 5,
      title: 'সহজ মূল সূত্র',
      caption: 'সহজ সূত্রটা মনে রাখো: ক্রিয়া আর প্রতিক্রিয়া সবসময় সমান কিন্তু বিপরীতমুখী!',
      narration: 'তাহলে সহজ কথায় মনে রাখো, রকেট বাতাসের ওপর ভর করে ওড়ে না। বরং গ্যাসকে নিচে ছুঁড়ে দেওয়ার বিপরীত প্রতিক্রিয়াতেই সে মহাকাশে এগিয়ে চলে!',
      durationSec: 8,
      highlightIds: ['rk_formula', 'rk_thrust_arrow', 'rk_flame'],
    },
  ],
  diagram: {
    elements: [
      { id: 'rk_formula', type: 'box', x: 38, y: 58, w: 156, h: 54, rx: 10, fill: '#E8ECFF', stroke: '#3B4CCA', strokeWidth: 2, label: 'F₁ = −F₂', textColor: '#1E2A78', fontSize: 22, step: 4 },
      { id: 'rk_shell', type: 'path', d: 'M320 38 L264 114 L264 268 L376 268 L376 114 Z', fill: '#EEF4FF', stroke: '#1D4ED8', strokeWidth: 2.6, step: 1 },
      { id: 'rk_nose_dot', type: 'circle', cx: 320, cy: 90, r: 10, fill: '#DBEAFE', stroke: '#1D4ED8', strokeWidth: 2, step: 1 },
      { id: 'rk_fin_l', type: 'path', d: 'M264 202 L224 268 L264 252 Z', fill: '#DBEAFE', stroke: '#1D4ED8', strokeWidth: 2, step: 1 },
      { id: 'rk_fin_r', type: 'path', d: 'M376 202 L416 268 L376 252 Z', fill: '#DBEAFE', stroke: '#1D4ED8', strokeWidth: 2, step: 1 },
      { id: 'rk_fuel', type: 'box', x: 282, y: 122, w: 76, h: 42, rx: 6, fill: '#F3DFC8', stroke: '#9A4B14', strokeWidth: 2, step: 1 },
      { id: 'rk_fuel_arrow', type: 'arrow', x1: 194, y1: 143, x2: 276, y2: 143, color: '#9A4B14', strokeWidth: 2.2, step: 1 },
      { id: 'rk_fuel_label', type: 'text', x: 186, y: 143, text: 'জ্বালানি', color: '#9A4B14', fontSize: 15, weight: 'semibold', align: 'end', boxed: true, boxFill: '#FDF4E7', boxStroke: '#D9A773', step: 1 },
      { id: 'rk_ox', type: 'box', x: 282, y: 174, w: 76, h: 42, rx: 6, fill: '#DCEBFF', stroke: '#1D4ED8', strokeWidth: 2, step: 1 },
      { id: 'rk_ox_arrow', type: 'arrow', x1: 444, y1: 195, x2: 364, y2: 195, color: '#1D4ED8', strokeWidth: 2.2, step: 1 },
      { id: 'rk_ox_label', type: 'text', x: 452, y: 195, text: 'অক্সিডাইজার', color: '#1D4ED8', fontSize: 15, weight: 'semibold', align: 'start', boxed: true, boxFill: '#EFF6FF', boxStroke: '#93C5FD', step: 1 },
      { id: 'rk_chamber', type: 'box', x: 282, y: 226, w: 76, h: 36, rx: 6, fill: '#F4D5DF', stroke: '#9F1239', strokeWidth: 2, step: 2 },
      { id: 'rk_chamber_arrow', type: 'arrow', x1: 196, y1: 244, x2: 276, y2: 244, color: '#9F1239', strokeWidth: 2.2, step: 2 },
      { id: 'rk_chamber_label', type: 'text', x: 188, y: 244, text: 'দহনকক্ষ', color: '#9F1239', fontSize: 15, weight: 'semibold', align: 'end', boxed: true, boxFill: '#FFF1F2', boxStroke: '#E598AC', step: 2 },
      { id: 'rk_nozzle', type: 'path', d: 'M296 268 L280 302 L360 302 L344 268 Z', fill: '#E2E8F0', stroke: '#475569', strokeWidth: 2, step: 3 },
      { id: 'rk_nozzle_arrow', type: 'arrow', x1: 196, y1: 294, x2: 276, y2: 294, color: '#475569', strokeWidth: 2.2, step: 3 },
      { id: 'rk_nozzle_label', type: 'text', x: 188, y: 294, text: 'নজল', color: '#334155', fontSize: 15, weight: 'semibold', align: 'end', boxed: true, boxFill: '#F8FAFC', boxStroke: '#CBD5E1', step: 3 },
      { id: 'rk_flame', type: 'path', d: 'M296 304 Q282 336 320 374 Q358 336 344 304 Z', fill: '#FDBA74', stroke: '#C2410C', strokeWidth: 2.2, dashed: true, step: 3 },
      { id: 'rk_thrust_arrow', type: 'arrow', x1: 468, y1: 148, x2: 468, y2: 52, color: '#15803D', strokeWidth: 3, step: 4 },
      { id: 'rk_thrust_label', type: 'text', x: 482, y: 100, text: 'থ্রাস্ট (উপরে)', color: '#15803D', fontSize: 15, weight: 'bold', align: 'start', boxed: true, boxFill: '#F0FDF4', boxStroke: '#86EFAC', step: 4 },
      { id: 'rk_action_tag', type: 'text', x: 416, y: 344, text: 'ক্রিয়া (নিচে)', color: '#C2410C', fontSize: 15, weight: 'bold', align: 'start', boxed: true, boxFill: '#FFF7ED', boxStroke: '#FDBA74', step: 3 },
    ],
  },
  notes: {
    summary:
      'রকেট নিউটনের তৃতীয় গতিসূত্র (F₁ = −F₂) মেনে চলে। জ্বালানি ও অক্সিডাইজার দহনকক্ষে পুড়ে প্রচণ্ড বেগে নিচে গ্যাস নিক্ষেপ করে, আর সেই ক্রিয়ার বিপরীত প্রতিক্রিয়ায় রকেট উপরের দিকে থ্রাস্ট পায়।',
    keyPoints: [
      'মহাকাশে বায়ুমণ্ডল নেই বলে রকেট নিজের সাথেই অক্সিডাইজার বহন করে।',
      'সরু নজল গরম গ্যাসের চাপকে উচ্চ গতির জেট প্রবাহে রূপান্তরিত করে।',
      'গ্যাস নিচের দিকে (ক্রিয়া) বের হলে রকেট উপরের দিকে (প্রতিক্রিয়া/থ্রাস্ট) গতিশীল হয়।',
      'রকেট উড়তে বাতাসের বিরুদ্ধে ধাক্কা দেওয়ার প্রয়োজন হয় না।',
    ],
    formulas: [
      { name: 'নিউটনের ৩য় সূত্র', expr: 'F₁ = −F₂', note: 'ক্রিয়া ও প্রতিক্রিয়া সমান কিন্তু বিপরীতমুখী' },
      { name: 'থ্রাস্ট সমীকরণ', expr: 'F = ṁ · vₑ', note: 'ভর নির্গমন হার × গ্যাসের বেগ' },
    ],
  },
  flashcards: [
    { front: 'মহাকাশে বাতাস না থাকলেও রকেটের জ্বালানি কীভাবে পোড়ে?', back: 'রকেট নিজের আলাদা ট্যাংকে অক্সিডাইজার (যেমন তরল অক্সিজেন) বহন করে।' },
    { front: 'রকেটের গতি নিউটনের কোন সূত্র মেনে চলে?', back: 'নিউটনের ৩য় গতিসূত্র: প্রতিটি ক্রিয়ারই সমান ও বিপরীত প্রতিক্রিয়া আছে।' },
    { front: 'নজলের কাজ কী?', back: 'উচ্চচাপের গরম গ্যাসকে সরু পথ দিয়ে প্রচণ্ড বেগে নিচের দিকে নির্গত করা।' },
  ],
  quiz: [
    {
      question: 'রকেটে অক্সিডাইজার কেন রাখা হয়?',
      options: ['রকেট ঠান্ডা রাখতে', 'বাতাসবিহীন মহাকাশে জ্বালানি পোড়াতে', 'ওজন বাড়াতে', 'শব্দ কমাতে'],
      answerIndex: 1,
      explanation: 'মহাকাশে অক্সিজেন নেই, তাই দহনের জন্য রকেট নিজেই অক্সিডাইজার বহন করে।',
    },
    {
      question: 'রকেট উড়তে মূলত কোন বল কাজ করে?',
      options: ['ঘর্ষণ বল', 'প্লবতা', 'থ্রাস্ট (প্রতিক্রিয়া বল)', 'চৌম্বক বল'],
      answerIndex: 2,
      explanation: 'উত্তপ্ত গ্যাস নিচে বের হওয়ার বিপরীত প্রতিক্রিয়াই উপরের দিকে থ্রাস্ট তৈরি করে।',
    },
    {
      question: 'নিউটনের ৩য় সূত্র কোনটি?',
      options: ['F = ma', 'F₁ = −F₂', 'v = u + at', 'E = mc²'],
      answerIndex: 1,
      explanation: 'ক্রিয়া এবং প্রতিক্রিয়া বল সবসময় সমান ও বিপরীতমুখী হয়।',
    },
  ],
  source: 'builtin',
  createdAt: Date.now(),
};

export const ROCKET_LESSON_EN: LiveSketchLesson = {
  ...ROCKET_LESSON_BN,
  id: 'builtin_rocket_en',
  topic: 'How does a rocket fly?',
  subject: 'Physics · Motion · Thrust & Newton’s 3rd Law',
  language: 'en',
  formula: { expr: 'F₁ = −F₂', label: 'Newton’s 3rd Law' },
  steps: [
    {
      stepNumber: 1,
      title: 'Fuel & Oxidizer Tanks',
      caption: 'A rocket stores liquid fuel and oxidizer in separate internal tanks.',
      narration: 'There is no air in space, so a rocket carries its own oxygen supply in an oxidizer tank right beside its fuel tank.',
      durationSec: 7,
      highlightIds: ['rk_shell', 'rk_fuel', 'rk_ox', 'rk_fuel_arrow', 'rk_ox_arrow'],
    },
    {
      stepNumber: 2,
      title: 'Combustion Chamber',
      caption: 'Fuel and oxidizer ignite inside the combustion chamber creating hot high-pressure gas.',
      narration: 'Pumps feed both propellants into the combustion chamber, where rapid burning creates intensely hot, high-pressure gas.',
      durationSec: 8,
      highlightIds: ['rk_chamber', 'rk_chamber_arrow'],
    },
    {
      stepNumber: 3,
      title: 'Exhaust Through Nozzle',
      caption: 'The shaped nozzle accelerates the exhaust downward at supersonic speed.',
      narration: 'That blazing gas blasts downward through the narrow bell nozzle. This downward push is the action force.',
      durationSec: 8,
      highlightIds: ['rk_nozzle', 'rk_nozzle_arrow', 'rk_flame', 'rk_action_tag'],
    },
    {
      stepNumber: 4,
      title: 'Upward Thrust',
      caption: 'By Newton’s 3rd law, the rocket receives an equal and opposite upward thrust.',
      narration: 'Every action has an equal and opposite reaction, so pushing gas downward violently drives the rocket upward.',
      durationSec: 7,
      highlightIds: ['rk_thrust_arrow', 'rk_thrust_label', 'rk_formula'],
    },
    {
      stepNumber: 5,
      title: 'Core Takeaway',
      caption: 'Remember the simple rule: action and reaction are always equal and opposite!',
      narration: 'So a rocket never pushes against air to fly. It climbs into space purely from the opposite reaction of its own exhaust!',
      durationSec: 8,
      highlightIds: ['rk_formula', 'rk_thrust_arrow', 'rk_flame'],
    },
  ],
  diagram: {
    elements: ROCKET_LESSON_BN.diagram.elements.map((el) => {
      if (el.type === 'text') {
        if (el.id === 'rk_fuel_label') return { ...el, text: 'Fuel' };
        if (el.id === 'rk_ox_label') return { ...el, text: 'Oxidizer' };
        if (el.id === 'rk_chamber_label') return { ...el, text: 'Chamber' };
        if (el.id === 'rk_nozzle_label') return { ...el, text: 'Nozzle' };
        if (el.id === 'rk_thrust_label') return { ...el, text: 'Thrust (Up)' };
        if (el.id === 'rk_action_tag') return { ...el, text: 'Action (Down)' };
      }
      return el;
    }),
  },
  notes: {
    summary:
      'Rockets fly using Newton’s Third Law (F₁ = −F₂). Fuel and oxidizer burn inside the chamber, firing high-speed gas downward through the nozzle and creating equal upward thrust.',
    keyPoints: [
      'Rockets carry an oxidizer because outer space has no atmosphere.',
      'The bell nozzle converts chamber pressure into a high-velocity exhaust jet.',
      'Downward exhaust (action) produces equal upward thrust (reaction).',
      'Rockets actually work more efficiently in the vacuum of space.',
    ],
    formulas: [
      { name: 'Newton’s 3rd Law', expr: 'F₁ = −F₂', note: 'Equal and opposite action-reaction forces' },
      { name: 'Thrust Equation', expr: 'F = ṁ · vₑ', note: 'Mass flow rate × exhaust velocity' },
    ],
  },
  flashcards: [
    { front: 'Why can a rocket burn fuel in space without air?', back: 'It carries its own oxidizer tank alongside its fuel tank.' },
    { front: 'Which Newton law explains rocket launch?', back: 'Newton’s 3rd Law: every action has an equal and opposite reaction.' },
    { front: 'What does the rocket nozzle do?', back: 'It accelerates high-pressure hot gas into a supersonic downward jet.' },
  ],
  quiz: [
    {
      question: 'Why does a rocket carry an oxidizer?',
      options: ['To cool the shell', 'To burn fuel in airless space', 'To add weight', 'To reduce noise'],
      answerIndex: 1,
      explanation: 'Space lacks oxygen, so rockets bring their own oxidizer for combustion.',
    },
    {
      question: 'Which force lifts the rocket upward?',
      options: ['Friction', 'Buoyancy', 'Thrust (reaction force)', 'Magnetism'],
      answerIndex: 2,
      explanation: 'Pushing exhaust gas downward creates an equal opposite upward thrust.',
    },
    {
      question: 'Which formula represents Newton’s 3rd Law?',
      options: ['F = ma', 'F₁ = −F₂', 'v = u + at', 'E = mc²'],
      answerIndex: 1,
      explanation: 'Action and reaction forces are equal in magnitude and opposite in direction.',
    },
  ],
};

export const ATOM_LESSON_BN: LiveSketchLesson = {
  id: 'builtin_atom_bn',
  topic: 'পরমাণুর গঠন (বোর মডেল)',
  subject: 'রসায়ন · পদার্থের গঠন · কেন্দ্রে নিউক্লিয়াস',
  language: 'bn',
  formula: { expr: 'Z = p⁺ = e⁻', label: 'পারমাণবিক সংখ্যা' },
  steps: [
    {
      stepNumber: 1,
      title: 'কেন্দ্রে নিউক্লিয়াস',
      caption: 'আমাদের চারপাশের সবকিছু—পানি, লোহা বা এই স্ক্রিন—তৈরি অতি ক্ষুদ্র পরমাণু দিয়ে।',
      narration: 'প্রতিটি পরমাণুর ঠিক কেন্দ্রে থাকে ঘন ও ধনাত্মক চার্জযুক্ত নিউক্লিয়াস। এতে থাকে প্রোটন ও নিউট্রন।',
      durationSec: 6,
      highlightIds: ['at_nucleus', 'at_nuc_label', 'at_nuc_arrow'],
    },
    {
      stepNumber: 2,
      title: 'প্রথম কক্ষপথ (K শেল)',
      caption: 'নিউক্লিয়াসের চারপাশে প্রথম কক্ষপথে ঋণাত্মক ইলেকট্রন ঘোরে।',
      narration: 'নিউক্লিয়াসের আকর্ষণে ইলেকট্রনগুলো নির্দিষ্ট শক্তিস্তরে বা কক্ষপথে ঘুরে বেড়ায়। সবচেয়ে কাছের স্তরকে বলে K শেল।',
      durationSec: 7,
      highlightIds: ['at_orbit_1', 'at_e1', 'at_e1_label'],
    },
    {
      stepNumber: 3,
      title: 'বাইরের কক্ষপথ (L শেল)',
      caption: 'পরমাণুর আকার ও ধর্ম নির্ধারিত হয় বাইরের কক্ষপথের ইলেকট্রন সংখ্যার ওপর।',
      narration: 'আরও বাইরের কক্ষপথে থাকা ইলেকট্রনগুলো রাসায়নিক বিক্রিয়ায় অংশ নেয়। এগুলোকেই বলে যোজনী ইলেকট্রন।',
      durationSec: 7,
      highlightIds: ['at_orbit_2', 'at_orbit_3', 'at_e2', 'at_e3', 'at_e2_arrow', 'at_e2_label'],
    },
    {
      stepNumber: 4,
      title: 'চার্জের ভারসাম্য',
      caption: 'একটি নিরপেক্ষ পরমাণুতে প্রোটন (+) ও ইলেকট্রন (−) সংখ্যা সবসময় সমান থাকে।',
      narration: 'ধনাত্মক প্রোটন আর ঋণাত্মক ইলেকট্রনের সংখ্যা সমান হওয়ায় পুরো পরমাণু তড়িৎ নিরপেক্ষ থাকে।',
      durationSec: 6,
      highlightIds: ['at_formula'],
    },
    {
      stepNumber: 5,
      title: 'মূল ধারণা',
      caption: 'কেন্দ্রে ধনাত্মক নিউক্লিয়াস, আর বাইরে নির্দিষ্ট কক্ষপথে ঘূর্ণায়মান ইলেকট্রন!',
      narration: 'ঠিক যেন সৌরজগতের মতো—মাঝখানে ভারী নিউক্লিয়াস, আর চারদিকে নির্দিষ্ট কক্ষপথে ছুটছে হালকা ইলেকট্রন।',
      durationSec: 6,
      highlightIds: ['at_nucleus', 'at_orbit_1', 'at_orbit_2', 'at_orbit_3', 'at_formula'],
    },
  ],
  diagram: {
    elements: [
      { id: 'at_formula', type: 'box', x: 38, y: 44, w: 162, h: 56, rx: 10, fill: '#FEF2F2', stroke: '#B91C1C', strokeWidth: 2, label: 'Z = p⁺ = e⁻', textColor: '#991B1B', fontSize: 20, step: 4 },
      { id: 'at_orbit_1', type: 'ellipse', cx: 330, cy: 210, rx: 128, ry: 52, rotate: -32, fill: 'none', stroke: '#0284C7', strokeWidth: 2.2, step: 2 },
      { id: 'at_orbit_2', type: 'ellipse', cx: 330, cy: 210, rx: 128, ry: 52, rotate: 32, fill: 'none', stroke: '#7C3AED', strokeWidth: 2.2, step: 3 },
      { id: 'at_orbit_3', type: 'ellipse', cx: 330, cy: 210, rx: 136, ry: 54, rotate: 90, fill: 'none', stroke: '#0D9488', strokeWidth: 2.2, step: 3 },
      { id: 'at_nucleus', type: 'circle', cx: 330, cy: 210, r: 30, fill: '#FEE2E2', stroke: '#B91C1C', strokeWidth: 2.6, label: '+', textColor: '#B91C1C', fontSize: 26, step: 1 },
      { id: 'at_nuc_arrow', type: 'arrow', x1: 186, y1: 210, x2: 294, y2: 210, color: '#B91C1C', strokeWidth: 2.2, step: 1 },
      { id: 'at_nuc_label', type: 'text', x: 178, y: 210, text: 'নিউক্লিয়াস (+)', color: '#B91C1C', fontSize: 15, weight: 'bold', align: 'end', boxed: true, boxFill: '#FEF2F2', boxStroke: '#FCA5A5', step: 1 },
      { id: 'at_e1', type: 'circle', cx: 438, cy: 142, r: 10, fill: '#0284C7', stroke: '#FFFFFF', strokeWidth: 2, label: '−', textColor: '#FFFFFF', fontSize: 13, step: 2 },
      { id: 'at_e1_label', type: 'text', x: 462, y: 142, text: 'ইলেকট্রন (−)', color: '#0369A1', fontSize: 15, weight: 'semibold', align: 'start', boxed: true, boxFill: '#F0F9FF', boxStroke: '#7DD3FC', step: 2 },
      { id: 'at_e2', type: 'circle', cx: 434, cy: 278, r: 10, fill: '#7C3AED', stroke: '#FFFFFF', strokeWidth: 2, label: '−', textColor: '#FFFFFF', fontSize: 13, step: 3 },
      { id: 'at_e2_arrow', type: 'arrow', x1: 486, y1: 308, x2: 444, y2: 284, color: '#6D28D9', strokeWidth: 2, step: 3 },
      { id: 'at_e2_label', type: 'text', x: 492, y: 314, text: 'L শেল (কক্ষপথ)', color: '#6D28D9', fontSize: 14, weight: 'semibold', align: 'start', boxed: true, boxFill: '#F5F3FF', boxStroke: '#C4B5FD', step: 3 },
      { id: 'at_e3', type: 'circle', cx: 330, cy: 74, r: 10, fill: '#0D9488', stroke: '#FFFFFF', strokeWidth: 2, label: '−', textColor: '#FFFFFF', fontSize: 13, step: 3 },
    ],
  },
  notes: {
    summary:
      'পরমাণুর কেন্দ্রে ধনাত্মক চার্জযুক্ত নিউক্লিয়াস (প্রোটন + নিউট্রন) থাকে এবং এর চারপাশে নির্দিষ্ট কক্ষপথে ঋণাত্মক ইলেকট্রন ঘোরে।',
    keyPoints: [
      'প্রোটনের চার্জ ধনাত্মক (+), ইলেকট্রনের ঋণাত্মক (−) এবং নিউট্রন চার্জবিহীন।',
      'পারমাণবিক সংখ্যা (Z) হলো নিউক্লিয়াসে প্রোটনের সংখ্যা।',
      'বাইরের কক্ষপথের ইলেকট্রনগুলোই রাসায়নিক বন্ধন গঠনে অংশ নেয়।',
    ],
    formulas: [
      { name: 'পারমাণবিক সংখ্যা', expr: 'Z = p⁺ = e⁻', note: 'নিরপেক্ষ পরমাণুতে সমান সংখ্যা' },
      { name: 'ভর সংখ্যা', expr: 'A = p⁺ + n⁰', note: 'প্রোটন ও নিউট্রনের মোট সংখ্যা' },
    ],
  },
  flashcards: [
    { front: 'নিউক্লিয়াসে কোন দুটি কণা থাকে?', back: 'প্রোটন (ধনাত্মক) এবং নিউট্রন (চার্জবিহীন)।' },
    { front: 'ইলেকট্রনের চার্জ কী?', back: 'ঋণাত্মক (−)।' },
    { front: 'পরমাণু সাধারণত নিরপেক্ষ হয় কেন?', back: 'কারণ প্রোটন (+) ও ইলেকট্রনের (−) সংখ্যা সমান থাকে।' },
  ],
  quiz: [
    {
      question: 'পরমাণুর কেন্দ্রে কী থাকে?',
      options: ['ইলেকট্রন', 'নিউক্লিয়াস', 'শুধু নিউট্রন', 'কক্ষপথ'],
      answerIndex: 1,
      explanation: 'প্রোটন ও নিউট্রন নিয়ে গঠিত নিউক্লিয়াস পরমাণুর কেন্দ্রে থাকে।',
    },
    {
      question: 'ভর সংখ্যা (A) বের করার সূত্র কোনটি?',
      options: ['p⁺ + n⁰', 'p⁺ − e⁻', 'n⁰ − e⁻', 'Z × 2'],
      answerIndex: 0,
      explanation: 'প্রোটন ও নিউট্রন সংখ্যার যোগফলই ভর সংখ্যা।',
    },
  ],
  source: 'builtin',
  createdAt: Date.now(),
};

export const ATOM_LESSON_EN: LiveSketchLesson = {
  ...ATOM_LESSON_BN,
  id: 'builtin_atom_en',
  topic: 'Structure of an Atom (Bohr Model)',
  subject: 'Chemistry · Atomic Structure · Nucleus & Orbits',
  language: 'en',
  formula: { expr: 'Z = p⁺ = e⁻', label: 'Atomic Number' },
  steps: [
    {
      stepNumber: 1,
      title: 'The Central Nucleus',
      caption: 'Everything around us—water, iron, or this screen—is made of tiny atoms.',
      narration: 'At the dense center of every atom sits the positively charged nucleus made of protons and neutrons.',
      durationSec: 6,
      highlightIds: ['at_nucleus', 'at_nuc_label', 'at_nuc_arrow'],
    },
    {
      stepNumber: 2,
      title: 'Inner Electron Shell',
      caption: 'Negatively charged electrons orbit the nucleus in fixed energy shells.',
      narration: 'Electrostatic attraction keeps electrons moving in specific energy levels around the nucleus.',
      durationSec: 7,
      highlightIds: ['at_orbit_1', 'at_e1', 'at_e1_label'],
    },
    {
      stepNumber: 3,
      title: 'Outer Shells',
      caption: 'Electrons in outer shells determine how an atom bonds and reacts.',
      narration: 'These outer valence electrons participate in chemical reactions and shape material properties.',
      durationSec: 7,
      highlightIds: ['at_orbit_2', 'at_orbit_3', 'at_e2', 'at_e3', 'at_e2_arrow', 'at_e2_label'],
    },
    {
      stepNumber: 4,
      title: 'Charge Balance',
      caption: 'A neutral atom always has equal numbers of protons (+) and electrons (−).',
      narration: 'Because positive and negative charges balance out exactly, an isolated atom carries zero net charge.',
      durationSec: 6,
      highlightIds: ['at_formula'],
    },
    {
      stepNumber: 5,
      title: 'Core Takeaway',
      caption: 'Heavy positive nucleus in the center, fast negative electrons in orbits!',
      narration: 'Remember that simple Bohr picture: a compact nucleus surrounded by layered electron orbits.',
      durationSec: 6,
      highlightIds: ['at_nucleus', 'at_orbit_1', 'at_orbit_2', 'at_orbit_3', 'at_formula'],
    },
  ],
  diagram: {
    elements: ATOM_LESSON_BN.diagram.elements.map((el) => {
      if (el.type === 'text') {
        if (el.id === 'at_nuc_label') return { ...el, text: 'Nucleus (+)' };
        if (el.id === 'at_e1_label') return { ...el, text: 'Electron (−)' };
        if (el.id === 'at_e2_label') return { ...el, text: 'Outer Shell' };
      }
      return el;
    }),
  },
  notes: {
    summary:
      'An atom has a dense positive nucleus (protons + neutrons) surrounded by negatively charged electrons traveling in fixed shells.',
    keyPoints: [
      'Protons are positive (+), electrons are negative (−), neutrons are neutral.',
      'Atomic number (Z) equals the number of protons.',
      'Outer shell electrons govern chemical bonding.',
    ],
    formulas: [
      { name: 'Atomic Number', expr: 'Z = p⁺ = e⁻', note: 'Equal in a neutral atom' },
      { name: 'Mass Number', expr: 'A = p⁺ + n⁰', note: 'Sum of protons and neutrons' },
    ],
  },
  flashcards: [
    { front: 'Which two particles sit inside the nucleus?', back: 'Protons (+) and neutrons (neutral).' },
    { front: 'What charge does an electron carry?', back: 'Negative (−).' },
    { front: 'Why is a normal atom electrically neutral?', back: 'It has equal counts of protons and electrons.' },
  ],
  quiz: [
    {
      question: 'What sits at the center of an atom?',
      options: ['Electron', 'Nucleus', 'Shell', 'Ion'],
      answerIndex: 1,
      explanation: 'The nucleus containing protons and neutrons sits at the center.',
    },
    {
      question: 'Which formula gives mass number (A)?',
      options: ['p⁺ + n⁰', 'p⁺ − e⁻', 'n⁰ − e⁻', 'Z × 2'],
      answerIndex: 0,
      explanation: 'Mass number is the total count of protons plus neutrons.',
    },
  ],
};

export function getDefaultLesson(lang: Lang): LiveSketchLesson {
  return lang === 'en' ? ROCKET_LESSON_EN : ROCKET_LESSON_BN;
}

export function getCuratedPresetLessons(lang: Lang): LiveSketchLesson[] {
  return lang === 'en'
    ? [ROCKET_LESSON_EN, ATOM_LESSON_EN]
    : [ROCKET_LESSON_BN, ATOM_LESSON_BN];
}

export const POPULAR_PROMPTS: Record<Lang, string[]> = {
  bn: [
    'রকেট কীভাবে উড়ে?',
    'পরমাণুর গঠন (বোর মডেল)',
    'স্যাটেলাইট কীভাবে চলে?',
    'বৃষ্টি কীভাবে হয়?',
    'বিদ্যুৎ কীভাবে তৈরি হয়?',
    'হৃৎপিণ্ড কীভাবে কাজ করে?',
    'নিউটনের গতির সূত্র কী?',
  ],
  en: [
    'How does a rocket fly?',
    'Structure of an Atom (Bohr Model)',
    'How does a satellite orbit?',
    'How does rain form?',
    'How does electricity work?',
    'How does the human heart work?',
    'What is Newton’s 3rd law?',
  ],
};
