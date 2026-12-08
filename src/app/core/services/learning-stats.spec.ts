import { courseStats, learningStats, dayKey } from './learning-stats';
import type { ChapterAttempts } from './quiz-attempt.service';

const NOW = new Date(2026, 11, 2, 12).getTime();
const at = (daysAgo: number) => new Date(2026, 11, 2 - daysAgo, 10).toISOString();
const chapter = (id: string, rounds: Record<number, [boolean, number]>[]): ChapterAttempts => ({
  courseId: 'c',
  chapterId: id,
  rounds: rounds.map(r => ({
    startedAt: at(0),
    answers: Object.fromEntries(Object.entries(r).map(([k, [right, d]]) => [k, { picked: [0], right, at: at(d) }])),
  })),
});

describe('learningStats', () => {
  it('returns zeros and a null accuracy when nothing was answered', () => {
    const s = learningStats({}, NOW);
    expect(s.answered).toBe(0);
    expect(s.accuracy).toBeNull();
    expect(s.days.length).toBe(14);
    expect(s.days.every(d => d.right === 0 && d.wrong === 0)).toBeTrue();
  });

  it('counts the latest answer per question for mastery and every answer for accuracy', () => {
    const a = chapter('one', [{ 0: [false, 3], 1: [true, 3] }, { 0: [true, 1] }]);
    const s = learningStats({ 'c:one': a }, NOW);
    expect(s.answered).toBe(2);
    expect(s.mastered).toBe(2);
    expect(s.toReinforce).toBe(0);
    expect(s.given).toBe(3);
    expect(s.accuracy).toBe(67);
  });

  it('puts answers on the right local day, oldest day first, and ignores older ones', () => {
    const a = chapter('one', [{ 0: [true, 0], 1: [false, 0], 2: [true, 2], 3: [true, 40] }]);
    const s = learningStats({ 'c:one': a }, NOW);
    expect(s.days[13]).toEqual({ day: dayKey(new Date(NOW)), right: 1, wrong: 1 });
    expect(s.days[11].right).toBe(1);
    expect(s.days.reduce((n, d) => n + d.right + d.wrong, 0)).toBe(3);
    expect(s.days[0].day < s.days[13].day).toBeTrue();
  });

  it('counts chapters by mastery level and skips unanswered ones', () => {
    const good = chapter('g', [{ 0: [true, 0], 1: [true, 0] }]);
    const mid = chapter('m', [{ 0: [true, 0], 1: [false, 0] }]);
    const bad = chapter('b', [{ 0: [false, 0], 1: [false, 0] }]);
    const empty = chapter('e', [{}]);
    const s = learningStats({ 'c:g': good, 'c:m': mid, 'c:b': bad, 'c:e': empty }, NOW);
    expect(s.chapters).toEqual({ mastered: 1, reinforce: 1, notMastered: 1 });
  });

  it('ignores answers with an invalid date in the daily chart but still counts them', () => {
    const a = chapter('one', [{ 0: [true, 0] }]);
    a.rounds[0].answers[0].at = 'not a date';
    const s = learningStats({ 'c:one': a }, NOW);
    expect(s.given).toBe(1);
    expect(s.days.reduce((n, d) => n + d.right, 0)).toBe(0);
  });
});

describe('courseStats', () => {
  const inCourse = (courseId: string, id: string, rounds: Record<number, [boolean, number]>[]): ChapterAttempts => ({ ...chapter(id, rounds), courseId });

  it('is empty when nothing was answered', () => {
    expect(courseStats({})).toEqual([]);
  });

  it('splits answers, accuracy and chapter levels by course', () => {
    const data: Record<string, ChapterAttempts> = {
      'a:one': inCourse('a', 'one', [{ 0: [true, 1], 1: [true, 1] }]),
      'a:two': inCourse('a', 'two', [{ 0: [false, 1], 1: [false, 1] }]),
      'b:one': inCourse('b', 'one', [{ 0: [false, 2] }, { 0: [true, 1] }]),
    };
    const [a, b] = courseStats(data);
    expect(a).toEqual({ courseId: 'a', answered: 4, given: 4, accuracy: 50, chapters: { mastered: 1, reinforce: 0, notMastered: 1 } });
    // b: two answers to the same question, the latest is right (mastered), accuracy counts both answers
    expect(b).toEqual({ courseId: 'b', answered: 1, given: 2, accuracy: 50, chapters: { mastered: 1, reinforce: 0, notMastered: 0 } });
  });

  it('adds up to the global statistics', () => {
    const data: Record<string, ChapterAttempts> = {
      'a:one': inCourse('a', 'one', [{ 0: [true, 1], 1: [false, 1] }]),
      'b:one': inCourse('b', 'one', [{ 0: [true, 2] }]),
    };
    const total = learningStats(data, NOW);
    const parts = courseStats(data);
    expect(parts.reduce((n, c) => n + c.answered, 0)).toBe(total.answered);
    expect(parts.reduce((n, c) => n + c.given, 0)).toBe(total.given);
  });

  it('puts the most answered course first', () => {
    const data: Record<string, ChapterAttempts> = {
      'a:one': inCourse('a', 'one', [{ 0: [true, 1] }]),
      'b:one': inCourse('b', 'one', [{ 0: [true, 1], 1: [true, 1], 2: [true, 1] }]),
    };
    expect(courseStats(data).map(c => c.courseId)).toEqual(['b', 'a']);
  });
});
