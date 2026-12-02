import { ChapterMastery, masteryLevel } from './mastery';
import { ChapterAttempts } from './quiz-attempt.service';
import { RecommendationInput, recommend } from './recommendations';

const m = (chapterId: string, right: number, total: number, courseId = 'c'): ChapterMastery => ({
  courseId, chapterId, right, total, percent: total ? Math.round((right / total) * 100) : null, level: masteryLevel(right, total),
});
const passed = (chapterId: string): ChapterAttempts => ({
  courseId: 'c', chapterId,
  rounds: [{ startedAt: 'x', completedAt: 'x', score: 1, passed: true, answers: { 0: { picked: [0], right: true, at: 'x' } } }],
});
const base = (over: Partial<RecommendationInput>): RecommendationInput => ({
  mastery: [], due: 0, lastCourseId: 'c', chapterIds: id => (id === 'c' ? ['a', 'b', 'c3'] : undefined), attempts: {}, now: 1000, ...over,
});

describe('recommend', () => {
  it('puts the weakest chapter first, with its numbers as the reason', () => {
    const r = recommend(base({ mastery: [m('b', 1, 4), m('a', 0, 4), m('c3', 3, 4)] }));
    expect(r[0]).toEqual(jasmine.objectContaining({ kind: 'fix-chapter', level: 'not-mastered', chapterId: 'a', percent: 0, right: 0, total: 4 }));
    expect(r[1]).toEqual(jasmine.objectContaining({ chapterId: 'b', level: 'not-mastered' }));
    expect(r[2]).toEqual(jasmine.objectContaining({ chapterId: 'c3', level: 'reinforce' }));
  });

  it('never recommends a mastered chapter for revision', () => {
    const r = recommend(base({ mastery: [m('a', 5, 5)], attempts: { 'c:a': passed('a') } }));
    expect(r.some(x => x.kind === 'fix-chapter')).toBeFalse();
  });

  it('never points to a chapter or a course that does not exist', () => {
    const r = recommend(base({ mastery: [m('gone', 0, 3), m('a', 0, 3, 'old-course')] }));
    expect(r.some(x => x.kind === 'fix-chapter')).toBeFalse();
  });

  it('adds the due review between the weak and the reinforce chapters', () => {
    const r = recommend(base({ due: 3, mastery: [m('a', 0, 4), m('b', 3, 5)] }));
    expect(r.map(x => x.kind)).toEqual(['fix-chapter', 'review', 'fix-chapter']);
  });

  it('suggests the next chapter of the last course when nothing is weak', () => {
    const r = recommend(base({ mastery: [m('a', 5, 5)], attempts: { 'c:a': passed('a') } }));
    expect(r).toEqual([{ kind: 'next-chapter', courseId: 'c', chapterId: 'b', retakeAt: undefined }]);
  });

  it('never skips ahead: the suggestion is the first chapter whose quiz is not passed, never a later one', () => {
    // a and c3 passed (for example from a restored backup), b not: the suggestion is b, which is the open chapter
    const r = recommend(base({ attempts: { 'c:a': passed('a'), 'c:c3': passed('c3') } }));
    expect(r).toEqual([{ kind: 'next-chapter', courseId: 'c', chapterId: 'b', retakeAt: undefined }]);
    // nothing passed: the first chapter, not the last
    expect(recommend(base({}))).toEqual([{ kind: 'next-chapter', courseId: 'c', chapterId: 'a', retakeAt: undefined }]);
  });

  it('suggests another course when the last one is finished', () => {
    const attempts = { 'c:a': passed('a'), 'c:b': passed('b'), 'c:c3': passed('c3') };
    expect(recommend(base({ attempts }))).toEqual([{ kind: 'start-course' }]);
  });

  it('changes when the results change', () => {
    const before = recommend(base({ mastery: [m('a', 1, 4)] }));
    const after = recommend(base({ mastery: [m('a', 4, 4)], attempts: { 'c:a': passed('a') } }));
    expect(before[0].kind).toBe('fix-chapter');
    expect(after[0].kind).toBe('next-chapter');
  });

  it('returns nothing for a learner who has not started', () => {
    expect(recommend(base({ lastCourseId: null }))).toEqual([]);
  });
});
