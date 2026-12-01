import { MASTERY_THRESHOLDS, chapterMastery, masteryLevel } from './mastery';
import { ChapterAttempts } from './quiz-attempt.service';

const attempt = (rounds: Record<number, boolean>[]): ChapterAttempts => ({
  courseId: 'c', chapterId: 'ch',
  rounds: rounds.map(r => ({
    startedAt: '2026-01-01T00:00:00Z',
    answers: Object.fromEntries(Object.entries(r).map(([k, right]) => [k, { picked: [0], right, at: '2026-01-01T00:00:00Z' }])),
  })),
});

describe('mastery', () => {
  it('uses the documented thresholds', () => {
    expect(MASTERY_THRESHOLDS).toEqual({ mastered: 80, reinforce: 50 });
  });

  it('maps rates to levels, with the limits included', () => {
    expect(masteryLevel(0, 0)).toBe('not-assessed');
    expect(masteryLevel(4, 5)).toBe('mastered');        // 80%
    expect(masteryLevel(5, 5)).toBe('mastered');        // 100%
    expect(masteryLevel(3, 5)).toBe('reinforce');       // 60%
    expect(masteryLevel(1, 2)).toBe('reinforce');       // 50%
    expect(masteryLevel(2, 5)).toBe('not-mastered');    // 40%
    expect(masteryLevel(0, 4)).toBe('not-mastered');    // 0% is not "not assessed"
  });

  it('counts the latest official answer of each question', () => {
    const [m] = chapterMastery({ 'c:ch': attempt([{ 0: false, 1: true }, { 0: true }]) });
    expect(m.total).toBe(2);
    expect(m.right).toBe(2);
    expect(m.level).toBe('mastered');
  });

  it('is reproducible and reacts to new results', () => {
    const before = chapterMastery({ 'c:ch': attempt([{ 0: true, 1: false, 2: false }]) });
    expect(before[0].percent).toBe(33);
    expect(before[0].level).toBe('not-mastered');
    const after = chapterMastery({ 'c:ch': attempt([{ 0: true, 1: false, 2: false }, { 1: true }]) });
    expect(after[0].percent).toBe(67);
    expect(after[0].level).toBe('reinforce');
    expect(chapterMastery({ 'c:ch': attempt([{ 0: true, 1: false, 2: false }]) })).toEqual(before);
  });

  it('gives no percent when nothing was answered', () => {
    const [m] = chapterMastery({ 'c:ch': attempt([{}]) });
    expect(m.percent).toBeNull();
    expect(m.level).toBe('not-assessed');
  });
});
