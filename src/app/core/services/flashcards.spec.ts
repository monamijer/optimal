import { Card, CardRating, cardFromQuiz, deckSummary, dueAt, intervalDays, isDue, orderDeck } from './flashcards';

const quiz = 'What does `strlen` return?\n- [ ] The size of the buffer\n- [x] The length without the final zero\n> It stops before the zero.';

describe('cardFromQuiz', () => {
  it('uses the question as the front and the right answers and explanation as the back', () => {
    const c = cardFromQuiz(quiz, 'c', 'ch1', 2)!;
    expect(c.id).toBe('c:ch1:2');
    expect(c.front).toBe('What does `strlen` return?');
    expect(c.back).toBe('- The length without the final zero\n\n> It stops before the zero.');
    expect(c.back).not.toContain('buffer');
  });

  it('lists every right answer of a multiple-answer question', () => {
    const c = cardFromQuiz('Pick two\n- [x] a\n- [x] b\n- [ ] c', 'c', 'ch1', 0)!;
    expect(c.back).toBe('- a\n- b');
  });

  it('refuses a quiz with no right answer or an invalid block, so no card lacks its answer', () => {
    expect(cardFromQuiz('Q?\n- [ ] a\n- [ ] b', 'c', 'ch1', 0)).toBeNull();
    expect(cardFromQuiz('not a quiz', 'c', 'ch1', 0)).toBeNull();
  });
});

const card = (i: number): Card => ({ id: `c:ch:${i}`, courseId: 'c', chapterId: 'ch', index: i, front: 'q' + i, back: 'a' + i });
const rating = (i: number, level: 0 | 1 | 2, at: string): CardRating => ({ courseId: 'c', chapterId: 'ch', index: i, level, at, times: 1 });

describe('orderDeck and deckSummary', () => {
  const NOW = Date.parse('2026-12-12T10:00:00Z');
  const cards = [0, 1, 2, 3, 4].map(card);
  const ratings = {
    'c:ch:1': rating(1, 2, '2026-12-01T10:00:00Z'),
    'c:ch:2': rating(2, 0, '2026-12-02T10:00:00Z'),
    'c:ch:3': rating(3, 0, '2026-12-01T10:00:00Z'),
  };

  it('puts unseen cards first, then lowest level, longest ago first', () => {
    expect(orderDeck(cards, ratings, 10, NOW).map(c => c.index)).toEqual([0, 4, 3, 2, 1]);
  });

  it('limits the session size, also when it is 0', () => {
    expect(orderDeck(cards, ratings, 2, NOW).map(c => c.index)).toEqual([0, 4]);
    expect(orderDeck(cards, ratings, 0, NOW)).toEqual([]);
  });

  it('counts cards by state without losing any', () => {
    const s = deckSummary(cards, { ...ratings, 'c:ch:0': rating(0, 1, '2026-12-02T10:00:00Z') }, NOW);
    expect(s).toEqual({ total: 5, unseen: 1, missed: 2, almost: 1, known: 1, due: 4 });
  });
});

describe('review schedule', () => {
  const at = '2026-12-10T10:00:00.000Z';
  const day = 86_400_000;
  const r = (level: 0 | 1 | 2, streak?: number): CardRating => ({ courseId: 'c', chapterId: 'ch', index: 0, level, at, times: 1, ...(streak === undefined ? {} : { streak }) });

  it('waits 1 day after a miss, 2 after almost, and 3, 7, 14 then 30 after consecutive successes', () => {
    expect([intervalDays(0, 0), intervalDays(1, 0)]).toEqual([1, 2]);
    expect([1, 2, 3, 4, 5, 9].map(n => intervalDays(2, n))).toEqual([3, 7, 14, 30, 30, 30]);
    expect(intervalDays(2, 0)).toBe(3);
  });

  it('reads a rating saved before the schedule existed as due after the first interval', () => {
    expect(dueAt(r(2))).toBe(Date.parse(at) + 3 * day);
    expect(dueAt(r(0))).toBe(Date.parse(at) + day);
  });

  it('is due exactly when its time has come, and an unreadable date is due now', () => {
    const rating = r(2, 2);
    expect(isDue(rating, Date.parse(at) + 7 * day - 1)).toBeFalse();
    expect(isDue(rating, Date.parse(at) + 7 * day)).toBeTrue();
    expect(isDue({ ...rating, at: 'nonsense' }, 0)).toBeTrue();
  });

  it('puts due cards before cards not due yet, and never returns an empty session', () => {
    const cards = [0, 1, 2].map(card);
    const now = Date.parse(at) + 2 * day;
    const ratings = {
      'c:ch:0': { ...r(2, 3), index: 0 },
      'c:ch:1': { ...r(0, 0), index: 1 },
      'c:ch:2': { ...r(2, 1), index: 2 },
    };
    expect(orderDeck(cards, ratings, 10, now).map(c => c.index)).toEqual([1, 2, 0]);
    expect(deckSummary(cards, ratings, now).due).toBe(1);
    expect(orderDeck(cards, ratings, 10, Date.parse(at)).length).toBe(3);
  });
});
