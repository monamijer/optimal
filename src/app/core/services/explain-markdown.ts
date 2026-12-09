import { marked } from 'marked';

/**
 * "Explain in your own words" block inside a course (a fenced block with the language "explain"):
 *
 *   ```explain
 *   Explain in your own words why reading an array element by index is O(1).
 *   ---
 *   The address is computed from the start address and the index, so the cost does not depend on the size.
 *   ```
 *
 * The learner writes an explanation first; only then is the model answer shown, and the learner judges
 * how complete their own explanation was (self-assessment). Nothing here is graded, and nothing changes quiz
 * results, statistics or the gate. The learner's text is stored apart from the course, in this browser.
 */
export interface ParsedExplain {
  prompt: string;
  model: string;
}

/** Longest explanation kept (the same limit as personal notes). */
export const EXPLAIN_MAX = 2000;

/** Self-assessment after reading the model answer: 0 = key ideas missing, 1 = partly, 2 = covers the key ideas. */
export type ExplainLevel = 0 | 1 | 2;

/** Returns null when the separator is missing or a side is empty (the author then sees the raw block). */
export function parseExplain(source: string): ParsedExplain | null {
  const lines = source.replace(/\r/g, '').split('\n');
  const cut = lines.findIndex(l => /^-{3,}\s*$/.test(l.trim()));
  if (cut < 0) return null;
  const prompt = lines.slice(0, cut).join('\n').trim();
  const model = lines.slice(cut + 1).join('\n').trim();
  return prompt && model ? { prompt, model } : null;
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const md = (s: string) => marked.parse(s, { async: false }) as string;

export function renderExplain(source: string, t: (key: string) => string = k => k, index = 0): string | null {
  const ex = parseExplain(source);
  if (!ex) return null;
  const id = `xp-${index}-${Math.random().toString(36).slice(2, 7)}`;
  const levels = ([0, 1, 2] as const)
    .map(l => `<button type="button" class="xp-rate" data-level="${l}" aria-pressed="false">${escape(t(`xp.l${l}`))}</button>`)
    .join('');
  return (
    `<form class="explain" data-xi="${index}" aria-label="${escape(t('xp.label'))} ${index + 1}">` +
    `<div class="xp-prompt">${md(ex.prompt)}</div>` +
    `<label for="${id}">${escape(t('xp.write'))}</label>` +
    `<textarea id="${id}" class="xp-input" rows="5" maxlength="${EXPLAIN_MAX}"></textarea>` +
    `<div class="xp-actions"><button type="button" class="xp-save">${escape(t('xp.save'))}</button></div>` +
    `<div class="xp-status" role="status" aria-live="polite"></div>` +
    `<div class="xp-after" hidden>` +
    `<div class="xp-model"><p class="xp-model-title">${escape(t('xp.model'))}</p>${md(ex.model)}</div>` +
    `<div class="xp-rating" role="group" aria-label="${escape(t('xp.rate'))}"><p>${escape(t('xp.rate'))}</p>${levels}</div>` +
    `<p class="xp-note">${escape(t('xp.note'))}</p>` +
    `</div>` +
    `</form>`
  );
}
