import { ChapterMastery } from './mastery';
import { ChapterAttempts, chapterStatus } from './quiz-attempt.service';

/** One suggested next action. Each carries the data its explanation needs, so the reason is always shown. */
export type Recommendation =
  | { kind: 'fix-chapter'; level: 'not-mastered' | 'reinforce'; courseId: string; chapterId: string; percent: number; right: number; total: number }
  | { kind: 'review'; due: number }
  | { kind: 'next-chapter'; courseId: string; chapterId: string; retakeAt?: number }
  | { kind: 'start-course' };

export interface RecommendationInput {
  mastery: ChapterMastery[];
  /** Questions due in the spaced review. */
  due: number;
  /** Course the learner opened last, if any. */
  lastCourseId: string | null;
  /** Chapter ids (reading order) of a course, or undefined when the course does not exist (any more). */
  chapterIds: (courseId: string) => string[] | undefined;
  attempts: Record<string, ChapterAttempts>;
  now: number;
}

const MAX = 5;

/**
 * What to do next, from what the learner actually answered.
 * 1. Chapters not mastered, weakest first. 2. Questions due for review. 3. Chapters to reinforce.
 * Mastered chapters never produce a "fix" recommendation. When no chapter is weak, suggest the next chapter
 * of the last course, or another course once it is finished. Only chapters that exist are ever suggested.
 */
export function recommend(input: RecommendationInput): Recommendation[] {
  const exists = (courseId: string, chapterId: string) => input.chapterIds(courseId)?.includes(chapterId) ?? false;
  const fix = (level: 'not-mastered' | 'reinforce'): Recommendation[] =>
    input.mastery
      .filter(m => m.level === level && m.percent !== null && exists(m.courseId, m.chapterId))
      .sort((a, b) => a.percent! - b.percent! || a.courseId.localeCompare(b.courseId) || a.chapterId.localeCompare(b.chapterId))
      .map(m => ({ kind: 'fix-chapter' as const, level, courseId: m.courseId, chapterId: m.chapterId, percent: m.percent!, right: m.right, total: m.total }));

  const weak = fix('not-mastered');
  const reinforce = fix('reinforce');
  const out: Recommendation[] = [...weak, ...(input.due > 0 ? [{ kind: 'review' as const, due: input.due }] : []), ...reinforce];
  if (weak.length || reinforce.length) return out.slice(0, MAX);

  if (input.lastCourseId) {
    const ids = input.chapterIds(input.lastCourseId);
    if (ids?.length) {
      const next = ids.find(id => chapterStatus(input.attempts[`${input.lastCourseId}:${id}`], input.now).kind !== 'passed');
      if (next) {
        const s = chapterStatus(input.attempts[`${input.lastCourseId}:${next}`], input.now);
        out.push({ kind: 'next-chapter', courseId: input.lastCourseId, chapterId: next, retakeAt: s.kind === 'failed' && s.retakeAt > input.now ? s.retakeAt : undefined });
      } else {
        out.push({ kind: 'start-course' });
      }
    }
  }
  return out.slice(0, MAX);
}
