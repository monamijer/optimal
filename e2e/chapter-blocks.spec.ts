import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fresh } from './helpers';

const course = (name: string) => readFileSync(`public/courses/algorithms/${name}.md`, 'utf8');

/** Answers every quiz of the Introduction correctly (read from the Markdown) so the next chapter opens. */
async function passIntroduction(page: Page): Promise<void> {
  await page.goto('courses/algorithms');
  const quizzes = [...course('introduction').matchAll(/```quiz\n([\s\S]*?)```/g)].map(m => m[1]);
  const forms = page.locator('form.quiz');
  await expect(forms).toHaveCount(quizzes.length);
  for (let i = 0; i < quizzes.length; i++) {
    const options = quizzes[i].split('\n').filter(l => /^- \[[ x]\]/.test(l));
    const form = forms.nth(i);
    await form.scrollIntoViewIfNeeded();
    for (let o = 0; o < options.length; o++) if (options[o].startsWith('- [x]')) await form.locator('input').nth(o).check();
    await form.locator('.quiz-check').click();
    await expect(form.locator('input').first()).toBeDisabled();
  }
}

// The Complexity chapter carries one ```flashcard block and one ```explain block.
const FLASH_QUESTION = 'What does Big O notation describe?';

test('a flashcard written in a chapter shows a collapsed answer, and joins the deck once the chapter is done', async ({ page }) => {
  await fresh(page);
  await passIntroduction(page);
  await page.goto('courses/algorithms#complexity');
  const card = page.locator('aside.flashcard').first();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toContainText(FLASH_QUESTION);
  await expect(card.locator('.fc-back')).toBeHidden();
  await card.locator('summary').click();
  await expect(card.locator('.fc-back')).toContainText('grows with the size of its input');

  const axe = await new AxeBuilder({ page }).include('aside.flashcard').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations.map(v => `${v.id} (${v.nodes.length})`)).toEqual([]);

  await page.locator('.done-btn').first().click();
  // The click saves asynchronously: wait for the stored progress before leaving the page, or a loaded machine loses it.
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('optimal-learning', 1);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const rec = await new Promise<{ value?: { completed?: string[] } } | undefined>(res => {
      const g = db.transaction('records').objectStore('records').get('progress/algorithms');
      g.onsuccess = () => res(g.result);
      g.onerror = () => res(undefined);
    });
    return rec?.value?.completed ?? [];
  })).toContain('complexity');
  await page.goto('flashcards/algorithms');
  const seen: string[] = [];
  let found = false;
  for (let i = 0; i < 40; i++) {
    // Wait for a card, the end of the session or an empty deck, so a slow load never turns into a 30 s hang.
    await expect(page.locator('.fc-front, .fc-done, .fc-none').first()).toBeVisible({ timeout: 15_000 });
    if (await page.locator('.fc-done, .fc-none').count()) break;
    const front = ((await page.locator('.fc-front').first().textContent()) ?? '').trim();
    seen.push(front.slice(0, 40));
    if (front.includes(FLASH_QUESTION)) { found = true; break; }
    await page.getByRole('button', { name: /show|reveal|voir/i }).first().click();
    await page.locator('.fc-rate-btn').first().click();
  }
  expect(found, `cards seen before the session ended: ${seen.join(' | ') || 'none'}`).toBe(true);
});

test('an explain block hides its model answer until the learner writes, then keeps the work after a reload', async ({ page }) => {
  await fresh(page);
  await passIntroduction(page);
  await page.goto('courses/algorithms#complexity');
  const block = page.locator('.explain').first();
  await block.scrollIntoViewIfNeeded();
  await expect(block.locator('.xp-after')).toBeHidden();

  await block.locator('.xp-save').click();                     // empty: asks to write first
  await expect(block.locator('.xp-after')).toBeHidden();

  await block.locator('.xp-input').fill('Work grows with the input.');
  await block.locator('.xp-save').click();
  await expect(block.locator('.xp-after')).toBeVisible();
  await expect(block.locator('.xp-model')).toContainText('proportion');
  await block.locator('.xp-rate[data-level="1"]').click();
  await expect(block.locator('.xp-rate[data-level="1"]')).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  const again = page.locator('.explain').first();
  await again.scrollIntoViewIfNeeded();
  await expect(again.locator('.xp-input')).toHaveValue('Work grows with the input.');
  await expect(again.locator('.xp-after')).toBeVisible();
  await expect(again.locator('.xp-rate[data-level="1"]')).toHaveAttribute('aria-pressed', 'true');

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations.map(v => `${v.id} (${v.nodes.length})`)).toEqual([]);
});

test('a table sits in a labelled, keyboard-reachable region and the page does not scroll sideways on a phone', async ({ page }) => {
  await fresh(page);
  await passIntroduction(page);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('courses/algorithms#complexity');
  const wrap = page.locator('.table-wrap').first();
  await wrap.scrollIntoViewIfNeeded();
  await expect(wrap).toHaveAttribute('role', 'region');
  await expect(wrap).toHaveAttribute('tabindex', '0');
  await expect(wrap).toHaveAttribute('aria-label', /table/i);
  await wrap.focus();
  await expect(wrap).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
