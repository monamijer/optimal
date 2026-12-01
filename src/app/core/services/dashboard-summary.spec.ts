import { overallProgress, summarizeCourses } from './dashboard-summary';
import { ChapterAttempts } from './quiz-attempt.service';

const passed = (courseId: string, chapterId: string): ChapterAttempts => ({
  courseId, chapterId,
  rounds: [{ startedAt: 'x', completedAt: 'x', score: 1, passed: true, answers: { 0: { picked: [0], right: true, at: 'x' } } }],
});
const failed = (courseId: string, chapterId: string): ChapterAttempts => ({
  courseId, chapterId,
  rounds: [{ startedAt: 'x', completedAt: '2026-01-01T00:00:00Z', score: 0, passed: false, answers: { 0: { picked: [0], right: false, at: 'x' } } }],
});
const courses = [
  { id: 'a', title: 'A', chapters: ['a1', 'a2', 'a3', 'a4'] },
  { id: 'b', title: 'B', chapters: ['b1', 'b2'] },
  { id: 'e', title: 'Empty', chapters: [] },
];
const run = (progress = {}, attempts = {}) => summarizeCourses({ courses, progress, attempts, now: Date.now() });

describe('summarizeCourses', () => {
  it('a new learner has every course not started at 0%', () => {
    const r = run();
    expect(r.map(c => c.state)).toEqual(['not-started', 'not-started', 'not-started']);
    expect(r.map(c => c.percent)).toEqual([0, 0, 0]);
  });

  it('counts a chapter once whether it is marked done, passed, or both', () => {
    const r = run({ a: { percent: 10, visitedAt: 'v', completed: ['a1', 'a2'] } }, { 'a:a2': passed('a', 'a2'), 'a:a3': passed('a', 'a3') });
    expect(r[0].done).toBe(3);     // a1 marked, a2 marked and passed, a3 passed
    expect(r[0].passed).toBe(2);
    expect(r[0].percent).toBe(75);
    expect(r[0].state).toBe('in-progress');
  });

  it('is completed at 100% and only then', () => {
    const all = run({ b: { percent: 100, visitedAt: 'v', completed: ['b1', 'b2'] } });
    expect(all[1].percent).toBe(100);
    expect(all[1].state).toBe('completed');
    const half = run({ b: { percent: 100, visitedAt: 'v', completed: ['b1'] } });
    expect(half[1].state).toBe('in-progress');
  });

  it('a visited course with nothing finished is in progress; a failed quiz counts as started, not done', () => {
    expect(run({ a: { percent: 5, visitedAt: 'v' } })[0].state).toBe('in-progress');
    const r = run({}, { 'a:a1': failed('a', 'a1') });
    expect(r[0].state).toBe('in-progress');
    expect(r[0].done).toBe(0);
  });

  it('ignores chapters that no longer exist and never divides by zero', () => {
    const r = run({ a: { percent: 0, visitedAt: 'v', completed: ['gone'] } });
    expect(r[0].done).toBe(0);
    expect(r[2].percent).toBe(0);
    expect(r[2].state).toBe('not-started');
  });

  it('computes the overall progress from the summaries', () => {
    const r = run({ b: { percent: 100, visitedAt: 'v', completed: ['b1', 'b2'] } });
    expect(overallProgress(r)).toEqual({ done: 2, total: 6, percent: 33 });
    expect(overallProgress([])).toEqual({ done: 0, total: 0, percent: 0 });
  });
});
