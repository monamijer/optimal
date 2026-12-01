import { ChapterAttempts } from './quiz-attempt.service';

/**
 * Success rates that decide how a chapter is diagnosed. Kept in one place on purpose:
 * components and tests read these values, nothing else hard-codes them.
 */
export const MASTERY_THRESHOLDS = { mastered: 80, reinforce: 50 } as const;

export type MasteryLevel = 'mastered' | 'reinforce' | 'not-mastered' | 'not-assessed';

/** 80 to 100%: mastered. 50 to 79%: to reinforce. 0 to 49%: not mastered. Nothing answered: not assessed. */
export function masteryLevel(right: number, total: number): MasteryLevel {
  if (total <= 0) return 'not-assessed';
  const percent = (right / total) * 100;
  if (percent >= MASTERY_THRESHOLDS.mastered) return 'mastered';
  if (percent >= MASTERY_THRESHOLDS.reinforce) return 'reinforce';
  return 'not-mastered';
}

export interface ChapterMastery {
  courseId: string;
  chapterId: string;
  right: number;
  total: number;
  /** Whole percent, or null when nothing was answered (never 0 by default). */
  percent: number | null;
  level: MasteryLevel;
}

/**
 * Mastery per chapter, from official answers. For each question the latest official answer counts,
 * so a question missed once and answered right later no longer weighs against the learner.
 * Only questions that were actually answered are counted: the result is reproducible from the same data.
 */
export function chapterMastery(attempts: Record<string, ChapterAttempts>): ChapterMastery[] {
  const out: ChapterMastery[] = [];
  for (const a of Object.values(attempts)) {
    const latest = new Map<number, boolean>();
    for (const round of a.rounds) {
      for (const [k, ans] of Object.entries(round.answers)) latest.set(Number(k), ans.right);
    }
    const total = latest.size;
    const right = [...latest.values()].filter(Boolean).length;
    out.push({
      courseId: a.courseId,
      chapterId: a.chapterId,
      right,
      total,
      percent: total ? Math.round((right / total) * 100) : null,
      level: masteryLevel(right, total),
    });
  }
  return out.sort((x, y) => x.courseId.localeCompare(y.courseId) || x.chapterId.localeCompare(y.chapterId));
}
