import { ChapterAttempts } from './quiz-attempt.service';
import { QuizState } from './quiz-review.service';
import { MASTERED_BOX, collectWeakSpots, officialAccuracy } from './weak-spots';

const ans = (right: boolean, picked = [0]) => ({ right, picked, at: '2026-01-01T00:00:00Z' });
const chapter = (chapterId: string, ...rounds: Record<number, ReturnType<typeof ans>>[]): ChapterAttempts => ({
  courseId: 'c', chapterId, rounds: rounds.map(answers => ({ startedAt: '2026-01-01T00:00:00Z', answers })),
});
const state = (chapterId: string, index: number, box: number): QuizState => ({ courseId: 'c', chapterId, index, box, due: '2026-02-01T00:00:00Z', last: 'right', attempts: 2 });
const byId = (...cs: ChapterAttempts[]) => Object.fromEntries(cs.map(c => [`c:${c.chapterId}`, c]));

describe('weak spots', () => {
  it('lists the wrong official answers and nothing else', () => {
    const spots = collectWeakSpots(byId(chapter('a', { 0: ans(true), 1: ans(false, [2]), 2: ans(true) })), {});
    expect(spots.map(s => s.index)).toEqual([1]);
    expect(spots[0]).toEqual(jasmine.objectContaining({ wrong: 1, picked: [2], stillWrong: true, box: 0 }));
  });

  it('keeps the earlier miss visible after a right retake, but not as still wrong', () => {
    const spots = collectWeakSpots(byId(chapter('a', { 0: ans(false, [1]) }, { 0: ans(true) })), {});
    expect(spots.length).toBe(1);
    expect(spots[0].stillWrong).toBeFalse();
    expect(spots[0].picked).toEqual([1]);
  });

  it('drops a question once the spaced review has brought it to a high box', () => {
    const attempts = byId(chapter('a', { 0: ans(false), 1: ans(false) }));
    const quizzes = { 'c:a:0': state('a', 0, MASTERED_BOX), 'c:a:1': state('a', 1, MASTERED_BOX - 1) };
    expect(collectWeakSpots(attempts, quizzes).map(s => s.index)).toEqual([1]);
  });

  it('sorts the most missed first', () => {
    const attempts = byId(chapter('a', { 0: ans(false), 1: ans(false) }, { 1: ans(false) }));
    expect(collectWeakSpots(attempts, {}).map(s => s.index)).toEqual([1, 0]);
  });

  it('computes the accuracy over all official answers', () => {
    expect(officialAccuracy(byId(chapter('a', { 0: ans(true), 1: ans(false) }), chapter('b', { 0: ans(true) })))).toEqual({ right: 2, total: 3 });
    expect(officialAccuracy({})).toEqual({ right: 0, total: 0 });
  });
});
