import { cardFromFlashcard, FLASHCARD_BLOCK_OFFSET } from './flashcards';
import { parseFlashcard, renderFlashcard } from './flashcard-markdown';

describe('flashcard blocks', () => {
  const src = 'What is a stack?\n---\nA last-in, first-out collection.\n\nPush and pop.';

  it('splits front and back on the separator line', () => {
    expect(parseFlashcard(src)).toEqual({ front: 'What is a stack?', back: 'A last-in, first-out collection.\n\nPush and pop.' });
  });

  it('rejects blocks without a separator or with an empty side', () => {
    expect(parseFlashcard('only a question')).toBeNull();
    expect(parseFlashcard('---\nanswer')).toBeNull();
    expect(parseFlashcard('question\n---\n  ')).toBeNull();
  });

  it('renders the question and a collapsed answer', () => {
    const html = renderFlashcard(src, k => k) ?? '';
    expect(html).toContain('class="flashcard"');
    expect(html).toContain('<details>');
    expect(html.indexOf('What is a stack?')).toBeLessThan(html.indexOf('<details>'));
  });

  it('leaves invalid blocks to the default renderer', () => {
    expect(renderFlashcard('no separator')).toBeNull();
  });

  it('builds a card whose index never collides with quiz questions', () => {
    const card = cardFromFlashcard(src, 'algo', 'stacks', 0);
    expect(card?.index).toBe(FLASHCARD_BLOCK_OFFSET);
    expect(card?.id).toBe(`algo:stacks:${FLASHCARD_BLOCK_OFFSET}`);
    expect(card?.front).toBe('What is a stack?');
    expect(cardFromFlashcard('bad', 'algo', 'stacks', 1)).toBeNull();
  });
});
