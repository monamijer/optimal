import { Card, CardRating, cardFromQuiz, deckSummary, orderDeck } from './flashcards';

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
  const cards = [0, 1, 2, 3, 4].map(card);
  const ratings = {
    'c:ch:1': rating(1, 2, '2026-12-01T10:00:00Z'),
    'c:ch:2': rating(2, 0, '2026-12-02T10:00:00Z'),
    'c:ch:3': rating(3, 0, '2026-12-01T10:00:00Z'),
  };

  it('puts unseen cards first, then lowest level, longest ago first', () => {
    expect(orderDeck(cards, ratings, 10).map(c => c.index)).toEqual([0, 4, 3, 2, 1]);
  });

  it('limits the session size, also when it is 0', () => {
    expect(orderDeck(cards, ratings, 2).map(c => c.index)).toEqual([0, 4]);
    expect(orderDeck(cards, ratings, 0)).toEqual([]);
  });

  it('counts cards by state without losing any', () => {
    const s = deckSummary(cards, { ...ratings, 'c:ch:0': rating(0, 1, '2026-12-02T10:00:00Z') });
    expect(s).toEqual({ total: 5, unseen: 1, missed: 2, almost: 1, known: 1 });
  });
});
