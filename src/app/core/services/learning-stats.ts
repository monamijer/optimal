import type { ChapterAttempts } from './quiz-attempt.service';
import { chapterMastery } from './mastery';

export interface DayStat {
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
  right: number;
  wrong: number;
}

export interface LearningStats {
  /** Questions answered at least once. */
  answered: number;
  /** Of those, the latest official answer was right. */
  mastered: number;
  /** Of those, the latest official answer was wrong. */
  toReinforce: number;
  /** Every official answer given, all rounds included. */
  given: number;
  /** Share of right answers among `given`, whole percent, or null when nothing was answered. */
  accuracy: number | null;
  /** Chapters by mastery level (80/50 thresholds), chapters with no answer left out. */
  chapters: { mastered: number; reinforce: number; notMastered: number };
  /** Last `days` days, oldest first, zero days included. */
  days: DayStat[];
}

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Learning statistics from official answers only. Pure: the same data always gives the same numbers. */
export function learningStats(attempts: Record<string, ChapterAttempts>, now: number, days = 14): LearningStats {
  const mastery = chapterMastery(attempts);
  const answered = mastery.reduce((n, m) => n + m.total, 0);
  const mastered = mastery.reduce((n, m) => n + m.right, 0);

  const buckets = new Map<string, DayStat>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    buckets.set(dayKey(d), { day: dayKey(d), right: 0, wrong: 0 });
  }
  let given = 0;
  let right = 0;
  for (const a of Object.values(attempts)) {
    for (const round of a.rounds) {
      for (const ans of Object.values(round.answers)) {
        given++;
        if (ans.right) right++;
        const t = Date.parse(ans.at);
        if (Number.isNaN(t)) continue;
        const bucket = buckets.get(dayKey(new Date(t)));
        if (bucket) ans.right ? bucket.right++ : bucket.wrong++;
      }
    }
  }

  return {
    answered,
    mastered,
    toReinforce: answered - mastered,
    given,
    accuracy: given ? Math.round((right / given) * 100) : null,
    chapters: {
      mastered: mastery.filter(m => m.level === 'mastered').length,
      reinforce: mastery.filter(m => m.level === 'reinforce').length,
      notMastered: mastery.filter(m => m.level === 'not-mastered').length,
    },
    days: [...buckets.values()],
  };
}

export interface CourseStat {
  courseId: string;
  /** Questions answered at least once in this course. */
  answered: number;
  /** Every official answer given in this course, all rounds included. */
  given: number;
  /** Share of right answers among `given`, whole percent (null when nothing was answered). */
  accuracy: number | null;
  /** Chapters of this course by mastery level; chapters with no answer are left out. */
  chapters: { mastered: number; reinforce: number; notMastered: number };
}

/** The same numbers as `learningStats`, split by course (official answers only), most answered first. */
export function courseStats(attempts: Record<string, ChapterAttempts>): CourseStat[] {
  const byCourse = new Map<string, CourseStat & { right: number }>();
  const entry = (courseId: string) => {
    let e = byCourse.get(courseId);
    if (!e) {
      e = { courseId, answered: 0, given: 0, right: 0, accuracy: null, chapters: { mastered: 0, reinforce: 0, notMastered: 0 } };
      byCourse.set(courseId, e);
    }
    return e;
  };
  for (const a of Object.values(attempts)) {
    const e = entry(a.courseId);
    for (const round of a.rounds) {
      for (const ans of Object.values(round.answers)) {
        e.given++;
        if (ans.right) e.right++;
      }
    }
  }
  for (const m of chapterMastery(attempts)) {
    const e = entry(m.courseId);
    e.answered += m.total;
    if (m.level === 'mastered') e.chapters.mastered++;
    else if (m.level === 'reinforce') e.chapters.reinforce++;
    else if (m.level === 'not-mastered') e.chapters.notMastered++;
  }
  return [...byCourse.values()]
    .filter(e => e.given > 0)
    .map(({ right, ...e }) => ({ ...e, accuracy: Math.round((right / e.given) * 100) }))
    .sort((x, y) => y.given - x.given || x.courseId.localeCompare(y.courseId));
}
