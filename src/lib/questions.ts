import { Question } from './types';

export const DEFAULT_QUESTIONS: Question[] = [
  {
    id: 'q1',
    question: 'Coffee or Tea?',
    type: 'multiple-choice',
    options: ['☕ Coffee', '🍵 Tea'],
    order: 0,
  },
  {
    id: 'q2',
    question: 'Movies or Sports?',
    type: 'multiple-choice',
    options: ['🎬 Movies', '⚽ Sports'],
    order: 1,
  },
  {
    id: 'q3',
    question: 'Morning person or Night owl?',
    type: 'multiple-choice',
    options: ['🌅 Morning person', '🌙 Night owl'],
    order: 2,
  },
  {
    id: 'q4',
    question: 'What\'s your favorite movie?',
    type: 'text',
    order: 3,
  },
  {
    id: 'q5',
    question: 'What\'s your favorite music artist or band?',
    type: 'text',
    order: 4,
  },
  {
    id: 'q6',
    question: 'What\'s your favorite hobby?',
    type: 'text',
    order: 5,
  },
  {
    id: 'q7',
    question: 'Introvert or Extrovert?',
    type: 'multiple-choice',
    options: ['🤐 Introvert', '🎉 Extrovert'],
    order: 6,
  },
  {
    id: 'q8',
    question: 'Adventure or Comfort?',
    type: 'multiple-choice',
    options: ['🏔️ Adventure', '🛋️ Comfort'],
    order: 7,
  },
];
