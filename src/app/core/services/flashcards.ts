import { parseFlashcard } from './flashcard-markdown';
import { parseQuiz } from './quiz-markdown';

/** Self-rating after seeing the answer: 0 missed it, 1 almost, 2 knew it. */
export type CardLevel = 0 | 1 | 2;
export const CARD_LEVELS: readonly CardLevel[] = [0, 1, 2];
export const isCardLevel = (n: unknown): n is CardLevel => n === 0 || n === 1 || n === 2;

export interface Card {
  /** courseId:chapterId:index, the same identity as the quiz question it comes from. */
  id: string;
  courseId: string;
  chapterId: string;
  index: number;
  /** Markdown shown first. */
  front: string;
  /** Markdown shown after the learner asks for it: the right answer(s) and the explanation. */
  back: string;
}

export interface CardRating {
  courseId: string;
  chapterId: string;
  index: number;
  level: CardLevel;
  at: string;
  times: number;
}

/** Cards written as flashcard blocks use indexes from here up, so they never collide with quiz questions of the same chapter. */
export const FLASHCARD_BLOCK_OFFSET = 1000;

export const cardId = (courseId: string, chapterId: string, index: number) => `${courseId}:${chapterId}:${index}`;

/**
 * Turns a quiz block into a card. Returns null when the quiz is invalid or has no right answer:
 * a card without an answer is never offered, so it can not look complete.
 */
export function cardFromQuiz(source: string, courseId: string, chapterId: string, index: number): Card | null {
  const quiz = parseQuiz(source);
  if (!quiz) return null;
  const answers = quiz.options.filter(o => o.correct).map(o => `- ${o.text}`);
  if (!answers.length) return null;
  const back = answers.join('\n') + (quiz.explanation ? `\n\n> ${quiz.explanation}` : '');
  return { id: cardId(courseId, chapterId, index), courseId, chapterId, index, front: quiz.question, back };
}

/** Turns a flashcard block into a card. Returns null when the block is not valid (a card without an answer is never offered). */
export function cardFromFlashcard(source: string, courseId: string, chapterId: string, position: number): Card | null {
  const card = parseFlashcard(source);
  if (!card) return null;
  const index = FLASHCARD_BLOCK_OFFSET + position;
  return { id: cardId(courseId, chapterId, index), courseId, chapterId, index, front: card.front, back: card.back };
}

/**
 * The cards of one session: cards never rated first (course order), then the ones rated lowest,
 * the longest ago first. A rating is a self-assessment: it never touches quiz results or the gate.
 */
export function orderDeck(cards: Card[], ratings: Record<string, CardRating>, size: number): Card[] {
  const unseen = cards.filter(c => !ratings[c.id]);
  const seen = cards
    .filter(c => ratings[c.id])
    .sort((a, b) => ratings[a.id].level - ratings[b.id].level || ratings[a.id].at.localeCompare(ratings[b.id].at));
  return [...unseen, ...seen].slice(0, Math.max(0, size));
}

export interface DeckSummary {
  total: number;
  unseen: number;
  missed: number;
  almost: number;
  known: number;
}

export function deckSummary(cards: Card[], ratings: Record<string, CardRating>): DeckSummary {
  const s: DeckSummary = { total: cards.length, unseen: 0, missed: 0, almost: 0, known: 0 };
  for (const c of cards) {
    const r = ratings[c.id];
    if (!r) s.unseen++;
    else if (r.level === 0) s.missed++;
    else if (r.level === 1) s.almost++;
    else s.known++;
  }
  return s;
}
