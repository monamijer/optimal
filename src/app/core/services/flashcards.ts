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
  /** Consecutive "knew it" ratings. Missing in older ratings and backups: read as 1 for a "knew it", 0 otherwise. */
  streak?: number;
}

const DAY_MS = 86_400_000;
/** Days before a card is due again after each consecutive "knew it". The last value repeats. */
export const KNOWN_INTERVAL_DAYS: readonly number[] = [3, 7, 14, 30];

/** Days until the next review: missed 1, almost 2, knew it 3, 7, 14 then 30 (a miss starts over). */
export function intervalDays(level: CardLevel, streak: number): number {
  if (level === 0) return 1;
  if (level === 1) return 2;
  return KNOWN_INTERVAL_DAYS[Math.min(Math.max(streak, 1), KNOWN_INTERVAL_DAYS.length) - 1];
}

/** When the card is due again, in ms since epoch. An unreadable date counts as due now. */
export function dueAt(r: CardRating): number {
  const at = Date.parse(r.at);
  if (Number.isNaN(at)) return 0;
  return at + intervalDays(r.level, r.streak ?? (r.level === 2 ? 1 : 0)) * DAY_MS;
}

export const isDue = (r: CardRating, now: number): boolean => dueAt(r) <= now;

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
 * The cards of one session: cards never rated first (course order), then the cards due for review,
 * the most overdue first, then the ones not due yet, the soonest first (so a session is never empty).
 * A rating is a self-assessment: it never touches quiz results or the gate.
 */
export function orderDeck(cards: Card[], ratings: Record<string, CardRating>, size: number, now = Date.now()): Card[] {
  const unseen = cards.filter(c => !ratings[c.id]);
  const byDue = (a: Card, b: Card) => dueAt(ratings[a.id]) - dueAt(ratings[b.id]) || ratings[a.id].level - ratings[b.id].level;
  const seen = cards.filter(c => ratings[c.id]);
  const due = seen.filter(c => isDue(ratings[c.id], now)).sort(byDue);
  const later = seen.filter(c => !isDue(ratings[c.id], now)).sort(byDue);
  return [...unseen, ...due, ...later].slice(0, Math.max(0, size));
}

export interface DeckSummary {
  total: number;
  unseen: number;
  missed: number;
  almost: number;
  known: number;
  /** Rated cards due for review now (a subset of missed, almost and known). */
  due: number;
}

export function deckSummary(cards: Card[], ratings: Record<string, CardRating>, now = Date.now()): DeckSummary {
  const s: DeckSummary = { total: cards.length, unseen: 0, missed: 0, almost: 0, known: 0, due: 0 };
  for (const c of cards) {
    const r = ratings[c.id];
    if (!r) s.unseen++;
    else {
      if (r.level === 0) s.missed++;
      else if (r.level === 1) s.almost++;
      else s.known++;
      if (isDue(r, now)) s.due++;
    }
  }
  return s;
}
