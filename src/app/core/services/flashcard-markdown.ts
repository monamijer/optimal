import { marked } from 'marked';

/**
 * Flashcard syntax inside a course (a fenced block with the language "flashcard"):
 *
 *   ```flashcard
 *   Front: the question or the term.
 *   ---
 *   Back: the answer, any Markdown.
 *   ```
 *
 * In the chapter it is shown as a question with a collapsed answer; in the flashcard decks it becomes a
 * card. The HTML goes through DOMPurify with the rest of the chapter.
 */
export interface ParsedFlashcard {
  front: string;
  back: string;
}

/** Returns null when either side is empty or the separator is missing (the author sees the raw block). */
export function parseFlashcard(source: string): ParsedFlashcard | null {
  const lines = source.split('\n');
  const cut = lines.findIndex(l => /^-{3,}\s*$/.test(l.trim()));
  if (cut < 0) return null;
  const front = lines.slice(0, cut).join('\n').trim();
  const back = lines.slice(cut + 1).join('\n').trim();
  return front && back ? { front, back } : null;
}

const md = (s: string) => marked.parse(s, { async: false }) as string;

export function renderFlashcard(source: string, t: (key: string) => string = k => k): string | null {
  const card = parseFlashcard(source);
  if (!card) return null;
  return (
    `<aside class="flashcard" aria-label="${t('fcb.label')}">` +
    `<div class="fc-front">${md(card.front)}</div>` +
    `<details><summary>${t('fcb.show')}</summary><div class="fc-back">${md(card.back)}</div></details>` +
    `</aside>`
  );
}
