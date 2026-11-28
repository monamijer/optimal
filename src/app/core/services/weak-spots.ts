import { ChapterAttempts } from './quiz-attempt.service';
import { QuizState } from './quiz-review.service';

/** A question the learner got wrong in an official attempt and has not mastered since. */
export interface WeakSpot {
  courseId: string;
  chapterId: string;
  index: number;
  /** Official wrong answers so far, over all rounds. */
  wrong: number;
  /** Options ticked the last time the question was answered officially. */
  picked: number[];
  /** True when the last official answer was wrong too (not just an earlier round). */
  stillWrong: boolean;
  /** Leitner box of the spaced review, 0 when never reviewed. */
  box: number;
  /** ISO date when the review is due, when the question has a review state. */
  due?: string;
}

/** From this Leitner box on, a question counts as mastered and leaves the list. */
export const MASTERED_BOX = 3;

/**
 * Questions answered wrong in an official attempt, minus the ones the spaced review has since brought to a high box.
 * Most missed first, then by course and chapter, so the list starts with what needs work.
 */
export function collectWeakSpots(attempts: Record<string, ChapterAttempts>, quizzes: Record<string, QuizState>): WeakSpot[] {
  const out: WeakSpot[] = [];
  for (const a of Object.values(attempts)) {
    const history = new Map<number, { right: boolean; picked: number[] }[]>();
    for (const round of a.rounds) {
      for (const [k, ans] of Object.entries(round.answers)) {
        const i = Number(k);
        history.set(i, [...(history.get(i) ?? []), { right: ans.right, picked: ans.picked }]);
      }
    }
    for (const [index, list] of history) {
      const wrong = list.filter(x => !x.right).length;
      if (!wrong) continue;
      const state = quizzes[`${a.courseId}:${a.chapterId}:${index}`];
      const box = state?.box ?? 0;
      if (box >= MASTERED_BOX) continue;
      const lastWrong = [...list].reverse().find(x => !x.right)!;
      out.push({ courseId: a.courseId, chapterId: a.chapterId, index, wrong, picked: lastWrong.picked, stillWrong: !list[list.length - 1].right, box, due: state?.due });
    }
  }
  return out.sort((x, y) => y.wrong - x.wrong || x.courseId.localeCompare(y.courseId) || x.chapterId.localeCompare(y.chapterId) || x.index - y.index);
}

/** Share of right official answers over all rounds: `right` of `total`. */
export function officialAccuracy(attempts: Record<string, ChapterAttempts>): { right: number; total: number } {
  let right = 0;
  let total = 0;
  for (const a of Object.values(attempts)) {
    for (const round of a.rounds) {
      for (const ans of Object.values(round.answers)) {
        total++;
        if (ans.right) right++;
      }
    }
  }
  return { right, total };
}
