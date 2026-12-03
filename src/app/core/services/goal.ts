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
