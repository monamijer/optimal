import { CourseProgress } from './progress.service';
import { ChapterAttempts, chapterStatus } from './quiz-attempt.service';

export type CourseState = 'not-started' | 'in-progress' | 'completed';

export interface CourseSummary {
  courseId: string;
  title: string;
  total: number;
  /** Chapters marked as done or whose quiz is passed. */
  done: number;
  /** Chapters whose quiz is passed. */
  passed: number;
  /** Whole percent: done chapters over all chapters (0 for a course without chapters). */
  percent: number;
  state: CourseState;
  /** ISO date of the last visit, when the course was opened. */
  visitedAt?: string;
}

export interface SummaryInput {
  courses: { id: string; title: string; chapters: string[] }[];
  progress: Record<string, CourseProgress>;
  attempts: Record<string, ChapterAttempts>;
  now: number;
}

/**
 * Where the learner stands in each course, from saved data only. A chapter counts as done when it was marked
 * done or its quiz is passed; ids that are not chapters of the course (a course that changed) are ignored.
 */
export function summarizeCourses(input: SummaryInput): CourseSummary[] {
  return input.courses.map(course => {
    const prog = input.progress[course.id];
    const marked = new Set(prog?.completed ?? []);
    let done = 0;
    let passed = 0;
    let touched = false;
    for (const id of course.chapters) {
      const attempts = input.attempts[`${course.id}:${id}`];
      if (attempts) touched = true;
      const isPassed = chapterStatus(attempts, input.now).kind === 'passed';
      if (isPassed) passed++;
      if (isPassed || marked.has(id)) done++;
    }
    const total = course.chapters.length;
    const percent = total ? Math.round((done / total) * 100) : 0;
    const state: CourseState = total > 0 && done === total ? 'completed' : done > 0 || touched || !!prog ? 'in-progress' : 'not-started';
    return { courseId: course.id, title: course.title, total, done, passed, percent, state, visitedAt: prog?.visitedAt };
  });
}

/** Chapters done over all chapters of the given summaries. */
export function overallProgress(list: CourseSummary[]): { done: number; total: number; percent: number } {
  const done = list.reduce((n, c) => n + c.done, 0);
  const total = list.reduce((n, c) => n + c.total, 0);
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}
