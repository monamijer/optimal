import type { DayStat } from './learning-stats';

/** Daily targets the learner can pick, in questions answered. Small on purpose: a goal should be reachable. */
export const DAILY_GOAL_CHOICES = [5, 10, 20] as const;

export interface DailyGoalProgress {
  /** Questions answered today (right or wrong: answering is what counts, not being right). */
  today: number;
  target: number;
  reached: boolean;
  /** Days of the last 7 (today included) on which the target was reached. */
  daysReached: number;
}

/** Progress toward a daily goal. `days` is oldest first, today last, as returned by `learningStats`. */
export function dailyGoalProgress(days: DayStat[], target: number): DailyGoalProgress {
  const count = (d: DayStat) => d.right + d.wrong;
  const today = days.length ? count(days[days.length - 1]) : 0;
  return {
    today,
    target,
    reached: today >= target,
    daysReached: days.slice(-7).filter(d => count(d) >= target).length,
  };
}

/** A stored goal is valid only if it is a whole number of questions in a sane range. */
export const isValidDailyGoal = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 500;

/** A stored deadline is a real calendar day written as YYYY-MM-DD (the learner's local day). */
export function isValidDeadline(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** The local calendar day of a timestamp, as YYYY-MM-DD. */
export function localDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export type CourseDeadlineState = 'complete' | 'overdue' | 'today' | 'active';

export interface CourseDeadlineProgress {
  done: number;
  total: number;
  remaining: number;
  /** Whole days from today to the deadline; negative once it has passed. */
  daysLeft: number;
  /** Chapters per week needed to finish in time, only given with a week or more left. */
  perWeek: number | null;
  state: CourseDeadlineState;
}

/** Where a learner stands against a "finish this course by" date. No penalty: an overdue date is only reported. */
export function courseDeadlineProgress(done: number, total: number, deadline: string, now: number): CourseDeadlineProgress {
  const remaining = Math.max(0, total - done);
  const toUtc = (day: string) => Date.parse(`${day}T00:00:00Z`);
  const daysLeft = Math.round((toUtc(deadline) - toUtc(localDay(now))) / 86_400_000);
  const state: CourseDeadlineState = remaining === 0 ? 'complete' : daysLeft < 0 ? 'overdue' : daysLeft === 0 ? 'today' : 'active';
  const perWeek = state === 'active' && daysLeft >= 7 ? Math.ceil(remaining / (daysLeft / 7)) : null;
  return { done, total, remaining, daysLeft, perWeek, state };
}
